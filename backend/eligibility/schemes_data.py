# Hardcoded scheme definitions used for rule-based eligibility checks.
# Each scheme has: id, name, max_income (INR/year), min_age, max_age (None = no upper limit),
# and required_documents list.

SCHEMES = {
    "post_matric_scholarship": {
        "id": "post_matric_scholarship",
        "name": "Post-Matric Scholarship",
        "max_income": 250000,
        "min_age": 15,
        "max_age": 30,
        "required_documents": [
            "Income Certificate",
            "Aadhaar Card",
            "Marksheet",
            "Caste Certificate",
        ],
    },
    "old_age_pension": {
        "id": "old_age_pension",
        "name": "Old Age Pension",
        "max_income": 100000,
        "min_age": 60,
        "max_age": None,
        "required_documents": [
            "Age Proof",
            "Aadhaar Card",
            "Income Certificate",
            "Bank Passbook",
        ],
    },
    "ayushman_bharat": {
        "id": "ayushman_bharat",
        "name": "Ayushman Bharat Health Cover",
        "max_income": 500000,
        "min_age": 0,
        "max_age": None,
        "required_documents": [
            "Aadhaar Card",
            "Ration Card",
            "Income Certificate",
        ],
    },
    "pm_awas_yojana": {
        "id": "pm_awas_yojana",
        "name": "PM Awas Yojana",
        "max_income": 300000,
        "min_age": 18,
        "max_age": None,
        "required_documents": [
            "Aadhaar Card",
            "Income Certificate",
            "Land Document",
        ],
    },
}

