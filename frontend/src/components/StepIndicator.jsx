// StepIndicator — shows the 3-step progress bar at the top of every page.
// Props: currentStep — 1, 2, or 3.

import "./StepIndicator.css";

const STEPS = [
  { number: 1, label: "Select Scheme" },
  { number: 2, label: "Upload & Verify" },
  { number: 3, label: "Result" },
];

function StepIndicator({ currentStep }) {
  return (
    <div className="step-indicator">
      {STEPS.map((step, index) => {
        const isDone = step.number < currentStep;
        const isActive = step.number === currentStep;
        return (
          <div key={step.number} className="step-wrapper">
            <div className={`step-bubble ${isDone ? "done" : ""} ${isActive ? "active" : ""}`}>
              {isDone ? "✓" : step.number}
            </div>
            <span className={`step-label ${isActive ? "active-label" : ""}`}>{step.label}</span>
            {index < STEPS.length - 1 && (
              <div className={`step-connector ${isDone ? "done" : ""}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

export default StepIndicator;

