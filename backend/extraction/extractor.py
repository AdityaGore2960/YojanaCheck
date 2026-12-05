# Coordinates field extraction: regex runs first (free, instant),
# then Gemini fills only the fields that regex could not find.

from extraction.schemas import ExtractedFields
from extraction.regex_extractor import find_income, find_dates, find_aadhaar_last4, find_name
from extraction.llm_extractor import extract_with_gemini


# Extracts structured fields from raw OCR text.
# Strategy: regex → check what's missing → Gemini fills the gaps.
def extract_fields(text: str) -> ExtractedFields:
    if not text or not text.strip():
        return ExtractedFields()

    # Step 1: run all regex extractors.
    dates = find_dates(text)       # returns list or None

    regex_data = {
        "name": find_name(text),
        "annual_income": find_income(text),
        "aadhaar_last4": find_aadhaar_last4(text),
        "date_of_birth": dates[0] if dates and len(dates) >= 1 else None,
        "issue_date": dates[1] if dates and len(dates) >= 2 else None,
        "issuing_authority": None,   # regex can't reliably extract this
        "document_type": None,       # regex can't reliably classify this
    }

    # Step 2: check how many fields are still missing.
    missing = [k for k, v in regex_data.items() if v is None]

    # Step 3: only call Gemini if there are fields to fill.
    if missing:
        gemini_result = extract_with_gemini(text)
        gemini_dict = gemini_result.model_dump()

        # For each missing field, use Gemini's answer if it found something.
        for field in missing:
            if gemini_dict.get(field) is not None:
                regex_data[field] = gemini_dict[field]

    return ExtractedFields(**regex_data)

