// RequiredChecklist — shows each required document with an uploaded/pending status badge.
// Props:
//   requiredDocs  — string[] from the scheme (e.g. ["Aadhaar Card", "Income Certificate"])
//   uploadedTypes — string[] of document_type values the user has uploaded

import "./RequiredChecklist.css";

function RequiredChecklist({ requiredDocs, uploadedTypes }) {
  return (
    <div className="checklist">
      <h4 className="checklist-title">Required Documents</h4>
      <ul className="checklist-list">
        {requiredDocs.map((doc) => {
          // Match uploaded_type to required doc name (case-insensitive substring).
          const uploaded = uploadedTypes.some((ut) =>
            doc.toLowerCase().includes(ut.replace(/_/g, " ").toLowerCase()) ||
            ut.replace(/_/g, " ").toLowerCase().includes(doc.toLowerCase())
          );
          return (
            <li key={doc} className={`checklist-item ${uploaded ? "done" : "pending"}`}>
              <span className="checklist-icon">{uploaded ? "✅" : "⬜"}</span>
              <span className="checklist-doc">{doc}</span>
              <span className="checklist-status">{uploaded ? "Uploaded" : "Required"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default RequiredChecklist;

