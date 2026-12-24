"""
JSON API for the Ziri storefront and admin.

Public:  browse the catalogue, read delivery prices, place and track an order.
Staff:   everything that writes to the catalogue, and anything with customer data.
"""

import json
import uuid
from datetime import timedelta
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.contrib.auth import authenticate
from django.core.files.storage import FileSystemStorage
from django.db.models import Count, Q, Sum
from django.http import JsonResponse
from django.utils import timezone
from django.utils.text import get_valid_filename, slugify
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from . import services
from .auth import issue_token, rate_limited, staff_from_request, staff_required, unauthorized
from .models import Category, Order, Product
from .services import OrderError, normalize_phone
from .shipping import WILAYAS

LOW_STOCK = 5
MAX_UPLOAD_BYTES = 8 * 1024 * 1024


class BadRequest(Exception):
    pass


def error(message: str, status: int = 400) -> JsonResponse:
    return JsonResponse({"error": message}, status=status)


def _json_body(request) -> dict:
    try:
        data = json.loads(request.body.decode("utf-8") or "{}")
    except (UnicodeDecodeError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


# --------------------------------------------------------------------------
# Serializers
# --------------------------------------------------------------------------


def _serialize_category(cat):
    count = getattr(cat, "product_total", None)
    return {
        "id": cat.id,
        "name": cat.name,
        "slug": cat.slug,
        "description": cat.description,
        "image": cat.image,
        "specifications_schema": cat.specifications_schema or [],
        "product_count": cat.products.count() if count is None else count,
        "created_at": cat.created_at.isoformat(),
    }


def _serialize_product(prod):
    return {
        "id": prod.id,
        "category_id": prod.category_id,
        "category_name": prod.category.name,
        "category_slug": prod.category.slug,
        "category_specs_schema": prod.category.specifications_schema,
        "name": prod.name,
        "slug": prod.slug,
        "description": prod.description,
        "price": float(prod.price),
        "original_price": float(prod.original_price) if prod.original_price is not None else None,
        "stock": prod.stock,
        "sold": prod.sold,
        "badge": prod.badge,
        "image": prod.image,
        "images": prod.images or ([prod.image] if prod.image else []),
        "spec_images": prod.spec_images or {},
        "specifications": prod.specifications or {},
        "is_featured": prod.is_featured,
        "created_at": prod.created_at.isoformat(),
    }


def _serialize_items(order):
    return [
        {
            "id": item.id,
            "product_id": item.product_id,
            "product_name": item.product_name,
            "quantity": item.quantity,
            "price": float(item.price),
            "selected_specs": item.selected_specs or {},
            "image": _item_image(item),
        }
        for item in order.items.all()
    ]


def _item_image(item) -> str:
    """The photo of the variant that was bought, falling back to the cover."""
    product = item.product
    if product is None:
        return ""
    spec_images = product.spec_images or {}
    for name, value in (item.selected_specs or {}).items():
        url = spec_images.get(f"{name}:{value}") or spec_images.get(value)
        if url:
            return url
    return product.image


def _serialize_order(order):
    return {
        "id": order.id,
        "order_number": order.order_number,
        "customer_name": order.customer_name,
        "email": order.email,
        "phone": order.phone,
        "address": order.address,
        "city": order.city,
        "wilaya": order.wilaya,
        "note": order.note,
        "carrier": order.carrier,
        "delivery_type": order.delivery_type,
        "shipping_fee": float(order.shipping_fee),
        "total": float(order.total),
        "status": order.status,
        "created_at": order.created_at.isoformat(),
        "items": _serialize_items(order),
    }


def _serialize_tracking(order):
    """What a customer sees when tracking: no address, email or phone."""
    return {
        "order_number": order.order_number,
        "status": order.status,
        "created_at": order.created_at.isoformat(),
        "wilaya": order.wilaya,
        "city": order.city,
        "delivery_type": order.delivery_type,
        "shipping_fee": float(order.shipping_fee),
        "total": float(order.total),
        "items": _serialize_items(order),
    }


def _orders():
    return Order.objects.prefetch_related("items__product")


# --------------------------------------------------------------------------
# Auth
# --------------------------------------------------------------------------


@csrf_exempt
@require_http_methods(["POST"])
def auth_login(request):
    if rate_limited(request, "login", limit=10, window=15 * 60):
        return error("Too many attempts. Try again in a few minutes.", 429)

    data = _json_body(request)
    username = str(data.get("username", "")).strip()
    password = str(data.get("password", ""))
    user = authenticate(request, username=username, password=password)
    if user is None or not user.is_staff:
        return error("Incorrect username or password", 401)
    return JsonResponse({"authenticated": True, "username": user.username, "token": issue_token(user)})


@require_http_methods(["GET"])
def auth_me(request):
    user = staff_from_request(request)
    if user is None:
        return JsonResponse({"authenticated": False})
    return JsonResponse({"authenticated": True, "username": user.username})


# --------------------------------------------------------------------------
# Categories
# --------------------------------------------------------------------------


def _clean_schema(raw) -> list:
    if not isinstance(raw, list):
        raise BadRequest("Options must be a list")
    cleaned, seen = [], set()
    for field in raw:
        name = str(field.get("name", "")).strip() if isinstance(field, dict) else ""
        if not name:
            continue
        if name.lower() in seen:
            raise BadRequest(f"“{name}” is listed twice")
        seen.add(name.lower())
        options = [str(o).strip() for o in field.get("options", []) if str(o).strip()]
        cleaned.append({"name": name, "options": list(dict.fromkeys(options))})
    return cleaned


def _apply_category(cat: Category, data: dict) -> None:
    if "name" in data:
        cat.name = str(data["name"]).strip()
    if not cat.name:
        raise BadRequest("Give the category a name")
    if "slug" in data and str(data["slug"]).strip():
        cat.slug = slugify(str(data["slug"]))
    cat.slug = cat.slug or slugify(cat.name)
    if not cat.slug:
        raise BadRequest("The web address needs at least one Latin letter or number")

    clash = Category.objects.filter(Q(name__iexact=cat.name) | Q(slug=cat.slug)).exclude(pk=cat.pk)
    if clash.exists():
        raise BadRequest("Another category already uses this name or web address")

    if "description" in data:
        cat.description = str(data["description"])
    if "image" in data:
        cat.image = str(data["image"])
    if "specifications_schema" in data:
        cat.specifications_schema = _clean_schema(data["specifications_schema"])


@csrf_exempt
@require_http_methods(["GET", "POST"])
def category_list_create(request):
    if request.method == "GET":
        categories = Category.objects.annotate(product_total=Count("products"))
        return JsonResponse({"categories": [_serialize_category(c) for c in categories]})

    if staff_from_request(request) is None:
        return unauthorized()
    cat = Category()
    try:
        _apply_category(cat, {"name": "", **_json_body(request)})
    except BadRequest as exc:
        return error(str(exc))
    cat.save()
    return JsonResponse({"category": _serialize_category(cat)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def category_detail(request, pk):
    cat = Category.objects.filter(pk=pk).first()
    if cat is None:
        return error("Category not found", 404)
    if request.method == "GET":
        return JsonResponse({"category": _serialize_category(cat)})
    if staff_from_request(request) is None:
        return unauthorized()

    if request.method == "DELETE":
        count = cat.products.count()
        if count:
            noun = "product" if count == 1 else "products"
            return error(f"Move or delete the {count} {noun} in {cat.name} first", 409)
        cat.delete()
        return JsonResponse({"deleted": True})

    try:
        _apply_category(cat, _json_body(request))
    except BadRequest as exc:
        return error(str(exc))
    cat.save()
    return JsonResponse({"category": _serialize_category(cat)})


# --------------------------------------------------------------------------
# Products
# --------------------------------------------------------------------------


def _money(value, label: str) -> Decimal:
    try:
        amount = Decimal(str(value))
    except InvalidOperation:
        raise BadRequest(f"{label} must be a number")
    if not amount.is_finite() or not 0 < amount < Decimal("100000000"):
        raise BadRequest(f"{label} must be greater than zero")
    return amount


def _apply_product(prod: Product, data: dict) -> None:
    if "category_id" in data:
        category = Category.objects.filter(pk=data["category_id"]).first()
        if category is None:
            raise BadRequest("Choose a category")
        prod.category = category
    if "name" in data:
        prod.name = str(data["name"]).strip()
    if not prod.name:
        raise BadRequest("Give the product a name")
    if "price" in data:
        prod.price = _money(data["price"], "Price")
    if prod.price is None:
        raise BadRequest("Set a price")
    if "original_price" in data:
        original = data["original_price"]
        prod.original_price = None if original in (None, "") else _money(original, "Compare-at price")
    if prod.original_price is not None and prod.original_price <= prod.price:
        raise BadRequest("Compare-at price must be higher than the price")
    if "stock" in data:
        try:
            prod.stock = int(data["stock"])
        except (TypeError, ValueError):
            raise BadRequest("Stock must be a whole number")
        if prod.stock < 0:
            raise BadRequest("Stock cannot be negative")

    if "description" in data:
        prod.description = str(data["description"])
    if "badge" in data:
        prod.badge = str(data["badge"]).strip()[:30]
    if "images" in data:
        prod.images = [str(u) for u in (data["images"] or []) if u]
        # The first photo is always the cover.
        prod.image = prod.images[0] if prod.images else ""
    elif "image" in data:
        prod.image = str(data["image"])
    if "spec_images" in data:
        prod.spec_images = {str(k): str(v) for k, v in (data["spec_images"] or {}).items() if v}
    if "specifications" in data:
        specs = data["specifications"] or {}
        if not isinstance(specs, dict):
            raise BadRequest("Options are not in the expected format")
        prod.specifications = {k: v for k, v in specs.items() if isinstance(v, list) and v}
    if "is_featured" in data:
        prod.is_featured = bool(data["is_featured"])


@csrf_exempt
@require_http_methods(["GET", "POST"])
def product_list_create(request):
    if request.method == "GET":
        qs = Product.objects.select_related("category")
        category_slug = request.GET.get("category")
        if category_slug and category_slug != "all":
            qs = qs.filter(category__slug=category_slug)
        search = request.GET.get("search")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        if request.GET.get("featured") == "true":
            qs = qs.filter(is_featured=True)
        return JsonResponse({"products": [_serialize_product(p) for p in qs]})

    if staff_from_request(request) is None:
        return unauthorized()
    data = _json_body(request)
    if not data.get("category_id"):
        return error("Choose a category")
    prod = Product(price=None)
    try:
        _apply_product(prod, {"name": "", **data})
    except BadRequest as exc:
        return error(str(exc))
    prod.save()
    return JsonResponse({"product": _serialize_product(prod)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def product_detail(request, pk_or_slug):
    qs = Product.objects.select_related("category")
    lookup = {"pk": int(pk_or_slug)} if pk_or_slug.isdigit() else {"slug": pk_or_slug}
    prod = qs.filter(**lookup).first()
    if prod is None:
        return error("Product not found", 404)
    if request.method == "GET":
        return JsonResponse({"product": _serialize_product(prod)})
    if staff_from_request(request) is None:
        return unauthorized()

    if request.method == "DELETE":
        prod.delete()
        return JsonResponse({"deleted": True})

    try:
        _apply_product(prod, _json_body(request))
    except BadRequest as exc:
        return error(str(exc))
    prod.save()
    return JsonResponse({"product": _serialize_product(prod)})


# --------------------------------------------------------------------------
# Orders
# --------------------------------------------------------------------------


@csrf_exempt
@require_http_methods(["GET", "POST"])
def order_list_create(request):
    if request.method == "GET":
        if staff_from_request(request) is None:
            return unauthorized()
        return JsonResponse({"orders": [_serialize_order(o) for o in _orders()]})

    if rate_limited(request, "order", limit=20, window=10 * 60):
        return error("Too many orders from this connection. Try again shortly.", 429)
    try:
        order = services.place_order(_json_body(request))
    except OrderError as exc:
        return error(str(exc), exc.status)
    return JsonResponse({"order": _serialize_order(order)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
@staff_required
def order_detail(request, pk):
    order = _orders().filter(pk=pk).first()
    if order is None:
        return error("Order not found", 404)
    if request.method == "DELETE":
        services.delete_order(order)
        return JsonResponse({"deleted": True})
    if request.method != "GET":
        data = _json_body(request)
        if "status" in data:
            try:
                services.change_status(order, data["status"])
            except OrderError as exc:
                return error(str(exc), exc.status)
    return JsonResponse({"order": _serialize_order(order)})


@csrf_exempt
@require_http_methods(["POST"])
def order_track(request):
    """Look up one order by its number and the phone number used to place it."""
    if rate_limited(request, "track", limit=15, window=10 * 60):
        return error("Too many attempts. Try again in a few minutes.", 429)

    data = _json_body(request)
    digits = "".join(c for c in str(data.get("order_number", "")) if c.isdigit())
    phone = normalize_phone(data.get("phone"))
    order = None
    if digits and phone:
        order = _orders().filter(order_number=f"#ZIRI-{int(digits):05d}").first()
    # Same answer for a wrong number and a wrong phone, so neither can be probed.
    if order is None or normalize_phone(order.phone) != phone:
        return error("No order matches that number and phone", 404)
    return JsonResponse({"order": _serialize_tracking(order)})


# --------------------------------------------------------------------------
# Uploads, delivery and dashboard
# --------------------------------------------------------------------------


def _image_extension(head: bytes) -> str:
    """Identify a raster image by its magic bytes. SVG is refused: it can run scripts."""
    if head.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if head.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if head.startswith((b"GIF87a", b"GIF89a")):
        return "gif"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "webp"
    if head[4:8] == b"ftyp" and head[8:12] in (b"avif", b"avis"):
        return "avif"
    return ""


@csrf_exempt
@require_http_methods(["POST"])
@staff_required
def upload_image(request):
    file = request.FILES.get("file")
    if not file:
        return error("No file provided")
    if file.size > MAX_UPLOAD_BYTES:
        return error("Images must be 8 MB or smaller")
    extension = _image_extension(file.read(16))
    if not extension:
        return error("Upload a JPG, PNG, WebP, AVIF or GIF image")
    file.seek(0)

    stem = slugify(file.name.rsplit(".", 1)[0])[:60] or uuid.uuid4().hex[:12]
    fs = FileSystemStorage(location=settings.MEDIA_ROOT / "products", base_url=f"{settings.MEDIA_URL}products/")
    filename = fs.save(get_valid_filename(f"{stem}.{extension}"), file)
    return JsonResponse({"url": request.build_absolute_uri(fs.url(filename))}, status=201)


@require_http_methods(["GET"])
def shipping_rates(request):
    resp = JsonResponse(
        {
            "rates": {str(code): w["price"] for code, w in WILAYAS.items()},
            "wilayas": [
                {key: w[key] for key in ("code", "name", "name_ar", "price", "desk_price")}
                for w in sorted(WILAYAS.values(), key=lambda w: w["code"])
            ],
        }
    )
    resp["Cache-Control"] = "public, max-age=3600"
    return resp


def _daily_sales(days: int = 30) -> list:
    """Orders and merchandise value per day, excluding cancelled orders."""
    today = timezone.localdate()
    start = today - timedelta(days=days - 1)
    buckets = {start + timedelta(days=i): [0, 0.0] for i in range(days)}
    rows = Order.objects.exclude(status="cancelled").filter(created_at__date__gte=start)
    for created_at, total, fee in rows.values_list("created_at", "total", "shipping_fee"):
        bucket = buckets.get(timezone.localtime(created_at).date())
        if bucket:
            bucket[0] += 1
            bucket[1] += float(total - fee)
    return [{"date": d.isoformat(), "orders": n, "sales": v} for d, (n, v) in buckets.items()]


@require_http_methods(["GET"])
@staff_required
def dashboard_stats(request):
    by_status = {
        row["status"]: (row["count"], float(row["value"] or 0))
        for row in Order.objects.values("status").annotate(count=Count("id"), value=Sum("total"))
    }
    orders_by_status = [
        {"status": key, "count": by_status.get(key, (0, 0))[0], "value": by_status.get(key, (0, 0))[1]}
        for key, _ in Order.STATUS_CHOICES
    ]
    # Cash on delivery: money is collected only once an order is delivered.
    collected = by_status.get("completed", (0, 0))[1]
    in_progress = sum(by_status.get(s, (0, 0))[1] for s in ("pending", "processing", "shipped"))

    low_stock = Product.objects.select_related("category").filter(stock__lte=LOW_STOCK).order_by("stock")
    top = Product.objects.select_related("category").filter(sold__gt=0).order_by("-sold", "-id")[:5]

    def brief(p):
        return {
            "id": p.id,
            "name": p.name,
            "category_name": p.category.name,
            "image": p.image,
            "price": float(p.price),
            "sold": p.sold,
            "stock": p.stock,
        }

    return JsonResponse(
        {
            "collected": collected,
            "in_progress": in_progress,
            "total_orders": Order.objects.count(),
            "total_units_sold": Product.objects.aggregate(s=Sum("sold"))["s"] or 0,
            "total_products": Product.objects.count(),
            "total_categories": Category.objects.count(),
            "low_stock": [brief(p) for p in low_stock],
            "low_stock_threshold": LOW_STOCK,
            "top_products": [brief(p) for p in top],
            "orders_by_status": orders_by_status,
            "daily": _daily_sales(),
        }
    )
