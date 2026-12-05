# Regex-based field extractors for common Indian government document patterns.
# These run first (fast, no API cost). The LLM fills whatever these miss.

import re


# Looks for annual income amounts in the text.
# Example input: "Annual income of the family is Rs. 1,20,000 per annum"
# Example input: "Income: ₹85000"  →  returns 85000
def find_income(text: str):
    patterns = [
        r'(?:Rs\.?|₹)\s*([\d,]+)',                             # Rs. 1,20,000 or ₹120000
        r'[Aa]nnual\s+[Ii]ncome[\s:]+(?:Rs\.?|₹)?\s*([\d,]+)', # Annual Income: 1,20,000
        r'[Ii]ncome[\s:]+(?:Rs\.?|₹)?\s*([\d,]+)',             # Income: 85000
        r'[Ii]ncome.*?([\d]{4,7})',                             # loose fallback for 4-7 digit number near "income"
    ]
    for pattern in patterns:
        match = re.search(pattern, text)
        if match:
            # Remove Indian-style commas (e.g. 1,20,000 → 120000) and parse.
            cleaned = match.group(1).replace(",", "").strip()
            try:
                value = int(cleaned)
                # Sanity check: reject values below ₹100 or above ₹10 crore.
                if 100 <= value <= 100_000_000:
                    return value
            except ValueError:
                continue
    return None


# Looks for dates in DD/MM/YYYY, DD-MM-YYYY, or DD.MM.YYYY format.
# Example input: "Date of Birth: 15/08/1990  Issue Date: 01-04-2023"  →  ["15/08/1990", "01-04-2023"]
def find_dates(text: str):
    pattern = r'\b(\d{1,2}[/\-\.]\d{1,2}[/\-\.]\d{4})\b'
    matches = re.findall(pattern, text)
    if not matches:
        return None
    return matches


# Looks for the last 4 digits of an Aadhaar number.
# Example input: "Aadhaar No: 1234 5678 9012"  →  "9012"
# Example input: "XXXX XXXX 9012"              →  "9012"
def find_aadhaar_last4(text: str):
    # Full 12-digit Aadhaar (may have spaces between groups of 4).
    full_pattern = r'\b\d{4}\s?\d{4}\s?(\d{4})\b'
    match = re.search(full_pattern, text)
    if match:
        return match.group(1)

    # Masked Aadhaar where first 8 digits are hidden (X or *).
    masked_pattern = r'[Xx*]{4}[\s\-]?[Xx*]{4}[\s\-]?(\d{4})'
    match = re.search(masked_pattern, text)
    if match:
        return match.group(1)

    return None


# Looks for the applicant's name after a "Name:" label.
# Example input: "Applicant Name: Ramesh Kumar Singh"  →  "Ramesh Kumar Singh"
# Example input: "Name: SITA DEVI"                    →  "SITA DEVI"
def find_name(text: str):
    pattern = r'(?:[Aa]pplicant\s+)?[Nn]ame\s*[:\-]\s*([A-Za-z][A-Za-z \t.]{2,50})'
    match = re.search(pattern, text)
    if match:
        return match.group(1).strip()
    return None

