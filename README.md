# HerMarket

> Nepal trains many women. HerMarket helps them get found.

HerMarket is a local, mobile-friendly web marketplace for women who make handmade goods and food at home in Nepal. Sellers list products, customers find them and send inquiries, and verified ward offices, municipalities and NGOs publish local trainings, fairs and opportunities.

---

## Table of contents

1. [The problem](#the-problem)
2. [Features](#features)
3. [User roles](#user-roles)
4. [Tech stack](#tech-stack)
5. [Project structure](#project-structure)
6. [Getting started](#getting-started)
7. [Environment variables](#environment-variables)
8. [API overview](#api-overview)
9. [Testing the main flows](#testing-the-main-flows)
10. [Known limitations](#known-limitations)
11. [Roadmap](#roadmap)
12. [Team and license](#team-and-license)

---

## The problem

Women across Nepal learn skills such as beadwork, crochet, pottery and food making through ward and NGO programs, but many cannot reach buyers beyond their own circle, are unsure how to price their work (often forgetting the value of their own labor), and miss training and funding programs announced on paper notices or scattered social pages.

HerMarket addresses three gaps: **being found**, **pricing fairly**, and **hearing about opportunities**.

## Features

### Built

| Area | What it does |
|---|---|
| **Accounts** | Register and log in as customer, seller, organization or admin. Passwords are hashed with bcrypt; sessions use JWT; every protected route checks the user's role. |
| **Marketplace** | Sellers create, edit and delete listings with an image, category, price and availability. Customers browse, search and filter. |
| **Seller dashboard** | A seller sees only their own listings, can toggle availability, and manages inquiries. |
| **Inquiries** | Customers send an inquiry with a message and quantity. Sellers accept or reject (pending inquiries only). Customers see the status. |
| **Community events** | Verified organizations publish events with up to 4 notice images. Events are searchable by keyword, category, location and date, with a full detail page and registration link. |
| **Home page pop-up** | The next upcoming event appears as a pop-up and as a banner. |
| **Organization dashboard** | Organizations see their verification status and create, edit and delete their own events. Unverified organizations cannot publish. |
| **Admin panel** | Admins review organization requests and verify or reject them with a reason. |

### In progress (update this list to match your build)

- [ ] **AI fair-price guide**: suggests a price range using material, labor and similar listings.
- [ ] **Material detector**: reads a product photo and suggests the material.
- [ ] Shopping cart and product view analytics (frontend present; confirm the backend endpoints).
- [ ] Seller public profile page (`/sellers/:id`).

## User roles

| Role | Can do |
|---|---|
| **Customer** | Browse listings and events, send inquiries, view inquiry status |
| **Seller** | Everything a customer can do, plus manage own listings and respond to inquiries |
| **Organization** | Publish and manage own events, only after admin verification |
| **Admin** | Verify or reject organizations. Admins cannot register through the app; create one with the script below. |

## Tech stack

**Backend:** Node.js, Express, MongoDB (Mongoose), JWT, bcryptjs, multer (image uploads), CommonJS modules.

**Frontend:** React 19, Vite, Tailwind CSS 3, React Router 7, axios.

## Project structure

```
hermarket/
├── backend/
│   ├── config/db.js
│   ├── models/            User, Listing, Inquiry, Organization, Event
│   ├── controllers/       auth, listing, inquiry, event, organization, admin
│   ├── middleware/        auth.js, upload.js, verifiedOrg.js
│   ├── routes/            authRoutes, listingRoutes, inquiryRoutes,
│   │                      eventRoutes, organizationRoutes, adminRoutes
│   ├── scripts/createAdmin.js
│   ├── uploads/           uploaded images (git-ignored)
│   └── server.js
└── frontend/
    ├── src/
    │   ├── api/           client.js, listings.js, inquiries.js, events.js, ...
    │   ├── components/    pages and shared components
    │   ├── context/       auth and cart providers
    │   └── constants.js
    ├── index.html
    └── vite.config.js
```

## Getting started

### Prerequisites

- Node.js 18 or newer
- A MongoDB database (local MongoDB or a MongoDB Atlas cluster)

### 1. Backend

```bash
cd backend
npm install
```

Create `backend/.env` (see [Environment variables](#environment-variables)), then:

```bash
npm run dev
```

The server prints the port it listens on. Open `http://localhost:<PORT>/api/health` and check that `database` says `Connected`.

### 2. Create the first admin

Admins cannot sign up through the app. From the `backend/` folder:

```bash
node scripts/createAdmin.js admin@hermarket.com StrongPass123 "HerMarket Admin"
```

### 3. Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```
VITE_API_URL=http://localhost:3000
```

Use the port your backend actually prints. Then:

```bash
npm run dev
```

Vite reads `.env` only at startup, so restart it after any change.

## Environment variables

**`backend/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `3000` | Server port (defaults to 3000 if unset) |
| `MONGO_URI` | `mongodb+srv://USER:PASS@cluster.mongodb.net/hermarket?retryWrites=true&w=majority` | MongoDB connection. Put the database name (`hermarket`) after the final `/`, otherwise MongoDB uses a database called `test`. |
| `JWT_SECRET` | a long random string | Signs login tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |

**`frontend/.env`**

| Variable | Example | Purpose |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL of the backend |

Never commit `.env` files. Add `.env`, `node_modules` and `uploads/` to `.gitignore`.

## API overview

All responses are JSON with `success: true | false`. Protected routes need the header `Authorization: Bearer <token>`.

| Area | Method and path | Access |
|---|---|---|
| Health | `GET /api/health` | Public |
| Auth | `POST /api/auth/register` | Public |
| | `POST /api/auth/login` | Public |
| | `GET /api/auth/me` | Logged in |
| Listings | `GET /api/listings` (query: `category, search, location, minPrice, maxPrice, page, limit`) | Public |
| | `GET /api/listings/:id` | Public (unavailable listings visible only to the owner) |
| | `GET /api/listings/mine` | Seller |
| | `POST /api/listings` (multipart, field `image`) | Seller |
| | `PUT /api/listings/:id` | Owner |
| | `DELETE /api/listings/:id` | Owner |
| Inquiries | `POST /api/inquiries` | Customer |
| | `GET /api/inquiries/seller` | Seller |
| | `GET /api/inquiries/customer` | Customer |
| | `PATCH /api/inquiries/:id/status` (`accepted` or `rejected`) | Owning seller |
| Events | `GET /api/events` (query: `search, category, location, from, to, page, limit`) | Public |
| | `GET /api/events/:id` | Public (verified organizations only) |
| | `GET /api/events/mine` | Organization |
| | `POST /api/events` (multipart, up to 4 `images`) | Verified organization |
| | `PUT /api/events/:id` | Owner |
| | `DELETE /api/events/:id` | Owner |
| Organizations | `GET /api/organizations/me` | Organization |
| Admin | `GET /api/admin/organizations?status=pending` | Admin |
| | `PATCH /api/admin/organizations/:id/verification` (`verified` or `rejected`, reason required to reject) | Admin |

### Common error responses

| Status | Meaning |
|---|---|
| 400 | Validation failed (an `errors` array lists the problems) |
| 401 | Missing, invalid or expired token, or wrong credentials |
| 403 | Wrong role, not the owner, or organization not verified |
| 404 | Resource not found |
| 409 | Email already registered |
| 500 | Server error |

## Testing the main flows

1. **Seller flow:** register as a seller, log in, add a listing with an image, and check it appears on the home page.
2. **Customer flow:** register as a customer, open the listing, send an inquiry, then log in as the seller and accept it.
3. **Organization flow:** register as an organization. Publishing is blocked until the admin verifies it. Log in as admin, verify it, then publish an event with a notice image.
4. **Events:** open `/events`, try each filter, and open an event to see the full details.

For API testing in Postman, send listing and event creation as **form-data** (not raw JSON) and set the image key type to **File**.

## Known limitations

Be upfront about these when presenting the project.

- **No payments or delivery.** Customers send inquiries only. If a cart exists in the interface, it does not complete a purchase.
- **E-commerce Act 2025.** Nepal's law covers online sellers and platforms (registration, vendor contracts, a complaint mechanism). The project has not yet registered or added these. Confirm requirements with the Department of Commerce before launching publicly.
- **Organization verification is manual and based on self-declared details.** Document upload is planned.
- **Seller contact details** are returned by the public listing API. They should be hidden until an inquiry is accepted.
- **No seller verification, reviews, or reporting tools yet.**
- **"Women-first" is not enforced in code.** Any user can register as a seller.
- **Security hardening still needed:** rate limiting on login, password reset, email or phone verification, and moving the token out of `sessionStorage` if XSS is a concern.
- **Images are stored on the server's local disk.** This is fine for development, but cloud hosts erase it on redeploy. Move to cloud storage (for example Cloudinary or S3) before deploying.
- **No Nepali language yet.**
- **Not load-tested** or tested on slow connections.

## Roadmap

1. Nepali language support
2. Hide seller contact until an inquiry is accepted
3. Document upload for organization verification and a "report" button
4. Cloud image storage and client-side image compression
5. Complete the AI price guide (cost, labor and similar-listing breakdown)
6. Seller reviews and ratings
7. Payments and delivery integration
8. Event reminders by SMS or email
9. Pilot with one ward or NGO, then measure sellers onboarded, inquiries accepted and event link clicks

## Team and license

- **Team:** _add names and roles_
- **License:** _add a license (for example MIT)_
