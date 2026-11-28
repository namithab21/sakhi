# SAKHI Database Schema Reference

The database models are written in SQLAlchemy 2.0 with strict relational integrity, cascade deletions, and index optimization.

## Entity Relationship Overview

```
 [User] 1 ──── * [Business]
                     │
     ┌───────────────┼───────────────┬────────────────┐
     ▼               ▼               ▼                ▼
[Product]      [RawMaterial]    [Customer]      [Transaction] 1 ── * [TransactionItem]
     │               │               │                │
     │               │               ▼                │
     │               │        [CustomerPayment]       │
     │               │                                │
     ▼               ▼                                ▼
[ProductionBatch] ── * [ProductionMaterialUsage]   [InventoryMovement]
```

---

## Tables

### 1. `users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Unique user identifier |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL, INDEX | User login email |
| `hashed_password`| VARCHAR(255) | NOT NULL | Bcrypt password hash |
| `full_name` | VARCHAR(255) | NOT NULL | User's full name |
| `is_active` | BOOLEAN | DEFAULT TRUE | Account active flag |
| `created_at` | DATETIME | DEFAULT CURRENT_TIMESTAMP | Registration timestamp |
| `updated_at` | DATETIME | NULLABLE | Last update timestamp |

### 2. `businesses`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY, AUTOINCREMENT | Business ID |
| `owner_id` | INTEGER | FOREIGN KEY (`users.id`), NOT NULL | Owner user ID |
| `name` | VARCHAR(255) | NOT NULL | Enterprise name |
| `business_type`| VARCHAR(50) | NOT NULL | food, tailoring, handicraft, retail, etc. |
| `preferred_language`| VARCHAR(10)| NOT NULL (DEFAULT 'en') | en, hi, kn |
| `currency` | VARCHAR(10) | NOT NULL (DEFAULT 'INR') | Base currency |
| `phone` | VARCHAR(20) | NULLABLE | Contact telephone |
| `address` | VARCHAR(500) | NULLABLE | Location / address |
| `is_active` | BOOLEAN | DEFAULT TRUE | Active flag |

### 3. `products`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY | Product ID |
| `business_id` | INTEGER | FOREIGN KEY (`businesses.id`), NOT NULL | Scoped business |
| `name` | VARCHAR(255) | NOT NULL | Product name |
| `unit` | VARCHAR(50) | NOT NULL | packet, piece, box, kg |
| `selling_price`| NUMERIC(12, 2)| NULLABLE | Default retail price |
| `stock_quantity`| NUMERIC(12, 3)| DEFAULT 0 | Current inventory on hand |
| `low_stock_threshold`| NUMERIC(12, 3)| NULLABLE | Warning threshold |

### 4. `raw_materials`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY | Material ID |
| `business_id` | INTEGER | FOREIGN KEY (`businesses.id`), NOT NULL | Scoped business |
| `name` | VARCHAR(255) | NOT NULL | Material name |
| `unit` | VARCHAR(50) | NOT NULL | kg, gram, metre, litre |
| `cost_per_unit`| NUMERIC(12, 2)| NULLABLE | Average cost per unit |
| `stock_quantity`| NUMERIC(12, 3)| DEFAULT 0 | Stock on hand |
| `low_stock_threshold`| NUMERIC(12, 3)| NULLABLE | Restock trigger threshold |

### 5. `transactions`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY | Transaction identifier |
| `business_id` | INTEGER | FOREIGN KEY (`businesses.id`), INDEX | Enterprise scoping |
| `customer_id` | INTEGER | FOREIGN KEY (`customers.id`), SET NULL | Optional customer link |
| `transaction_type`| VARCHAR(50) | INDEX, NOT NULL | sale, purchase, expense, etc. |
| `transaction_date`| DATETIME | INDEX, NOT NULL | Transaction date |
| `total_amount` | NUMERIC(12, 2)| NOT NULL | Total transaction value |
| `cash_amount` | NUMERIC(12, 2)| DEFAULT 0 | Actual cash received/paid |
| `credit_amount`| NUMERIC(12, 2)| DEFAULT 0 | Value on customer credit |
| `payment_method`| VARCHAR(50) | NULLABLE | cash, credit, upi, bank_transfer |
| `source` | VARCHAR(50) | DEFAULT 'manual' | manual or voice |
| `voice_transcript`| TEXT | NULLABLE | Raw transcript if voice |
| `is_deleted` | BOOLEAN | DEFAULT FALSE | Soft delete flag |

### 6. `transaction_items`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | INTEGER | PRIMARY KEY | Line item ID |
| `transaction_id`| INTEGER | FOREIGN KEY (`transactions.id`), CASCADE | Parent transaction |
| `product_id` | INTEGER | FOREIGN KEY (`products.id`), SET NULL | Optional product |
| `raw_material_id`| INTEGER | FOREIGN KEY (`raw_materials.id`), SET NULL| Optional material |
| `description` | VARCHAR(255) | NOT NULL | Item name |
| `quantity` | NUMERIC(12, 3)| NOT NULL | Quantity sold/bought |
| `unit` | VARCHAR(50) | NOT NULL | Measurement unit |
| `unit_price` | NUMERIC(12, 2)| NOT NULL | Unit rate |
| `total_price` | NUMERIC(12, 2)| NOT NULL | Line item total |

### 7. `customers` & `customer_payments`
- `customers`: Tracks `outstanding_balance` (NUMERIC 12,2). Increments on credit sales; decrements upon settlement.
- `customer_payments`: Records payment amount, date, and method.

### 8. `production_batches` & `production_material_usages`
- Batch records: planned vs actual quantities, wastage quantity, material cost, packaging cost, and calculated `cost_per_unit`.
- On completion, raw materials are decremented and finished products are incremented in an atomic database transaction.

### 9. `inventory_movements`
Audit log recording every stock change with `movement_type` (IN, OUT, ADJUSTMENT, WASTAGE), `quantity`, timestamp, and foreign keys to source transactions or batches.
