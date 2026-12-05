# Entry point for the YojanaCheck FastAPI backend.
# Starts the app, enables CORS for the frontend, and registers all routes.

import os
import uuid
from dotenv import load_dotenv

# Load environment variables from .env file (e.g. GEMINI_API_KEY, TESSERACT_PATH).
load_dotenv()

from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from eligibility.schemes_data import SCHEMES
from eligibility.rules_checker import check_eligibility
from eligibility.checker import check_with_rag
from ocr.engine import extract_text
from extraction.extractor import extract_fields
from rag.retriever import get_scheme_rules
from validation.issues import run_all_checks

app = FastAPI(title="YojanaCheck API")

# Allow the Vite dev server to call this backend without CORS errors.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# File upload constants.
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".pdf"}
MAX_FILE_SIZE = 5 * 1024 * 1024   # 5 MB in bytes
UPLOAD_DIR = "uploads"

# Make sure the uploads folder exists when the server starts.
os.makedirs(UPLOAD_DIR, exist_ok=True)


# Input model for the eligibility check endpoint.
class EligibilityRequest(BaseModel):
    name: str
    age: int
    annual_income: int
    scheme_id: str


# Root route so visiting http://localhost:8000/ returns a helpful status instead of 404.
@app.get("/")
def read_root():
    return {
        "message": "YojanaCheck API is running",
        "docs": "/docs",
        "health": "/health",
    }


# Simple health check so the frontend can confirm the backend is running.
@app.get("/health")
def health_check():
    return {"status": "ok"}


# Returns a list of all available schemes (id, name, required_documents, limits).
@app.get("/schemes")
def get_schemes():
    result = []
    for scheme in SCHEMES.values():
        result.append({
            "id": scheme["id"],
            "name": scheme["name"],
            "max_income": scheme["max_income"],
            "min_age": scheme["min_age"],
            "max_age": scheme["max_age"],
            "required_documents": scheme["required_documents"],
        })
    return result


# Accepts applicant details and a scheme ID, then runs rule-based eligibility checks.
@app.post("/check-eligibility")
def post_check_eligibility(request: EligibilityRequest):
    scheme = SCHEMES.get(request.scheme_id)
    if scheme is None:
        raise HTTPException(status_code=404, detail=f"Scheme '{request.scheme_id}' not found.")

    applicant = {
        "name": request.name,
        "age": request.age,
        "annual_income": request.annual_income,
    }
    return check_eligibility(applicant, scheme)


# Accepts a file upload, validates it, saves it with a unique name, and returns its ID.
@app.post("/upload")
async def upload_document(
    file: UploadFile = File(...),
    document_type: str = Form(...),
):
    # Check that the file extension is one we accept.
    _, ext = os.path.splitext(file.filename)
    ext = ext.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"File type '{ext}' is not allowed. Please upload a JPG, PNG, or PDF.",
        )

    # Read the file into memory so we can check its size.
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File is too large. Maximum allowed size is 5 MB.",
        )

    # Build a unique filename using a UUID so there are no collisions.
    file_id = str(uuid.uuid4())
    unique_filename = f"{file_id}{ext}"
    save_path = os.path.join(UPLOAD_DIR, unique_filename)

    with open(save_path, "wb") as f:
        f.write(contents)

    return {"file_id": file_id, "filename": unique_filename, "document_type": document_type}


# Helper function to find a file path inside uploads by its unique file_id.
def find_uploaded_file(file_id: str):
    for filename in os.listdir(UPLOAD_DIR):
        if filename.startswith(file_id):
            return os.path.join(UPLOAD_DIR, filename)
    return None


# Finds an uploaded file by its ID and runs OCR on it.
# Returns the extracted text and an average confidence score.
@app.post("/ocr/{file_id}")
def run_ocr(file_id: str):
    found_path = find_uploaded_file(file_id)
    if found_path is None:
        raise HTTPException(status_code=404, detail=f"File with ID '{file_id}' not found.")

    try:
        result = extract_text(found_path)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"OCR failed: {str(e)}")


# Runs OCR on the file first, then extracts structured fields (regex + Gemini fallback).
@app.post("/extract/{file_id}")
def run_extraction(file_id: str):
    found_path = find_uploaded_file(file_id)
    if found_path is None:
        raise HTTPException(status_code=404, detail=f"File with ID '{file_id}' not found.")

    try:
        ocr_result = extract_text(found_path)
        fields = extract_fields(ocr_result["text"])
        return fields.model_dump()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Field extraction failed: {str(e)}")


# Tests RAG retrieval by returning top matching rule chunks for a given scheme and query.
@app.get("/rag/test")
def test_rag(scheme_id: str, q: str):
    try:
        chunks = get_scheme_rules(scheme_id=scheme_id, question=q, k=4)
        return {
            "scheme_id": scheme_id,
            "query": q,
            "chunks": chunks,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"RAG query failed: {str(e)}")


# Input model for the document validation endpoint.
class ValidateRequest(BaseModel):
    uploaded_types: list = []
    required_types: list = []
    fields_list: list = []
    ocr_results: list = []


# Runs all document validation checks (missing docs, expiry, name mismatch, OCR confidence, etc.)
# Returns issues sorted errors first, plus counts.
@app.post("/validate")
def post_validate(request: ValidateRequest):
    issues = run_all_checks(
        uploaded_types=request.uploaded_types,
        required_types=request.required_types,
        fields_list=request.fields_list,
        ocr_results=request.ocr_results,
    )
    error_count = sum(1 for i in issues if i["severity"] == "error")
    warning_count = sum(1 for i in issues if i["severity"] == "warning")
    return {"issues": issues, "error_count": error_count, "warning_count": warning_count}


# Deletes an uploaded file by its file_id.
# Called by the frontend after the final result page has been shown.
@app.delete("/files/{file_id}")
def delete_file(file_id: str):
    found_path = find_uploaded_file(file_id)
    if found_path is None:
        raise HTTPException(status_code=404, detail=f"File '{file_id}' not found.")
    try:
        os.remove(found_path)
        return {"deleted": file_id}
    except OSError as e:
        raise HTTPException(status_code=500, detail=f"Could not delete file: {str(e)}")


# Input model for the final RAG + rules eligibility check endpoint.
# Also accepts optional document info to run validation checks alongside eligibility.
# file_ids: list of uploaded file IDs — the backend deletes them after producing the result.
class RAGEligibilityRequest(BaseModel):
    applicant_fields: dict
    scheme_id: str
    uploaded_types: list = []
    fields_list: list = []
    ocr_results: list = []
    file_ids: list = []


# Combined rule-based + RAG eligibility decision endpoint.
# Also runs all document validation checks and includes them in the response.
# Deletes uploaded files after the result is produced (privacy-first design).
@app.post("/eligibility")
def post_eligibility(request: RAGEligibilityRequest):
    try:
        result = check_with_rag(request.applicant_fields, request.scheme_id)

        # Get the scheme's required documents so we can check for missing ones.
        scheme = SCHEMES.get(request.scheme_id, {})
        required_types = scheme.get("required_documents", [])

        # Run all validation checks and attach the issues to the response.
        issues = run_all_checks(
            uploaded_types=request.uploaded_types,
            required_types=required_types,
            fields_list=request.fields_list,
            ocr_results=request.ocr_results,
        )
        result["issues"] = issues

        # Delete uploaded files now that the result is ready (privacy-first).
        for file_id in request.file_ids:
            file_path = find_uploaded_file(file_id)
            if file_path:
                try:
                    os.remove(file_path)
                except OSError:
                    pass  # Best-effort deletion; don't fail the response over this.

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Eligibility check failed: {str(e)}")
