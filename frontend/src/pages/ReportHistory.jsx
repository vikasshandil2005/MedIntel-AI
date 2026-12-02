import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ReportHistory.css";

function ReportHistory() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(
    localStorage.getItem("medintelUser")
  );

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError("");

      if (!user || !user.id) {
        setError(
          "Please login to view report history."
        );
        setLoading(false);
        return;
      }

      const response = await fetch(
        `http://localhost:5000/api/reports/${user.id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to fetch report history."
        );
      }

      setReports(data.reports || []);
    } catch (err) {
      console.error(
        "Report history error:",
        err
      );

      setError(
        err.message ||
          "Unable to load report history."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (reportId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this report?"
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5000/api/reports/${reportId}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to delete report."
        );
      }

      setReports((previousReports) =>
        previousReports.filter(
          (report) =>
            report._id !== reportId
        )
      );
    } catch (err) {
      console.error(
        "Delete report error:",
        err
      );

      alert(
        err.message ||
          "Unable to delete report."
      );
    }
  };

  const formatDate = (date) => {
    if (!date) {
      return "Unknown date";
    }

    return new Date(date).toLocaleString(
      "en-IN",
      {
        dateStyle: "medium",
        timeStyle: "short",
      }
    );
  };

  const formatFileSize = (bytes) => {
    if (!bytes) {
      return "0 KB";
    }

    if (bytes < 1024) {
      return `${bytes} B`;
    }

    if (bytes < 1024 * 1024) {
      return `${(
        bytes / 1024
      ).toFixed(1)} KB`;
    }

    return `${(
      bytes /
      (1024 * 1024)
    ).toFixed(1)} MB`;
  };

  return (
    <div className="history-page">

      {/* HEADER */}

      <div className="history-header">

        <div>
          <p className="dashboard-label">
            MEDINTEL AI
          </p>

          <h1>
            Medical Report History
          </h1>

          <p>
            View your previously analyzed
            medical reports and AI insights.
          </p>
        </div>

        <button
          className="back-button"
          onClick={() =>
            navigate("/dashboard")
          }
        >
          ← Dashboard
        </button>

      </div>


      {/* LOADING */}

      {loading && (
        <div className="history-message">
          <h2>
            Loading reports...
          </h2>

          <p>
            Please wait while we fetch
            your report history.
          </p>
        </div>
      )}


      {/* ERROR */}

      {!loading && error && (
        <div className="history-message error">
          <h2>
            Unable to load reports
          </h2>

          <p>
            {error}
          </p>

          <button
            onClick={fetchReports}
          >
            Try Again
          </button>
        </div>
      )}


      {/* EMPTY */}

      {!loading &&
        !error &&
        reports.length === 0 && (
          <div className="history-message">

            <div className="empty-icon">
              📄
            </div>

            <h2>
              No Reports Yet
            </h2>

            <p>
              You haven't analyzed any
              medical reports yet.
            </p>

            <button
              onClick={() =>
                navigate(
                  "/medical-reports"
                )
              }
            >
              Analyze Your First Report
            </button>

          </div>
        )}


      {/* REPORTS */}

      {!loading &&
        !error &&
        reports.length > 0 && (
          <div className="history-container">

            <div className="history-top">

              <h2>
                Your Reports
              </h2>

              <span>
                {reports.length}{" "}
                {reports.length === 1
                  ? "Report"
                  : "Reports"}
              </span>

            </div>


            <div className="history-list">

              {reports.map(
                (report) => (
                  <div
                    className="history-card"
                    key={report._id}
                  >

                    <div className="history-icon">
                      {report.fileType ===
                      "application/pdf"
                        ? "📕"
                        : "🖼️"}
                    </div>


                    <div className="history-details">

                      <h3>
                        {report.fileName}
                      </h3>

                      <p>
                        Analyzed on{" "}
                        {formatDate(
                          report.createdAt
                        )}
                      </p>

                      <p>
                        File size:{" "}
                        {formatFileSize(
                          report.fileSize
                        )}
                      </p>

                    </div>


                    <div className="history-actions">

                      <button
                        onClick={() =>
                          navigate(
                            `/report/${report._id}`
                          )
                        }
                      >
                        View
                      </button>

                      <button
                        className="delete-button"
                        onClick={() =>
                          handleDelete(
                            report._id
                          )
                        }
                      >
                        Delete
                      </button>

                    </div>

                  </div>
                )
              )}

            </div>

          </div>
        )}

    </div>
  );
}

export default ReportHistory;