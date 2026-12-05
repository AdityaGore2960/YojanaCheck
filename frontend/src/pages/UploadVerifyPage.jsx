// UploadVerifyPage — Step 2: Upload documents, run OCR, inspect extracted data.

import { useState, useEffect } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import { getSchemes, uploadDocument, runOcr, extractFields, checkEligibilityWithRag } from "../api";
import Header from "../components/Header";
import RequiredChecklist from "../components/RequiredChecklist";
import FieldsEditor from "../components/FieldsEditor";
import Spinner from "../components/Spinner";
import "./UploadVerifyPage.css";

const DOC_TYPE_OPTIONS = [
  { value: "income_certificate", label: "Income Certificate" },
  { value: "aadhaar", label: "Aadhaar Card" },
  { value: "caste_certificate", label: "Caste Certificate" },
  { value: "age_proof", label: "Age Proof" },
  { value: "bank_passbook", label: "Bank Passbook" },
  { value: "ration_card", label: "Ration Card" },
  { value: "land_document", label: "Land Document" },
  { value: "marksheet", label: "Marksheet" },
  { value: "other", label: "Other Document" },
];

function getConfidenceClass(c) {
  if (c > 80) return "conf-high";
  if (c >= 60) return "conf-med";
  return "conf-low";
}

function UploadVerifyPage() {
  const { schemeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [scheme, setScheme] = useState(location.state?.scheme || null);
  const [loadingScheme, setLoadingScheme] = useState(!location.state?.scheme);

  const [docType, setDocType] = useState("income_certificate");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [docLoading, setDocLoading] = useState({});

  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState("");

  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [income, setIncome] = useState("");

  useEffect(() => {
    if (scheme) return;
    async function load() {
      try {
        const all = await getSchemes();
        const found = all.find((s) => s.id === schemeId);
        setScheme(found || null);
      } catch {
        /* handled below */
      }
      setLoadingScheme(false);
    }
    load();
  }, [schemeId]);

  function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadError("");
    setPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  }

  async function handleUpload() {
    if (!selectedFile) {
      setUploadError("Please choose a file first.");
      return;
    }
    setUploading(true);
    setUploadError("");
    try {
      const data = await uploadDocument(selectedFile, docType);
      setUploadedDocs((prev) => [
        ...prev,
        {
          file_id: data.file_id,
          filename: data.filename,
          document_type: data.document_type,
          original_name: selectedFile.name,
          ocr: null,
          fields: null,
        },
      ]);
      setSelectedFile(null);
      setPreviewUrl("");
    } catch (err) {
      setUploadError(err.response?.data?.detail || "Upload failed. Please try again.");
    }
    setUploading(false);
  }

  async function handleOcr(fileId) {
    setDocLoading((p) => ({ ...p, [fileId]: "ocr" }));
    try {
      const data = await runOcr(fileId);
      setUploadedDocs((prev) =>
        prev.map((d) => (d.file_id === fileId ? { ...d, ocr: data } : d))
      );
    } catch (err) {
      alert("OCR failed: " + (err.response?.data?.detail || err.message));
    }
    setDocLoading((p) => ({ ...p, [fileId]: null }));
  }

  async function handleExtract(fileId) {
    setDocLoading((p) => ({ ...p, [fileId]: "extract" }));
    try {
      const data = await extractFields(fileId);
      setUploadedDocs((prev) =>
        prev.map((d) => (d.file_id === fileId ? { ...d, fields: data } : d))
      );
      if (data.name && !name) setName(data.name);
      if (data.annual_income && !income) setIncome(String(data.annual_income));
    } catch (err) {
      alert("Field extraction failed: " + (err.response?.data?.detail || err.message));
    }
    setDocLoading((p) => ({ ...p, [fileId]: null }));
  }

  function handleFieldsChange(fileId, updated) {
    setUploadedDocs((prev) =>
      prev.map((d) => (d.file_id === fileId ? { ...d, fields: updated } : d))
    );
  }

  async function handleCheckEligibility() {
    if (!name || !age || !income) {
      setCheckError("Please fill in your Name, Age, and Annual Income.");
      return;
    }
    setChecking(true);
    setCheckError("");
    try {
      const applicantFields = { name, age: parseInt(age, 10), annual_income: parseInt(income, 10) };
      const uploadedTypes = uploadedDocs.map((d) => d.document_type);
      const fieldsList = uploadedDocs.filter((d) => d.fields).map((d) => d.fields);
      const ocrResults = uploadedDocs
        .filter((d) => d.ocr)
        .map((d) => ({ filename: d.filename, confidence: d.ocr.confidence }));
      const fileIds = uploadedDocs.map((d) => d.file_id);

      const result = await checkEligibilityWithRag(
        applicantFields, schemeId, uploadedTypes, fieldsList, ocrResults, fileIds
      );
      navigate("/result", { state: { result, scheme, applicantName: name } });
    } catch (err) {
      setCheckError("Eligibility check failed: " + (err.response?.data?.detail || err.message));
    }
    setChecking(false);
  }

  if (loadingScheme) return <Spinner label="Loading scheme details..." />;
  if (!scheme) return <div className="error-banner">Scheme not found. <Link to="/">Go back</Link></div>;

  const uploadedTypes = uploadedDocs.map((d) => d.document_type);

  return (
    <div className="white-page-wrapper">
      <Header currentStep={2} />

      <main className="upload-verify-content">
        {/* Left Top Corner Back Button & Big Scheme Name */}
        <div className="upload-header-section">
          <Link to="/" className="top-back-btn">
            ← Back
          </Link>
          <h1 className="scheme-title-big">{scheme.name}</h1>
          <p className="scheme-subtitle-small">
            Upload your document, run OCR and read the extracted file
          </p>
        </div>

        {/* Required Documents Checklist */}
        <div className="white-section-block">
          <RequiredChecklist
            requiredDocs={scheme.required_documents}
            uploadedTypes={uploadedTypes}
          />
        </div>

        {/* Add a Document Section */}
        <div className="white-section-block add-document-panel">
          <h3 className="section-subheading">Add a Document</h3>

          <div className="add-document-row">
            <div className="field-control">
              <label className="field-label">Document Name</label>
              <select
                value={docType}
                onChange={(e) => setDocType(e.target.value)}
                className="doc-type-select-black"
              >
                {DOC_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="black-dropdown-option">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-control file-picker-control">
              <label className="field-label">Upload File (JPG, PNG, or PDF)</label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.pdf"
                onChange={handleFileChange}
                className="file-input-clean"
              />
            </div>

            <button
              className="btn-upload-file"
              onClick={handleUpload}
              disabled={uploading || !selectedFile}
            >
              {uploading ? "Uploading..." : "Upload Document"}
            </button>
          </div>

          {previewUrl && (
            <div className="doc-preview-wrapper">
              <img src={previewUrl} alt="Document preview" className="doc-preview-thumb" />
            </div>
          )}

          {uploadError && <p className="error-message-text">{uploadError}</p>}
        </div>

        {/* Uploaded Documents List with OCR & Extracted Data */}
        {uploadedDocs.length > 0 && (
          <div className="white-section-block uploaded-docs-panel">
            <h3 className="section-subheading">Uploaded Documents ({uploadedDocs.length})</h3>

            <div className="docs-rows-container">
              {uploadedDocs.map((doc) => (
                <div key={doc.file_id} className="uploaded-doc-box">
                  <div className="uploaded-doc-header">
                    <div className="doc-meta-info">
                      <span className="doc-badge-pill">{doc.document_type.replace(/_/g, " ")}</span>
                      <span className="doc-name-text">{doc.original_name}</span>
                    </div>

                    <div className="doc-action-btns">
                      <button
                        className="btn-clean-action btn-read-ocr"
                        onClick={() => handleOcr(doc.file_id)}
                        disabled={docLoading[doc.file_id] !== undefined && docLoading[doc.file_id] !== null}
                      >
                        {docLoading[doc.file_id] === "ocr" ? "Running OCR..." : "Read OCR"}
                      </button>

                      <button
                        className="btn-clean-action btn-extract-fields"
                        onClick={() => handleExtract(doc.file_id)}
                        disabled={docLoading[doc.file_id] !== undefined && docLoading[doc.file_id] !== null}
                      >
                        {docLoading[doc.file_id] === "extract" ? "Extracting..." : "Extract Fields"}
                      </button>
                    </div>
                  </div>

                  {doc.ocr && (
                    <div className="ocr-text-result-box">
                      <div className="ocr-top-bar">
                        <span>OCR Extracted Text</span>
                        <span className={`conf-score-tag ${getConfidenceClass(doc.ocr.confidence)}`}>
                          {doc.ocr.confidence.toFixed(0)}% Confidence
                        </span>
                      </div>
                      <pre className="ocr-content-pre">{doc.ocr.text || "(No readable text detected)"}</pre>
                    </div>
                  )}

                  {doc.fields && (
                    <FieldsEditor
                      initialFields={doc.fields}
                      onFieldsChange={(updated) => handleFieldsChange(doc.file_id, updated)}
                    />
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Verify Applicant Information */}
        <div className="white-section-block applicant-info-panel">
          <h3 className="section-subheading">Applicant Information</h3>
          <p className="section-hint-text">
            Verify or fill in your details (automatically pre-filled from your extracted documents).
          </p>

          <div className="applicant-inputs-row">
            <div className="input-field-col">
              <label>Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Ramesh Kumar"
              />
            </div>

            <div className="input-field-col">
              <label>Age (Years)</label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="e.g. 62"
                min="0"
              />
            </div>

            <div className="input-field-col">
              <label>Annual Family Income (₹)</label>
              <input
                type="number"
                value={income}
                onChange={(e) => setIncome(e.target.value)}
                placeholder="e.g. 80000"
                min="0"
              />
            </div>
          </div>

          {checkError && <p className="error-message-text">{checkError}</p>}

          <div className="submit-action-row">
            {checking ? (
              <Spinner label="Evaluating eligibility guidelines..." />
            ) : (
              <button
                className="btn-submit-eligibility"
                onClick={handleCheckEligibility}
                disabled={uploadedDocs.length === 0}
              >
                {uploadedDocs.length === 0
                  ? "Upload at least one document to proceed"
                  : "Check Eligibility →"}
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default UploadVerifyPage;
