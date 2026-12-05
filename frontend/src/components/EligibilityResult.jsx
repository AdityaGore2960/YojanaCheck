// EligibilityResult — displays final eligibility verdict, explanations, missing docs,
// an expandable "Why? (source rules)" panel, and document validation issues.

import { useState } from "react";
import IssueList from "./IssueList";
import "./EligibilityResult.css";

function EligibilityResult({ result }) {
  const [showSources, setShowSources] = useState(false);

  if (!result) return null;

  const isEligible = result.eligible;
  const reasons = result.reasons || [];
  const missingDocs = result.missing_documents || [];
  const ruleSources = result.rule_sources || [];

  return (
    <div className="eligibility-result-card">
      {/* Big verdict banner */}
      <div className={`result-banner ${isEligible ? "eligible" : "not-eligible"}`}>
        <h2 className="result-banner-title">
          {isEligible ? "✅ Eligible for Scheme" : "❌ Not Eligible for Scheme"}
        </h2>
        <span className="result-badge">
          {result.used_ai ? "Rules + AI RAG" : "Rule Verified"}
        </span>
      </div>

      <div className="result-body">
        {/* Decision Reasons */}
        <div>
          <h4 className="section-title">Evaluation Reasons:</h4>
          <ul className="reasons-list">
            {reasons.map((reason, index) => (
              <li key={index}>{reason}</li>
            ))}
          </ul>
        </div>

        {/* Missing Documents notice */}
        {missingDocs.length > 0 && (
          <div>
            <h4 className="section-title">⚠️ Required / Missing Documents:</h4>
            <ul className="missing-docs-list">
              {missingDocs.map((doc, index) => (
                <li key={index}>{doc}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Expandable Why? section */}
        {ruleSources.length > 0 && (
          <div className="why-section">
            <button
              className="why-toggle-btn"
              onClick={() => setShowSources(!showSources)}
            >
              {showSources ? "Hide Official Rule Sources ▲" : "Why? (View Source Rules) ▼"}
            </button>

            {showSources && (
              <div className="source-rules-list">
                {ruleSources.map((chunk, index) => (
                  <div key={index} className="source-chunk">
                    {chunk}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Document validation issues — errors first, then warnings */}
        <IssueList issues={result.issues} />
      </div>
    </div>
  );
}

export default EligibilityResult;

