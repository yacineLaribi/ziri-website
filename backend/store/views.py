import json
from decimal import Decimal
from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.core.files.storage import FileSystemStorage
from django.db.models import Count, Q, Sum
from django.http import JsonResponse
from django.utils.text import slugify
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods

from .models import Category, Order, OrderItem, Product
from .shipping import SHIPPING_RATES


def _json_body(request):
    try:
        return json.loads(request.body.decode("utf-8") or "{}")
    except json.JSONDecodeError:
        return {}


def _serialize_category(cat):
    return {
        "id": cat.id,
        "name": cat.name,
        "slug": cat.slug,
        "description": cat.description,
        "image": cat.image,
        "specifications_schema": cat.specifications_schema or [],
        "product_count": cat.products.count(),
        "created_at": cat.created_at.isoformat(),
    }


def _serialize_product(prod):
    return {
        "id": prod.id,
        "category_id": prod.category_id,
        "category_name": prod.category.name if prod.category else "",
        "category_slug": prod.category.slug if prod.category else "",
        "category_specs_schema": prod.category.specifications_schema if prod.category else [],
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
        "shipping_fee": float(order.shipping_fee),
        "total": float(order.total),
        "status": order.status,
        "created_at": order.created_at.strftime("%b %d, %Y"),
        "items": [
            {
                "id": item.id,
                "product_id": item.product_id,
                "product_name": item.product_name,
                "quantity": item.quantity,
                "price": float(item.price),
                "selected_specs": item.selected_specs or {},
            }
            for item in order.items.all()
        ],
    }


@csrf_exempt
@require_http_methods(["POST"])
def auth_login(request):
    data = _json_body(request)
    username = data.get("username", "").strip()
    password = data.get("password", "")
    user = authenticate(request, username=username, password=password)
    if user is not None and user.is_staff:
        login(request, user)
        return JsonResponse(
            {
                "authenticated": True,
                "username": user.username,
                "email": user.email,
            }
        )
    return JsonResponse({"error": "Invalid admin credentials"}, status=401)


@csrf_exempt
@require_http_methods(["POST"])
def auth_logout(request):
    logout(request)
    return JsonResponse({"authenticated": False})


@require_http_methods(["GET"])
def auth_me(request):
    if request.user.is_authenticated and request.user.is_staff:
        return JsonResponse(
            {
                "authenticated": True,
                "username": request.user.username,
                "email": request.user.email,
            }
        )
    return JsonResponse({"authenticated": False})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def category_list_create(request):
    if request.method == "GET":
        categories = Category.objects.all()
        return JsonResponse({"categories": [_serialize_category(c) for c in categories]})

    data = _json_body(request)
    name = (data.get("name") or "").strip()
    if not name:
        return JsonResponse({"error": "Category name is required"}, status=400)

    slug = (data.get("slug") or "").strip() or slugify(name)
    if Category.objects.filter(Q(name__iexact=name) | Q(slug=slug)).exists():
        return JsonResponse({"error": "Category with this name or slug already exists"}, status=400)

    cat = Category.objects.create(
        name=name,
        slug=slug,
        description=data.get("description", ""),
        image=data.get("image", ""),
        specifications_schema=data.get("specifications_schema", []),
    )
    return JsonResponse({"category": _serialize_category(cat)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def category_detail(request, pk):
    try:
        cat = Category.objects.get(pk=pk)
    except Category.DoesNotExist:
        return JsonResponse({"error": "Category not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({"category": _serialize_category(cat)})

    if request.method == "DELETE":
        cat.delete()
        return JsonResponse({"deleted": True})

    data = _json_body(request)
    if "name" in data and data["name"].strip():
        cat.name = data["name"].strip()
    if "slug" in data and data["slug"].strip():
        cat.slug = slugify(data["slug"].strip())
    if "description" in data:
        cat.description = data["description"]
    if "image" in data:
        cat.image = data["image"]
    if "specifications_schema" in data:
        cat.specifications_schema = data["specifications_schema"]
    cat.save()
    return JsonResponse({"category": _serialize_category(cat)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def product_list_create(request):
    if request.method == "GET":
        qs = Product.objects.select_related("category").all()
        category_slug = request.GET.get("category")
        if category_slug and category_slug != "all":
            qs = qs.filter(category__slug=category_slug)
        search = request.GET.get("search")
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))
        featured = request.GET.get("featured")
        if featured == "true":
            qs = qs.filter(is_featured=True)
        return JsonResponse({"products": [_serialize_product(p) for p in qs]})

    data = _json_body(request)
    name = (data.get("name") or "").strip()
    category_id = data.get("category_id")
    if not name or not category_id:
        return JsonResponse({"error": "Product name and category_id are required"}, status=400)

    try:
        category = Category.objects.get(pk=category_id)
    except Category.DoesNotExist:
        return JsonResponse({"error": "Category not found"}, status=404)

    original_price = data.get("original_price")
    images_list = data.get("images") or []
    primary_image = data.get("image", "") or (images_list[0] if images_list else "")
    prod = Product.objects.create(
        category=category,
        name=name,
        description=data.get("description", ""),
        price=Decimal(str(data.get("price", 0))),
        original_price=Decimal(str(original_price)) if original_price not in (None, "") else None,
        stock=int(data.get("stock", 0)),
        badge=data.get("badge", ""),
        image=primary_image,
        images=images_list,
        spec_images=data.get("spec_images", {}),
        specifications=data.get("specifications", {}),
        is_featured=bool(data.get("is_featured", False)),
    )
    return JsonResponse({"product": _serialize_product(prod)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def product_detail(request, pk_or_slug):
    try:
        if str(pk_or_slug).isdigit():
            prod = Product.objects.select_related("category").get(pk=int(pk_or_slug))
        else:
            prod = Product.objects.select_related("category").get(slug=pk_or_slug)
    except Product.DoesNotExist:
        return JsonResponse({"error": "Product not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({"product": _serialize_product(prod)})

    if request.method == "DELETE":
        prod.delete()
        return JsonResponse({"deleted": True})

    data = _json_body(request)
    if "category_id" in data:
        try:
            prod.category = Category.objects.get(pk=data["category_id"])
        except Category.DoesNotExist:
            return JsonResponse({"error": "Category not found"}, status=404)
    if "name" in data and data["name"].strip():
        prod.name = data["name"].strip()
    if "description" in data:
        prod.description = data["description"]
    if "price" in data:
        prod.price = Decimal(str(data["price"]))
    if "original_price" in data:
        op = data["original_price"]
        prod.original_price = Decimal(str(op)) if op not in (None, "") else None
    if "stock" in data:
        prod.stock = int(data["stock"])
    if "badge" in data:
        prod.badge = data["badge"]
    if "image" in data:
        prod.image = data["image"]
    if "images" in data:
        prod.images = data["images"] or []
        if prod.images and not prod.image:
            prod.image = prod.images[0]
    if "spec_images" in data:
        prod.spec_images = data["spec_images"] or {}
    if "specifications" in data:
        prod.specifications = data["specifications"]
    if "is_featured" in data:
        prod.is_featured = bool(data["is_featured"])
    prod.save()
    return JsonResponse({"product": _serialize_product(prod)})


@csrf_exempt
@require_http_methods(["GET", "POST"])
def order_list_create(request):
    if request.method == "GET":
        orders = Order.objects.prefetch_related("items").all()
        return JsonResponse({"orders": [_serialize_order(o) for o in orders]})

    data = _json_body(request)
    items_data = data.get("items", [])
    if not items_data:
        return JsonResponse({"error": "Order must contain at least one item"}, status=400)

    try:
        wilaya_code = int(data.get("wilaya_code"))
    except (TypeError, ValueError):
        return JsonResponse({"error": "Invalid or missing wilaya_code"}, status=400)

    if wilaya_code not in SHIPPING_RATES:
        return JsonResponse({"error": f"Unknown wilaya_code: {wilaya_code}"}, status=400)

    shipping_fee = Decimal(SHIPPING_RATES[wilaya_code])

    order = Order.objects.create(
        customer_name=data.get("customer_name", "Guest"),
        email=data.get("email", ""),
        phone=data.get("phone", ""),
        address=data.get("address", ""),
        city=data.get("city", ""),
        wilaya=data.get("wilaya", ""),
        shipping_fee=shipping_fee,
        status="pending",
    )

    subtotal = Decimal("0.00")
    for item in items_data:
        qty = int(item.get("quantity", 1))
        price = Decimal(str(item.get("price", 0)))
        product = None
        if item.get("product_id"):
            product = Product.objects.filter(pk=item["product_id"]).first()
            if product:
                price = product.price
                product.stock = max(0, product.stock - qty)
                product.sold += qty
                product.save()
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=item.get("product_name") or (product.name if product else "Item"),
            quantity=qty,
            price=price,
            selected_specs=item.get("selected_specs", {}),
        )
        subtotal += price * qty

    order.total = subtotal + shipping_fee
    order.save()
    return JsonResponse({"order": _serialize_order(order)}, status=201)


@csrf_exempt
@require_http_methods(["GET", "PUT", "PATCH", "DELETE"])
def order_detail(request, pk):
    try:
        order = Order.objects.prefetch_related("items").get(pk=pk)
    except Order.DoesNotExist:
        return JsonResponse({"error": "Order not found"}, status=404)

    if request.method == "GET":
        return JsonResponse({"order": _serialize_order(order)})

    if request.method == "DELETE":
        order.delete()
        return JsonResponse({"deleted": True})

    data = _json_body(request)
    if "status" in data:
        order.status = data["status"]
    order.save()
    return JsonResponse({"order": _serialize_order(order)})


@csrf_exempt
@require_http_methods(["POST"])
def upload_image(request):
    file = request.FILES.get("file")
    if not file:
        return JsonResponse({"error": "No file provided"}, status=400)
    fs = FileSystemStorage(location=settings.MEDIA_ROOT / "products", base_url=f"{settings.MEDIA_URL}products/")
    filename = fs.save(file.name, file)
    url = request.build_absolute_uri(fs.url(filename))
    return JsonResponse({"url": url}, status=201)


@require_http_methods(["GET"])
def shipping_rates(request):
    resp = JsonResponse({"rates": {str(k): v for k, v in SHIPPING_RATES.items()}})
    resp["Cache-Control"] = "public, max-age=3600"
    return resp


@require_http_methods(["GET"])
def dashboard_stats(request):
    total_revenue = Order.objects.exclude(status="cancelled").aggregate(s=Sum("total"))["s"] or 0
    total_orders = Order.objects.count()
    total_products = Product.objects.count()
    total_categories = Category.objects.count()
    low_stock = Product.objects.filter(stock__lte=5).count()
    total_units_sold = Product.objects.aggregate(s=Sum("sold"))["s"] or 0

    status_counts = {
        row["status"]: row["count"]
        for row in Order.objects.values("status").annotate(count=Count("id"))
    }
    orders_by_status = [
        {"status": st, "count": status_counts.get(st, 0)}
        for st in ["pending", "processing", "shipped", "completed", "cancelled"]
    ]

    category_breakdown = []
    for cat in Category.objects.all():
        prods = cat.products.all()
        category_breakdown.append(
            {
                "name": cat.name,
                "product_count": prods.count(),
                "total_stock": sum(p.stock for p in prods),
                "total_sold": sum(p.sold for p in prods),
            }
        )

    top_products = [
        {
            "id": p.id,
            "name": p.name,
            "category_name": p.category.name if p.category else "",
            "price": float(p.price),
            "sold": p.sold,
            "stock": p.stock,
        }
        for p in Product.objects.select_related("category").order_by("-sold", "-id")[:5]
    ]

    recent_orders = [_serialize_order(o) for o in Order.objects.prefetch_related("items")[:5]]
    return JsonResponse(
        {
            "total_revenue": float(total_revenue),
            "total_orders": total_orders,
            "total_products": total_products,
            "total_categories": total_categories,
            "low_stock": low_stock,
            "total_units_sold": int(total_units_sold),
            "orders_by_status": orders_by_status,
            "category_breakdown": category_breakdown,
            "top_products": top_products,
            "recent_orders": recent_orders,
        }
    )
