from django.urls import path
from . import views

urlpatterns = [
    path("auth/login/", views.auth_login, name="auth_login"),
    path("auth/me/", views.auth_me, name="auth_me"),
    path("categories/", views.category_list_create, name="category_list_create"),
    path("categories/<int:pk>/", views.category_detail, name="category_detail"),
    path("products/", views.product_list_create, name="product_list_create"),
    path("products/<str:pk_or_slug>/", views.product_detail, name="product_detail"),
    path("orders/", views.order_list_create, name="order_list_create"),
    path("orders/track/", views.order_track, name="order_track"),
    path("orders/<int:pk>/", views.order_detail, name="order_detail"),
    path("shipping-rates/", views.shipping_rates, name="shipping_rates"),
    path("upload/", views.upload_image, name="upload_image"),
    path("dashboard/stats/", views.dashboard_stats, name="dashboard_stats"),
]

