# SAKHI API Documentation

Base URL: `http://127.0.0.1:8000/api/v1`
Interactive Swagger UI: `http://127.0.0.1:8000/api/docs`

---

## Authentication Endpoints

### 1. Register User
- **POST** `/auth/register`
- **Body**:
  ```json
  {
    "full_name": "Savitri Devi",
    "email": "savitri@sakhi.com",
    "password": "securepassword123"
  }
  ```
- **Response**: `201 Created`

### 2. Login
- **POST** `/auth/login`
- **Body**:
  ```json
  {
    "email": "savitri@sakhi.com",
    "password": "securepassword123"
  }
  ```
- **Response**: `200 OK`
  ```json
  {
    "access_token": "<JWT_TOKEN>",
    "token_type": "bearer"
  }
  ```

### 3. Get Current User Profile
- **GET** `/auth/me`
- **Headers**: `Authorization: Bearer <JWT_TOKEN>`

---

## Business Management

### 1. Create Business
- **POST** `/businesses/`
- **Body**:
  ```json
  {
    "name": "Annapoorna Pickles",
    "business_type": "food",
    "preferred_language": "kn",
    "currency": "INR"
  }
  ```

### 2. List User's Businesses
- **GET** `/businesses/`

---

## Transaction Management

### 1. Create Transaction
- **POST** `/businesses/{business_id}/transactions/`
- **Body**:
  ```json
  {
    "transaction_type": "sale",
    "transaction_date": "2026-11-28T08:30:00Z",
    "total_amount": "250.00",
    "cash_amount": "250.00",
    "credit_amount": "0",
    "payment_method": "cash",
    "notes": "10 packets of papad",
    "items": [
      {
        "description": "Papad 200g",
        "quantity": "10",
        "unit": "packet",
        "unit_price": "25.00",
        "total_price": "250.00"
      }
    ]
  }
  ```

### 2. List Transactions with Filtering
- **GET** `/businesses/{business_id}/transactions/?transaction_type=sale&skip=0&limit=50`

### 3. Delete Transaction
- **DELETE** `/businesses/{business_id}/transactions/{transaction_id}`

---

## Inventory & Production

### 1. Products CRUD
- **GET** `/businesses/{business_id}/products/`
- **POST** `/businesses/{business_id}/products/`
- **POST** `/businesses/{business_id}/products/{product_id}/adjust-stock`

### 2. Raw Materials CRUD
- **GET** `/businesses/{business_id}/products/raw-materials/`
- **POST** `/businesses/{business_id}/products/raw-materials/`

### 3. Production Batches
- **POST** `/businesses/{business_id}/production/batches/`
- **Body**:
  ```json
  {
    "product_id": 1,
    "batch_number": "BATCH-101",
    "production_date": "2026-11-28T09:00:00Z",
    "actual_quantity": "50",
    "wastage_quantity": "2",
    "unit": "packet",
    "packaging_cost": "150.00",
    "materials": [
      {
        "raw_material_id": 1,
        "material_name": "Urad Flour",
        "quantity_used": "10",
        "unit": "kg",
        "cost_per_unit": "80.00",
        "total_cost": "800.00"
      }
    ]
  }
  ```

---

## Customer & Credit Management

- **GET / POST** `/businesses/{business_id}/customers/`
- **GET** `/businesses/{business_id}/customers/{customer_id}/transactions`
- **POST** `/businesses/{business_id}/customers/{customer_id}/payments`

---

## Voice & AI Advisor

### 1. Transcribe Audio
- **POST** `/businesses/{business_id}/voice/transcribe`
- Multipart form: `audio` (file), `language` ("kn" | "hi" | "en")

### 2. Structured Extraction
- **POST** `/businesses/{business_id}/voice/extract`
- Form data: `transcript`, `language`

### 3. SAKHI AI Business Advisor
- **POST** `/businesses/{business_id}/advisor/ask`
- **Body**:
  ```json
  {
    "question": "How much money is outstanding in credit?",
    "language": "en"
  }
  ```
