# Combines rule-based checks with RAG knowledge retrieval for final eligibility determination.
# Hard numeric checks always take precedence; Gemini analyzes non-numeric rules and document requirements.

import os
import json
import re
from datetime import datetime
import google.generativeai as genai

from eligibility.schemes_data import SCHEMES
from rag.retriever import get_scheme_rules

# Prompt asking Gemini to assess non-numeric rules and missing documents based on retrieved guidelines.
_PROMPT_TEMPLATE = """You are an eligibility verification officer for Indian government schemes.
Review the applicant details against the provided scheme guideline excerpts.

Scheme Name: {scheme_name}
Applicant Details: {applicant_json}

Scheme Guidelines (Retrieved from official rules):
{guidelines_text}

Analyze the applicant details against these rules.
Return ONLY a valid JSON object with these exact keys:
{{
  "eligible": true or false,
  "reasons": ["plain English explanation of whether they qualify and why"],
  "missing_documents": ["list of required document names mentioned in rules that the applicant lacks"],
  "rule_sources": ["exact quote or key sentence from the guideline excerpts supporting this decision"]
}}

Return ONLY JSON. No explanation. No markdown fences.
"""


# Parses DD/MM/YYYY or YYYY-MM-DD date strings to calculate current age in years.
def calculate_age_from_dob(dob_str: str) -> int | None:
    if not dob_str:
        return None
    match = re.search(r'(\d{1,2})[/\-\.](\d{1,2})[/\-\.](\d{4})', dob_str)
    if match:
        day, month, year = int(match.group(1)), int(match.group(2)), int(match.group(3))
        # Handle YYYY-MM-DD if year was in group 1
        if day > 1900:
            year, day = day, year
        today = datetime.now()
        age = today.year - year - ((today.month, today.day) < (month, day))
        return max(0, age)
    return None


# Performs hard numeric validation for income and age against scheme constraints.
def run_hard_checks(applicant: dict, scheme: dict) -> tuple[bool, list[str]]:
    passed = True
    reasons = []

    income = applicant.get("annual_income")
    if income is not None:
        if income > scheme["max_income"]:
            passed = False
            reasons.append(
                f"Income check failed: annual income ₹{income:,} exceeds the limit of ₹{scheme['max_income']:,}."
            )
        else:
            reasons.append(f"Income check passed: ₹{income:,} is within the allowed limit of ₹{scheme['max_income']:,}.")

    age = applicant.get("age")
    if age is None and applicant.get("date_of_birth"):
        age = calculate_age_from_dob(str(applicant["date_of_birth"]))

    if age is not None:
        if age < scheme["min_age"]:
            passed = False
            reasons.append(f"Age check failed: age {age} is below the minimum required age of {scheme['min_age']}.")
        elif scheme["max_age"] is not None and age > scheme["max_age"]:
            passed = False
            reasons.append(f"Age check failed: age {age} exceeds the maximum allowed age of {scheme['max_age']}.")
        else:
            reasons.append(f"Age check passed: age {age} qualifies for this scheme.")

    return passed, reasons


# Sends scheme rules and applicant info to Gemini to evaluate qualitative eligibility and document rules.
def evaluate_with_llm(scheme_name: str, applicant: dict, chunks: list[str]) -> dict | None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return None

    try:
        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-1.5-flash")
        guidelines_text = "\n---\n".join(chunks)
        prompt = _PROMPT_TEMPLATE.format(
            scheme_name=scheme_name,
            applicant_json=json.dumps(applicant),
            guidelines_text=guidelines_text[:3000]
        )
        response = model.generate_content(prompt, request_options={"timeout": 10})
        raw = response.text.strip()
        if "```" in raw:
            parts = raw.split("```")
            for part in parts:
                cleaned = part.strip()
                if cleaned.startswith("json"):
                    cleaned = cleaned[4:].strip()
                if cleaned.startswith("{"):
                    raw = cleaned
                    break
        return json.loads(raw)
    except Exception:
        return None


# Primary entry point: combines hard checks with RAG retrieved guidelines and LLM analysis.
def check_with_rag(applicant_fields: dict, scheme_id: str) -> dict:
    scheme = SCHEMES.get(scheme_id)
    if scheme is None:
        return {
            "eligible": False,
            "reasons": [f"Scheme '{scheme_id}' was not found in the database."],
            "missing_documents": [],
            "rule_sources": [],
            "used_ai": False,
        }

    # 1. HARD CHECKS: numeric validation in plain Python
    hard_passed, hard_reasons = run_hard_checks(applicant_fields, scheme)

    # 2. RAG: fetch relevant guidelines for this specific scheme
    chunks = get_scheme_rules(scheme_id, question="eligibility rules income age documents criteria", k=4)

    # 3. LLM evaluation: qualitative criteria and missing documents
    llm_result = evaluate_with_llm(scheme["name"], applicant_fields, chunks)

    # 4 & 5. Combine results: hard checks can NEVER be overridden by the LLM
    if llm_result is not None:
        llm_eligible = bool(llm_result.get("eligible", True))
        final_eligible = hard_passed and llm_eligible

        combined_reasons = list(hard_reasons)
        for r in llm_result.get("reasons", []):
            if r not in combined_reasons:
                combined_reasons.append(r)

        return {
            "eligible": final_eligible,
            "reasons": combined_reasons,
            "missing_documents": llm_result.get("missing_documents", []),
            "rule_sources": llm_result.get("rule_sources", chunks[:2]),
            "used_ai": True,
        }

    # Fallback if LLM is unavailable: use hard checks and default scheme document list
    return {
        "eligible": hard_passed,
        "reasons": hard_reasons if hard_reasons else ["Evaluated against standard scheme rules."],
        "missing_documents": scheme.get("required_documents", []),
        "rule_sources": chunks[:2],
        "used_ai": False,
    }
