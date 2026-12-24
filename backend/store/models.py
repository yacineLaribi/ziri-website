from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=120, unique=True)
    slug = models.SlugField(max_length=140, unique=True, blank=True)
    description = models.TextField(blank=True)
    image = models.CharField(max_length=500, blank=True)
    # Example: [{"name": "Size", "options": ["S", "M", "L", "XL"]}]
    specifications_schema = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.CASCADE, related_name="products")
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    original_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stock = models.PositiveIntegerField(default=0)
    sold = models.PositiveIntegerField(default=0)
    badge = models.CharField(max_length=30, blank=True)
    image = models.CharField(max_length=500, blank=True)
    images = models.JSONField(default=list, blank=True)
    spec_images = models.JSONField(default=dict, blank=True)
    # Example: {"Size": ["30", "32", "34"], "Fit": ["Relaxed"]}
    specifications = models.JSONField(default=dict, blank=True)
    is_featured = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        if not self.slug:
            base_slug = slugify(self.name)
            slug = base_slug
            counter = 1
            while Product.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base_slug}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Order(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("shipped", "Shipped"),
        ("completed", "Delivered"),
        ("cancelled", "Cancelled"),
    ]
    DELIVERY_CHOICES = [
        ("home", "Home delivery"),
        ("desk", "Office pickup"),
    ]

    order_number = models.CharField(max_length=30, unique=True, blank=True)
    customer_name = models.CharField(max_length=200)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=40)
    address = models.TextField(blank=True)
    city = models.CharField(max_length=120)
    wilaya = models.CharField(max_length=120, blank=True)
    note = models.TextField(blank=True)
    delivery_type = models.CharField(max_length=10, choices=DELIVERY_CHOICES, default="home")
    # For office pickup: the couriers whose office price the customer was charged.
    carrier = models.CharField(max_length=120, blank=True)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if not self.order_number:
            self.order_number = f"#ZIRI-{self.pk:05d}"
            Order.objects.filter(pk=self.pk).update(order_number=self.order_number)

    def __str__(self):
        return self.order_number or f"Order {self.pk}"


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    product = models.ForeignKey(Product, on_delete=models.SET_NULL, null=True, blank=True)
    product_name = models.CharField(max_length=200)
    quantity = models.PositiveIntegerField(default=1)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    selected_specs = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"{self.quantity}x {self.product_name}"
