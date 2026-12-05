// EligibilityPage — main page for document uploading and final RAG-based eligibility checking.

import { useState, useEffect } from "react";
import { getSchemes, checkEligibilityWithRag } from "../api";
import UploadBox from "../components/UploadBox";
import EligibilityResult from "../components/EligibilityResult";
import "./EligibilityPage.css";

function EligibilityPage() {
  const [schemes, setSchemes] = useState([]);
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [income, setIncome] = useState("");
  const [schemeId, setSchemeId] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Tracks uploaded document types so we can send them with the eligibility request.
  // Each entry is { documentType: string, filename: string, confidence: number|null, fields: object|null }
  const [uploadedDocs, setUploadedDocs] = useState([]);

  // Fetches the list of schemes from the backend on load.
  useEffect(() => {
    async function loadSchemes() {
      try {
        const data = await getSchemes();
        setSchemes(data);
        if (data.length > 0) {
          setSchemeId(data[0].id);
        }
      } catch (err) {
        setError("Could not load schemes. Is the backend running?");
      }
    }
    loadSchemes();
  }, []);

  // Called by UploadBox whenever a document is successfully uploaded.
  // doc: { documentType, filename }
  function handleDocumentUploaded(doc) {
    setUploadedDocs((prev) => [...prev, { ...doc, confidence: null, fields: null }]);
  }

  // Called by UploadBox when OCR is run on a document.
  // filename: the uploaded filename; confidence: 0–100.
  function handleOcrDone(filename, confidence) {
    setUploadedDocs((prev) =>
      prev.map((d) => (d.filename === filename ? { ...d, confidence } : d))
    );
  }

  // Called by UploadBox when fields are extracted from a document.
  // filename: the uploaded filename; fields: extracted-fields object.
  function handleFieldsExtracted(filename, fields) {
    setUploadedDocs((prev) =>
      prev.map((d) => (d.filename === filename ? { ...d, fields } : d))
    );
  }

  // Sends details to backend /eligibility for combined Rule + RAG + validation.
  async function handleCheckClick() {
    if (!name || !age || !income || !schemeId) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const applicantFields = {
        name: name,
        age: parseInt(age, 10),
        annual_income: parseInt(income, 10),
      };

      // Collect uploaded document types for missing-document checks.
      const uploadedTypes = uploadedDocs.map((d) => d.documentType);

      // Collect all extracted fields objects (filter out nulls).
      const fieldsList = uploadedDocs
        .filter((d) => d.fields !== null)
        .map((d) => d.fields);

      // Collect OCR confidence results for each doc that has been OCR'd.
      const ocrResults = uploadedDocs
        .filter((d) => d.confidence !== null)
        .map((d) => ({ filename: d.filename, confidence: d.confidence }));

      const data = await checkEligibilityWithRag(
        applicantFields,
        schemeId,
        uploadedTypes,
        fieldsList,
        ocrResults
      );
      setResult(data);
    } catch (err) {
      setError("Could not evaluate eligibility. Please check backend.");
    }

    setLoading(false);
  }

  return (
    <div className="page-container">
      <h1 className="page-title">YojanaCheck</h1>
      <p className="page-subtitle">Check your eligibility for government schemes</p>

      {/* Upload and OCR extraction section */}
      <UploadBox
        onDocumentUploaded={handleDocumentUploaded}
        onOcrDone={handleOcrDone}
        onFieldsExtracted={handleFieldsExtracted}
      />

      <div className="section-divider">
        <span>Check eligibility below</span>
      </div>

      {/* Applicant input form */}
      <div className="form-box">
        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter your name"
          />
        </div>

        <div className="form-group">
          <label>Age</label>
          <input
            type="number"
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="Enter your age"
            min="0"
          />
        </div>

        <div className="form-group">
          <label>Annual Income (₹)</label>
          <input
            type="number"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            placeholder="Enter annual income in rupees"
            min="0"
          />
        </div>

        <div className="form-group">
          <label>Scheme</label>
          <select value={schemeId} onChange={(e) => setSchemeId(e.target.value)}>
            {schemes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <button className="submit-button" onClick={handleCheckClick} disabled={loading}>
          {loading ? "Evaluating..." : "Check Eligibility"}
        </button>
      </div>

      {error && <p className="error-text">{error}</p>}

      {/* Final RAG + Rules + Validation Result */}
      <EligibilityResult result={result} />
    </div>
  );
}

export default EligibilityPage;
