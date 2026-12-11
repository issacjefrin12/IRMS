# Stockwise — Inventory Request Management System (FSD-06)

A full-stack inventory request application built to satisfy the FSD-06 assignment. Staff can browse available stock and submit requests; administrators can manage inventory and approve or reject requests. Data is persisted in MongoDB.

## Features

- Staff registration and login; administrator login via a seeded admin account
- JWT authentication on protected API routes and role-based authorization (`STAFF`, `ADMIN`)
- Separate staff/admin workspace navigation and dashboards
- Inventory CRUD (create, update stock, deactivate); live quantity is read from MongoDB
- Staff request submission, personal request history, and status tracking
- Admin request queue with approve/reject actions
- Critical quantity rule enforced by the backend: a request larger than current stock is rejected with HTTP 400
- Approval re-checks and atomically decrements stock in MongoDB, preventing concurrent approvals from overselling
- Password hashing with bcrypt, Helmet security headers, auth rate limiting, CORS, and environment-based secrets

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Lucide React |
| Backend | Node.js, Express |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcryptjs |

## Project structure

```text
inventory-request-management/
├── backend/
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/       # Authentication, inventory, request logic
│   │   ├── middleware/        # JWT/role guard and error handling
│   │   ├── models/            # User, InventoryItem, InventoryRequest
│   │   ├── routes/
│   │   ├── utils/token.js
│   │   ├── seedAdmin.js
│   │   └── server.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   └── styles.css
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## Requirements

- Node.js 18 or newer (20 LTS recommended)
- npm
- MongoDB 6+ running locally, or a MongoDB Atlas connection string

## Run locally

### 1. Configure MongoDB and backend

```bash
cd backend
npm install
```

Copy `backend/.env.example` to `backend/.env` and set values for your environment:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/inventory_request_management
JWT_SECRET=use-a-long-random-secret-value
JWT_EXPIRES_IN=1d
CLIENT_URL=http://localhost:5173
ADMIN_NAME=System Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeThisPassword123!
```

Use a strong, unique `JWT_SECRET` and admin password. Never commit `.env` files.

Create the administrator account (safe to run again; it will not duplicate an existing admin):

```bash
npm run seed:admin
```

Start the API:

```bash
npm run dev
```

The API runs at `http://localhost:5000`. Health check: `http://localhost:5000/api/health`.

### 2. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

Start Vite:

```bash
npm run dev
```

Open `http://localhost:5173`.

### 3. Sign in

- **Admin:** use the email and password configured as `ADMIN_EMAIL` and `ADMIN_PASSWORD` before running `npm run seed:admin`.
- **Staff:** use **Create account** on the login page. Public registration always creates a `STAFF` account; clients cannot register themselves as administrators.

## User roles and permissions

| Capability | STAFF | ADMIN |
|---|:---:|:---:|
| Register account | Yes | Admin is seeded |
| Login | Yes | Yes |
| View active inventory and available quantity | Yes | Yes |
| Create/update/deactivate inventory | No | Yes |
| Submit inventory request | Yes | No |
| View own requests | Yes | Yes (all requests) |
| Approve/reject requests | No | Yes |

Role restrictions are enforced on the API as well as reflected in the frontend UI. Hiding a button is not treated as authorization.

## API endpoints

All endpoints use the `/api` prefix. Protected endpoints require `Authorization: Bearer <JWT>`.

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register staff (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Public | Login (`email`, `password`) |
| GET | `/api/auth/me` | Authenticated | Current user profile |

### Inventory

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/inventory` | Authenticated | List inventory (staff sees active items) |
| POST | `/api/inventory` | ADMIN | Create item (`name`, `sku`, `quantity`, optional `description`, `category`, `unit`) |
| PATCH | `/api/inventory/:id` | ADMIN | Update item fields / stock quantity |
| DELETE | `/api/inventory/:id` | ADMIN | Deactivate item (soft delete) |

### Requests

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/requests` | Authenticated | Staff sees own requests; admin sees all |
| POST | `/api/requests` | STAFF | Submit (`itemId`, `quantity`, optional `purpose`) |
| PATCH | `/api/requests/:id/review` | ADMIN | Review (`status`: `APPROVED` or `REJECTED`, optional `adminNote`) |

### Utility

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/health` | Public | API health check |

## Database models and collections

The backend uses three Mongoose models. Each model defines the structure and validation rules for documents stored in MongoDB.

### 1. User model (`User`)

Stores staff and administrator account information.

| Field | Description |
|---|---|
| `_id` | MongoDB document identifier (primary key) |
| `name` | User's name |
| `email` | User's email address; unique |
| `password` | Password hash generated using bcrypt |
| `role` | User role: `STAFF` or `ADMIN` |
| `createdAt`, `updatedAt` | Timestamps managed by Mongoose |

### 2. InventoryItem model (`InventoryItem`)

Stores the inventory products/items and their available stock.

| Field | Description |
|---|---|
| `_id` | MongoDB document identifier (primary key) |
| `name` | Inventory item name |
| `sku` | Stock Keeping Unit; unique item code |
| `description` | Item description |
| `category` | Item category |
| `quantity` | Available stock; non-negative integer |
| `unit` | Unit used to measure the item |
| `active` | Indicates whether the item is active |
| `createdAt`, `updatedAt` | Timestamps managed by Mongoose |

### 3. InventoryRequest model (`InventoryRequest`)

Stores inventory requests submitted by staff and reviewed by administrators.

| Field | Description |
|---|---|
| `_id` | MongoDB document identifier (primary key) |
| `item` | Reference to the requested `InventoryItem` document |
| `requestedBy` | Reference to the `User` who submitted the request |
| `quantity` | Requested quantity; positive integer |
| `purpose` | Reason for the request |
| `status` | Request status: `PENDING`, `APPROVED`, or `REJECTED` |
| `reviewedBy` | Reference to the administrator who reviewed the request |
| `reviewedAt` | Date/time when the request was reviewed |
| `adminNote` | Optional note from the administrator |
| `createdAt`, `updatedAt` | Timestamps managed by Mongoose |

### Entity Relationship Diagram (ERD)

The diagram below shows the relationships between the three MongoDB collections.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string password
        string role
    }

    INVENTORY_ITEMS {
        ObjectId _id PK
        string name
        string sku UK
        string description
        string category
        int quantity
        string unit
        boolean active
    }

    INVENTORY_REQUESTS {
        ObjectId _id PK
        ObjectId item FK
        ObjectId requestedBy FK
        int quantity
        string purpose
        string status
        ObjectId reviewedBy FK
        date reviewedAt
        string adminNote
    }

    USERS ||--o{ INVENTORY_REQUESTS : submits
    INVENTORY_ITEMS ||--o{ INVENTORY_REQUESTS : requested_for
    USERS o|--o{ INVENTORY_REQUESTS : reviews
```

### How to read the ER diagram

- A **box** represents a MongoDB collection.
- `PK` means primary key (`_id`), which uniquely identifies a document.
- `FK` means a reference to another collection's `_id`.
- `UK` means unique key/unique constraint; it prevents duplicate values (for example, duplicate email addresses or SKUs).
- `1:M` means one document can be related to many documents.
- These are MongoDB document references, not SQL foreign-key constraints.

### Collection relationships

- **User → InventoryRequest:** One user can submit many inventory requests through `requestedBy`.
- **InventoryItem → InventoryRequest:** One inventory item can appear in many requests through `item`.
- **User → InventoryRequest (reviewer):** One administrator can review many requests through `reviewedBy`.

## Critical business rule and stock consistency

1. On request creation, the backend fetches the active item from MongoDB and rejects a quantity greater than its current stock. The frontend's available quantity is informational only; the backend is authoritative.
2. When an administrator approves a request, the backend performs a conditional atomic MongoDB update (`quantity >= requested quantity`, then decrement). If stock is no longer sufficient, approval fails with HTTP 409.
3. A pending request is transitioned using a conditional update, so it cannot be approved twice. If a competing admin review wins the race after stock was reserved, the decrement is compensated.

This guards the assignment's no-over-request/no-oversell requirement. For deployments with strict multi-document atomicity requirements, run MongoDB as a replica set and move the approval workflow into a MongoDB transaction.

## Deployment notes

The application can be deployed using a MongoDB Atlas database, a backend web service, and a frontend static hosting service.

- Deploy `backend/` as a Node web service; set all backend environment variables and set `CLIENT_URL` to the deployed frontend origin.
- Deploy `frontend/` as a static Vite site; set `VITE_API_URL` to the deployed backend URL plus `/api`.
- Build command: `npm run build`; publish directory: `dist`.
- Run `npm run seed:admin` once against the production database using the production admin environment variables.

Add or verify your live deployment URLs here:

- **Frontend:** `https://irms-lilac.vercel.app/`
- **Backend API:** `https://irms-backend-tf91.onrender.com`
- **Health check:** `https://irms-backend-tf91.onrender.com/api/health`

## GitHub submission

Initialize and push the project from the project root:

```bash
git init
git add .
git commit -m "Build inventory request management system"
git branch -M main
git remote add origin <your-github-repository-url>
git push -u origin main
```

Do not add `.env`, credentials, or production secrets to Git.
