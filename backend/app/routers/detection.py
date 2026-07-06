import os
import uuid
from fastapi import APIRouter, UploadFile, File, HTTPException
from app.models.forensics import run_full_analysis
from app.models.deep_model import predict_with_model, is_model_available

router = APIRouter(prefix="/api", tags=["Detection"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png"}


@router.post("/detect-image")
async def detect_image(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Please upload a JPG or PNG image."
        )

    unique_filename = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_filename)

    contents = await file.read()
    with open(file_path, "wb") as f:
        f.write(contents)

    try:
        # Forensic checks - always run, used as supporting explainable evidence
        forensic_result = run_full_analysis(file_path)

        if is_model_available():
            # Real trained CNN - this is now the PRIMARY verdict
            model_result = predict_with_model(file_path)
            final_result = {
                "verdict": model_result["verdict"],
                "fake_probability": model_result["fake_probability"],
                "confidence": model_result["confidence"],
                "model_used": model_result["model"],
                "breakdown": forensic_result["breakdown"],  # supporting evidence
            }
        else:
            # Fallback: trained model file missing, use forensics as the verdict
            final_result = forensic_result
            final_result["model_used"] = "Forensic rules only (trained model not found)"

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

    return {
        "filename": file.filename,
        "saved_as": unique_filename,
        "status": "analyzed",
        "result": final_result
    }