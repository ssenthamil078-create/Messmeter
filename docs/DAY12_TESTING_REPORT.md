# MessMeter — Phase 1, Day 12: Testing and Debugging Report

**Date:** 2026-11-28  
**Project:** MessMeter (Hostel Mess Attendance & Waste Reduction Platform)  
**Repository:** https://github.com/ssenthamil078-create/Messmeter.git  

---

## 1. Testing Fundamentals Applied

| Testing Type | Scope in MessMeter | Tools / Methods Used |
| --- | --- | --- |
| **Unit Testing** | Password hashing/verification, JWT creation & expiry, portion string parsing (`parse_portion_string`), portion plan math (`calculate_portion_plan`). | `pytest` (`test_security.py`, `test_forecast.py`) |
| **Integration Testing** | FastAPI endpoints + SQLAlchemy ORM + database CRUD across auth, users, meals, check-ins, forecasts, leftovers, and analytics reports. | `pytest` + FastAPI `TestClient` |
| **Functional Testing** | Role-based access rules (`student`, `staff`, `admin`), duplicate email/meal rejection, cut-off deadline enforcement, blank/invalid input validation. | `pytest` (`test_auth.py`, `test_users.py`, `test_meals.py`, `test_checkins.py`) |
| **System & Build Testing** | Full frontend static lint and production bundle compilation (`React` + `Vite` + `Tailwind CSS`). | `npm run lint` (`oxlint`), `npm run build` (`vite build`) |
| **Regression Testing** | Re-running all 49 backend tests and frontend lint/build after bug fixes to confirm existing features remain unaffected. | `pytest -v`, `npm run lint`, `npm run build` |

---

## 2. Test Case Documentation

### 2.1 Backend Automated Test Cases (`pytest -v`)

| Test Case ID | Feature / Module | Test Scenario | Input Data | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **TC-01** | Auth (`M2`) | Valid login returns JWT and user profile | Valid email & password (case-insensitive email) | HTTP 200 with `access_token` and user object | Returned HTTP 200 with valid JWT & user | **Pass** |
| **TC-02** | Auth (`M2`) | Wrong password / unknown email rejected uniformly | Invalid password or unregistered email | HTTP 401 with identical generic error message | Returned HTTP 401 with matching error message | **Pass** |
| **TC-03** | Auth (`M2`) | Deactivated user login & token revocation | Deactivated user credentials / existing JWT | Login rejected; `/api/auth/me` returns 401 | Rejected login and returned 401 on `/me` | **Pass** |
| **TC-04** | Auth (`M2`) | Invalid email format & expired/tampered JWT | Malformed email; expired/tampered Bearer token | Validation 422 on email; 401 on bad/missing token | Returned 422 and 401 as expected | **Pass** |
| **TC-05** | Security (`M2`) | Password hashing & JWT round-trip | Plain password, malformed hash, valid/tampered JWT | Unique bcrypt salts; malformed hash returns `False` | Verified all 7 security test cases | **Pass** |
| **TC-06** | User Management (`M2`) | Admin creates user & normalizes email | Name, mixed-case email, password, role | User created with lowercase email; duplicate rejected | Created lowercase email; duplicate rejected | **Pass** |
| **TC-07** | User Management (`M2`) | Input validation on user creation | Blank name, short password, >72-byte password, invalid role | HTTP 422 validation error | All 4 invalid input cases rejected | **Pass** |
| **TC-08** | User Management (`M2`) | Role authorization & deactivation rules | Student/staff/anon listing users; admin deactivating self/unknown | Non-admins rejected; admin cannot deactivate self; unknown returns 404 | All authorization & edge-case checks passed | **Pass** |
| **TC-09** | Meals (`M3`) | Admin creates & deletes meal; student blocked | Valid meal payload (`date`, `meal_type`, `dishes`, `cutoff_time`); empty dishes | Admin succeeds; student blocked; duplicate & empty dishes rejected | All 6 meal tests passed | **Pass** |
| **TC-10** | Check-ins (`M4`) | Student check-in & pre-cutoff choice toggle | `meal_id`, `status="eating"` then `"skipping"` | Saved in DB; response updated before cutoff | Saved and toggled cleanly | **Pass** |
| **TC-11** | Check-ins (`M4`) | Cut-off enforcement & role guard | Check-in after `cutoff_time`; staff attempting check-in | Rejected after cutoff; staff blocked; summary counts accurate | Rejected and counts verified | **Pass** |
| **TC-12** | Forecast & Portions (`M7`/`M8`) | Portion parsing, plan calculation, & forecast recalculation | `"0.25 kg"`, `"3 pcs"`, `"200ml"`, `"invalid"`; 4 students + lunch meal | Accurate batch totals & recalculated forecast (`confirmed_eating == 3`) | Passed after fixing fixture & `Meal` JSON fields | **Pass** |
| **TC-13** | Leftovers & Reports (`M9`/`M10`) | Leftovers CRUD, weekly analytics, & inventory CRUD | Leftover weights, report date range, inventory item payload | Full CRUD operations and weekly analytics response | Passed (`test_leftovers.py`, `test_reports.py`) | **Pass** |
| **TC-14** | System Health | Health check endpoint | `GET /api/health` | HTTP 200 OK | Returned HTTP 200 OK | **Pass** |

### 2.2 Frontend Lint & Build Verification

| Test Case ID | Feature / Module | Test Scenario | Input / Command | Expected Result | Actual Result | Status |
| --- | --- | --- | --- | --- | --- | --- |
| **TC-15** | Frontend Linting | Static code analysis across React components | `npm run lint` (`oxlint`) | 0 lint errors | 0 errors (16 non-blocking warnings across 39 files) | **Pass** |
| **TC-16** | Frontend Production Build | Bundle compilation of all pages & routes | `npm run build` (`vite build`) | Clean production build in `dist/` | Built 2775 modules in 2.13s (`dist/index.html`, CSS, JS) | **Pass** |

---

## 3. Bugs Identified & Resolved

| # | Bug Description | Root Cause | Fix Implemented | Retest Result |
| --- | --- | --- | --- | --- |
| **1** | `test_forecast_generation_and_recalculation` failed at setup (`fixture 'db' not found`) and then raised `AttributeError: property 'dishes' of 'Meal' object has no setter`. | `backend/tests/test_forecast.py` requested an undefined `db` fixture instead of `db_session`, and passed read-only property `dishes` + a dict `portion_sizes` instead of JSON strings `menu_items` and `portion_sizes`. | Updated `test_forecast.py` to use `db_session` and initialize `Meal` with `menu_items=json.dumps(...)` and `portion_sizes=json.dumps(...)`. | Re-ran `pytest -v`: **49 / 49 passed** (0 errors, 0 failures). |
| **2** | Unused state `lastRefresh` in `KitchenPage.jsx` flagged by `oxlint`. | Removing the `"Connected to live backend"` status banner left `lastRefresh` / `setLastRefresh` unused. | Removed unused `lastRefresh` state and setter update in `frontend/src/pages/KitchenPage.jsx`. | Re-ran `npm run lint`: 0 errors, warnings reduced from 17 to 16. |
| **3** | Student Check-in header displayed `"Demo Student"` for `student@example.com`. | Seeded PostgreSQL user record (`id: 3`) still held `name='Demo Student'`. | Updated user record in PostgreSQL to `Hostel Student` and verified no `"demo"` strings exist in `frontend/src/` or `backend/app/`. | Verified DB row updated (`Updated: 1`). |

---

## 4. Test Execution Summary

- **Backend (`pytest -v`):** **49 passed, 0 failed, 1 warning** in `2.41s` across 9 test files (`test_auth.py`, `test_checkins.py`, `test_forecast.py`, `test_health.py`, `test_leftovers.py`, `test_meals.py`, `test_reports.py`, `test_security.py`, `test_users.py`).
- **Frontend Lint (`npm run lint`):** **0 errors, 16 warnings** in `99ms` across 39 files.
- **Frontend Build (`npm run build`):** **Passed** (`2775` modules transformed, built in `2.13s`).

---

## 5. Pending / Advisory Items

1. **Frontend Lint Warnings (16 warnings, 0 errors):** Non-blocking React Compiler / `react-hooks` advisories (`set-state-in-effect` and `Date` purity hints in page components and `foodie-wagon` reference files).
2. **Vite Bundle Size Advisory:** Production JS bundle (`825.21 kB`) exceeds Vite's default 500 kB chunk warning threshold; route-level code splitting (`React.lazy`) can be added in a future optimization pass.
3. **Starlette TestClient Warning:** `starlette.testclient` emits a deprecation notice recommending `httpx2` in a future dependency upgrade.
