# FoodBridge — Smart Food Donation & Redistribution Platform

**FoodBridge** connects restaurants, hotels, hostels, event organizers, grocery stores, and individuals who have surplus food with verified NGOs, volunteer couriers, and community receivers.

## Technology Stack

- **Frontend (`frontend/`)**: React.js, JavaScript, Tailwind CSS, React Router, Axios, Lucide React, Leaflet + OpenStreetMap, STOMP/SockJS
- **Backend (`backend/`)**: Java 21, Spring Boot 3.4, Spring Security + JWT, Spring Data MongoDB, WebSocket, JavaMailSender, Cloudinary
- **AI Microservice (`ai-service/`)**: Python, Flask, NumPy (optional ML scoring module)
- **Database**: MongoDB Atlas (`users`, `donations`, `donationRequests`, `volunteerAssignments`, `notifications`, `receivers`, `distributionRecords`, `reports`, `impactStatistics`)
- **Deployment**: Vercel (`frontend/vercel.json`) or Render (`render.yaml`)

## Roles & Workflows

1. **DONOR**: Create/edit/delete eligible surplus food listings with food safety fields and Cloudinary photos; accept or reject NGO requests; track pickups.
2. **NGO** *(Admin approval required)*: Search & filter available donations by category, distance, and nearest expiry; view smart-match scores; request food; assign volunteers; confirm collection & distribution; publish receiver schedules; report unsafe food.
3. **VOLUNTEER** *(Admin approval required)*: View assigned delivery tasks with pickup/delivery map routes and donor/NGO contacts; accept/reject tasks; confirm pickup and delivery.
4. **RECEIVER**: View upcoming NGO distribution locations & schedules; privately register interest (personal details are never exposed publicly).
5. **ADMIN**: View platform statistics; approve/reject NGO & volunteer accounts; suspend fraudulent accounts; monitor all donations/requests; resolve safety reports.

## Food Safety Disclaimer

FoodBridge verifies preparation/expiry timestamps, enforces storage-window rules, automatically marks overdue donations as `EXPIRED`, and supports unsafe-food reporting. **FoodBridge is not a food safety certification authority**—all parties must independently inspect food quality prior to consumption.

## Local Setup (One-Command Startup)

Copy `backend/.env.example` to `backend/.env` and set your `MONGODB_URI` and `JWT_SECRET` (plus `MAIL_*` for OTPs and `CLOUDINARY_*` for hosted photos), then run **one command** from the project root:

```powershell
npm start
```
*(Or run `.\start-foodbridge.ps1` / double-click `start-foodbridge.bat`.)*

This starts:
- **React Frontend**: `http://localhost:5173`
- **Spring Boot Backend**: `http://localhost:8080`
- **Flask AI Service**: `http://localhost:5001` (when `ai-service/.venv` is present)

The launcher rebuilds changed backend sources. Use `npm run start:rebuild` to force repackaging. Stop the running instance first.

For integration tests, start a disposable local MongoDB on port 27028, build the backend JAR, then run `node backend/smoke.mjs` with Node 22 or newer. It starts a separate API on port 18081 and creates a unique database per run. Discard the temporary MongoDB instance after testing.

### Email delivery and photo uploads

The Windows launcher reads `backend/.env`. Restart it after editing the file. Keep credentials out of version control. When launching Maven directly, export these settings before starting Spring Boot.

- Set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` and a verified sender in `MAIL_FROM`. Use the SMTP credential issued by your mail provider. The defaults use STARTTLS on port 587. For implicit TLS on port 465, set `MAIL_SSL=true` and `MAIL_STARTTLS=false`.
- Registration and password resets need a working mail sender. They return a service error if delivery fails. The verification screen can request a new code after one minute. Codes expire after 15 minutes. Keep `MAIL_PREVIEW=false` on every shared deployment. Preview mode exposes codes in API responses and is only for isolated development without SMTP.
- Set all three `CLOUDINARY_*` values for hosted uploads. Leaving all three empty enables inline storage. Donors can upload JPEG, PNG, GIF or WebP photos up to 10 MB. Removing a photo from a draft does not delete the hosted file.
- The integration suite uses a local SMTP inbox and tests delivery and rejection without sending external email. With the three Cloudinary variables exported, `node backend/smoke.mjs --cloudinary` also uploads a small test GIF to the configured account and verifies its downloaded bytes. Each live run leaves one test image in `foodbridge/donations`.

### Manual Service Commands (Optional)

### Backend (`backend/`)
Copy `backend/.env.example` to `backend/.env`, set `MONGODB_URI`, `JWT_SECRET`, and the `CLOUDINARY_*` / `MAIL_*` settings above, then run:
```powershell
cd backend
mvn test
mvn spring-boot:run
```

### Frontend (`frontend/`)
Copy `frontend/.env.example` to `frontend/.env` (`VITE_API_BASE_URL=http://localhost:8080`), then run:
```powershell
cd frontend
npm install
npm run dev
```

## Demo accounts

Set `SEED_DEMO=true` in `backend/.env` only for an isolated development database. It defaults to false. Existing accounts are left unchanged.

Password for all seeded accounts: **`FoodBridge@123`**

- Donor: `donor@foodbridge.org`
- NGO: `ngo@foodbridge.org` / `sunrise@foodbridge.org`
- Volunteer: `volunteer@foodbridge.org`
- Receiver: `receiver@foodbridge.org`
- Admin: `admin@foodbridge.org`

## Deployment

- **Backend (Render)**: Deploy [`backend/Dockerfile`](backend/Dockerfile) or use [`render.yaml`](render.yaml). Set `MONGODB_URI`, `JWT_SECRET`, `CLOUDINARY_*`, `MAIL_*`, and `CORS_ALLOWED_ORIGINS`.
- **Frontend (Vercel or Render)**: Deploy `frontend/` with root directory `frontend`, build command `npm run build`, output directory `dist`, and `VITE_API_BASE_URL` pointing to your backend URL.
