from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base, seed_database
from routers import ai, pharmacy, patients, appointments, dashboard, chat

# Create database tables
Base.metadata.create_all(bind=engine)

# Seed with demo data on first run
seed_database()

app = FastAPI(title="AI-HMS API", version="2.0.0")

# Configure CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include all routers
app.include_router(patients.router)
app.include_router(appointments.router)
app.include_router(dashboard.router)
app.include_router(pharmacy.router)
app.include_router(ai.router)
app.include_router(chat.router)


@app.get("/")
def read_root():
    return {"status": "AI-HMS API v2.0 is running", "docs": "/docs"}
