# Cleans up an image file to make its text easier for OCR to read.
# Steps: grayscale → gentle blur → Otsu threshold (auto black/white).

import cv2


# Reads an image from disk, denoises it, and binarises it.
# Returns the processed image as a NumPy array ready for pytesseract.
def preprocess_image(path: str):
    image = cv2.imread(path)

    if image is None:
        raise ValueError(f"Could not read image file: {path}")

    # Step 1 — Grayscale: OCR works on single-channel images.
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)

    # Step 2 — Blur: a small kernel reduces pepper noise without blurring text.
    blurred = cv2.GaussianBlur(gray, (3, 3), 0)

    # Step 3 — Otsu thresholding: automatically picks the best black/white cutoff.
    _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)

    return thresh

