from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import detection  
from app.models.forensics import run_full_analysis

app = FastAPI(
    title="Veritas AI",
    description="AI-powered deepfake detection API",
    version="0.1.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def health_check():
    return {"status": "ok", "message": "Veritas AI backend is running"}

app.include_router(detection.router) 