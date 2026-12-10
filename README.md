# Sweety -- Blood Glucose Tracker

Sweety is a full-stack blood glucose tracking application that helps
users record, manage, and review their daily glucose readings. Users can
add up to four readings per day across predefined time slots and view
daily, month-to-date, and previous-month reports.

## Features

-   User registration and login.
-   Password hashing with `bcrypt`.
-   User-specific reading access.
-   Create, view, update, and delete glucose readings.
-   Four daily reading slots:
    -   Morning (fasting)
    -   After breakfast
    -   After lunch
    -   After dinner
-   Reading validation:
    -   Required whole-number value between 40 and 600 mg/dL.
    -   One reading per slot per day.
    -   Maximum of four readings per day.
    -   Future dates are not allowed.
-   Reports showing the highest, lowest, average, and number of
    readings:
    -   Daily report for a selected date.
    -   Month-to-date report from the first day of the selected month
        through the selected date.
    -   Monthly report for the entire previous calendar month.
-   Seed script with a demo user and sample readings.

## Tech Stack

### Frontend

-   React
-   Vite
-   JavaScript
-   pnpm

### Backend

-   Node.js
-   Express
-   JavaScript
-   pnpm

### Database

-   PostgreSQL

### Authentication and testing

-   bcrypt for password hashing
-   Add the testing libraries used by the project here.

## Project Structure

``` text
sweety/
├── client/                 # React frontend
├── server/                 # Express API
├── docs/                   # Documents
├── .gitignore
└── REAMDE.md
```

Update this tree if the actual project structure changes.

## Prerequisites

Install the following before running the project:

-   Node.js (use a supported LTS release).
-   pnpm.
-   PostgreSQL.

Check your installed versions:

``` bash
node --version
pnpm --version
psql --version
```

## Getting Started

### 1. Clone the repository

``` bash
git clone https://github.com/rashidnarikkodan/sweety.git
cd sweety
```

### 2. Configure PostgreSQL

Create a PostgreSQL database for the application:

``` sql
CREATE DATABASE sweety;
```

### 3. Configure environment variables

Create the required environment file(s) from the example:

``` bash
cp .env.example server/.env
```

If the client requires environment variables, create `client/.env` as
well and document its variables in `.env.example` or a separate
`client/.env.example`.

Never commit real credentials, secrets, or production environment files.

### 4. Install dependencies

Install frontend and backend dependencies separately:

``` bash
pnpm --dir client install
pnpm --dir server install
```

### 5. Start the backend

``` bash
pnpm --dir server dev
```

### 6. Start the frontend

Open another terminal:

``` bash
pnpm --dir client dev
```

Vite will print the local frontend URL in the terminal. Open that URL in
your browser.

> These commands assume the `client` and `server` packages define a
> `dev` script. Keep the commands aligned with the scripts in each
> `package.json`.

## Environment Variables

The following is an example of the configuration the application may
need. Keep `.env.example` synchronized with the variables actually read
by the application.

### Server (`server/.env`)

``` env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:your_password@localhost:5432/sweety
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
```

### Client (`client/.env`)

``` env
VITE_API_URL=http://localhost:5000/api
```

Use local development values only. Do not put secrets in client-side
environment variables; Vite exposes `VITE_` variables to browser code.

## Database Rules

A reading belongs to one user and contains a date, a time slot, and a
glucose value in mg/dL.

The application enforces these rules:

-   The glucose value must be a whole number between 40 and 600.
-   A user can have only one reading for a given date and time slot.
-   A user can have no more than four readings per date.
-   A reading date cannot be in the future.
-   Users can access only their own readings.

Duplicate slot prevention should also be enforced with a database unique
constraint on the user, reading date, and time slot. The daily maximum
should be enforced safely in the backend, including when requests happen
concurrently.

## API

Document the implemented endpoints here as they are added. Include the
HTTP method, route, authentication requirement, purpose, and relevant
request/response examples.

Suggested endpoint groups:

-   Authentication: registration and login.
-   Readings: list, create, get, update, and delete.
-   Reports: daily, month-to-date, and previous-month summaries.

## Running Tests

Run the test scripts from the relevant package directory:

``` bash
pnpm --dir server test
pnpm --dir client test
```

These commands assume the corresponding packages define a `test` script.
Update them to match the actual scripts and test tools configured in
each `package.json`.

## Seed Data

A seed script should create a demo user and sample readings.

After implementing the seed script, document its exact command here, for
example:

``` bash
pnpm --dir server seed
```

Use the demo credentials printed or documented by the seed process. Do
not use real personal credentials.

## Screenshots / Demo

Add application screenshots or a short 2--3 minute screen recording here
before submission.

Suggested demonstration flow:

1.  Register or log in.
2.  Add readings in different time slots.
3.  Show validation for a duplicate slot or invalid value.
4.  Edit and delete a reading.
5.  View daily, month-to-date, and previous-month reports.
6.  Confirm that a user cannot access another user's readings.

## Notes

### Assumptions and technical decisions

-   Each reading is associated with an authenticated user.
-   The four available time slots are fixed: Morning (fasting), After
    breakfast, After lunch, and After dinner.
-   A user can record at most one reading in each slot per calendar day.
-   A user can record at most four readings per calendar day.
-   Glucose values are stored as whole numbers in mg/dL and must be
    between 40 and 600, inclusive.
-   Future reading dates are rejected.
-   The daily report covers only the selected date.
-   The month-to-date report starts on the first day of the selected
    date's month and ends on the selected date.
-   The monthly report covers the entire previous calendar month.
-   Date and timezone handling should be consistent across the API,
    database, and frontend. Document the timezone selected by the
    implementation here.

Revise these assumptions if the implementation uses different behaviour.

### Improvements with more time

-   Add a glucose trend chart for the selected month.
-   Add pagination and filtering to reading history.
-   Expand automated tests for API validation, authentication, and
    concurrent reading creation.
-   Add Docker Compose for local application and PostgreSQL setup.
-   Cache frequently requested reports and invalidate the cache when
    readings change.
-   Improve accessibility and add further responsive UI refinements.

## Development Notes

-   Keep frontend and backend dependencies isolated in their respective
    `package.json` files.
-   Use `pnpm` for installing dependencies and running package scripts.
-   Never commit `.env` files, database passwords, JWT secrets, or other
    credentials.
-   Update this README whenever setup commands, environment variables,
    scripts, or implementation decisions change.
