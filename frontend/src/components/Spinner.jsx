// Spinner — simple CSS loading spinner.
// Props: label (optional text below spinner)

import "./Spinner.css";

function Spinner({ label = "Loading..." }) {
  return (
    <div className="spinner-wrapper">
      <div className="spinner-ring" />
      {label && <p className="spinner-label">{label}</p>}
    </div>
  );
}

export default Spinner;

