// UploadBox — lets the user pick a document type, choose a file, and upload it.
// Shows an image preview for photos, tracks upload progress, and lists all uploaded docs.
// Each doc in the list is handled by the DocItem component (OCR lives there).
// Props (all optional callbacks for the parent to track uploads):
//   onDocumentUploaded(doc)      — called with { documentType, filename } after upload
//   onOcrDone(filename, confidence) — called after OCR runs on a doc
//   onFieldsExtracted(filename, fields) — called after field extraction on a doc

import { useState } from "react";
import { uploadDocument } from "../api";
import DocItem from "./DocItem";
import "./UploadBox.css";

// Supported document type options for the dropdown.
const DOCUMENT_TYPES = [
  { value: "income_certificate", label: "Income Certificate" },
  { value: "aadhaar", label: "Aadhaar Card" },
  { value: "caste_certificate", label: "Caste Certificate" },
  { value: "other", label: "Other" },
];

function UploadBox({ onDocumentUploaded, onOcrDone, onFieldsExtracted }) {
  const [documentType, setDocumentType] = useState("income_certificate");
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");
  const [uploadedDocs, setUploadedDocs] = useState([]);

  // When the user picks a file, store it and show an image preview if it's a photo.
  function handleFileChange(e) {
    const file = e.target.files[0];
    if (!file) return;
    setSelectedFile(file);
    setError("");
    setPreviewUrl("");
    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    }
  }

  // Sends the chosen file and document type to the backend upload endpoint.
  async function handleUploadClick() {
    if (!selectedFile) {
      setError("Please choose a file first.");
      return;
    }

    setUploading(true);
    setUploadProgress(0);
    setError("");

    try {
      const data = await uploadDocument(
        selectedFile,
        documentType,
        (progressEvent) => {
          if (progressEvent.total) {
            const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
            setUploadProgress(percent);
          }
        }
      );

      const newDoc = {
        file_id: data.file_id,
        filename: data.filename,
        document_type: data.document_type,
        original_name: selectedFile.name,
      };

      // Add to the local list.
      setUploadedDocs((prev) => [...prev, newDoc]);

      // Notify parent so it can track uploaded types for validation.
      if (onDocumentUploaded) {
        onDocumentUploaded({ documentType: data.document_type, filename: data.filename });
      }

      setSelectedFile(null);
      setPreviewUrl("");
    } catch (err) {
      const message = err.response?.data?.detail || "Upload failed. Please try again.";
      setError(message);
    }

    setUploading(false);
  }

  // Forwarded from DocItem after OCR finishes — notify parent.
  function handleOcrDone(filename, confidence) {
    if (onOcrDone) onOcrDone(filename, confidence);
  }

  // Forwarded from DocItem after field extraction — notify parent.
  function handleFieldsExtracted(filename, fields) {
    if (onFieldsExtracted) onFieldsExtracted(filename, fields);
  }

  return (
    <div className="upload-box">
      <h2 className="upload-title">Upload Documents</h2>

      <div className="form-group">
        <label>Document Type</label>
        <select value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
          {DOCUMENT_TYPES.map((dt) => (
            <option key={dt.value} value={dt.value}>{dt.label}</option>
          ))}
        </select>
      </div>

      <div className="form-group">
        <label>Choose File (JPG, PNG, or PDF — max 5 MB)</label>
        <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={handleFileChange} />
      </div>

      {previewUrl && (
        <img className="image-preview" src={previewUrl} alt="Document preview" />
      )}

      <button className="upload-button" onClick={handleUploadClick} disabled={uploading}>
        {uploading ? `Uploading... ${uploadProgress}%` : "Upload"}
      </button>

      {error && <p className="error-text">{error}</p>}

      {uploadedDocs.length > 0 && (
        <div className="uploaded-list">
          <h3>Uploaded Documents ({uploadedDocs.length})</h3>
          <ul>
            {uploadedDocs.map((doc) => (
              <DocItem
                key={doc.file_id}
                doc={doc}
                onOcrDone={handleOcrDone}
                onFieldsExtracted={handleFieldsExtracted}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default UploadBox;
