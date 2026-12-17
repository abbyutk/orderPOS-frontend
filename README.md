# imagineFoodPOS

Two Next.js **Pages Router** apps for restaurant QR ordering:

| App | Path | Port | Role |
|---|---|---|---|
| Admin | [`admin/`](admin/) | 3001 | Desktop kitchen / partner portal |
| Mobile | [`mobile/`](mobile/) | 3000 | Guest dine-in (no login to order) |

Brand: **imagineFoodPOS**. UI follows the Restaurant POS Figma layout (cream + burgundy).

## Prerequisites

- POS API on the host at `http://localhost:8080`
- From Docker/dev containers use `POS_API_URL=http://172.18.0.1:8080` (bridge gateway)

## Run

```bash
# Admin
cd admin && npm install && npm run dev

# Mobile (separate terminal)
cd mobile && npm install && npm run dev
```

### Env

**admin/.env.local**

```
POS_API_URL=http://172.18.0.1:8080
NEXT_PUBLIC_APP_NAME=imagineFoodPOS
IMAGE_HOST_URL=http://172.18.0.1:8080
```

**mobile/.env.local**

```
POS_API_URL=http://172.18.0.1:8080
POS_READ_TOKEN=<jwt from /auth/login>
NEXT_PUBLIC_APP_NAME=imagineFoodPOS
IMAGE_HOST_URL=http://172.18.0.1:8080
```

`IMAGE_HOST_URL` is the base for relative dish `image_url` values from the API (mapped to `NEXT_PUBLIC_IMAGE_HOST_URL` in each app’s `next.config.mjs`). Absolute `http(s)` URLs are used as-is. CSP also allows that host for img/script/style/connect; check DevTools console for `[CSP violation]` entries.

`POS_READ_TOKEN` lets the mobile catalog proxy (`/api/pos/*`) call guest GETs (`/restro/list`, dishes, categories) because the backend currently requires auth for those routes.

On the host machine, set `POS_API_URL=http://localhost:8080`.

## API wiring

- Axios client with request/response interceptors in each app (`src/lib/api/client.ts`)
- Admin: Next rewrite `/api/pos/:path*` → POS API; JWT in `localStorage`
- Mobile: API route proxy injects `POS_READ_TOKEN` for public catalog GETs
- Guest session APIs: `/outlet/session/start|menu|order/add|session|session/pay`
- Admin live board: `/restro/sessions`, `/restro/orders/active`, order status + session close
- Table QR value is the backend `qr_token` string

## Guest flow

Scan table QR (`qr_token`) → `/outlet/menu` → **Start ordering** (`/outlet/session/start`) → local cart → review → `/outlet/order/add` → more rounds or `/outlet/session/pay`. No customer login.

Set `NEXT_PUBLIC_DEMO_QR_TOKEN` in `mobile/.env.local` for a camera-free demo button.
