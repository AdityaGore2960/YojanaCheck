// SchemeSelectPage — Step 1: Browse & select a government scheme.
// Displays small rectangular cards with a Select option.

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { getSchemes } from "../api";
import Header from "../components/Header";
import Spinner from "../components/Spinner";
import "./SchemeSelectPage.css";

function formatRupees(amount) {
  return "₹" + (amount ? amount.toLocaleString("en-IN") : "0");
}

function RectangularSchemeCard({ scheme, onSelect }) {
  return (
    <div className="scheme-rect-card">
      <div className="rect-card-main">
        <div className="rect-header-row">
          <h3 className="rect-scheme-title">{scheme.name}</h3>
          <span className="rect-criteria-badge">
            Max Income: {formatRupees(scheme.max_income)}/yr
          </span>
        </div>

        <div className="rect-meta-row">
          <span className="rect-meta-item">
            <strong>Age Limit:</strong> {scheme.min_age}{scheme.max_age ? `–${scheme.max_age}` : "+"} yrs
          </span>
          <span className="rect-meta-sep">•</span>
          <span className="rect-meta-item">
            <strong>Required:</strong> {scheme.required_documents.join(", ")}
          </span>
        </div>
      </div>

      <div className="rect-action-col">
        <button className="rect-select-btn" onClick={() => onSelect(scheme)}>
          Select
        </button>
      </div>
    </div>
  );
}

function SchemeSelectPage() {
  const navigate = useNavigate();
  const [schemes, setSchemes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await getSchemes();
        setSchemes(data);
      } catch {
        setError("Could not load schemes. Please make sure the backend is running.");
      }
      setLoading(false);
    }
    load();
  }, []);

  function handleSelect(scheme) {
    navigate(`/upload/${scheme.id}`, { state: { scheme } });
  }

  return (
    <div className="white-page-wrapper">
      <Header currentStep={1} />

      <main className="scheme-content-container">
        <div className="section-intro-row">
          <h2 className="section-heading">Available Government Schemes</h2>
          <span className="section-subtext">Choose a scheme to check eligibility requirements</span>
        </div>

        {loading && <Spinner label="Loading schemes..." />}
        {error && <div className="error-banner">{error}</div>}

        {!loading && !error && (
          <div className="schemes-rectangular-list">
            {schemes.map((scheme) => (
              <RectangularSchemeCard
                key={scheme.id}
                scheme={scheme}
                onSelect={handleSelect}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default SchemeSelectPage;
