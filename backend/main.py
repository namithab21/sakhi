from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import engine, Base
from app.api.v1.router import api_router
import app.models  # ensure all models are registered before create_all

# Create tables (use Alembic for production migrations)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SAKHI API",
    description="Multilingual Voice-to-Business Intelligence Platform for Women-Led Micro-Enterprises",
    version="1.0.0",
    docs_url="/api/docs",
    redoc_url="/api/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api/v1")


@app.get("/health")
def health():
    return {"status": "ok", "service": "SAKHI API", "version": "1.0.0"}
