# Veritas AI — Deepfake Detection System

Veritas AI analyzes images and flags signs of digital manipulation using a fine-tuned deep learning model combined with classical forensic analysis techniques. Built as a full-stack application with a FastAPI backend and a React frontend.

> **Verdict** · Real photo → 100% confidence "Likely Real" · AI-generated face → 99.11% confidence "Likely Manipulated" (tested against [thispersondoesnotexist.com](https://thispersondoesnotexist.com))

---

## Features

- **Deep learning classification** — ResNet18 fine-tuned on 120,000 real/fake face images, achieving **97.94% validation accuracy**
- **Explainable forensic breakdown** — three independent classical techniques (Error Level Analysis, Frequency Domain Analysis, Facial Region Consistency) shown alongside the model's verdict for transparency
- **Real-time analysis UI** — drag-and-drop upload with a live scan animation and a confidence-ring report
- **Full-stack architecture** — decoupled FastAPI backend and React frontend, independently deployable

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite), custom CSS |
| Backend | FastAPI, Python |
| ML/DL | PyTorch, torchvision (ResNet18, transfer learning) |
| Forensics | OpenCV, NumPy, Pillow |
| Training | Google Colab (T4 GPU) |

---

## How It Works

1. User uploads a JPG/PNG image through the React frontend
2. FastAPI backend receives the file and runs two parallel analyses:
   - **Primary signal:** a fine-tuned ResNet18 CNN classifies the image as real or fake
   - **Supporting evidence:** three forensic checks (ELA, frequency analysis, facial consistency) provide human-readable signals explaining *why* something looks suspicious
3. Results are combined into a single verdict with a confidence score and returned to the frontend
4. The frontend displays a scan animation followed by a report-style breakdown

---

## Model Training

The classification model was trained using transfer learning on the [140k Real and Fake Faces](https://www.kaggle.com/datasets/xhlulu/140k-real-and-fake-faces) dataset:

- **Base architecture:** ResNet18, pretrained on ImageNet
- **Approach:** Initial training with only the final layer unfrozen plateaued at ~80% validation accuracy. Unfreezing `layer4` (the last convolutional block) and fine-tuning with a lower learning rate (1e-4) resolved this, allowing the model to learn fine-grained artifacts specific to GAN-generated faces.
- **Final result:** 97.94% validation accuracy after 5 epochs on 100,000 training images / 20,000 validation images
- **Hardware:** Trained on a single NVIDIA T4 GPU (Google Colab), ~30 minutes total training time

**Honest limitation:** This model is trained on GAN-generated static face images (StyleGAN-style datasets). It has not been validated against diffusion-model-generated faces, video deepfakes, or partial face-swaps, and accuracy on those categories may differ. Real-world deepfake detection benefits from ensembling multiple detection approaches rather than relying on a single model.

---

## Project Structure

```
veritas-ai/
├── backend/
│   ├── app/
│   │   ├── main.py                    # FastAPI app entry point
│   │   ├── routers/
│   │   │   └── detection.py           # /api/detect-image endpoint
│   │   └── models/
│   │       ├── deep_model.py          # Trained CNN inference
│   │       ├── forensics.py           # Classical forensic analysis
│   │       └── veritas_deepfake_model.pth
│   └── requirements.txt
└── frontend/
    └── src/
        ├── App.jsx                    # Main UI + upload logic
        └── App.css                    # Design system
```

---

## Running Locally

**Backend:**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`, with the backend running at `http://127.0.0.1:8000`.

---

## API Reference

**POST** `/api/detect-image`

Accepts a `multipart/form-data` image upload (`.jpg`, `.jpeg`, `.png`).

```json
{
  "filename": "photo.jpg",
  "status": "analyzed",
  "result": {
    "verdict": "Likely Real",
    "fake_probability": 0.87,
    "confidence": 99.13,
    "model_used": "ResNet18 (fine-tuned, ~98% validation accuracy)",
    "breakdown": [
      { "technique": "Error Level Analysis", "score": 12.1, "detail": "..." },
      { "technique": "Frequency Domain Analysis", "score": 79.3, "detail": "..." },
      { "technique": "Facial Region Consistency", "score": 5.7, "detail": "..." }
    ]
  }
}
```

---

## Future Improvements

- [ ] Video deepfake support (frame-by-frame analysis with temporal aggregation)
- [ ] Grad-CAM visualization to highlight which image regions influenced the model's decision
- [ ] Expand training data to include diffusion-model-generated faces
- [ ] Deploy backend with GPU inference for faster response times at scale

---

## Author

Abhinav Swami — B.Tech Computer Science (AI)
