# FoodBridge — Smart Food Donation & Redistribution Platform

FoodBridge connects surplus food donors (restaurants, caterers, supermarkets) with verified NGOs/shelters and volunteer couriers using AI spoilage-risk prioritization, geospatial matching, real-time WebSocket dispatch alerts, and environmental impact analytics.

## Architecture

| Service | Tech Stack | Directory | Default Port |
| --- | --- | --- | --- |
| **Frontend** | React.js, HTML5, CSS3, JavaScript (Vite), STOMP/SockJS, Google Maps API | [`frontend/`](frontend/) | `5173` |
| **Backend API** | Java 21, Spring Boot 3.4, Spring Data MongoDB, Spring Security + JWT, WebSocket, Cloudinary | [`backend/`](backend/) | `8080` |
| **AI Microservice** | Python, Flask, NumPy, Gunicorn (Spoilage Risk, Smart Matching, Impact Forecast) | [`ai-service/`](ai-service/) | `5001` |
| **Database** | MongoDB (local or MongoDB Atlas) | — | `27017` |

## Key Features

- **Role-Based JWT Authentication (`DONOR`, `NGO`, `VOLUNTEER`, `ADMIN`)**: Spring Security stateless JWT auth with BCrypt password hashing and seeded demo profiles (`FoodBridge@123`).
- **AI Expiry & Spoilage Risk Prioritization**: Flask AI service evaluates food category, storage condition (`AMBIENT`, `HEATED_HOLDING`, `REFRIGERATED`, `FROZEN`), remaining safe hours, and batch age to produce a 0–100 urgency score (`CRITICAL`, `HIGH`, `MEDIUM`, `LOW`).
- **Smart Donor-to-NGO Matching & Volunteer Dispatch**: Multi-factor Haversine proximity, shelter capacity fit, category/dietary alignment, and volunteer ETA ranking.
- **Real-Time WebSocket Alerts**: STOMP over SockJS (`/ws`) pushes new surplus posts, NGO claims, and delivery updates immediately to connected dashboards.
- **Cloudinary Media Upload**: Uploads surplus food photos via `/api/media/upload` (with automatic inline preview fallback when Cloudinary credentials are unset).
- **Google Maps & Live Geospatial Rescue Map**: Renders Google Maps markers when `VITE_GOOGLE_MAPS_API_KEY` is provided, and an interactive SVG geospatial rescue map out of the box.
- **Impact Analytics**: Tracks meals rescued (`~0.45 kg/meal`), CO2 emissions prevented, embedded water footprint saved, and category volume breakdowns.

## Quick Start (Local Development)

### 1. Run the Python Flask AI Service
```bash
cd ai-service
pip install -r requirements.txt
python app.py
```

### 2. Run the Java Spring Boot Backend
Ensure MongoDB is running (or set `MONGODB_URI` to a MongoDB Atlas cluster):
```bash
cd backend
mvn spring-boot:run
```

### 3. Run the React.js Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. If the backend is not running yet, the frontend automatically enters interactive **Demo Mode** so you can explore every portal immediately.

## Docker Compose (Full Stack)

```bash
docker compose up --build
```

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- Flask AI Service: `http://localhost:5001`
- MongoDB: `mongodb://localhost:27017/foodbridge`

## Deployment

- **Render**: Use [`render.yaml`](render.yaml) as a Render Blueprint (`foodbridge-ai`, `foodbridge-backend`, `foodbridge-frontend`), supplying your `MONGODB_URI` (MongoDB Atlas) and Cloudinary keys.
- **AWS**: Use the multi-stage `Dockerfile`s in `backend/`, `ai-service/`, and `frontend/` with AWS ECS/Fargate or Elastic Beanstalk + MongoDB Atlas, S3/CloudFront for `frontend/dist`, and GitHub Actions ([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)) for CI/CD.
