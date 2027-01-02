# Student Assessment Bot API

[![CI](https://github.com/vishv3010/assessment-bot-api/actions/workflows/ci.yml/badge.svg)](https://github.com/vishv3010/assessment-bot-api/actions/workflows/ci.yml)

A backend API for a chat-based student quiz system. Teachers create quizzes, students answer them
through a chat webhook (the way they already use WhatsApp), and teachers see which topics their class struggles with.

This is a learning project by Vishv Patel, built with Claude as tutor and pair programmer.
It uses fake sample data only and does not copy or describe any real company system.

## What it does

- **Admins** create schools and teacher accounts.
- **Teachers** create quizzes, publish them, add classes and students, and assign quizzes with a due date.
- **Students** answer one question at a time over chat. Answers are checked on the server and never revealed.
- **Reports** show the class average, top 5 students, who has not attempted, and the weakest topics.

## How a request flows

```
Teacher (Swagger) --JSON + JWT--+
                                +--> middleware --> routes --> controllers --> services --> Prisma --> PostgreSQL
Chat platform ------webhook-----+    (guards)      (URLs)     (req / res)     (logic)
```

## Tech stack

Node.js, Express 5, PostgreSQL 16, Prisma 6, Zod, JWT, bcrypt, Helmet, Jest, Supertest, Docker, GitHub Actions, Render, Swagger UI

## Run it with Docker (one command)

```powershell
docker compose up --build
```

In a second terminal, add the sample data: `docker compose exec api npm run seed`

## Run it without Docker

You need Node.js 22 or newer and PostgreSQL 16.

1. Copy `.env.example` to `.env` and fill in your own values.
2. Then run:

```powershell
npm install
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run dev
```

Open <http://localhost:3000/api/docs> to read and try every endpoint.
The local sample logins are `teacher@example.com` and `admin@example.com`, password `Demo@1234`.

`npm run seed` **erases all data** and adds the sample data again.

## Play a quiz as a student

**In the browser:** open <http://localhost:3000/demo>, type `Hi` and answer on the phone.
This page is for demos only. It works for the three fake sample students and is off on a live server unless `DEMO_PAGE=true`.

**In the terminal:**

With the server running, in a second terminal:

```powershell
npm run chat                              # type the answers yourself
npm run chat -- +910000000002 B A B C     # send answers automatically
```

Students 1 to 3 (`+910000000001` to `+910000000003`) have not started the sample quiz. Students 4 to 8 have finished it.

## See the teacher's report

Open <http://localhost:3000/teacher> and log in as `teacher@example.com`. It shows the class average, weak topics,
top students and who has not started. It updates by itself every 3 seconds.

**Student and teacher side by side:** <http://localhost:3000/show>

## See what protects the backend

Open <http://localhost:3000/features>. Each button sends a real request: login token, changed token, roles,
input checks, rate limit and webhook secret.

## Tests

```powershell
npm test
```

The tests use a separate database (your database name plus `_test`), so your own data is safe.
GitHub Actions runs them on every pull request, together with `npm audit` and a full quiz inside Docker.

## Endpoints

| Method | Endpoint | Who |
| --- | --- | --- |
| GET | `/health` | Anyone |
| POST | `/api/auth/login` | Anyone |
| POST | `/api/auth/register` | Admin |
| GET | `/api/auth/me` | Logged in |
| GET, POST | `/api/schools` | Admin |
| GET, POST | `/api/quizzes` | Teacher |
| GET, PATCH, DELETE | `/api/quizzes/:id` | Teacher |
| POST | `/api/quizzes/:id/questions` | Teacher |
| GET, POST | `/api/classes` | Teacher |
| POST | `/api/classes/:id/students` | Teacher |
| POST | `/api/assignments` | Teacher |
| POST | `/api/webhook/chat` | Chat platform (secret header) |
| GET | `/api/reports/classes/:id` | Teacher |
| GET | `/api/reports/classes/:id/topics` | Teacher |
| GET | `/api/docs` | Anyone |

Every response has the same shape: `{ "success": true, "data": ... }` or `{ "success": false, "error": ... }`.

## Deploy to Render

1. In the Render dashboard choose **New > Blueprint** and pick this repository. `render.yaml` creates the API and its database, and Render generates the secrets.
2. Add sample data from your own computer. Copy the database's **External Database URL** from Render, choose a new password, and run this in a separate PowerShell window:

```powershell
$env:DATABASE_URL = "paste-the-external-url"
$env:SEED_PASSWORD = "choose-a-new-password"
npm run seed
```

3. Close that window afterwards, so later commands don't touch the live database.

After that, every merge to `main` is deployed automatically once GitHub Actions passes.

On Render's free plan the server sleeps after 15 minutes without traffic, so the first request can take about a minute. The free database expires 30 days after it is created.
