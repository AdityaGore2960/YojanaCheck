# OCR engine — converts image and PDF files to text using pytesseract.
# For PDFs, each page is converted to an image first (requires Poppler).
# Returns the extracted text and an average confidence score (0–100).

import os
import tempfile

import pytesseract
from pdf2image import convert_from_path

from ocr.preprocess import preprocess_image

# If TESSERACT_PATH is set in .env, tell pytesseract where the binary is.
# Required on Windows; Mac/Linux usually find it automatically.
_tesseract_path = os.getenv("TESSERACT_PATH")
if _tesseract_path:
    pytesseract.pytesseract.tesseract_cmd = _tesseract_path

# If POPPLER_PATH is set in .env, pdf2image will use that folder on Windows.
_poppler_path = os.getenv("POPPLER_PATH") or None


# Calculates the average word-level confidence from pytesseract's data dict.
# Skips entries with confidence -1 (blank lines, non-word tokens).
def calculate_average_confidence(data: dict) -> float:
    confidences = []
    for conf in data["conf"]:
        try:
            value = int(conf)
            if value >= 0:
                confidences.append(value)
        except (ValueError, TypeError):
            pass

    if not confidences:
        return 0.0
    return round(sum(confidences) / len(confidences), 1)


# Saves a Pillow image to a temporary PNG file and returns that file path.
# Used so PDF pages (PIL objects) can be passed to preprocess_image(path).
def save_pil_to_temp(pil_image) -> str:
    tmp = tempfile.NamedTemporaryFile(suffix=".png", delete=False)
    pil_image.save(tmp.name)
    tmp.close()
    return tmp.name


# Runs OCR on a single image file: preprocesses it, then calls pytesseract twice —
# once for clean text, once for per-word confidence scores.
def ocr_single_image(image_path: str) -> tuple:
    processed = preprocess_image(image_path)

    # Get per-word confidence data.
    data = pytesseract.image_to_data(
        processed, lang="eng+hin", output_type=pytesseract.Output.DICT
    )
    # Get the clean text string.
    text = pytesseract.image_to_string(processed, lang="eng+hin")
    confidence = calculate_average_confidence(data)

    return text.strip(), confidence


# Main entry point: runs OCR on a file (JPG, PNG, or PDF).
# Returns {"text": "...", "confidence": 0–100}.
def extract_text(file_path: str) -> dict:
    _, ext = os.path.splitext(file_path)
    ext = ext.lower()

    all_texts = []
    all_confidences = []

    if ext == ".pdf":
        # Convert every PDF page to a PIL image at 200 DPI, then OCR each page.
        pages = convert_from_path(file_path, dpi=200, poppler_path=_poppler_path)
        for page in pages:
            temp_path = save_pil_to_temp(page)
            try:
                text, conf = ocr_single_image(temp_path)
                all_texts.append(text)
                all_confidences.append(conf)
            finally:
                os.remove(temp_path)
    else:
        # For plain images (jpg/png), OCR directly.
        text, conf = ocr_single_image(file_path)
        all_texts.append(text)
        all_confidences.append(conf)

    combined_text = "\n\n".join(all_texts)
    avg_confidence = round(sum(all_confidences) / len(all_confidences), 1) if all_confidences else 0.0

    return {"text": combined_text, "confidence": avg_confidence}

