# ZIRI — *Born under the Algerian moon*

Official e-commerce storefront and atelier admin dashboard for **Ziri** ([@ziri.collection.dz](https://www.instagram.com/ziri.collection.dz/?hl=en)).  
Built with **Next.js 16 (App Router + Tailwind CSS)** on the frontend and **Django 6 (Function-Based Views)** on the backend, with pricing in **Algerian Dinars (`DA` / `DZD`)**.

---

## Features

- **Storefront (`/`, `/products`, `/product/[slug]`)**
  - Animated, draggable category carousel with live category photos.
  - Featured pieces section linking directly to product detail pages.
  - Product detail gallery with **hover-to-zoom** inspection and multi-photo thumbnails.
  - Dynamic category specifications (e.g., `Waist` & `Fit` for Jeans, `EU Size` & `Colorway` for Baskets, `Size` & `Fabric` for Kaftans).
  - Persistent `localStorage` shopping cart (`/cart`) and Algerian Cash-on-Delivery checkout (`/checkout` with Wilaya, City, Address).
  - Custom `404` Not Found page.

- **Sidebar Admin Dashboard (`/admin`)**
  - Protected by Django session authentication (`admin` / `ziri2026` by default).
  - **Overview**: Revenue (`DA`), Total Orders, Units Sold, Low Stock Alerts, Orders by Status bars, Category Breakdown, and Top Selling Pieces.
  - **Products**: Full CRUD with multi-image support (paste image URLs or upload files directly) and dynamic category specification selection.
  - **Categories & Specs**: Full CRUD with category photo upload/link and custom specification schemas per category.
  - **Orders**: View customer details, ordered items/specs, and update order status (`pending`, `processing`, `shipped`, `completed`, `cancelled`).

---

## Project Structure

```text
ziri-website/
├── app/                  # Next.js App Router pages (/, /products, /product/[slug], /cart, /checkout, /admin, /not-found)
├── lib/
│   ├── api.ts            # Typed API client using NEXT_PUBLIC_API_URL & formatDZD()
│   └── cart.ts           # localStorage cart helpers
├── public/               # Static assets (/logo.png, icons)
├── backend/
│   ├── ziri_backend/     # Django project settings & URLs
│   ├── store/            # Models, function-based views, and API URLs
│   └── media/            # Uploaded product & category images
└── .env.example          # Environment variable template
```

---

## Local Setup

### 1. Backend (Django)

```bash
cd backend
python3 -m venv venv
./venv/bin/pip install django django-cors-headers
./venv/bin/python manage.py migrate
./venv/bin/python manage.py runserver
```

The Django API runs at `http://127.0.0.1:8000/api/`.

### 2. Frontend (Next.js)

```bash
cp .env.example .env.local
npm install
npm run dev
```

Visit:
- **Storefront**: `http://localhost:3000`
- **Admin Dashboard**: `http://localhost:3000/admin` (Default login: `admin` / `ziri2026`)

---

## API Endpoints (`/api/`)

| Endpoint | Methods | Description |
| --- | --- | --- |
| `/api/auth/login/` | `POST` | Admin session login |
| `/api/auth/logout/` | `POST` | Admin session logout |
| `/api/auth/me/` | `GET` | Check current admin session |
| `/api/categories/` | `GET`, `POST` | List or create categories + spec schemas |
| `/api/categories/<id>/` | `GET`, `PUT`, `PATCH`, `DELETE` | Retrieve, update, or delete a category |
| `/api/products/` | `GET`, `POST` | List (`?category=`, `?search=`, `?featured=true`) or create products |
| `/api/products/<id_or_slug>/` | `GET`, `PUT`, `PATCH`, `DELETE` | Retrieve, update, or delete a product |
| `/api/orders/` | `GET`, `POST` | List orders or submit a new checkout order |
| `/api/orders/<id>/` | `GET`, `PUT`, `PATCH`, `DELETE` | Retrieve, update status, or delete an order |
| `/api/upload/` | `POST` | Upload product/category image file (`multipart/form-data`) |
| `/api/dashboard/stats/` | `GET` | Detailed admin dashboard metrics |

---

## Production Deployment (Separate Frontend & Backend)

1. **Frontend (Vercel / Netlify / Node)**:
   Set `NEXT_PUBLIC_API_URL` in your hosting environment to your deployed Django API URL:
   ```env
   NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api
   ```
2. **Backend (Railway / Render / VPS)**:
   Update `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS` in `backend/ziri_backend/settings.py` to include your frontend domain (e.g. `https://ziri.dz`).
