import json
import tempfile
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from .models import Category, Order, Product
from .services import OrderError, change_status, normalize_phone
from .shipping import SHIPPING_RATES, WILAYAS


class ApiTestCase(TestCase):
    def setUp(self):
        cache.clear()  # rate limits live in the cache
        self.staff = get_user_model().objects.create_user("boss", password="s3cret-pass!", is_staff=True)
        self.category = Category.objects.create(
            name="Trousers", specifications_schema=[{"name": "Size", "options": ["M", "L"]}]
        )
        self.product = Product.objects.create(
            category=self.category, name="Ziri Trouser", price=3500, stock=5, specifications={"Size": ["M", "L"]}
        )

    def send(self, method, path, data=None, token=None):
        headers = {"HTTP_AUTHORIZATION": f"Bearer {token}"} if token else {}
        body = json.dumps(data) if data is not None else ""
        return getattr(self.client, method)(f"/api{path}", body, content_type="application/json", **headers)

    def token(self):
        res = self.send("post", "/auth/login/", {"username": "boss", "password": "s3cret-pass!"})
        return res.json()["token"]

    def order_payload(self, **overrides):
        payload = {
            "customer_name": "Amina K",
            "phone": "0555 12 34 56",
            "address": "12 rue Didouche Mourad",
            "city": "Alger Centre",
            "wilaya_code": 16,
            "items": [{"product_id": self.product.pk, "quantity": 2, "selected_specs": {"Size": "M"}}],
        }
        payload.update(overrides)
        return payload

    def place(self, **overrides):
        return self.send("post", "/orders/", self.order_payload(**overrides))


class AccessControlTests(ApiTestCase):
    def test_anonymous_visitors_cannot_read_customer_data(self):
        order = self.place().json()["order"]
        for path in ("/orders/", f"/orders/{order['id']}/", "/dashboard/stats/"):
            self.assertEqual(self.send("get", path).status_code, 401, path)

    def test_anonymous_visitors_cannot_change_the_store(self):
        pk, cat = self.product.pk, self.category.pk
        attempts = [
            ("post", "/products/", {"name": "x", "category_id": cat, "price": 1}),
            ("put", f"/products/{pk}/", {"price": 1}),
            ("delete", f"/products/{pk}/", None),
            ("post", "/categories/", {"name": "x"}),
            ("delete", f"/categories/{cat}/", None),
            ("delete", "/orders/1/", None),
            ("post", "/upload/", None),
        ]
        for method, path, data in attempts:
            self.assertEqual(self.send(method, path, data).status_code, 401, f"{method} {path}")
        self.product.refresh_from_db()
        self.assertEqual(self.product.price, 3500)

    def test_token_grants_access_until_the_password_changes(self):
        token = self.token()
        self.assertEqual(self.send("get", "/orders/", token=token).status_code, 200)
        self.staff.set_password("another-pass!")
        self.staff.save()
        self.assertEqual(self.send("get", "/orders/", token=token).status_code, 401)

    def test_forged_token_is_rejected(self):
        self.assertEqual(self.send("get", "/orders/", token="not-a-token").status_code, 401)

    def test_login_is_rate_limited(self):
        for _ in range(10):
            self.send("post", "/auth/login/", {"username": "boss", "password": "wrong"})
        res = self.send("post", "/auth/login/", {"username": "boss", "password": "s3cret-pass!"})
        self.assertEqual(res.status_code, 429)

    def test_rate_limit_is_per_customer_behind_a_proxy(self):
        def attempt(forwarded):
            return self.client.post(
                "/api/auth/login/", "{}", content_type="application/json", HTTP_X_FORWARDED_FOR=forwarded
            ).status_code

        with override_settings(TRUSTED_PROXIES=1):
            for i in range(10):
                attempt(f"9.9.9.{i}, 41.0.0.1")  # forged entries do not dodge the limit
            self.assertEqual(attempt("41.0.0.1"), 429)
            self.assertEqual(attempt("41.0.0.2"), 401)


class OrderTests(ApiTestCase):
    def test_prices_come_from_the_server(self):
        line = {"product_id": self.product.pk, "quantity": 2, "selected_specs": {"Size": "M"}, "price": 1}
        res = self.place(items=[line])
        self.assertEqual(res.status_code, 201)
        order = res.json()["order"]
        self.assertEqual(order["total"], 7000 + SHIPPING_RATES[16])
        self.assertEqual(order["phone"], "0555123456")
        self.product.refresh_from_db()
        self.assertEqual((self.product.stock, self.product.sold), (3, 2))

    def test_invalid_lines_are_rejected_without_side_effects(self):
        pk = self.product.pk
        cases = [
            [{"product_id": pk, "quantity": -3, "selected_specs": {"Size": "M"}}],
            [{"product_id": pk, "quantity": 6, "selected_specs": {"Size": "M"}}],
            [{"product_id": pk, "quantity": 1, "selected_specs": {"Size": "XXL"}}],
            [{"product_id": pk, "quantity": 1}],
            [{"product_name": "Free item", "price": 0, "quantity": 1}],
        ]
        for items in cases:
            res = self.place(items=items)
            self.assertIn(res.status_code, (400, 409), items)
        self.assertEqual(Order.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

    def test_office_pickup_uses_its_own_price_and_needs_no_address(self):
        res = self.place(delivery_type="desk", address="", shipping_fee=1)
        self.assertEqual(res.status_code, 201)
        order = res.json()["order"]
        self.assertEqual((order["delivery_type"], order["shipping_fee"], order["total"]), ("desk", 450, 7450))
        self.assertEqual(order["carrier"], WILAYAS[16]["desk_carriers"])

    def test_home_delivery_is_the_default_and_needs_an_address(self):
        order = self.place().json()["order"]
        self.assertEqual((order["delivery_type"], order["shipping_fee"], order["carrier"]), ("home", 700, ""))
        self.assertEqual(self.place(address="").status_code, 400)

    def test_every_wilaya_offers_home_delivery_and_office_pickup(self):
        self.assertEqual(sorted(WILAYAS), list(range(1, 70)))
        for code, wilaya in WILAYAS.items():
            self.assertTrue(wilaya["price"] and wilaya["desk_price"], code)

    def test_unavailable_delivery_types_are_rejected(self):
        with patch.dict(WILAYAS[54], desk_price=None):
            self.assertEqual(self.place(delivery_type="desk", wilaya_code=54).status_code, 400)
        self.assertEqual(self.place(delivery_type="drone").status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

    def test_phone_numbers(self):
        self.assertEqual(normalize_phone("+213 555 12 34 56"), "0555123456")
        self.assertEqual(normalize_phone("00213-661-23-45-67"), "0661234567")
        self.assertEqual(normalize_phone("021 23 45 67"), "021234567")
        for bad in ("", "12345", "0855123456", "05551234567"):
            self.assertEqual(normalize_phone(bad), "", bad)

    def test_cancelling_returns_stock_once_and_reopening_takes_it_again(self):
        order = self.place().json()["order"]
        token = self.token()

        def set_status(value):
            res = self.send("patch", f"/orders/{order['id']}/", {"status": value}, token)
            self.product.refresh_from_db()
            return res.status_code, self.product.stock

        self.assertEqual(set_status("cancelled"), (200, 5))
        self.assertEqual(set_status("cancelled"), (200, 5))
        self.assertEqual(set_status("processing"), (200, 3))
        self.assertEqual(set_status("lost"), (400, 3))

    def test_a_stale_cancel_does_not_return_stock_twice(self):
        number = self.place().json()["order"]["id"]
        first, second = Order.objects.get(pk=number), Order.objects.get(pk=number)
        change_status(first, "cancelled")
        with self.assertRaises(OrderError):
            change_status(second, "cancelled")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 5)

    def test_tracking_needs_the_matching_phone_and_hides_contact_details(self):
        number = self.place().json()["order"]["order_number"]
        wrong = self.send("post", "/orders/track/", {"order_number": number, "phone": "0666000000"})
        self.assertEqual(wrong.status_code, 404)
        res = self.send("post", "/orders/track/", {"order_number": number, "phone": "+213555123456"})
        self.assertEqual(res.status_code, 200)
        for private in ("phone", "email", "address", "customer_name"):
            self.assertNotIn(private, res.json()["order"])


class CatalogueTests(ApiTestCase):
    def test_category_with_products_cannot_be_deleted(self):
        res = self.send("delete", f"/categories/{self.category.pk}/", token=self.token())
        self.assertEqual(res.status_code, 409)
        self.assertTrue(Product.objects.filter(pk=self.product.pk).exists())

    def test_compare_at_price_must_exceed_price(self):
        res = self.send("put", f"/products/{self.product.pk}/", {"original_price": 3000}, self.token())
        self.assertEqual(res.status_code, 400)

    def test_upload_accepts_images_only(self):
        token = self.token()
        with tempfile.TemporaryDirectory() as media, override_settings(MEDIA_ROOT=__import__("pathlib").Path(media)):
            for name, content, expected in [
                ("evil.svg", b"<svg onload=alert(1)>", 400),
                ("fake.png", b"<script></script>", 400),
                ("real.png", b"\x89PNG\r\n\x1a\n" + b"0" * 32, 201),
            ]:
                res = self.client.post(
                    "/api/upload/",
                    {"file": SimpleUploadedFile(name, content)},
                    HTTP_AUTHORIZATION=f"Bearer {token}",
                )
                self.assertEqual(res.status_code, expected, name)
