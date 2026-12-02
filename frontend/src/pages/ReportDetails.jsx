import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import "./ReportDetails.css";

function ReportDetails() {
  const { reportId } = useParams();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = await fetch(
          `http://localhost:5000/api/reports/view/${reportId}`
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to load report."
          );
        }

        setReport(data.report);
      } catch (err) {
        console.error("Report details error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchReport();
  }, [reportId]);

  if (loading) {
    return (
      <div className="details-page">
        <div className="details-message">
          <div className="details-icon">⏳</div>
          <h2>Loading Report...</h2>
          <p>Please wait while we load the AI analysis.</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="details-page">
        <div className="details-message error">
          <div className="details-icon">⚠️</div>
          <h2>Unable to Load Report</h2>
          <p>{error}</p>

          <button onClick={() => navigate("/report-history")}>
            ← Back to History
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="details-page">

      {/* HEADER */}
      <div className="details-header">

        <div>
          <p className="details-label">
            MEDINTEL AI
          </p>

          <h1>
            Medical Report Details
          </h1>

          <p>
            AI-assisted analysis of your medical report.
          </p>
        </div>

        <button
          className="back-button"
          onClick={() =>
            navigate("/report-history")
          }
        >
          ← Back to History
        </button>

      </div>


      {/* REPORT CARD */}
      <div className="details-container">

        <div className="file-info">

          <div className="file-icon">
            {report.fileType === "application/pdf"
              ? "📄"
              : "🖼️"}
          </div>

          <div>
            <h2>{report.fileName}</h2>

            <p>
              File type: {report.fileType}
            </p>

            <p>
              File size:{" "}
              {(report.fileSize / 1024).toFixed(2)} KB
            </p>

            <p>
              Analyzed on:{" "}
              {new Date(
                report.createdAt
              ).toLocaleString()}
            </p>
          </div>

        </div>


        {/* AI ANALYSIS */}
        <div className="analysis-section">

          <div className="section-title">
            🧠 AI Analysis
          </div>

          <div className="analysis-content">
            {report.analysis
              ? report.analysis
              : "No analysis available."}
          </div>

        </div>


        {/* EXTRACTED TEXT */}
        {report.extractedText && (
          <div className="analysis-section">

            <div className="section-title">
              📝 Extracted Report Text
            </div>

            <div className="extracted-text">
              {report.extractedText}
            </div>

          </div>
        )}


        {/* DISCLAIMER */}
        <div className="disclaimer">

          ⚠️ <strong>Medical Disclaimer:</strong>

          <p>
            This AI-assisted analysis is for
            educational and decision-support
            purposes only. It is not a medical
            diagnosis and should not replace
            advice from a qualified healthcare
            professional.
          </p>

        </div>

      </div>

    </div>
  );
}

export default ReportDetails;