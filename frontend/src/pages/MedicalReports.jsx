import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./MedicalReports.css";

function MedicalReports() {
  const navigate = useNavigate();

  const [patients, setPatients] = useState([]);
  const [reports, setReports] = useState([]);

  const [selectedPatient, setSelectedPatient] =
    useState("");

  const [file, setFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] =
    useState(true);

  const [message, setMessage] = useState("");
  const [analysis, setAnalysis] = useState(null);


  // ==================================================
  // LOAD PATIENTS AND REPORTS
  // ==================================================

  const loadData = async () => {
    try {
      setLoadingData(true);
      setMessage("");

      const patientsResponse = await fetch(
        "http://localhost:5000/api/patients"
      );

      const patientsData =
        await patientsResponse.json();

      if (patientsResponse.ok) {
        setPatients(
          patientsData.patients || []
        );
      }


      const reportsResponse = await fetch(
        "http://localhost:5000/api/reports/all"
      );

      const reportsData =
        await reportsResponse.json();

      if (reportsResponse.ok) {
        setReports(
          reportsData.reports || []
        );
      }

    } catch (error) {

      console.error(
        "Load data error:",
        error
      );

      setMessage(
        "Unable to load patients and reports."
      );

    } finally {

      setLoadingData(false);

    }
  };


  // ==================================================
  // INITIAL LOAD
  // ==================================================

  useEffect(() => {
    loadData();
  }, []);


  // ==================================================
  // FILE CHANGE
  // ==================================================

  const handleFileChange = (e) => {

    const selectedFile =
      e.target.files[0];

    setFile(selectedFile || null);

    setMessage("");
    setAnalysis(null);

  };


  // ==================================================
  // ANALYZE REPORT
  // ==================================================

  const handleAnalyze = async (e) => {

    e.preventDefault();

    setMessage("");
    setAnalysis(null);


    if (!selectedPatient) {

      setMessage(
        "Please select a patient first."
      );

      return;
    }


    if (!file) {

      setMessage(
        "Please select a medical report."
      );

      return;
    }


    try {

      setLoading(true);


      const formData =
        new FormData();


      formData.append(
        "report",
        file
      );


      formData.append(
        "patientId",
        selectedPatient
      );


      const user =
        localStorage.getItem(
          "medintelUser"
        );


      if (user) {

        try {

          const userData =
            JSON.parse(user);

          if (userData.id) {

            formData.append(
              "userId",
              userData.id
            );

          }

        } catch (error) {

          console.error(
            "User data error:",
            error
          );

        }

      }


      const response =
        await fetch(
          "http://localhost:5000/api/analyze-report",
          {
            method: "POST",
            body: formData,
          }
        );


      const data =
        await response.json();


      if (!response.ok) {

        throw new Error(
          data.message ||
            "Report analysis failed."
        );

      }


      setAnalysis(data);


      setMessage(
        "Report analyzed successfully and linked to the selected patient."
      );


      setFile(null);


      // Reset file input
      const fileInput =
        document.getElementById(
          "medical-report-file"
        );

      if (fileInput) {
        fileInput.value = "";
      }


      // Reload reports
      await loadData();


    } catch (error) {

      console.error(
        "Report analysis error:",
        error
      );


      setMessage(
        error.message ||
          "Unable to analyze report."
      );

    } finally {

      setLoading(false);

    }

  };


  // ==================================================
  // SELECTED PATIENT REPORTS
  // ==================================================

  const patientReports =
    selectedPatient
      ? reports.filter(
          (report) => {

            if (
              !report.patientId
            ) {
              return false;
            }


            if (
              typeof report.patientId ===
              "string"
            ) {

              return (
                report.patientId ===
                selectedPatient
              );

            }


            return (
              report.patientId._id ===
              selectedPatient
            );

          }
        )
      : [];


  // ==================================================
  // SELECTED PATIENT
  // ==================================================

  const currentPatient =
    patients.find(
      (patient) =>
        patient._id ===
        selectedPatient
    );


  return (

    <main className="medical-reports-page">

      <div className="medical-reports-container">


        {/* ==================================================
            HEADER
        ================================================== */}

        <div className="reports-header">

          <div>

            <p className="reports-label">
              MEDINTEL AI
            </p>

            <h1>
              Medical Reports
            </h1>

            <p>
              Upload and analyze medical
              reports with AI-assisted
              insights.
            </p>

          </div>


          <button
            type="button"
            className="back-button"
            onClick={() =>
              navigate("/dashboard")
            }
          >
            ← Dashboard
          </button>

        </div>



        {/* ==================================================
            UPLOAD CARD
        ================================================== */}

        <div className="report-upload-card">

          <h2>
            Upload Medical Report
          </h2>

          <p>
            Select a patient and upload
            their medical report.
          </p>


          <form
            onSubmit={handleAnalyze}
          >


            {/* PATIENT */}

            <label>
              Select Patient
            </label>


            {loadingData ? (

              <p>
                Loading patients...
              </p>

            ) : (

              <select
                value={
                  selectedPatient
                }
                onChange={(e) => {

                  setSelectedPatient(
                    e.target.value
                  );

                  setAnalysis(null);
                  setMessage("");

                }}
                required
              >

                <option value="">
                  Select Patient
                </option>


                {patients.map(
                  (patient) => (

                    <option
                      key={
                        patient._id
                      }
                      value={
                        patient._id
                      }
                    >
                      {patient.name}
                      {" - Age "}
                      {patient.age}
                    </option>

                  )
                )}

              </select>

            )}



            {/* SELECTED PATIENT */}

            {currentPatient && (

              <div
                style={{
                  marginTop: "15px",
                  padding: "15px",
                  background: "#f1f8fc",
                  borderRadius: "10px",
                }}
              >

                <strong>
                  Selected Patient
                </strong>

                <p>
                  {currentPatient.name}
                  {" | "}
                  Age: {currentPatient.age}
                  {" | "}
                  {currentPatient.gender}
                </p>

              </div>

            )}



            {/* FILE */}

            <label
              style={{
                marginTop: "20px",
              }}
            >
              Medical Report
            </label>


            <input
              id="medical-report-file"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={
                handleFileChange
              }
              required
            />


            {file && (

              <p className="selected-file">

                Selected:

                {" "}

                <strong>
                  {file.name}
                </strong>

              </p>

            )}



            {/* ANALYZE */}

            <button
              type="submit"
              disabled={
                loading ||
                loadingData
              }
            >

              {loading
                ? "Analyzing..."
                : "🧠 Analyze Report"}

            </button>

          </form>



          {/* MESSAGE */}

          {message && (

            <div
              className="report-message"
            >
              {message}
            </div>

          )}

        </div>



        {/* ==================================================
            AI RESULT
        ================================================== */}

        {analysis && (

          <div className="analysis-card">

            <h2>
              🧠 AI Analysis
            </h2>


            <div
              style={{
                whiteSpace:
                  "pre-wrap",
                lineHeight:
                  "1.7",
              }}
            >

              {analysis.analysis ||
                analysis.result ||
                "No analysis available."}

            </div>

          </div>

        )}



        {/* ==================================================
            PATIENT REPORTS
        ================================================== */}

        {selectedPatient && (

          <div
            className="patient-reports-card"
            style={{
              marginTop: "30px",
            }}
          >


            <div
              className="reports-section-header"
            >

              <div>

                <h2>
                  {currentPatient
                    ? `${currentPatient.name}'s Reports`
                    : "Patient Reports"}
                </h2>

                <p>
                  Reports linked to this
                  patient
                </p>

              </div>


              <span>
                {patientReports.length}
                {" "}
                Reports
              </span>

            </div>



            {patientReports.length >
            0 ? (

              <div
                className="patient-reports-list"
              >

                {patientReports.map(
                  (report) => (

                    <div
                      className="patient-report-item"
                      key={
                        report._id
                      }
                    >


                      <div>

                        <h3>
                          {report.fileName}
                        </h3>

                        <p>
                          Type:{" "}
                          {report.fileType}
                        </p>

                        <p>
                          Date:{" "}
                          {report.createdAt
                            ? new Date(
                                report.createdAt
                              ).toLocaleString()
                            : "N/A"}
                        </p>

                      </div>


                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/report/${report._id}`
                          )
                        }
                      >
                        View Report
                      </button>


                    </div>

                  )
                )}

              </div>

            ) : (

              <div
                className="no-reports"
              >
                No reports linked to this
                patient yet.
              </div>

            )}

          </div>

        )}



        {/* ==================================================
            ALL REPORTS
        ================================================== */}

        {!selectedPatient &&
          !loadingData && (

          <div
            className="patient-reports-card"
            style={{
              marginTop: "30px",
            }}
          >

            <div
              className="reports-section-header"
            >

              <div>

                <h2>
                  Recent Reports
                </h2>

                <p>
                  Select a patient above
                  to view their reports.
                </p>

              </div>

              <span>
                {reports.length}
                {" "}
                Total
              </span>

            </div>


            {reports.length > 0 ? (

              <div
                className="patient-reports-list"
              >

                {reports.map(
                  (report) => (

                    <div
                      className="patient-report-item"
                      key={
                        report._id
                      }
                    >

                      <div>

                        <h3>
                          {report.fileName}
                        </h3>

                        <p>
                          {report.patientId
                            ? `Patient: ${
                                report
                                  .patientId
                                  .name
                              }`
                            : "Patient: Not linked"}
                        </p>

                        <p>
                          {report.createdAt
                            ? new Date(
                                report.createdAt
                              ).toLocaleString()
                            : "N/A"}
                        </p>

                      </div>


                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/report/${report._id}`
                          )
                        }
                      >
                        View Report
                      </button>

                    </div>

                  )
                )}

              </div>

            ) : (

              <div
                className="no-reports"
              >
                No medical reports found.
              </div>

            )}

          </div>

        )}



        {/* ==================================================
            BOTTOM ACTIONS
        ================================================== */}

        <div
          className="doctor-actions"
          style={{
            marginTop: "30px",
          }}
        >

          <button
            type="button"
            onClick={() =>
              navigate(
                "/doctor-dashboard"
              )
            }
          >
            👨‍⚕️ Doctor Dashboard
          </button>


          <button
            type="button"
            onClick={() =>
              navigate(
                "/disease-prediction"
              )
            }
          >
            🩺 Disease Prediction
          </button>

        </div>


      </div>

    </main>

  );
}

export default MedicalReports;