# SAKHI Automated Test Report

**Execution Timestamp**: 2026-11-28T09:12:16+05:30  
**Environment**: Windows, Python 3.14.3, Node v24.14.0  

---

## 1. Backend Test Suite (Pytest)

- **Total Tests Executed**: 28
- **Passed**: 28
- **Failed**: 0
- **Pass Rate**: 100%

### Test Breakdown by Module

| File | Test Case | Status | Purpose |
|---|---|---|---|
| `test_auth.py` | `test_register_success` | PASSED | Validates user registration and password hashing |
| `test_auth.py` | `test_register_duplicate_email` | PASSED | Rejects registration with duplicate email (400) |
| `test_auth.py` | `test_register_short_password` | PASSED | Pydantic validation rejects password < 8 chars |
| `test_auth.py` | `test_login_success` | PASSED | Generates valid Bearer JWT access token |
| `test_auth.py` | `test_login_wrong_password` | PASSED | Rejects incorrect credentials (401) |
| `test_auth.py` | `test_login_nonexistent_user` | PASSED | Rejects unregistered user (401) |
| `test_auth.py` | `test_get_me` | PASSED | Returns authenticated user profile |
| `test_auth.py` | `test_get_me_no_token` | PASSED | Blocks unauthenticated request (401) |
| `test_auth.py` | `test_get_me_invalid_token` | PASSED | Blocks malformed/tampered JWT (401) |
| `test_customers.py` | `test_create_customer` | PASSED | Creates customer with 0 initial credit balance |
| `test_customers.py` | `test_customer_payment_reduces_balance` | PASSED | Verifies credit sale increases balance; payment reduces balance accurately |
| `test_transactions.py`| `test_create_transaction_sale` | PASSED | Creates sales record with item relations |
| `test_transactions.py`| `test_list_transactions_empty` | PASSED | Confirms empty ledger returns `[]` without fake records |
| `test_transactions.py`| `test_delete_transaction` | PASSED | Soft deletion removes transaction from active queries |
| `test_transactions.py`| `test_data_isolation` | PASSED | User A cannot access User B's business records (403/404) |
| `test_transactions.py`| `test_invalid_transaction_type`| PASSED | Rejects invalid transaction categories (422) |
| `test_financial.py` | `test_q2_rounding_up` | PASSED | Quantizes Decimal half-up accurately |
| `test_financial.py` | `test_q2_rounding_down` | PASSED | Quantizes Decimal downwards accurately |
| `test_financial.py` | `test_q2_zero` | PASSED | Formats zero decimal accurately |
| `test_financial.py` | `test_estimate_profit_complete_data` | PASSED | Calculates revenue - recorded costs without disclosure |
| `test_financial.py` | `test_estimate_profit_incomplete_data`| PASSED | Appends explicit disclosure when costs incomplete |
| `test_financial.py` | `test_zero_revenue` | PASSED | Returns zero profit on fresh account |
| `test_financial.py` | `test_loss_scenario` | PASSED | Accurately calculates negative balance |
| `test_financial.py` | `test_profit_uses_decimal_arithmetic`| PASSED | Prevents floating point inaccuracy |
| `test_extractor.py` | `test_extract_business_event_fallback_when_offline` | PASSED | Graceful fallback when local LLM is offline |
| `test_extractor.py` | `test_extract_business_event_english_success` | PASSED | Structured JSON extraction from English transcript |
| `test_extractor.py` | `test_extract_business_event_kannada_utterance` | PASSED | Handles Kannada utterance with clarification |
| `test_extractor.py` | `test_extract_business_event_hindi_purchase` | PASSED | Structured JSON extraction from Hindi transcript |

---

## 2. Frontend Test Suite (Vitest)

- **Total Tests Executed**: 3
- **Passed**: 3
- **Failed**: 0
- **Pass Rate**: 100%

| Test File | Test Case | Status | Purpose |
|---|---|---|---|
| `Dashboard.test.jsx` | `renders welcome banner with actual business name` | PASSED | Verifies tenant business name renders |
| `Dashboard.test.jsx` | `displays empty state when zero transactions exist in history` | PASSED | Verifies strict empty state requirement |
| `Dashboard.test.jsx` | `renders primary KPI titles correctly` | PASSED | Verifies Revenue, Credit, and Cash In titles |

---

## 3. Production Build Test

- **Tool**: Vite v8.4.0 + Rolldown
- **CSS Bundle**: `dist/assets/index-FlLyd7JF.css` (27.60 kB)
- **JS Bundle**: `dist/assets/index-DhIYZNC5.js` (927.72 kB)
- **Status**: PASSED (Exit code 0)
