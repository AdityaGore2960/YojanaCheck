# Issue detection module for YojanaCheck.
# Each function does ONE type of check and returns a list of issue dicts.
# Issue format: {"severity": "error"|"warning", "code": str, "message": str, "document": str}

from datetime import datetime, timedelta
from rapidfuzz import fuzz


# Check if any required documents are missing from the uploaded list.
# uploaded_types: list of document_type strings the user uploaded (e.g. "aadhaar", "income_certificate").
# required_types: list of document_type strings the scheme requires (e.g. "Aadhaar Card", "Income Certificate").
def check_missing_documents(uploaded_types: list, required_types: list) -> list:
    issues = []
    # Normalize uploaded types (e.g. "income_certificate" -> "income certificate")
    # so they match human-readable names like "Income Certificate" or "Aadhaar Card".
    normalized_uploaded = [u.replace("_", " ").strip().lower() for u in uploaded_types]
    for doc in required_types:
        doc_norm = doc.replace("_", " ").strip().lower()
        found = any(u in doc_norm or doc_norm in u for u in normalized_uploaded)
        if not found:
            issues.append({
                "severity": "error",
                "code": "MISSING_DOC",
                "message": f"Required document '{doc}' has not been uploaded.",
                "document": doc,
            })
    return issues


# Check if an income certificate is older than max_age_days (default 365).
# fields: a single document's extracted fields dict with optional "issue_date".
def check_expired_documents(fields: dict, max_age_days: int = 365) -> list:
    issues = []
    issue_date_str = fields.get("issue_date")
    if not issue_date_str:
        return issues

    # Try common date formats found in Indian documents.
    for fmt in ("%d/%m/%Y", "%d-%m-%Y", "%Y-%m-%d"):
        try:
            issue_date = datetime.strptime(issue_date_str, fmt)
            break
        except ValueError:
            issue_date = None

    if issue_date is None:
        return issues

    age = datetime.now() - issue_date
    if age > timedelta(days=max_age_days):
        issues.append({
            "severity": "error",
            "code": "EXPIRED_DOC",
            "message": (
                f"Income certificate is older than {max_age_days} days "
                "and may not be accepted. Please obtain a fresh certificate."
            ),
            "document": "Income Certificate",
        })
    return issues


# Compare names across multiple documents using fuzzy matching.
# fields_list: list of extracted-fields dicts, each with optional "name" key.
# ratio < 60  → error; ratio < 85 → warning.
def check_name_mismatch(fields_list: list) -> list:
    issues = []
    names = [(i, f["name"]) for i, f in enumerate(fields_list) if f.get("name")]
    if len(names) < 2:
        return issues

    for i in range(len(names)):
        for j in range(i + 1, len(names)):
            idx_a, name_a = names[i]
            idx_b, name_b = names[j]
            ratio = fuzz.ratio(name_a.lower(), name_b.lower())
            if ratio < 60:
                issues.append({
                    "severity": "error",
                    "code": "NAME_MISMATCH_ERROR",
                    "message": (
                        f"Name mismatch detected: '{name_a}' vs '{name_b}' "
                        f"(similarity {ratio:.0f}%). These look like different people."
                    ),
                    "document": f"Document {idx_a + 1} vs Document {idx_b + 1}",
                })
            elif ratio < 85:
                issues.append({
                    "severity": "warning",
                    "code": "NAME_MISMATCH_WARN",
                    "message": (
                        f"Possible name mismatch: '{name_a}' vs '{name_b}' "
                        f"(similarity {ratio:.0f}%). Please verify these refer to the same person."
                    ),
                    "document": f"Document {idx_a + 1} vs Document {idx_b + 1}",
                })
    return issues


# Compare dates of birth across multiple documents.
# fields_list: list of extracted-fields dicts, each with optional "date_of_birth" key.
def check_dob_mismatch(fields_list: list) -> list:
    issues = []
    dobs = [(i, f["date_of_birth"]) for i, f in enumerate(fields_list) if f.get("date_of_birth")]
    if len(dobs) < 2:
        return issues

    # Normalise by stripping whitespace for comparison.
    unique_dobs = set(d.strip() for _, d in dobs)
    if len(unique_dobs) > 1:
        dob_values = ", ".join(f"'{d}'" for _, d in dobs)
        issues.append({
            "severity": "warning",
            "code": "DOB_MISMATCH",
            "message": (
                f"Date of birth does not match across documents: {dob_values}. "
                "Please ensure all documents show the same date of birth."
            ),
            "document": "Multiple documents",
        })
    return issues


# Check for documents where OCR confidence was low.
# ocr_results: list of {"filename": str, "confidence": float}.
def check_low_ocr_confidence(ocr_results: list) -> list:
    issues = []
    for item in ocr_results:
        confidence = item.get("confidence", 100)
        filename = item.get("filename", "document")
        if confidence < 60:
            issues.append({
                "severity": "warning",
                "code": "LOW_OCR_CONFIDENCE",
                "message": (
                    f"Document '{filename}' has low OCR confidence ({confidence:.0f}%). "
                    "Please re-upload a clearer, higher resolution scan."
                ),
                "document": filename,
            })
    return issues


# Check that key fields were actually extracted from a document.
# fields: a single document's extracted-fields dict.
def check_missing_fields(fields: dict) -> list:
    issues = []
    important_fields = ["name", "annual_income", "date_of_birth", "issue_date"]
    for field in important_fields:
        if fields.get(field) is None:
            issues.append({
                "severity": "warning",
                "code": "MISSING_FIELD",
                "message": (
                    f"Could not extract '{field}' from the document. "
                    "Try re-extracting or fill it in manually."
                ),
                "document": "uploaded document",
            })
    return issues


# Runs all checks and returns a combined list sorted errors first.
def run_all_checks(
    uploaded_types: list,
    required_types: list,
    fields_list: list,
    ocr_results: list,
    max_age_days: int = 365,
) -> list:
    issues = []

    # Document-level checks.
    issues.extend(check_missing_documents(uploaded_types, required_types))

    # Per-document checks.
    for fields in fields_list:
        issues.extend(check_expired_documents(fields, max_age_days))
        issues.extend(check_missing_fields(fields))

    # Cross-document checks.
    issues.extend(check_name_mismatch(fields_list))
    issues.extend(check_dob_mismatch(fields_list))

    # OCR quality checks.
    issues.extend(check_low_ocr_confidence(ocr_results))

    # Sort so errors come before warnings.
    issues.sort(key=lambda x: 0 if x["severity"] == "error" else 1)
    return issues

