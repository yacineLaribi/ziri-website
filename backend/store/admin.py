from django.contrib import admin

from .models import Category, Order, OrderItem, Product


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "created_at")
    search_fields = ("name",)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "price", "stock", "sold", "is_featured")
    list_filter = ("category", "is_featured")
    search_fields = ("name", "slug")


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    """Read and fix customer details. Change status in the Ziri dashboard, which also moves stock."""

    list_display = ("order_number", "customer_name", "phone", "wilaya", "delivery_type", "total", "status", "created_at")
    list_filter = ("status", "delivery_type", "wilaya")
    search_fields = ("order_number", "customer_name", "phone")
    readonly_fields = ("status",)
    inlines = [OrderItemInline]
