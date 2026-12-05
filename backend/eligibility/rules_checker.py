# Pure rule-based eligibility checker — no AI, no LLM.
# Each rule is a plain if statement so the logic is easy to read and test.


# Checks whether an applicant meets the basic rules for a given scheme.
# Returns a dict with "eligible" (bool) and "reasons" (list of plain-English strings).
def check_eligibility(applicant: dict, scheme: dict) -> dict:
    eligible = True
    reasons = []

    # Rule 1: annual income must not exceed the scheme's income cap.
    if applicant["annual_income"] > scheme["max_income"]:
        eligible = False
        reasons.append(
            f"Not eligible: income ₹{applicant['annual_income']:,} exceeds "
            f"the scheme limit of ₹{scheme['max_income']:,}."
        )

    # Rule 2: applicant must be at least the minimum required age.
    if applicant["age"] < scheme["min_age"]:
        eligible = False
        reasons.append(
            f"Not eligible: age {applicant['age']} is below the minimum "
            f"required age of {scheme['min_age']}."
        )

    # Rule 3: if the scheme has an upper age limit, applicant must not exceed it.
    if scheme["max_age"] is not None and applicant["age"] > scheme["max_age"]:
        eligible = False
        reasons.append(
            f"Not eligible: age {applicant['age']} exceeds the maximum "
            f"allowed age of {scheme['max_age']}."
        )

    # If all rules passed, confirm eligibility.
    if eligible:
        reasons.append("Eligible: meets all basic eligibility criteria.")

    return {"eligible": eligible, "reasons": reasons}

