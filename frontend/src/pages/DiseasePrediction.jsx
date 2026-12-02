import { useState } from "react";

function DiseasePrediction() {
  const [symptoms, setSymptoms] = useState("");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handlePrediction = async (e) => {
    e.preventDefault();

    if (!symptoms.trim()) {
      setResult({
        result: "Please enter the patient's symptoms first.",
      });
      setError("");
      return;
    }

    setLoading(true);
    setResult(null);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/predict",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            symptoms: symptoms,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Prediction failed."
        );
      }

      setResult(data);

    } catch (err) {
      console.error("Prediction error:", err);

      setError(
        "Unable to connect to the MedIntel AI server. Please make sure the backend is running."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="prediction-page">
      <div className="prediction-container">

        {/* Page Label */}
        <div className="prediction-label">
          MEDINTEL AI
        </div>

        {/* Heading */}
        <h1>Disease Prediction</h1>

        {/* Introduction */}
        <p className="prediction-intro">
          Enter patient symptoms to receive an AI-assisted preliminary
          decision-support result.
        </p>

        {/* Prediction Form */}
        <form
          className="prediction-form"
          onSubmit={handlePrediction}
        >
          <label htmlFor="symptoms">
            Patient Symptoms
          </label>

          <textarea
            id="symptoms"
            rows="6"
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Example: fever, cough, headache..."
          />

          <button
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Analyzing Symptoms..."
              : "Predict Disease"}
          </button>
        </form>

        {/* Error */}
        {error && (
          <div className="prediction-result">
            <h2>Connection Error</h2>
            <p>{error}</p>
          </div>
        )}

        {/* Result */}
        {result && !error && (
          <div className="prediction-result">

            <h2>Result</h2>

            {/* Main Result */}
            <p>
              {result.result}
            </p>

            {/* Pattern */}
            {result.pattern && (
              <div className="prediction-detail">
                <strong>Pattern:</strong>
                <span>
                  {result.pattern}
                </span>
              </div>
            )}

            {/* Risk Level */}
            {result.riskLevel && (
              <div className="prediction-detail">
                <strong>Risk Level:</strong>
                <span>
                  {result.riskLevel}
                </span>
              </div>
            )}

            {/* Matched Symptoms */}
            {result.matchedSymptoms &&
              result.matchedSymptoms.length > 0 && (
                <div className="prediction-detail">
                  <strong>Matched Symptoms:</strong>

                  <span>
                    {result.matchedSymptoms.join(", ")}
                  </span>
                </div>
              )}

            {/* Confidence */}
            {typeof result.confidence === "number" && (
              <div className="prediction-detail">
                <strong>Pattern Match:</strong>

                <span>
                  {result.confidence}%
                </span>
              </div>
            )}

            {/* Disclaimer */}
            {result.disclaimer && (
              <p className="prediction-disclaimer">
                {result.disclaimer}
              </p>
            )}

          </div>
        )}

        {/* Medical Disclaimer */}
        <p className="medical-note">
          ⚠️ This tool is for educational and decision-support purposes only
          and is not a medical diagnosis. Always consult a qualified
          healthcare professional.
        </p>

      </div>
    </main>
  );
}

export default DiseasePrediction;