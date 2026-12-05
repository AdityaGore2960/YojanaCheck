// Header — Top branding with name, subtitle, and 3-step progress bar.

import "./Header.css";

const STEPS = [
  { id: 1, label: "Select Scheme" },
  { id: 2, label: "Upload and Verify" },
  { id: 3, label: "Result" },
];

function Header({ currentStep = 1 }) {
  return (
    <header className="app-top-header">
      <div className="header-brand-block">
        <h1 className="header-title">YojanaCheck</h1>
        <p className="header-subtitle">Check your eligibility for Indian government schemes</p>
      </div>

      <nav className="header-stepper-wrap" aria-label="Progress steps">
        <div className="stepper-track">
          {STEPS.map((step, index) => {
            const isCurrent = step.id === currentStep;
            const isCompleted = step.id < currentStep;

            return (
              <div key={step.id} className="stepper-step-item">
                <div className={`step-badge ${isCurrent ? "badge-current" : isCompleted ? "badge-completed" : "badge-upcoming"}`}>
                  {isCompleted ? "✓" : step.id}
                </div>
                <span className={`step-text ${isCurrent ? "text-current" : isCompleted ? "text-completed" : ""}`}>
                  {step.label}
                </span>
                {index < STEPS.length - 1 && <span className="step-arrow">›</span>}
              </div>
            );
          })}
        </div>
      </nav>
    </header>
  );
}

export default Header;

