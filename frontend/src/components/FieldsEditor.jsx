// FieldsEditor — displays structured document fields in an editable form.
// Allows the user to inspect and edit extracted values (e.g. name, income) directly.

import { useState } from "react";
import "./FieldsEditor.css";

function FieldsEditor({ initialFields, onFieldsChange }) {
  const [fields, setFields] = useState({
    name: initialFields.name || "",
    annual_income: initialFields.annual_income !== null && initialFields.annual_income !== undefined ? initialFields.annual_income : "",
    date_of_birth: initialFields.date_of_birth || "",
    issue_date: initialFields.issue_date || "",
    issuing_authority: initialFields.issuing_authority || "",
    aadhaar_last4: initialFields.aadhaar_last4 || "",
    document_type: initialFields.document_type || "",
  });

  // Updates a single field value and notifies parent component if callback provided.
  function handleFieldChange(e) {
    const { name, value } = e.target;
    const updated = {
      ...fields,
      [name]: name === "annual_income" && value !== "" ? Number(value) || value : value,
    };
    setFields(updated);
    if (onFieldsChange) {
      onFieldsChange(updated);
    }
  }

  return (
    <div className="fields-editor">
      <h4 className="fields-editor-title">Extracted Details (Editable)</h4>
      <div className="fields-grid">
        <div className="field-row">
          <label>Applicant Name</label>
          <input
            type="text"
            name="name"
            value={fields.name}
            onChange={handleFieldChange}
            placeholder="e.g. Ramesh Kumar"
          />
        </div>

        <div className="field-row">
          <label>Annual Income (₹)</label>
          <input
            type="number"
            name="annual_income"
            value={fields.annual_income}
            onChange={handleFieldChange}
            placeholder="e.g. 120000"
          />
        </div>

        <div className="field-row">
          <label>Date of Birth</label>
          <input
            type="text"
            name="date_of_birth"
            value={fields.date_of_birth}
            onChange={handleFieldChange}
            placeholder="DD/MM/YYYY"
          />
        </div>

        <div className="field-row">
          <label>Issue Date</label>
          <input
            type="text"
            name="issue_date"
            value={fields.issue_date}
            onChange={handleFieldChange}
            placeholder="DD/MM/YYYY"
          />
        </div>

        <div className="field-row">
          <label>Issuing Authority</label>
          <input
            type="text"
            name="issuing_authority"
            value={fields.issuing_authority}
            onChange={handleFieldChange}
            placeholder="e.g. Tehsildar Office"
          />
        </div>

        <div className="field-row">
          <label>Aadhaar (Last 4 Digits)</label>
          <input
            type="text"
            name="aadhaar_last4"
            maxLength={4}
            value={fields.aadhaar_last4}
            onChange={handleFieldChange}
            placeholder="e.g. 1234"
          />
        </div>
      </div>
    </div>
  );
}

export default FieldsEditor;

