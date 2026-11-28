# SAKHI Phase 1 – Stabilization Changes

## Changes in this working copy

- Added a root `.gitignore` for local environment files, Python caches/virtual environments, frontend dependencies/build output, and SQLite databases/journals.
- Replaced the static JWT secret in `backend/.env.example` with a setup placeholder. The real local `backend/.env` is intentionally not included in the clean handoff archive.
- Fixed transaction side effects:
  - Editing a transaction now reverses the previous customer-ledger effect before applying the edited values.
  - Soft-deleting a transaction now reverses its customer-ledger effect and creates compensating inventory movements.
  - Inventory reversal is blocked with HTTP 409 if reversing a purchase would make stock negative because the stock has already been consumed.
  - Customer overpayments are retained as a negative balance (advance) so payment changes/deletions can be reversed exactly.
- Added an API test covering sale stock and customer-balance reversal on update and delete.

## Verification in the audit environment

- `python -m compileall -q app main.py tests`: passed.
- `python -m pytest tests/services -q`: 18 passed.
- Full API test suite: blocked before test execution because this audit environment does not have `python-jose` installed (`ModuleNotFoundError: jose`). The dependency is already declared in `backend/requirements.txt`; install the backend requirements in the Windows virtual environment before rerunning.

## Required security action

The original `backend/.env` contained a JWT signing key that was also present in the public repository's example configuration. Treat that key as compromised. Generate a new key and replace `SECRET_KEY` in your local `backend/.env` before running SAKHI. This invalidates previously issued login tokens. Remove the real `.env` from Git tracking in your actual clone with:

```powershell
git rm --cached backend/.env
```

Then commit the removal and the new `.gitignore`. Rotating a secret does not erase it from Git history; if the repository is public, consider rewriting history or treating every previously exposed key as permanently compromised.
