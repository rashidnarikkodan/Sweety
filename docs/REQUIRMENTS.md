# Sweety – Project Requirements

## 1. Overview

Sweety is a blood glucose tracking application. Authenticated users can record up to four glucose readings per day, manage their reading history, and view daily, month-to-date, and previous-month reports.

The application uses a React frontend, a Node.js/Express REST API, and PostgreSQL.

## 2. Technology Requirements

### Frontend
- React with Vite
- pnpm
- React Router
- Axios
- React Hook Form
- Zod

### Backend
- Node.js and Express
- pnpm
- PostgreSQL using `pg`
- bcrypt-compatible password hashing
- JWT-based authentication (document the chosen token transport)
- Zod request validation
- Vitest and Supertest for tests

## 3. Functional Requirements

### FR-01: Registration
Users can register with a name, email, and password. Validate required fields and email format, prevent duplicate email addresses, and hash passwords before storing them. Never store or return plain-text passwords.

### FR-02: Login and access control
Users can log in with email and password. Reject invalid credentials, protect authenticated endpoints, and ensure users can access only their own readings.

### FR-03: Create readings
An authenticated user can create a reading with:
- Date
- Time slot
- Glucose value in mg/dL

Supported slots:
1. Morning (fasting)
2. After breakfast
3. After lunch
4. After dinner

### FR-04: View readings
Users can view their own reading history and readings for a selected date. Each reading must show its date, slot, and value.

### FR-05: Update readings
Users can update readings they own. Updates must pass the same validation as creation, including duplicate-slot and daily-limit checks.

### FR-06: Delete readings
Users can delete readings they own. Deleting a reading should make its date-and-slot combination available again.

### FR-07: Daily report
For the selected date, show:
- Highest reading
- Lowest reading
- Average reading, rounded to one decimal place
- Number of readings
- Each reading and its slot

Show a friendly empty state when no readings exist.

### FR-08: Month-to-date report
For the selected date, report from the first day of that month through the selected date, inclusive. Show highest, lowest, average (one decimal place), and reading count. Show an empty state when there are no readings.

### FR-09: Previous-month report
For the selected date, report for the entire previous calendar month. Show highest, lowest, average (one decimal place), and reading count. Show an empty state when there are no readings.

## 4. Validation Requirements

| Rule | Required error message / behaviour |
|---|---|
| Value is missing | `Please enter a glucose value.` |
| Value is not a whole number | Reject it with a clear integer-validation message. |
| Value is outside 40–600 | `Value must be between 40 and 600 mg/dl.` |
| Slot already has a reading on that date | `You already have a [slot] reading for this date.` |
| User already has four readings that date | `You can add only 4 readings per day.` |
| Date is in the future | `Date cannot be in the future.` |

The backend must enforce validation even if the frontend also validates the form. The database should enforce uniqueness for `(user_id, reading_date, time_slot)`. The daily maximum must be enforced safely when requests happen concurrently.

## 5. Reporting Rules

All report date ranges are inclusive.

| Report | Start | End |
|---|---|---|
| Daily | Selected date | Selected date |
| Month-to-date | First day of selected date's month | Selected date |
| Previous month | First day of previous calendar month | Last day of previous calendar month |

Calculate the maximum, minimum, arithmetic average rounded to one decimal place, and number of readings. Reports must include only the authenticated user's data.

## 6. Data Requirements

### Users
Each user record should contain:
- Unique ID
- Name
- Unique email
- Password hash
- Created timestamp

### Readings
Each reading record should contain:
- Unique ID
- User ID referencing the owner
- Reading date
- Time slot
- Whole-number glucose value in mg/dL
- Created timestamp
- Updated timestamp

### Integrity rules
- A reading must belong to an existing user.
- The slot must be one of the four supported values.
- The value must be an integer between 40 and 600, inclusive.
- A user cannot have duplicate readings for the same date and slot.
- All read, update, and delete operations must verify ownership.

## 7. Suggested API

The exact route names may differ; document the final API contract after implementation.

| Method | Suggested route | Purpose | Auth |
|---|---|---|---|
| POST | `/api/auth/register` | Register | No |
| POST | `/api/auth/login` | Login | No |
| POST | `/api/auth/logout` | Logout, if supported by the auth approach | Yes |
| GET | `/api/readings` | List own readings | Yes |
| POST | `/api/readings` | Create reading | Yes |
| GET | `/api/readings/:id` | Get own reading | Yes |
| PATCH | `/api/readings/:id` | Update own reading | Yes |
| DELETE | `/api/readings/:id` | Delete own reading | Yes |
| GET | `/api/reports/daily` | Daily report | Yes |
| GET | `/api/reports/month-to-date` | Month-to-date report | Yes |
| GET | `/api/reports/previous-month` | Previous-month report | Yes |

Use consistent JSON responses and appropriate HTTP status codes.

## 8. Security Requirements

- Hash passwords; never expose password hashes in API responses.
- Authenticate protected requests.
- Authorize every reading operation using the authenticated user's ID.
- Validate and normalize incoming data.
- Keep credentials and secrets in environment variables.
- Do not commit `.env` files or real credentials.
- Configure CORS for the frontend origin and use appropriate security headers.
- Apply rate limiting to authentication endpoints.

## 9. Testing Requirements

Add meaningful tests for:

### Authentication
- Successful registration and login.
- Duplicate email registration.
- Password hashing.
- Invalid credentials.
- Rejection of unauthenticated requests.

### Readings
- Valid reading creation.
- Missing, non-integer, too-low, and too-high values.
- Duplicate slot rejection.
- Fifth reading rejection.
- Future-date rejection.
- User data isolation.
- Update and delete ownership checks.

### Reports
- Correct daily statistics and reading list.
- Correct month-to-date range.
- Correct previous calendar month range.
- Average rounded to one decimal place.
- Empty report results.

## 10. Non-Functional Requirements

- Keep code readable and maintainable.
- Separate frontend, backend, and database responsibilities.
- Return clear validation errors.
- Use appropriate HTTP status codes.
- Scope all reading and report queries to the authenticated user.
- Make the UI usable on desktop and mobile.
- Document installation, database setup, environment variables, run commands, tests, and seed instructions in `README.md`.

## 11. Optional Bonus Features

Attempt these only after all required features work:
- Pagination for `GET /api/readings` using `page` and `limit`.
- Monthly glucose trend chart.
- Docker Compose for the app and PostgreSQL.
- React Testing Library tests for the reading form.
- Redis report caching with invalidation when readings change.
- BullMQ daily reminder job.
- Doctor role for viewing assigned patients' reports.

## 12. Submission Checklist

- [ ] Public GitHub repository.
- [ ] Regular, meaningful Git commits.
- [ ] Registration and login.
- [ ] Reading create, view, update, and delete.
- [ ] All validation rules enforced by the backend.
- [ ] User-level data isolation.
- [ ] Daily, month-to-date, and previous-month reports.
- [ ] Meaningful automated tests.
- [ ] `README.md` with setup and run instructions.
- [ ] `.env.example` listing every required variable without real secrets.
- [ ] Seed script creating a demo user and sample readings.
- [ ] Screenshots or a 2–3 minute screen recording.
- [ ] README Notes section covering assumptions and future improvements.

## 13. Assumptions to Document

Record the actual implementation decisions in the README:
- **Timezone:** Specify which timezone determines today's date and whether a reading is in the future. Apply it consistently.
- **Date storage:** Prefer a date-only database value for a calendar reading date rather than unnecessarily converting it through a timestamp.
- **Authentication transport:** State whether JWTs are sent using HTTP-only cookies or an authorization header.
- **Concurrent creation:** Ensure simultaneous requests cannot bypass the four-readings-per-day limit.
- **Updates:** Recheck duplicate-slot and daily-limit rules if a reading's date or slot changes.
- **Deletion:** Deleting a reading frees that date-and-slot combination.

---

This document is derived from the assignment brief. Treat suggested routes and implementation details as guidance; update this file if the implemented behaviour or technical decisions differ.
