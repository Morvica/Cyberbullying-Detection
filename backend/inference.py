"""
inference.py  -  DistilBERT cyberbullying classifier (light version)

Folder layout expected (same folder as this file):
    distilbert_final.zip   (or an already-extracted distilbert_final/ folder)
    labels.json

Usage from the backend (e.g. FastAPI):
    from inference import analyze_tweet
    result = analyze_tweet("some tweet text")

Quick test from the terminal:
    python inference.py
"""

import json
import os
import zipfile

import torch
from transformers import AutoModelForSequenceClassification, AutoTokenizer

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(HERE, "distilbert_final")
ZIP_PATH = os.path.join(HERE, "distilbert_final.zip")
LABELS_PATH = os.path.join(HERE, "labels.json")

# Unzip the model the first time, if needed
if not os.path.isdir(MODEL_DIR):
    with zipfile.ZipFile(ZIP_PATH) as z:
        z.extractall(MODEL_DIR)

# Class id -> category name (0 = age, 1 = ethnicity, ...)
with open(LABELS_PATH) as f:
    LABELS = {int(k): v for k, v in json.load(f).items()}

# Models are loaded ONCE when this file is imported (not on every request)
tokenizer = AutoTokenizer.from_pretrained(MODEL_DIR)
model = AutoModelForSequenceClassification.from_pretrained(MODEL_DIR)
model.eval()


def analyze_tweet(text: str) -> dict:
    """Return the predicted category, confidence and all class probabilities."""
    text = (text or "").strip()
    if not text:
        return {"error": "Empty text"}

    inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=128)

    with torch.no_grad():
        logits = model(**inputs).logits

    probs = torch.softmax(logits, dim=-1)[0]
    idx = int(torch.argmax(probs))

    return {
        "predicted_category": LABELS[idx],
        "confidence": round(float(probs[idx]), 4),
        "all_probabilities": {
            LABELS[i]: round(float(p), 4) for i, p in enumerate(probs)
        },
        "model_version": "DistilBERT-base-uncased",
    }


if __name__ == "__main__":
    print(analyze_tweet("You are such a whore."))