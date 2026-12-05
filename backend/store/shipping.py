import csv
from pathlib import Path

CSV_PATH = Path(__file__).resolve().parent.parent / "data" / "wilayas-delivery-prices.csv"


def _load_shipping_rates() -> dict[int, int]:
    rates: dict[int, int] = {}
    with CSV_PATH.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            code = row.get("code", "").strip()
            price = row.get("delivery_price", "").strip()
            if code and price:
                rates[int(code)] = int(price)
    return rates


SHIPPING_RATES: dict[int, int] = _load_shipping_rates()

