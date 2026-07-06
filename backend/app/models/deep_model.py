"""
Deep Learning Model Module
===========================
Loads the actual trained ResNet18 model (fine-tuned on 100,000 real/fake
faces on Colab GPU, achieving ~98% validation accuracy) and runs real
predictions on uploaded images.

This REPLACES the rule-based forensics as the primary signal - forensics.py
techniques are kept as supporting/explainable evidence alongside the model's
verdict, not as the main decision-maker anymore.
"""

import os
import torch
import torch.nn as nn
from torchvision import models, transforms
from PIL import Image

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

MODEL_PATH = os.path.join(os.path.dirname(__file__), "veritas_deepfake_model.pth")

_model = models.resnet18(weights=None)
_model.fc = nn.Linear(_model.fc.in_features, 2)

_model_loaded = False
if os.path.exists(MODEL_PATH):
    _model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
    _model.to(device)
    _model.eval()
    _model_loaded = True

_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

CLASS_NAMES = ["fake", "real"]


def is_model_available() -> bool:
    return _model_loaded


def predict_with_model(image_path: str) -> dict:
    if not _model_loaded:
        raise RuntimeError("Trained model file not found on server.")

    image = Image.open(image_path).convert("RGB")
    tensor = _transform(image).unsqueeze(0).to(device)

    with torch.no_grad():
        outputs = _model(tensor)
        probabilities = torch.softmax(outputs, dim=1)[0]
        fake_prob = float(probabilities[CLASS_NAMES.index("fake")]) * 100
        real_prob = float(probabilities[CLASS_NAMES.index("real")]) * 100

    verdict = "Likely Fake" if fake_prob > real_prob else "Likely Real"
    confidence = round(max(fake_prob, real_prob), 2)

    return {
        "verdict": verdict,
        "fake_probability": round(fake_prob, 2),
        "confidence": confidence,
        "model": "ResNet18 (fine-tuned, ~98% validation accuracy)"
    }