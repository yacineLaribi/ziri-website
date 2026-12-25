# Ziri · *Born under the Algerian moon*

Online store and back office for [Ziri](https://www.instagram.com/ziri.collection.dz/), an Algerian clothing label. Customers pay cash on delivery, in Algerian dinars, in any of the 69 wilayas.

| Part | Stack | Lives in |
| --- | --- | --- |
| Storefront and atelier (admin) | Next.js 16, React 19, Tailwind CSS 4 | `app/`, `components/`, `lib/` |
| JSON API | Django 6.1, SQLite | `backend/` |

## Quick start

You need Node 20.9 or newer and Python 3.12 or newer. Run the API and the web app in two terminals.

```bash
# 1. API on http://127.0.0.1:8000
cd backend
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
./venv/bin/python manage.py migrate
./venv/bin/python manage.py createsuperuser   # your atelier login
./venv/bin/python manage.py runserver
```

```bash
# 2. Web on http://localhost:3000
cp .env.example .env.local
npm install            # or: pnpm install
npm run dev
```

The store is at `/` and the atelier at `/admin`. There is no default password.

| Command | What it does |
| --- | --- |
| `npm run dev` | Web app with hot reload |
| `npm run build && npm start` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run test:api` | API tests (needs `backend/venv`) |

Both `package-lock.json` and `pnpm-lock.yaml` are committed. If you change dependencies, update both.

## What's in it

**Store:** home, collection (filter, sort, search), product page (colour swatches, sizes, delivery price by wilaya), home delivery or office pickup, bag, one-page checkout, order confirmation, order tracking, delivery price table.

**Atelier:** overview (cash collected, sales over 30 days, orders waiting, low stock), orders (status flow, call and WhatsApp, packing slip, CSV export), products (photo upload and ordering, a photo per colour, live preview), categories and their options, brand kit.

## Project layout

```text
app/
  (store)/          Storefront pages, sharing one header and footer
  checkout/         Checkout, with a deliberately bare layout
  admin/            Atelier pages, one folder per section
components/
  brand/            Logo, mark and loader
  store/            Storefront pieces
  admin/            Atelier pieces
  ui/               Buttons, fields, drawers, dialogs
  motion.tsx        Scroll reveals, scroll progress, rolling numbers
lib/                API client and types, bag, formatting, shared state
public/brand/       Downloadable marks, stitch bands, image placeholder
backend/store/
  models.py         Category, Product, Order, OrderItem
  services.py       Order and stock rules (start here)
  views.py          HTTP in and out, validation of catalogue edits
  auth.py           Admin tokens and rate limiting
  tests.py
backend/data/       Delivery price per wilaya (CSV)
```

## Visual identity

Colours, type and the stitch motif are defined as tokens in `app/globals.css`, and shown with usage rules at `/admin/brand`. Gold is for dark grounds only; on light grounds use deep gold. Change a token there instead of hard-coding a hex value.

Animations are plain CSS driven by the helpers in `components/motion.tsx`. They switch off for visitors who ask their device for reduced motion, and content stays visible without JavaScript.

## API

All paths start with `/api`. "Staff" endpoints need `Authorization: Bearer <token>` from the login call. Errors are `{"error": "a sentence that can be shown to the user"}`.

| Method and path | Who | Purpose |
| --- | --- | --- |
| `POST /auth/login/` | Anyone | `{username, password}` returns a token valid for 7 days |
| `GET /auth/me/` | Anyone | Is this token still good? |
| `GET /categories/`, `GET /categories/<id>/` | Anyone | Read categories |
| `POST`, `PUT`, `PATCH`, `DELETE /categories/…` | Staff | Edit categories. One with products cannot be deleted |
| `GET /products/?category=&search=&featured=true` | Anyone | List products |
| `GET /products/<id or slug>/` | Anyone | One product |
| `POST`, `PUT`, `PATCH`, `DELETE /products/…` | Staff | Edit products |
| `POST /orders/` | Anyone | Place an order |
| `POST /orders/track/` | Anyone | `{order_number, phone}`, returns status without contact details |
| `GET /orders/`, `GET`, `PATCH`, `DELETE /orders/<id>/` | Staff | Manage orders |
| `GET /shipping-rates/` | Anyone | Home and office pickup price per wilaya |
| `POST /upload/` | Staff | Multipart `file`: JPG, PNG, WebP, AVIF or GIF up to 8 MB |
| `GET /dashboard/stats/` | Staff | Numbers for the overview |

### Order rules

These are enforced by the server, whatever the browser sends:

- Names, prices and delivery fees come from the database.
- Every option the product offers (size, colour) must be chosen.
- Stock is taken in one conditional update, so two buyers cannot get the last piece.
- Cancelling returns stock; reopening takes it again. Deleting an undispatched order returns it.
- Phone numbers must be Algerian and are stored as `0XXXXXXXXX`.
- An address is required for home delivery only. Office pickup is refused where there is no pickup price.

To change a delivery price, edit `backend/data/wilayas-delivery-prices.csv` and restart the API. `delivery_price` is home delivery and `desk_price` is office pickup (leave it empty where there is no office). `desk_carriers` names the couriers offering that pickup price; staff see it on the order.

## Configuration

Web app (`.env.local`):

| Variable | Default | Meaning |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000/api` | Where the API is |
| `NEXT_PUBLIC_SITE_URL` | `https://ziri-dz.com` | Public address, used for link previews |

API (real environment variables; `backend/.env.example` lists them, but Django does not load that file itself):

| Variable | Default | Meaning |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | generated into `backend/.secret_key` | Signs admin tokens. Never commit it |
| `DJANGO_DEBUG` | `true` | **Set `false` in production** |
| `DJANGO_ALLOWED_HOSTS` | any | Comma-separated API host names |
| `DJANGO_FRONTEND_ORIGINS` | localhost, the Vercel app, `ziri-dz.com` | Extra origins allowed to call the API |
| `DJANGO_TRUSTED_PROXIES` | `0` | Set `1` behind Railway, Render or nginx |
| `DJANGO_DB_PATH` | `backend/db.sqlite3` | Database file |

## Deploying

Deploy the API and the web app together: an older web app cannot sign in to this API.

1. Back up the production database and the `media/` folder.
2. API: set the variables above, `pip install -r requirements.txt`, `python manage.py migrate`, and run it with a WSGI server (`ziri_backend.wsgi`), not `runserver`.
3. Serve `/media/` from your web server or object storage. With `DJANGO_DEBUG=false`, Django stops serving it.
4. Web: set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL`, then build.
5. Sign in at `/admin` and place one test order.

## Known limits

- SQLite and the in-memory rate limiter suit one API process. Move to PostgreSQL and a shared cache before running several.
- The atelier loads every order at once. Add pagination when the list reaches the thousands.
- Commune names come from [geoalgeria](https://www.npmjs.com/package/geoalgeria) via jsDelivr. If it is unreachable, checkout asks the customer to type the name.
- The store is in English. French and Arabic are not yet translated.
