# Gift Card Management System (Backend)

A multi-tenant NestJS REST API for managing restaurant gift cards. A single deployment serves multiple client tenants, each with isolated gift cards, templates, widgets, and settings. Handles purchases, redemptions, email delivery with PDF attachments, embeddable purchase widgets, and Stripe/Squarespace payment integrations.

**Live API**: <https://gift-cards-dev-server.nomadsoft.us/api>

**Frontend Repository**: `/var/www/gift-cards-dev/`

## Multi-Tenant Architecture

### Data Isolation
- All data models (`GiftCard`, `GiftCardTemplate`, `Widget`, `Settings`) have a `tenantId` field
- All repository queries filter by `tenantId`
- Settings changed from a singleton document to per-tenant documents
- Squarespace polling iterates all active tenants

### Tenant Resolution
- `TenantMiddleware` extracts the `x-tenant-id` header from every request and attaches it to `request.tenantId`
- `TenantGuard` validates the authenticated user has access to the requested tenant via `UserTenantAccess`; super admins bypass this check
- Public endpoints accept `tenantId` as a query parameter or resolve it from the data (e.g. widget apiKey → widget.tenantId)

### Roles

| Role | ID | Scope | Description |
|---|---|---|---|
| superAdmin | 4 | Global | Can provision tenants, manage all users, access all data |
| admin | 1 | Per-tenant | Full access within assigned tenant(s) via UserTenantAccess |
| staff | 3 | Per-tenant | Redeem, generate, view purchases within assigned tenant(s) |
| user | 2 | — | Public pages only |

The `RolesGuard` checks roles in this order:
1. If user is superAdmin → always allowed
2. If `TenantGuard` set a `tenantRole` on the request → use that role
3. Otherwise → fall back to the user's global role

### Auth Flow
- Login and `/auth/me` responses include a `tenants[]` array: `[{ tenantId, tenantName, tenantSlug, role }]`
- SuperAdmins receive all active tenants; regular users receive only their assigned tenants
- JWT contains the global role only — tenant-scoped role is resolved per-request via `TenantGuard` + `UserTenantAccess`
- No token re-issuance needed when switching tenants; the frontend simply changes the `x-tenant-id` header

### Stripe (Per-Tenant)
- Each tenant stores their own `stripeSecretKey` and `stripeWebhookSecret` in their Settings document
- `StripeService.getClient(tenantId)` loads the tenant's Stripe key to create a client
- Checkout sessions store `tenantId` in Stripe metadata
- The webhook endpoint (`POST /gift-cards/stripe-webhook`) parses the raw JSON to extract `metadata.tenantId` before signature verification, then uses that tenant's webhook secret to verify
- All client Stripe accounts configure their webhook to point to the same server URL

## Features

### Gift Card Templates
- Full CRUD with tenant-scoped admin access
- Custom image upload with configurable code overlay position and QR code position
- Customizable code prefix, optional expiration, partial or full redemption modes

### Gift Cards (Purchases)
- Purchase creates a gift card, generates a unique code, sends confirmation emails
- Lookup by code (globally unique) or email (tenant-scoped)
- Redeem with full or partial amount support and audit trail
- Auto-expire on lookup when past expiration date

### Widgets
- Embeddable purchase forms with auto-generated API keys
- Widget lookup by apiKey resolves the tenant automatically

### Settings (Per-Tenant)
- Currency (GBP/EUR/USD), payment gateway (Stripe/Squarespace), notification emails
- Stripe keys and webhook secrets per tenant
- Squarespace API key, polling interval, and pay links per tenant

### Email System
- Purchase confirmation with inline gift card image and PDF attachment
- Separate recipient email if different from purchaser
- BCC to configurable notification email list
- PDF generated via Puppeteer with template image, code overlay, and QR code

### Squarespace Integration
- Polls Squarespace Commerce Orders API per-tenant on configurable intervals
- Matches order line items to pay links by product name
- Deduplication via composite orderId:lineItemId

## Tech Stack

- NestJS 10, TypeScript
- MongoDB via Mongoose
- Passport JWT authentication with role-based guards
- Nodemailer for email delivery
- Handlebars email templates
- puppeteer-core + Chrome for PDF/image generation
- qrcode package for QR code data URLs

## Getting Started

```bash
cp env-example .env
npm install
npm run start:dev
```

### Seed / Migration

```bash
npm run seed:run:document
```

This creates a default tenant, backfills `tenantId` on all existing documents, promotes the seed admin to superAdmin, and creates `UserTenantAccess` records for all existing users.

### Environment Variables

Key variables in `.env`:
- `DATABASE_URL` — MongoDB connection string
- `FRONTEND_DOMAIN` — Frontend URL for CORS and email links
- `BACKEND_DOMAIN` — Backend URL for self-referencing
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_USER`, `MAIL_PASSWORD` — SMTP config
- `MAIL_DEFAULT_EMAIL` — Sender address for emails
- `APP_NAME` — Used in email subjects and templates
- `AUTH_JWT_SECRET`, `AUTH_JWT_TOKEN_EXPIRES_IN` — JWT configuration
- `FILE_DRIVER` — File upload driver (`local` or `s3`)

## API Endpoints

All endpoints versioned under `/api/v1/`. Authenticated endpoints read tenant from the `x-tenant-id` header.

### Tenants (Super Admin only)

| Method | Path | Description |
|---|---|---|
| POST | `/tenants` | Create tenant |
| GET | `/tenants` | List all tenants |
| GET | `/tenants/:id` | Get tenant |
| PATCH | `/tenants/:id` | Update tenant |
| DELETE | `/tenants/:id` | Delete tenant |

### User Tenant Access (Super Admin only)

| Method | Path | Description |
|---|---|---|
| POST | `/user-tenant-access` | Grant user access to tenant |
| GET | `/user-tenant-access/tenant/:tenantId` | List users in tenant |
| GET | `/user-tenant-access/user/:userId` | List user's tenants |
| PATCH | `/user-tenant-access/:id` | Update access role |
| DELETE | `/user-tenant-access/:id` | Remove access |

### Gift Card Templates (tenant-scoped)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/gift-card-templates` | Admin | Create template |
| GET | `/gift-card-templates` | Admin | List templates (paginated) |
| GET | `/gift-card-templates/active` | Public | Active templates (tenantId from query or header) |
| GET | `/gift-card-templates/public/:id` | Public | Get by ID |
| GET | `/gift-card-templates/:id` | Admin | Get by ID |
| PATCH | `/gift-card-templates/:id` | Admin | Update template |
| DELETE | `/gift-card-templates/:id` | Admin | Soft delete template |

### Gift Cards (tenant-scoped)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/gift-cards` | Public | Purchase (tenantId resolved from template) |
| POST | `/gift-cards/create-checkout-session` | Public | Create Stripe checkout session |
| POST | `/gift-cards/stripe-webhook` | Public | Stripe webhook handler |
| POST | `/gift-cards/notify-purchase` | Public | Send staff notification |
| GET | `/gift-cards` | Admin/Staff | List all (paginated, tenant-scoped) |
| GET | `/gift-cards/:id` | Admin/Staff | Get by ID |
| GET | `/gift-cards/code/:code` | Public | Lookup by code (globally unique) |
| GET | `/gift-cards/email/:email` | Public | Lookup by email (optional tenantId filter) |
| POST | `/gift-cards/:id/redeem` | Admin/Staff | Redeem |
| PATCH | `/gift-cards/:id/cancel` | Admin/Staff | Cancel |
| POST | `/gift-cards/:id/unredeem` | Admin | Reverse redemption |
| PATCH | `/gift-cards/:id/archive` | Admin | Archive |
| PATCH | `/gift-cards/:id/unarchive` | Admin | Unarchive |
| POST | `/gift-cards/:id/resend-email` | Admin/Staff | Resend purchase email |

### Widgets (tenant-scoped)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/widgets` | Admin | Create widget |
| GET | `/widgets` | Admin | List widgets (paginated, tenant-scoped) |
| GET | `/widgets/:id` | Admin | Get by ID |
| PATCH | `/widgets/:id` | Admin | Update widget |
| DELETE | `/widgets/:id` | Admin | Delete widget |
| GET | `/widgets/public/:apiKey` | Public | Get widget config by API key |
| GET | `/widgets/loader/:apiKey/widget.js` | Public | Widget JS loader |

### Settings (tenant-scoped)

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/settings` | Public | Get settings (tenantId from query or header) |
| GET | `/settings/public/payment-config` | Public | Get payment mode (tenantId from query or header) |
| PATCH | `/settings` | Admin | Update settings |

### Users

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/users` | Admin | Create user (auto-creates tenant access if x-tenant-id present) |
| GET | `/users` | Admin | List users (tenant-scoped for admins; super admins see all with tenantAccess[]) |
| GET | `/users/:id` | Admin | Get user |
| PATCH | `/users/:id` | Admin | Update user |
| DELETE | `/users/:id` | Admin | Delete user |

## Deployment

The app runs under PM2 as `gift-cards-dev-server` (id 39).

```bash
npx prettier --write <changed files>
npm run build
pm2 restart gift-cards-dev-server
```
