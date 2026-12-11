# IRMS — Collections and Relationships (MongoDB ER Diagram)

This document describes the MongoDB data model for the **Inventory Request Management System (IRMS)**. It follows the same style as the supplied Collections and Relations example, but uses the entities and workflow of this project.

> **Schema accuracy note:** The frontend code confirms the fields and relationships listed below. The backend Mongoose model files were not included with the reference material, so fields marked “verify in backend model” should be checked against the actual schemas before treating this as a final database specification.

## 1. Collections at a glance

| Collection | What it stores | Main purpose |
|---|---|---|
| `users` | Staff and Admin accounts | Authentication and role-based access |
| `inventory`* | Inventory items and stock quantities | Maintain available stock |
| `requests` | Staff requests for inventory items | Track requests and Admin decisions |

\*The frontend uses the term **inventory items** and calls `/inventory` APIs. The actual MongoDB collection name depends on the Mongoose model's collection setting/pluralization. Confirm whether it is `inventories`, `inventoryitems`, or `inventory` in your backend.

## 2. Why each collection exists

| Collection | Job | Written when | Read when |
|---|---|---|---|
| `users` | Stores each account's name, email, password hash and role (`STAFF` or `ADMIN`). | Staff registers; Admin account is seeded. | Login and authenticated API requests. |
| Inventory collection | Stores item name, SKU, category, description, quantity, unit and active state. | Admin adds an item, updates its quantity or deactivates it. | Inventory listing, dashboards and staff request form. |
| `requests` | Stores which staff member requested which item, requested quantity, purpose, status and any Admin note. | Staff submits a request; Admin approves or rejects it. | Staff request history and Admin request queue. |

## 3. Fields and relationships

### USERS

| Field | Meaning |
|---|---|
| `_id` | MongoDB document ID (primary key) |
| `name` | User's full name |
| `email` | User's email address (should be unique) |
| `password` / `passwordHash` | Hashed password; exact property name must be verified in the User model |
| `role` | `STAFF` or `ADMIN` |
| `createdAt`, `updatedAt` | Timestamps, if Mongoose timestamps are enabled |

### INVENTORY ITEM

| Field | Meaning |
|---|---|
| `_id` | MongoDB document ID (primary key) |
| `name` | Inventory item name |
| `sku` | Stock keeping unit / item code |
| `category` | Item category |
| `description` | Optional item description |
| `quantity` | Current available stock quantity |
| `unit` | Unit label, for example `units` |
| `active` | Whether the item is available for use |
| `createdAt`, `updatedAt` | Timestamps, if Mongoose timestamps are enabled |

### REQUEST

| Field | Meaning |
|---|---|
| `_id` | MongoDB document ID (primary key) |
| `item` | Reference to the requested inventory item; frontend receives a populated `item` object |
| `requestedBy` | Reference to the Staff user who submitted the request; frontend receives a populated `requestedBy` object |
| `quantity` | Number of units requested |
| `purpose` | Optional reason or notes from Staff |
| `status` | `PENDING`, `APPROVED` or `REJECTED` |
| `adminNote` | Optional note displayed with the Admin's decision |
| `createdAt`, `updatedAt` | Request timestamps |

The API form submits `itemId`, while the request records returned to the frontend expose `item`. This commonly means the backend stores an ObjectId reference and populates it as `item` when returning the request. Confirm the exact stored property in the Request model.

## 4. The diagram

### How to read it

- A **box** represents a MongoDB collection.
- `PK` means primary key (`_id`).
- `FK` means a reference to another collection's `_id`.
- `1:M` means one document can be related to many documents.
- Dashed relations represent references between collections; they are not SQL foreign-key constraints.

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role "STAFF or ADMIN"
        date createdAt
        date updatedAt
    }

    INVENTORY_ITEMS {
        ObjectId _id PK
        string name
        string sku UK
        string category
        string description
        int quantity
        string unit
        bool active
        date createdAt
        date updatedAt
    }

    REQUESTS {
        ObjectId _id PK
        ObjectId itemId FK
        ObjectId requestedBy FK
        int quantity
        string purpose
        string status "PENDING, APPROVED, REJECTED"
        string adminNote
        date createdAt
        date updatedAt
    }

    USERS ||--o{ REQUESTS : "submits / requestedBy"
    INVENTORY_ITEMS ||--o{ REQUESTS : "requested item / itemId"
```

## 5. Relationship explanation

| Relationship | Type | Reference field | Meaning |
|---|---|---|---|
| Users → Requests | 1:M | `requests.requestedBy` | One Staff user can submit many requests. Each request belongs to one requesting user. |
| Inventory Items → Requests | 1:M | `requests.item` or `requests.itemId` | One inventory item can appear in many requests. Each request is for one inventory item. |

An Admin is also stored in `users`, distinguished by `role: "ADMIN"`. Admin approval/rejection updates the request's `status` and may save an `adminNote`. The exact reviewer/auditor reference is not confirmed by the frontend material.

## 6. Important business rule

**Requested quantity must not exceed available inventory stock.**

The backend must validate this rule when a request is submitted and must not rely only on frontend validation. When an Admin approves a request, the backend should also ensure stock is sufficient and update the inventory quantity consistently. The exact stock deduction timing must match the backend implementation.

## 7. Data flow

1. Staff registers and a user document is created with the `STAFF` role.
2. Admin signs in using the seeded Admin account.
3. Admin creates inventory item documents and maintains stock quantities.
4. Staff selects an active inventory item and submits `itemId`, `quantity` and optional `purpose`.
5. Backend validates the requested quantity against available stock and creates a `PENDING` request.
6. Admin reviews the request and changes its status to `APPROVED` or `REJECTED`.
7. Staff reads the request list to track the updated status.

## 8. Verify against the backend before submission

Open the backend folder and locate the Mongoose model files. Check these details and update this document if needed:

- Actual collection names configured by Mongoose.
- Exact User password property (`password`, `passwordHash`, etc.).
- Whether Request stores `item` or `itemId`.
- Whether Request stores `requestedBy` or another user-reference field.
- Whether an Admin reviewer ID/name is stored.
- Whether timestamps are enabled.
- Whether inventory quantity is deducted on approval or at another stage.

This document is a project-specific database overview, not a replacement for the actual Mongoose schema definitions.
