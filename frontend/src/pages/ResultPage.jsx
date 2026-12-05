// ResultPage — Step 3: Clean, white-screen eligibility assessment report.

import { useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import Header from "../components/Header";
import IssueList from "../components/IssueList";
import "./ResultPage.css";

function ResultPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { result, scheme, applicantName } = location.state || {};
  const [showSources, setShowSources] = useState(false);

  if (!result || !scheme) {
    return (
      <div className="white-page-wrapper">
        <Header currentStep={3} />
        <main className="result-content-container">
          <div className="result-empty-box">
            <h2>No Evaluation Result Found</h2>
            <p>Please select a scheme and submit your documents first.</p>
            <Link to="/" className="btn-return-home">Return to Scheme Selection</Link>
          </div>
        </main>
      </div>
    );
  }

  const isEligible = result.eligible;
  const reasons = result.reasons || [];
  const missingDocs = result.missing_documents || [];
  const ruleSources = result.rule_sources || [];
  const issues = result.issues || [];
  const today = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="white-page-wrapper">
      <Header currentStep={3} />

      <main className="result-content-container">
        {/* Top-Left Back Button & Big Scheme Name */}
        <div className="result-header-section no-print">
          <button className="top-back-btn" onClick={() => navigate("/")}>
            ← Back to Schemes
          </button>
          <h1 className="result-scheme-big-title">{scheme.name}</h1>
          <p className="result-subtitle-text">
            Evaluation Report for <strong>{applicantName || "Applicant"}</strong> • Generated on {today}
          </p>
        </div>

        {/* Print-Only Formal Header */}
        <div className="print-report-header">
          <h2>YojanaCheck — Government Scheme Eligibility Assessment</h2>
          <div className="print-meta-grid">
            <div><strong>Scheme Name:</strong> {scheme.name}</div>
            <div><strong>Applicant:</strong> {applicantName || "N/A"}</div>
            <div><strong>Date of Evaluation:</strong> {today}</div>
          </div>
          <hr className="print-hr" />
        </div>

        {/* Big Clean Verdict Banner */}
        <div className={`clean-verdict-banner ${isEligible ? "verdict-pass" : "verdict-fail"}`}>
          <div className="verdict-icon-symbol">
            {isEligible ? "✓" : "✕"}
          </div>
          <div className="verdict-text-block">
            <span className="verdict-status-tag">
              {isEligible ? "Eligible" : "Not Eligible"}
            </span>
            <h2 className="verdict-headline">
              {isEligible
                ? "You Meet the Eligibility Criteria"
                : "You Do Not Currently Meet the Eligibility Criteria"}
            </h2>
            <p className="verdict-note">
              Based on verification of applicant parameters and official scheme guidelines.
            </p>
          </div>
        </div>

        {/* Evaluation Reasons Block */}
        <div className="result-detail-block">
          <h3 className="detail-block-title">Evaluation Reasons</h3>
          <ul className="reasons-clean-list">
            {reasons.map((reason, idx) => (
              <li key={idx} className="reason-list-item">
                <span className="item-marker">•</span>
                <span>{reason}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Missing Required Documents (if any) */}
        {missingDocs.length > 0 && (
          <div className="result-detail-block missing-docs-block">
            <h3 className="detail-block-title" style={{ color: "#92400e" }}>
              Missing or Additional Documents Needed
            </h3>
            <ul className="missing-docs-clean-list">
              {missingDocs.map((doc, idx) => (
                <li key={idx}>📄 {doc}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Document Issues & Discrepancies */}
        {issues.length > 0 && (
          <div className="result-detail-block">
            <IssueList issues={issues} />
          </div>
        )}

        {/* Official Guideline Citations */}
        {ruleSources.length > 0 && (
          <div className="result-detail-block">
            <div className="rules-header-toggle">
              <div>
                <h3 className="detail-block-title" style={{ margin: 0 }}>Official Guideline Rules</h3>
                <span className="rules-sub-info">Direct text excerpts from scheme regulations</span>
              </div>
              <button
                className="btn-toggle-rules no-print"
                onClick={() => setShowSources(!showSources)}
              >
                {showSources ? "Hide Source Rules ▲" : "View Source Rules ▼"}
              </button>
            </div>

            {(showSources || window.location.search.includes("print")) && (
              <div className="rules-excerpts-stack">
                {ruleSources.map((source, idx) => (
                  <div key={idx} className="rule-excerpt-item">
                    <span className="rule-num-badge">Source Guideline {idx + 1}</span>
                    <p className="rule-excerpt-text">{source}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="result-actions-strip no-print">
          <button className="btn-print-download" onClick={() => window.print()}>
            Download / Print Report
          </button>
          <button className="btn-check-another" onClick={() => navigate("/")}>
            Check Another Scheme
          </button>
        </div>
      </main>
    </div>
  );
}

export default ResultPage;
