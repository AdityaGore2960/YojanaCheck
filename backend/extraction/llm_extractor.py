# LLM-based extractor: sends OCR text to Gemini and asks for structured JSON.
# This is called only for fields that regex could not find, to save API quota.
# If GEMINI_API_KEY is not set, this returns an empty ExtractedFields silently.

import os
import json

import google.generativeai as genai

from extraction.schemas import ExtractedFields

# Ask Gemini to return ONLY a JSON object — no explanation, no markdown.
_PROMPT_TEMPLATE = """You are a document parser for Indian government certificates.
Extract information from the text below and return ONLY a valid JSON object with these exact keys:

{{
  "name": "full name as a string, or null",
  "date_of_birth": "DD/MM/YYYY string, or null",
  "annual_income": "integer rupees (digits only, no commas), or null",
  "issue_date": "DD/MM/YYYY string, or null",
  "issuing_authority": "name of office or authority, or null",
  "aadhaar_last4": "last 4 digits only as a string, or null",
  "document_type": "one of: income_certificate, aadhaar, caste_certificate, other — or null"
}}

Return ONLY the JSON object. No explanation. No markdown fences.

Document text:
{text}
"""


# Sends the OCR text to Gemini and parses the response as ExtractedFields.
# Returns an empty ExtractedFields if the key is missing or parsing fails.
def extract_with_gemini(text: str) -> ExtractedFields:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        # No API key — skip LLM extraction without crashing.
        return ExtractedFields()

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")

        # Limit text to 3000 characters to keep the prompt manageable.
        prompt = _PROMPT_TEMPLATE.format(text=text[:3000])
        response = model.generate_content(prompt)

        raw = response.text.strip()

        # Strip markdown code fences if Gemini added them despite instructions.
        if "```" in raw:
            parts = raw.split("```")
            for part in parts:
                part = part.strip()
                if part.startswith("json"):
                    part = part[4:].strip()
                if part.startswith("{"):
                    raw = part
                    break

        data = json.loads(raw)

        # Only keep keys that belong to ExtractedFields; ignore anything extra.
        valid_keys = set(ExtractedFields.model_fields.keys())
        clean_data = {k: v for k, v in data.items() if k in valid_keys}

        # annual_income might arrive as a string — convert it.
        if "annual_income" in clean_data and isinstance(clean_data["annual_income"], str):
            try:
                clean_data["annual_income"] = int(clean_data["annual_income"].replace(",", ""))
            except ValueError:
                clean_data["annual_income"] = None

        return ExtractedFields(**clean_data)

    except Exception:
        # Any failure (network, bad JSON, quota) — return empty fields, not a crash.
        return ExtractedFields()

