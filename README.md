# CivicDesk

A Dockerized civic complaint system for filing reports, assigning officers and tracking cases on a Kanban board.

![Node.js 22](https://img.shields.io/badge/Node.js-22-417E38) ![React 19](https://img.shields.io/badge/React-19-087EA4) ![MySQL 8.4](https://img.shields.io/badge/MySQL-8.4-00618A) ![Docker Compose](https://img.shields.io/badge/Docker-Compose-1D63ED)

[Getting started](#getting-started) · [Complaint lifecycle](#complaint-lifecycle) · [API overview](#api-overview) · [Known limitations](#roadmap-and-known-limitations)

## Overview

Citizens use a public portal to submit incidents and check progress. Police use a separate portal to prioritize complaints, coordinate assignments and record internal notes. The project began in 2025 as a criminal record and complaint system. The rewrite separates the two user interfaces while keeping one Express API and one MySQL database.

> **Before you run CivicDesk**, review the two SQL errors that block database initialization and complaint creation. Apply the [local corrections](#prepare-the-sql) before starting. Use synthetic data only. See [Security](#security) for current access limits.

## Features

| Role | Capabilities |
| --- | --- |
| **Citizen** | Register, sign in with an Aadhaar number, report an incident with a date, location and severity, attach evidence and track personal complaints. |
| **Police** | Drag complaints between board columns, set assessed severity, assign available officers, review evidence and keep internal notes. Browse team members and criminal records. |
| **System** | Track assignment history, prevent concurrent assignment of the same available officer and release officers when a complaint is resolved or closed. |

## Tech stack

| Layer | Technologies |
| --- | --- |
| Citizen and police portals | React 19, React Router, Vite 8, Tailwind CSS 4 |
| API | Node.js 22, Express 4, ES modules, Zod 4 |
| Authentication and request handling | bcrypt, jsonwebtoken, cookie-parser, cors, express-rate-limit |
| Data and files | MySQL 8.4, mysql2 promise pool, Multer, UUID |
| Local development | Docker Compose, nodemon, Vite dev servers |

## Architecture

```mermaid
flowchart LR
    C["Citizen portal · 3001"] -->|HTTP| A["Express API · 8000"]
    P["Police portal · 3002"] -->|HTTP| A
    A -->|mysql2| D[("MySQL · 3306")]
    A -->|Multer| F["Upload volume"]
```

- [frontend-public-main/src](frontend-public-main/src) contains the citizen dashboard, filing form and complaint history.
- [frontend-police-main/src](frontend-police-main/src) contains the board, complaint details and team and record views.
- [backend-main/index.js](backend-main/index.js) mounts four routers. Middleware checks sessions, roles and request bodies. The API follows an MVC-style layout with React views, Express controllers and SQL helpers in [query/](backend-main/query). The evidence controller queries the pool directly.
- [docker-compose.yml](docker-compose.yml) runs four services. The `mysql_data` and `backend_uploads` volumes persist rows and files separately. MySQL stores file URLs.

## Database schema

Compose initializes an empty MySQL data directory with [schema.sql](backend-main/db/schema.sql). The older `all.sql` uses a different schema and is not part of startup.

| Table | Purpose |
| --- | --- |
| `citizens` | Citizen identity, contact information and password hash. |
| `police` | Officer profile, login ID, password hash and availability flag. |
| `complaints` | Incident details, filing citizen, reported and assigned severity, status and timestamps. |
| `complaint_assignments` | Officer assignments with start and release times. |
| `complaint_evidence` | File URLs, uploader references, evidence type and upload time. |
| `complaint_comments` | Timestamped internal notes linked to an officer and a complaint. |
| `criminal_records` | Independent arrest, sentence and custody records with no complaint foreign key. |

```mermaid
erDiagram
    citizens ||--o{ complaints : files
    complaints ||--o{ complaint_assignments : has
    police ||--o{ complaint_assignments : receives
    complaints ||--o{ complaint_comments : contains
    police ||--o{ complaint_comments : writes
    complaints ||--o{ complaint_evidence : includes
    citizens |o--o{ complaint_evidence : uploads
    police |o--o{ complaint_evidence : uploads
    criminal_records {
        int id PK
    }
```

## Complaint lifecycle

**Pending → In Progress → Resolved → Closed**

The board shows four stages. Officers can drag cards between columns in any order. The API checks the status value but allows stages to be skipped.

1. **File.** The API defaults reports from the citizen form to Pending. The portal uploads evidence in a separate request after receiving the complaint ID. The API takes the complainant's name and ID from the session. Reported and police-assigned severity are separate fields.
2. **Assign.** A complaint can have several officers. Each officer can have one active assignment. The [assignment transaction](backend-main/query/policeQueries.js) locks the officer row with `SELECT … FOR UPDATE`, rejects a busy officer with HTTP 409, inserts the assignment and sets `is_busy` before committing.
3. **Investigate.** **Assignment leaves the status unchanged.** An officer moves the card to In Progress separately. Officers can add police-only notes and set severity to Low, Medium, High or Critical.
4. **Release.** After saving Resolved or Closed, the controller starts a separate transaction to timestamp active assignments and clear the officers' busy flags. Manual unassignment also releases **all** active officers on the complaint.

## Security

| Control | Current behavior |
| --- | --- |
| Authentication | bcrypt hashes passwords with cost 10. Login sets a 24-hour JWT in the `HttpOnly` cookie `token`. Protected routes verify the token and check the role. |
| Cookies and CORS | `SameSite=Lax` in development and testing. Production uses `SameSite=None` with `Secure`. Credentialed browser requests allow `http://localhost:3001` and `http://localhost:3002`. Requests without an Origin header are accepted. |
| Rate limits | Per IP over 15 minutes, 1,000 requests globally and 15 unsuccessful requests shared across login and registration routes. |
| Validation | Zod validates backend configuration and selected request bodies. SQL calls use parameter placeholders for values. |
| Uploads | Multer writes UUID-based filenames to disk. Each file is limited to 5 MiB. Evidence accepts up to five files per request. |

### Access limits

- Anyone can register as an officer. Only police sessions can read or write complaint comments.
- `/complaint/mine` filters by citizen ID. The detail and evidence handlers do not check whether the citizen owns the complaint. The [evidence query](backend-main/controllers/evidence.js) returns all uploads for the complaint, regardless of uploader.
- Express serves files under `/uploads` without authentication. The [upload middleware](backend-main/middlewares/upload.js) defines MIME filters but does not pass them to Multer as `fileFilter`. The controller labels every evidence file as `photo`.
- The Express app has no Helmet or dedicated CSRF middleware.

## Getting started

Install Git and Docker with the Compose plugin. Start the Docker daemon. The setup commands use Bash, Perl for two local SQL corrections and OpenSSL to generate credentials. Run commands from the repository root after cloning.

```bash
git clone https://github.com/Sujal-s-patil/civicDesk.git
cd civicDesk
printf '\n/.env\n' >> .git/info/exclude
```

The last command keeps the root `.env` out of commits in this clone.

### Prepare the SQL

On a fresh checkout, run these commands **before the first database start**. They edit two source files locally. The first adds a missing comma after `assigned_severity`. The second gives the ten-column complaint insert ten placeholders.

```bash
perl -pi -e 's/^(\s*assigned_severity\s+ENUM\([^)]+\))$/$1,/' backend-main/db/schema.sql
perl -pi -e 's/VALUES \(\?(,\?){8}\)/VALUES (?,?,?,?,?,?,?,?,?,?)/' backend-main/query/complaintQueries.js
git diff -- backend-main/db/schema.sql backend-main/query/complaintQueries.js
```

### Configure the environment

Create a root `.env` with the five keys from [.env.example](.env.example). Run this once in a fresh clone. If you already have a configuration, keep it and check the table below.

```bash
(
  set -eC
  umask 077
  app_password=$(openssl rand -hex 24)
  root_password=$(openssl rand -hex 24)
  signing_key=$(openssl rand -hex 32)
  cat > .env <<EOF
MYSQL_USER=civic_app
MYSQL_DATABASE=civic_desk
MYSQL_PASSWORD=$app_password
MYSQL_ROOT_PASSWORD=$root_password
SECRET_KEY=$signing_key
EOF
)
```

| Root variable | Value or requirement |
| --- | --- |
| `MYSQL_USER` | Non-root application user, for example `civic_app`. |
| `MYSQL_DATABASE` | Set to `civic_desk` because the initialization script explicitly selects it. |
| `MYSQL_PASSWORD` | Application user's password, at least 8 characters. |
| `MYSQL_ROOT_PASSWORD` | Separate MySQL root password for initialization and the health check. |
| `SECRET_KEY` | JWT signing secret, at least 10 characters. Use a long random value. |

Compose supplies the remaining settings or relies on application defaults.

| Variable | Source and purpose |
| --- | --- |
| `DB_HOST` | `database` inside Compose or `127.0.0.1` locally. Minimum 5 characters. |
| `DB_USER`, `DB_PASSWORD`, `DB_NAME` | Backend equivalents of `MYSQL_USER`, `MYSQL_PASSWORD` and `MYSQL_DATABASE`. Database names require at least 5 characters. |
| `PORT` | Positive API port, set to `8000`. |
| `NODE_ENV` | Backend cookie mode. Defaults to `development`, also accepts `testing` and `production`. |
| `VITE_API_URL` | Browser API base URL for both portals, set to `http://localhost:8000`. |
| `CHOKIDAR_USEPOLLING` | Compose sets `true` for both development servers to request file polling. |
| `REACT_APP_API_URL` | Legacy fallback referenced by the police client. Use `VITE_API_URL` with Vite. |
| `MODE` | Vite-provided mode used by the police environment shim. No manual setting needed. |

### Start the stack

```bash
docker compose config --quiet
docker compose up --build
```

Compose waits for the MySQL health check before starting the API. Open the portals using `localhost` so their origins match the CORS allowlist.

| Service | Host address | Container port |
| --- | --- | --- |
| Citizen portal | [localhost:3001](http://localhost:3001) | 3001 |
| Police portal | [localhost:3002](http://localhost:3002) | 3000 |
| API | [localhost:8000](http://localhost:8000) | 8000 |
| MySQL | `127.0.0.1:3306` | 3306 |

### Create the first accounts

The active schema creates no users. There is no separate admin role or seed command. For each account, enter a synthetic 12-digit Aadhaar number, an email address and a 10-digit test phone number starting with 6–9. Skip the optional photo on both forms because the upload endpoint requires a session.

1. Open [police registration](http://localhost:3002/register). Fill in the text fields, including email, speciality and description. Use at least five characters for the police ID, full name, address, city and state. Sign in with the police ID and password.
2. In another browser profile, open [citizen registration](http://localhost:3001/register). Sign in with the 12-digit test Aadhaar number and password. Both portals use the same API cookie, so separate profiles keep the sessions independent.
3. File a test complaint, refresh the police board, assign an officer and move the card to In Progress. Refresh the citizen's complaint list to confirm the status change.

Stop the stack with `docker compose down`. The named volumes persist.

## Running without Docker

Use Node.js 22.12 or later in the 22.x series, npm, MySQL 8.4 on port 3306 and the MySQL CLI. Complete the clone, SQL corrections and root `.env` setup above. Start with an empty local database and an application user matching `MYSQL_USER` and `MYSQL_PASSWORD` with access to `civic_desk`.

From the repository root, import the schema once as a MySQL administrator. The Bash commands assume the locally generated `.env` above. Only source a file you created and trust.

```bash
mysql -u root -p < backend-main/db/schema.sql
(
  source ./.env
  export DB_HOST=127.0.0.1 DB_USER="$MYSQL_USER" DB_PASSWORD="$MYSQL_PASSWORD"
  export DB_NAME="$MYSQL_DATABASE" SECRET_KEY PORT=8000 NODE_ENV=development
  cd backend-main && npm ci && npm run dev
)
```

In two more terminals, start each portal from the repository root. Override the police Vite port to match the API's allowed origin.

```bash
cd frontend-public-main && npm ci && VITE_API_URL=http://localhost:8000 npm run dev -- --port 3001
```

```bash
cd frontend-police-main && npm ci && VITE_API_URL=http://localhost:8000 npm run dev -- --port 3002
```

## API overview

The API listens at `http://localhost:8000`. Send the `token` cookie for protected routes. **Either** means a citizen or police session. Request bodies use JSON except for the two multipart upload endpoints.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/` | Public | Return the API greeting. |
| GET | `/uploads/*` | Public | Serve a stored file by path. |
| POST | `/citizen/register` | Public | Create a citizen account. |
| POST | `/citizen/login` | Public | Sign in with `aadhar_card` and password. |
| GET | `/citizen/profile` | Citizen | Return the verified session claims. |
| POST | `/police/register` | Public | Create an officer account. |
| POST | `/police/login` | Public | Sign in with the police ID code and password. |
| GET | `/police/team` | Police | List officers and availability. |
| GET | `/police/:id` | Police | Read an officer by numeric ID. |
| PUT | `/police/assign` | Police | Assign one officer using `complaint_id` and numeric `police_id` (the `police.id` key). |
| PUT | `/police/unassign` | Police | Release all active officers for `complaint_id`. |
| POST | `/complaint/create` | Citizen | File a complaint and return its ID. |
| GET | `/complaint/mine` | Citizen | List the signed-in citizen's complaints, newest ID first. |
| GET | `/complaint/get` | Police | List all complaints for the board. |
| GET | `/complaint/:id` | Either | Fetch one complaint. |
| PUT | `/complaint/status` | Police | Set `status` for `complaint_id`. |
| PUT | `/complaint/severity` | Police | Set `assigned_severity` for `complaint_id`. |
| PUT | `/complaint/comment` | Police | Append a note using `complaint_id`, `police_id` and `comment`. |
| GET | `/complaint/:id/comments` | Police | List internal notes. |
| POST | `/complaint/evidence` | Either | Upload multipart `complaint_id` and one to five `photos` files. |
| GET | `/complaint/:id/evidence` | Either | List evidence metadata and file links. |
| POST | `/complaint/photo` | Either | Upload one multipart `photo` and return its URL. |
| POST | `/criminal/register` | Police | Create a criminal record. |
| GET | `/criminal/records` | Police | List records by creation date, newest first. |
| POST | `/criminal/search` | Police | Search by partial `name`. |
| GET | `/criminal/:id` | Police | Read one criminal record. |

## Troubleshooting

### `getaddrinfo EAI_AGAIN database`

The backend could not resolve the Compose service name `database`. Check both services and the database startup log.

```bash
docker compose ps -a
docker compose logs --tail=80 database backend
```

Inside Compose, keep `DB_HOST=database` and attach both services to `civic_desk_network` as defined in the Compose file. Correct any database initialization errors first. If name resolution still fails, recreate the project network and containers while keeping the named volumes.

```bash
docker compose down
docker compose up --build
```

For a backend running on the host, use `DB_HOST=127.0.0.1` instead.

### Other startup and filing issues

| Symptom | What to check |
| --- | --- |
| Missing tables after a failed first run | MySQL runs initialization scripts only on an empty data directory. Apply the SQL correction and use a fresh development volume or repair the existing schema after backing it up. Restarting alone will not replay the script. |
| Complaint creation returns HTTP 500 | Check that the complaint insert has ten placeholders, including one for `reported_severity`. |
| Evidence upload fails after filing | Check the complaint list before resubmitting. The complaint may already exist. Check the five-file and 5 MiB per-file limits. |
| Invalid environment configuration | Check the minimum lengths above. Compose maps root `MYSQL_*` settings to backend `DB_*` settings. |
| Browser reports a CORS error | Use `localhost:3001` and `localhost:3002`. The older `README.Docker.md` lists obsolete host ports and a different init file. |

## Screenshots

Planned views include the citizen filing form, complaint history and police Kanban board.

<!-- add screenshot -->
<!-- Use synthetic data in all screenshots. -->

## Roadmap and known limitations

The Compose stack runs Vite and nodemon for local development. Suggested next steps follow.

- [ ] Correct both SQL statements in source and test a fresh database through complaint filing.
- [ ] Add automated tests for concurrent assignments, officer release and citizen access boundaries.
- [ ] Restrict officer enrollment, enforce complaint ownership and protect file downloads.
- [ ] Connect upload type filters, support registration photos and add CSRF protection and HTTP security headers.

## Author

**Sujal Patil** · [sujalpatil.dev](https://sujalpatil.dev) · [GitHub](https://github.com/Sujal-s-patil)
