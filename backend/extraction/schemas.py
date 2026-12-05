# Pydantic model that holds the structured fields extracted from a document.
# All fields are Optional because not every document will have every piece of information.

from pydantic import BaseModel
from typing import Optional


class ExtractedFields(BaseModel):
    name: Optional[str] = None
    date_of_birth: Optional[str] = None
    annual_income: Optional[int] = None
    issue_date: Optional[str] = None
    issuing_authority: Optional[str] = None
    aadhaar_last4: Optional[str] = None      # only last 4 digits — never store full Aadhaar
    document_type: Optional[str] = None

