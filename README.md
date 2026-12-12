
# Sweety – Blood Glucose Tracker

Sweety is a web application that helps users record, manage and review their daily blood glucose readings.

Users can securely create an account, record up to four readings per day, manage their reading history and view daily and monthly reports.

## Features

### Authentication
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- Each user can access only their own readings.

### Glucose Reading Management
- Add, view, edit and delete readings.
- Four daily time slots:
  - Morning (fasting)
  - After breakfast
  - After lunch
  - After dinner
- Glucose values must be whole numbers between 40 and 600 mg/dL.
- One reading per time slot per day.
- Future dates are not allowed.

### Reports
- Daily glucose report.
- Month-to-date report.
- Previous monthly report.
- Highest, lowest and average readings.
- Total number of readings.
- Daily reading details and empty states.

## Technology Stack

**Frontend**
- React.js
- Vite
- JavaScript
- Axios
- React Router
- Lucide React
- CSS

**Backend**
- Node.js
- Express.js
- PostgreSQL
- bcrypt
- JSON Web Tokens
- pg

**Testing**
- Node.js Test Runner
- Supertest

## Project Structure

```text
Sweety-Blood-Glucose-Tracker/
│
├── client/
│   ├── public/
│   └── src/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── services/
│       ├── App.jsx
│       └── main.jsx
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── app.js
│   │   ├── server.js
│   │   └── seed.js
│   │
│   ├── api.test.js
│   ├── package.json
│   └── .env.example
│
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js and npm
- PostgreSQL
- Git
- VS Code (recommended)

## Installation

### 1. Clone the repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd Sweety-Blood-Glucose-Tracker
```

### 2. Install backend dependencies

```bash
cd server
npm install
```

### 3. Configure environment variables

Create a `.env` file inside the server directory using `.env.example` as a reference.

Required variables:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=sweety_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password

JWT_SECRET=your_long_random_secret

CLIENT_URL=http://localhost:5173
```

Never commit your actual `.env` file or database credentials.

### 4. Set up PostgreSQL

Create a PostgreSQL database named:

```sql
CREATE DATABASE sweety_db;
```

Create the `users` and `readings` tables using the database schema provided in the project documentation.

### 5. Seed demo data

From the server directory:

```bash
npm run seed
```

This creates a demo account and sample glucose readings.

### 6. Start the backend

```bash
npm run dev
```

Backend URL:

http://localhost:5000

### 7. Install frontend dependencies

Open another terminal:

```bash
cd client
npm install
```

### 8. Start the frontend

```bash
npm run dev
```

Frontend URL:

http://localhost:5173

## Demo Account

The seed script creates the following demonstration account:

| Field | Value |
|---|---|
| Email | demo@sweety.com |
| Password | SweetyDemo123 |

These credentials are intended for local demonstration only.

## API Documentation

All protected endpoints require a JWT authorization header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/auth/register | Register a user |
| POST | /api/auth/login | Login |
| GET | /api/auth/me | Get authenticated user |

### Readings

| Method | Endpoint | Description |
|---|---|---|
| POST | /api/readings | Add a reading |
| GET | /api/readings | Get user's readings |
| GET | /api/readings?date=YYYY-MM-DD | Filter by date |
| PUT | /api/readings/:id | Update a reading |
| DELETE | /api/readings/:id | Delete a reading |

### Reports

| Method | Endpoint | Description |
|---|---|---|
| GET | /api/reports/daily?date=YYYY-MM-DD | Daily report |
| GET | /api/reports/month-to-date?date=YYYY-MM-DD | Month-to-date report |
| GET | /api/reports/monthly?date=YYYY-MM-DD | Previous monthly report |

## Database Design

### Users Table

Stores registered user information.

- id
- name
- email
- password_hash
- created_at

### Readings Table

Stores users' glucose readings.

- id
- user_id
- reading_date
- time_slot
- glucose_value
- created_at
- updated_at

Database constraints prevent duplicate time slots and invalid glucose values.

## Running Tests

From the server directory:

```bash
npm test
```

The automated integration tests cover:

- User registration.
- User login.
- Authentication protection.
- Adding glucose readings.
- Duplicate reading prevention.
- Invalid glucose values.
- Future-date validation.
- Viewing readings.
- Editing readings.
- Daily reports.
- Month-to-date reports.
- Previous monthly reports.
- Deleting readings.

## Assumptions and Future Improvements

### Assumptions
- Each user manages their own glucose readings.
- A maximum of four readings can be recorded per day.
- Each time slot can contain only one reading per day.
- Glucose readings are stored in mg/dL.
- Daily date validation uses the Asia/Kolkata timezone.

### Future Improvements
- Glucose trend charts.
- Pagination for reading history.
- Docker-based deployment.
- Automated frontend tests.
- Doctor and patient access management.
- Optional daily reading reminders.

## Project Purpose

This project was developed as part of the Junior Full Stack Developer technical assessment at Kenpath.

The objective was to build a functional full-stack application using React, Node.js, Express and PostgreSQL.
