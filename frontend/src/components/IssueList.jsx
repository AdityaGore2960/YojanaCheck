// IssueList — displays validation issues as red (error) or yellow (warning) cards.
// Props: issues — array of { severity, code, message, document }

import "./IssueList.css";

// Maps issue codes to a plain-English suggested fix shown below each message.
const SUGGESTED_FIXES = {
  MISSING_DOC: "Please upload the required document before submitting.",
  EXPIRED_DOC: "Please obtain a fresh certificate issued within the last year.",
  NAME_MISMATCH_WARN: "Check that the name matches exactly across all documents.",
  NAME_MISMATCH_ERROR: "Check that the name matches exactly across all documents.",
  DOB_MISMATCH: "Verify the date of birth is consistent across all uploaded documents.",
  LOW_OCR_CONFIDENCE: "Re-upload a clearer, higher resolution scan of the document.",
  MISSING_FIELD: "Try running field extraction again or fill in the field manually.",
};

function IssueCard({ issue }) {
  const isError = issue.severity === "error";
  const icon = isError ? "❌" : "⚠️";
  const fix = SUGGESTED_FIXES[issue.code] || "Please review this issue.";

  return (
    <div className={`issue-card ${isError ? "issue-error" : "issue-warning"}`}>
      <div className="issue-header">
        <span className="issue-icon">{icon}</span>
        <span className="issue-message">{issue.message}</span>
      </div>
      <p className="issue-fix">💡 {fix}</p>
      {issue.document && (
        <p className="issue-document">📄 {issue.document}</p>
      )}
    </div>
  );
}

function IssueList({ issues }) {
  if (!issues || issues.length === 0) return null;

  const errorCount = issues.filter((i) => i.severity === "error").length;
  const warnCount = issues.filter((i) => i.severity === "warning").length;

  return (
    <div className="issue-list-container">
      <h4 className="issue-list-title">
        Document Issues Found
        {errorCount > 0 && (
          <span className="issue-count-badge error-badge">{errorCount} error{errorCount !== 1 ? "s" : ""}</span>
        )}
        {warnCount > 0 && (
          <span className="issue-count-badge warn-badge">{warnCount} warning{warnCount !== 1 ? "s" : ""}</span>
        )}
      </h4>
      <div className="issue-cards">
        {issues.map((issue, index) => (
          <IssueCard key={index} issue={issue} />
        ))}
      </div>
    </div>
  );
}

export default IssueList;

