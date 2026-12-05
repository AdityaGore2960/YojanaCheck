// All backend API calls live here.
// Import and use these functions in components — never use axios directly in components.

import axios from "axios";

const BASE_URL = "http://localhost:8000";

// Calls the backend health check endpoint and returns the response data.
export async function checkHealth() {
  const response = await axios.get(`${BASE_URL}/health`);
  return response.data;
}

// Fetches the list of all available government schemes.
export async function getSchemes() {
  const response = await axios.get(`${BASE_URL}/schemes`);
  return response.data;
}

// Sends applicant details and scheme choice to the backend for eligibility checking.
// applicantData: { name, age, annual_income, scheme_id }
export async function checkEligibility(applicantData) {
  const response = await axios.post(`${BASE_URL}/check-eligibility`, applicantData);
  return response.data;
}

// Evaluates applicant eligibility using both hard rules and RAG knowledge retrieval.
// Also runs document validation checks. Returns { eligible, reasons, missing_documents,
// rule_sources, used_ai, issues }
// uploadedTypes: string[] of document_type values uploaded by the user.
// fieldsList: array of extracted-fields objects, one per document.
// ocrResults: array of { filename, confidence } objects.
// fileIds: array of file_id strings — the backend deletes these after producing the result.
export async function checkEligibilityWithRag(
  applicantFields,
  schemeId,
  uploadedTypes = [],
  fieldsList = [],
  ocrResults = [],
  fileIds = []
) {
  const response = await axios.post(`${BASE_URL}/eligibility`, {
    applicant_fields: applicantFields,
    scheme_id: schemeId,
    uploaded_types: uploadedTypes,
    fields_list: fieldsList,
    ocr_results: ocrResults,
    file_ids: fileIds,
  });
  return response.data;
}

// Runs OCR on an already-uploaded file and returns { text, confidence }.
export async function runOcr(fileId) {
  const response = await axios.post(`${BASE_URL}/ocr/${fileId}`);
  return response.data;
}

// Runs OCR and structured field extraction on an uploaded file.
// Returns an object matching ExtractedFields (name, annual_income, etc.).
export async function extractFields(fileId) {
  const response = await axios.post(`${BASE_URL}/extract/${fileId}`);
  return response.data;
}

// Runs all document validation checks (missing docs, expiry, name mismatch, etc.)
// payload: { uploaded_types, required_types, fields_list, ocr_results }
export async function validateDocuments(payload) {
  const response = await axios.post(`${BASE_URL}/validate`, payload);
  return response.data;
}

// Uploads a document file to the backend.
// onProgress is an optional callback(progressEvent) for showing upload progress.
export async function uploadDocument(file, documentType, onProgress) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("document_type", documentType);

  const response = await axios.post(`${BASE_URL}/upload`, formData, {
    onUploadProgress: onProgress,
    // axios sets the correct Content-Type with boundary automatically for FormData.
  });
  return response.data;
}

// Deletes an uploaded file by its ID from the backend uploads directory.
export async function deleteFile(fileId) {
  const response = await axios.delete(`${BASE_URL}/files/${fileId}`);
  return response.data;
}
