// DocItem — renders one uploaded document row.
// Provides buttons to read OCR text and extract structured fields, with an editable form.
// Props:
//   doc              — { file_id, filename, document_type, original_name }
//   onOcrDone        — optional callback(filename, confidence) after OCR
//   onFieldsExtracted — optional callback(filename, fields) after extraction

import { useState } from "react";
import { runOcr, extractFields } from "../api";
import FieldsEditor from "./FieldsEditor";
import "./DocItem.css";

function getConfidenceClass(confidence) {
  if (confidence > 80) return "badge-green";
  if (confidence >= 60) return "badge-yellow";
  return "badge-red";
}

function DocItem({ doc, onOcrDone, onFieldsExtracted }) {
  const [ocrResult, setOcrResult] = useState(null);
  const [extractedData, setExtractedData] = useState(null);
  const [loadingOcr, setLoadingOcr] = useState(false);
  const [loadingExtract, setLoadingExtract] = useState(false);
  const [error, setError] = useState("");
  const [expandedText, setExpandedText] = useState(true);

  // Runs OCR on this document and stores text + confidence.
  async function handleReadClick() {
    setLoadingOcr(true);
    setError("");
    try {
      const data = await runOcr(doc.file_id);
      setOcrResult(data);
      setExpandedText(true);
      // Notify parent with confidence so it can track OCR quality.
      if (onOcrDone) onOcrDone(doc.filename, data.confidence);
    } catch (err) {
      setError(err.response?.data?.detail || "OCR failed. Is Tesseract installed?");
    }
    setLoadingOcr(false);
  }

  // Runs OCR + field extraction and reveals the editable fields form.
  async function handleExtractClick() {
    setLoadingExtract(true);
    setError("");
    try {
      const data = await extractFields(doc.file_id);
      setExtractedData(data);
      // Notify parent with extracted fields for cross-document validation.
      if (onFieldsExtracted) onFieldsExtracted(doc.filename, data);
    } catch (err) {
      setError(err.response?.data?.detail || "Extraction failed. Please try again.");
    }
    setLoadingExtract(false);
  }

  return (
    <li className="doc-item">
      <div className="doc-item-header">
        <span className="doc-type-badge">{doc.document_type.replace(/_/g, " ")}</span>
        <span className="doc-name">{doc.original_name}</span>

        {ocrResult && (
          <button className="toggle-btn" onClick={() => setExpandedText(!expandedText)}>
            {expandedText ? "Hide Text ▲" : "Show Text ▼"}
          </button>
        )}

        {!ocrResult && (
          <button className="read-btn" onClick={handleReadClick} disabled={loadingOcr}>
            {loadingOcr ? "Reading..." : "Read Document"}
          </button>
        )}

        <button className="extract-btn" onClick={handleExtractClick} disabled={loadingExtract}>
          {loadingExtract ? "Extracting..." : "Extract Fields"}
        </button>
      </div>

      {error && <p className="doc-error">{error}</p>}

      {ocrResult && expandedText && (
        <div className="ocr-result">
          <div className="ocr-header">
            <span>Extracted Text</span>
            <span className={`confidence-badge ${getConfidenceClass(ocrResult.confidence)}`}>
              {ocrResult.confidence}% confidence
            </span>
          </div>
          <pre className="ocr-text">
            {ocrResult.text || "(no text detected — try a clearer image)"}
          </pre>
        </div>
      )}

      {extractedData && (
        <FieldsEditor
          initialFields={extractedData}
          onFieldsChange={(updated) => setExtractedData(updated)}
        />
      )}
    </li>
  );
}

export default DocItem;
