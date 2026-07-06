"""
Forensic Analysis Module
=========================
This is the heart of Veritas AI. It runs 3 independent forensic checks on
an image and combines them into a single "fake probability" score.

Why 3 techniques instead of 1?
Real forensic tools never rely on a single signal - deepfakes can fool one
detector but rarely fool all of them at once. Combining signals is exactly
how real-world detection systems (and research papers) approach this.

TECHNIQUE 1: Error Level Analysis (ELA)
  When you save a JPEG, ALL parts of the image compress at the SAME rate,
  if it's untouched. But if someone edits/pastes a face onto an image and
  re-saves it, that pasted region compresses differently the second time.
  We re-save the image at a known quality and measure the pixel-level
  difference - edited regions "light up" with higher error.

TECHNIQUE 2: Frequency Domain Analysis
  GAN-generated (AI-generated) images have subtle, unnatural patterns in
  their frequency spectrum that don't exist in real camera photos - a kind
  of "fingerprint" left by the upsampling process inside GANs/diffusion
  models. We use a Fourier Transform to look at the image in frequency
  space and check for these tell-tale patterns.

TECHNIQUE 3: Facial Region Consistency
  In face-swapped deepfakes, the blending boundary between the fake face
  and the real background/neck often has inconsistent sharpness or noise
  levels. We detect the face, then compare blur/noise levels inside the
  face region vs. outside it.
"""

import cv2
import numpy as np
from PIL import Image
import io


# -----------------------------------------------------------------------
# TECHNIQUE 1: Error Level Analysis
# -----------------------------------------------------------------------
def error_level_analysis(image_path: str, quality: int = 90) -> dict:
    """
    Returns an ELA score (0-100). Higher = more suspicious editing signs.
    """
    original = Image.open(image_path).convert("RGB")

    # Re-save the image in memory at a fixed JPEG quality
    buffer = io.BytesIO()
    original.save(buffer, "JPEG", quality=quality)
    buffer.seek(0)
    resaved = Image.open(buffer)

    # Compute pixel-wise difference between original and resaved version
    original_arr = np.array(original).astype(np.int16)
    resaved_arr = np.array(resaved).astype(np.int16)
    diff = np.abs(original_arr - resaved_arr)

    # Normalize into a 0-100 suspicion score.
    # A truly untouched photo has a fairly LOW and UNIFORM error map.
    # Edited regions show up as bright, uneven patches.
    mean_error = float(np.mean(diff))
    std_error = float(np.std(diff))

    # Higher variance relative to mean = uneven compression = more suspicious
    unevenness = std_error / (mean_error + 1e-5)
    score = min(100, unevenness * 12)  # scaled to a 0-100 range empirically

    return {
        "technique": "Error Level Analysis",
        "score": round(score, 2),
        "detail": f"Mean pixel error: {mean_error:.2f}, unevenness ratio: {unevenness:.2f}"
    }


# -----------------------------------------------------------------------
# TECHNIQUE 2: Frequency Domain Analysis
# -----------------------------------------------------------------------
def frequency_domain_analysis(image_path: str) -> dict:
    """
    Returns a frequency-anomaly score (0-100). Higher = more GAN/AI-like
    frequency artifacts detected.
    """
    img = cv2.imread(image_path, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError("Could not read image for frequency analysis")

    # Resize for consistent analysis regardless of input resolution
    img = cv2.resize(img, (256, 256))

    # 2D Fourier Transform - converts spatial image into frequency space
    f_transform = np.fft.fft2(img)
    f_shift = np.fft.fftshift(f_transform)
    magnitude_spectrum = np.log(np.abs(f_shift) + 1)

    # Real camera photos have energy that smoothly decreases from center
    # (low frequencies) to edges (high frequencies).
    # GAN-generated images often show unnatural "ringing" - unusually high
    # energy concentrated in specific high-frequency bands.
    h, w = magnitude_spectrum.shape
    center = magnitude_spectrum[h//2-20:h//2+20, w//2-20:w//2+20]
    outer = magnitude_spectrum.copy()
    outer[h//2-20:h//2+20, w//2-20:w//2+20] = 0

    center_energy = float(np.mean(center))
    outer_energy = float(np.mean(outer[outer > 0])) if np.any(outer > 0) else 0.0

    # Unusually high outer(high-frequency)-to-center ratio suggests
    # synthetic upsampling artifacts
    ratio = outer_energy / (center_energy + 1e-5)
    score = min(100, ratio * 110)

    return {
        "technique": "Frequency Domain Analysis",
        "score": round(score, 2),
        "detail": f"High-frequency/low-frequency energy ratio: {ratio:.3f}"
    }


# -----------------------------------------------------------------------
# TECHNIQUE 3: Facial Region Consistency
# -----------------------------------------------------------------------
def facial_consistency_analysis(image_path: str) -> dict:
    """
    Returns a facial-inconsistency score (0-100). Higher = more mismatch
    between the face region and the rest of the image.
    If no face is detected, returns a neutral score with a note.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not read image for facial analysis")

    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)

    # OpenCV ships with a pretrained Haar Cascade face detector - no
    # training needed, works out of the box for frontal faces.
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + "haarcascade_frontalface_default.xml"
    )
    faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5)

    if len(faces) == 0:
        return {
            "technique": "Facial Region Consistency",
            "score": 0.0,
            "detail": "No face detected in image - check skipped"
        }

    # Use the largest detected face
    x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
    face_region = gray[y:y+h, x:x+w]

    # Create a "surrounding region" mask (a ring around the face)
    pad = int(w * 0.4)
    y1, y2 = max(0, y - pad), min(gray.shape[0], y + h + pad)
    x1, x2 = max(0, x - pad), min(gray.shape[1], x + w + pad)
    surrounding_region = gray[y1:y2, x1:x2]

    # Measure sharpness using Laplacian variance
    # (a standard, well-established blur-detection formula)
    face_sharpness = float(cv2.Laplacian(face_region, cv2.CV_64F).var())
    surrounding_sharpness = float(cv2.Laplacian(surrounding_region, cv2.CV_64F).var())

    # Large mismatch in sharpness between face and surroundings is a
    # classic face-swap / blending artifact
    mismatch = abs(face_sharpness - surrounding_sharpness) / (surrounding_sharpness + 1e-5)
    score = min(100, mismatch * 40)

    return {
        "technique": "Facial Region Consistency",
        "score": round(score, 2),
        "detail": f"Face sharpness: {face_sharpness:.1f}, surrounding sharpness: {surrounding_sharpness:.1f}"
    }


# -----------------------------------------------------------------------
# COMBINE ALL THREE INTO ONE FINAL VERDICT
# -----------------------------------------------------------------------
def run_full_analysis(image_path: str) -> dict:
    """
    Runs all 3 techniques and combines them into one final result.
    Weighted average - facial consistency and ELA are historically more
    reliable signals than raw frequency analysis, so they're weighted higher.
    """
    ela_result = error_level_analysis(image_path)
    freq_result = frequency_domain_analysis(image_path)
    face_result = facial_consistency_analysis(image_path)

    weights = {"ela": 0.4, "freq": 0.25, "face": 0.35}

    # If no face was found, redistribute its weight to the other two
    if face_result["score"] == 0.0 and "No face detected" in face_result["detail"]:
        weights = {"ela": 0.6, "freq": 0.4, "face": 0.0}

    final_score = (
        ela_result["score"] * weights["ela"] +
        freq_result["score"] * weights["freq"] +
        face_result["score"] * weights["face"]
    )

    verdict = "Likely Fake" if final_score >= 50 else "Likely Real"
    confidence = round(final_score if final_score >= 50 else 100 - final_score, 2)

    return {
        "verdict": verdict,
        "fake_probability": round(final_score, 2),
        "confidence": confidence,
        "breakdown": [ela_result, freq_result, face_result]
    }