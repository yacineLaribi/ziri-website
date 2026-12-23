"""Delivery prices per wilaya, loaded once from data/wilayas-delivery-prices.csv."""

import csv
from pathlib import Path

CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "wilayas-delivery-prices.csv"


def _load() -> dict[int, dict]:
    wilayas: dict[int, dict] = {}
    with CSV_PATH.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            code = row.get("code", "").strip()
            price = row.get("delivery_price", "").strip()
            if code and price:
                wilayas[int(code)] = {
                    "code": int(code),
                    "name": row.get("name", "").strip(),
                    "name_ar": row.get("name_ar", "").strip(),
                    "price": int(price),
                }
    return wilayas


WILAYAS: dict[int, dict] = _load()
SHIPPING_RATES: dict[int, int] = {code: w["price"] for code, w in WILAYAS.items()}
