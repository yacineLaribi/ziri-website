"""Business rules for orders and stock. Views stay thin and call into here."""

import re
from decimal import Decimal

from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import F

from .models import Order, OrderItem, Product
from .shipping import WILAYAS

MAX_LINE_QUANTITY = 20
MAX_LINES = 50

# Stock of these orders is still in the workshop, so deleting one returns it.
UNDISPATCHED = {"pending", "processing"}


class OrderError(Exception):
    """A problem the customer or admin can act on; the message is shown to them."""

    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.status = status


def normalize_phone(raw) -> str:
    """
    Normalise an Algerian number to the national 0XXXXXXXXX form.

    Accepts spaces, dots, dashes and the +213 / 00213 prefixes. Mobiles start
    with 05, 06 or 07 (10 digits); landlines with 02, 03 or 04 (9 digits).
    Returns "" when the number is not valid.
    """
    digits = re.sub(r"[\s().\-]", "", str(raw or ""))
    digits = re.sub(r"^(\+213|00213)0?", "0", digits)
    if re.fullmatch(r"0[567]\d{8}|0[234]\d{7}", digits):
        return digits
    return ""


def _text(data, key, limit=200) -> str:
    return str(data.get(key) or "").strip()[:limit]


def _clean_customer(data) -> dict:
    name = _text(data, "customer_name")
    phone = normalize_phone(data.get("phone"))
    email = _text(data, "email", 254)
    address = _text(data, "address", 500)
    city = _text(data, "city", 120)
    delivery_type = _text(data, "delivery_type") or "home"

    if len(name) < 2:
        raise OrderError("Enter your full name")
    if not phone:
        raise OrderError("Enter a valid Algerian phone number, for example 0555 12 34 56")
    if email:
        try:
            validate_email(email)
        except ValidationError:
            raise OrderError("Enter a valid email address, or leave it empty")
    if delivery_type not in dict(Order.DELIVERY_CHOICES):
        raise OrderError("Choose home delivery or office pickup")
    if delivery_type == "home" and not address:
        raise OrderError("Enter your delivery address")
    if not city:
        raise OrderError("Choose your commune")

    try:
        wilaya_code = int(data.get("wilaya_code"))
    except (TypeError, ValueError):
        raise OrderError("Choose your wilaya")
    wilaya = WILAYAS.get(wilaya_code)
    if wilaya is None:
        raise OrderError("We do not have a delivery price for this wilaya")
    pickup = delivery_type == "desk"
    if pickup and wilaya["desk_price"] is None:
        raise OrderError("There is no pickup office in this wilaya. Choose home delivery.")

    return {
        "customer_name": name,
        "phone": phone,
        "email": email,
        "address": "" if pickup else address,
        "city": city,
        "wilaya": wilaya["name"],
        "note": _text(data, "note", 500),
        "delivery_type": delivery_type,
        "carrier": wilaya["desk_carriers"] if pickup else "",
        "shipping_fee": Decimal(wilaya["desk_price"] if pickup else wilaya["price"]),
    }


def _clean_specs(product: Product, selected) -> dict:
    """Keep only options the product actually offers, and require every one of them."""
    selected = selected if isinstance(selected, dict) else {}
    cleaned = {}
    for name, options in (product.specifications or {}).items():
        if not options:
            continue
        value = selected.get(name)
        if value not in options:
            raise OrderError(f"Choose a {name.lower()} for {product.name}")
        cleaned[name] = value
    return cleaned


def _take_stock(product: Product, quantity: int) -> None:
    """Deduct stock in a single conditional UPDATE so two buyers cannot oversell."""
    updated = Product.objects.filter(pk=product.pk, stock__gte=quantity).update(
        stock=F("stock") - quantity, sold=F("sold") + quantity
    )
    if not updated:
        product.refresh_from_db(fields=["stock"])
        if product.stock == 0:
            raise OrderError(f"{product.name} is sold out", status=409)
        raise OrderError(f"Only {product.stock} left of {product.name}", status=409)


def _return_stock(order: Order) -> None:
    for item in order.items.all():
        if not item.product_id:
            continue
        product = Product.objects.filter(pk=item.product_id).first()
        if product:
            product.stock += item.quantity
            product.sold = max(0, product.sold - item.quantity)
            product.save(update_fields=["stock", "sold"])


@transaction.atomic
def place_order(data: dict) -> Order:
    """Create an order. Names, prices and the delivery fee always come from the server."""
    lines = data.get("items")
    if not isinstance(lines, list) or not lines:
        raise OrderError("Your bag is empty")
    if len(lines) > MAX_LINES:
        raise OrderError("This order has too many lines")

    order = Order.objects.create(status="pending", **_clean_customer(data))
    subtotal = Decimal("0")

    for line in lines:
        try:
            product_id = int(line["product_id"])
            quantity = int(line.get("quantity", 1))
        except (KeyError, TypeError, ValueError, AttributeError):
            raise OrderError("One of the items in your bag is invalid")
        if not 1 <= quantity <= MAX_LINE_QUANTITY:
            raise OrderError(f"Quantity must be between 1 and {MAX_LINE_QUANTITY}")

        product = Product.objects.filter(pk=product_id).first()
        if product is None:
            raise OrderError("An item in your bag is no longer available", status=409)

        specs = _clean_specs(product, line.get("selected_specs"))
        _take_stock(product, quantity)
        OrderItem.objects.create(
            order=order,
            product=product,
            product_name=product.name,
            quantity=quantity,
            price=product.price,
            selected_specs=specs,
        )
        subtotal += product.price * quantity

    order.total = subtotal + order.shipping_fee
    order.save(update_fields=["total"])
    return order


@transaction.atomic
def change_status(order: Order, status: str) -> Order:
    """Move an order to a new status, returning or re-reserving stock on cancellation."""
    valid = {key for key, _ in Order.STATUS_CHOICES}
    if status not in valid:
        raise OrderError("Unknown order status")
    if status == order.status:
        return order

    # Claim the change first: if someone else moved the order meanwhile, stock is not moved twice.
    if not Order.objects.filter(pk=order.pk, status=order.status).update(status=status):
        raise OrderError("Someone else just updated this order. Refresh and try again.", status=409)

    if status == "cancelled":
        _return_stock(order)
    elif order.status == "cancelled":
        for item in order.items.all():
            product = Product.objects.filter(pk=item.product_id).first() if item.product_id else None
            if product:
                _take_stock(product, item.quantity)

    order.status = status
    return order


@transaction.atomic
def delete_order(order: Order) -> None:
    if order.status in UNDISPATCHED:
        _return_stock(order)
    order.delete()
