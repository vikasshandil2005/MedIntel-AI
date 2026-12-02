import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./DoctorDashboard.css";

function DoctorDashboard() {
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [editingId, setEditingId] = useState(null);

  const [patients, setPatients] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    name: "",
    age: "",
    gender: "",
    contact: "",
  });


  // ==================================================
  // LOAD PATIENTS
  // ==================================================

  const fetchPatients = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        "http://localhost:5000/api/patients"
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to fetch patients."
        );
      }

      setPatients(data.patients || []);
    } catch (err) {
      console.error(
        "Fetch patients error:",
        err
      );

      setError(
        err.message ||
          "Unable to load patients."
      );
    } finally {
      setLoading(false);
    }
  };


  // ==================================================
  // INITIAL LOAD
  // ==================================================

  useEffect(() => {
    fetchPatients();
  }, []);


  // ==================================================
  // HANDLE INPUT
  // ==================================================

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]:
        e.target.value,
    });
  };


  // ==================================================
  // RESET FORM
  // ==================================================

  const resetForm = () => {
    setFormData({
      name: "",
      age: "",
      gender: "",
      contact: "",
    });

    setEditingId(null);
  };


  // ==================================================
  // OPEN ADD FORM
  // ==================================================

  const openAddForm = () => {
    resetForm();
    setSelectedPatient(null);
    setShowForm(true);
  };


  // ==================================================
  // ADD PATIENT
  // ==================================================

  const handleAddPatient = async (e) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.age ||
      !formData.gender ||
      !formData.contact.trim()
    ) {
      alert(
        "Please fill all patient details."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        "http://localhost:5000/api/patients",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            name: formData.name,
            age: formData.age,
            gender: formData.gender,
            contact: formData.contact,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to add patient."
        );
      }

      setPatients((previous) => [
        data.patient,
        ...previous,
      ]);

      resetForm();
      setShowForm(false);

      alert(
        "Patient added successfully."
      );

    } catch (err) {
      console.error(
        "Add patient error:",
        err
      );

      alert(
        err.message ||
          "Unable to add patient."
      );
    } finally {
      setSaving(false);
    }
  };


  // ==================================================
  // OPEN EDIT FORM
  // ==================================================

  const openEditForm = (patient) => {
    setEditingId(patient._id);

    setFormData({
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      contact: patient.contact,
    });

    setSelectedPatient(null);
    setShowForm(true);
  };


  // ==================================================
  // UPDATE PATIENT
  // ==================================================

  const handleEditPatient = async (e) => {
    e.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.age ||
      !formData.gender ||
      !formData.contact.trim()
    ) {
      alert(
        "Please fill all patient details."
      );
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `http://localhost:5000/api/patients/${editingId}`,
        {
          method: "PUT",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            name: formData.name,
            age: formData.age,
            gender: formData.gender,
            contact: formData.contact,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to update patient."
        );
      }

      setPatients((previous) =>
        previous.map((patient) =>
          patient._id === editingId
            ? data.patient
            : patient
        )
      );

      resetForm();
      setShowForm(false);

      alert(
        "Patient updated successfully."
      );

    } catch (err) {
      console.error(
        "Update patient error:",
        err
      );

      alert(
        err.message ||
          "Unable to update patient."
      );
    } finally {
      setSaving(false);
    }
  };


  // ==================================================
  // DELETE PATIENT
  // ==================================================

  const handleDeletePatient = async (
    patient
  ) => {
    const confirmed =
      window.confirm(
        `Are you sure you want to delete ${patient.name}?`
      );

    if (!confirmed) {
      return;
    }

    try {
      setSaving(true);

      const response = await fetch(
        `http://localhost:5000/api/patients/${patient._id}`,
        {
          method: "DELETE",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
            "Unable to delete patient."
        );
      }

      setPatients((previous) =>
        previous.filter(
          (item) =>
            item._id !== patient._id
        )
      );

      setSelectedPatient(null);

      alert(
        "Patient deleted successfully."
      );

    } catch (err) {
      console.error(
        "Delete patient error:",
        err
      );

      alert(
        err.message ||
          "Unable to delete patient."
      );
    } finally {
      setSaving(false);
    }
  };


  // ==================================================
  // CLOSE FORM
  // ==================================================

  const closeForm = () => {
    resetForm();
    setShowForm(false);
  };


  // ==================================================
  // SEARCH
  // ==================================================

  const filteredPatients =
    patients.filter((patient) =>
      patient.name
        .toLowerCase()
        .includes(
          searchTerm
            .trim()
            .toLowerCase()
        )
    );


  // ==================================================
  // COUNT PENDING
  // ==================================================

  const pendingReviews =
    patients.filter(
      (patient) =>
        patient.status ===
        "Pending"
    ).length;


  // ==================================================
  // UI
  // ==================================================

  return (
    <main className="doctor-page">

      <div className="doctor-container">

        {/* HEADER */}

        <div className="doctor-header">

          <div>

            <p className="doctor-label">
              MEDINTEL AI
            </p>

            <h1>
              Doctor Dashboard
            </h1>

            <p>
              Manage patients and access
              important healthcare
              information.
            </p>

          </div>


          <button
            type="button"
            className="back-button"
            onClick={() =>
              navigate("/dashboard")
            }
          >
            ← Back to Dashboard
          </button>

        </div>


        {/* STATISTICS */}

        <div className="doctor-stats">

          <div className="doctor-stat-card">

            <div className="stat-icon">
              👥
            </div>

            <h2>
              {patients.length}
            </h2>

            <p>
              Total Patients
            </p>

          </div>


          <div className="doctor-stat-card">

            <div className="stat-icon">
              📋
            </div>

            <h2>
              0
            </h2>

            <p>
              Reports Today
            </p>

          </div>


          <div className="doctor-stat-card">

            <div className="stat-icon">
              🩺
            </div>

            <h2>
              {pendingReviews}
            </h2>

            <p>
              Pending Reviews
            </p>

          </div>

        </div>


        {/* ERROR */}

        {error && (

          <div
            className="history-message error"
            style={{
              marginBottom:
                "20px",
            }}
          >

            ⚠️ {error}

            <br />

            <button
              type="button"
              onClick={fetchPatients}
              style={{
                marginTop:
                  "10px",
              }}
            >
              Try Again
            </button>

          </div>

        )}


        {/* ADD / EDIT FORM */}

        {showForm && (

          <div className="patients-section">

            <div className="section-header">

              <h2>

                {editingId
                  ? "Edit Patient"
                  : "Add New Patient"}

              </h2>


              <button
                type="button"
                className="add-patient-button"
                onClick={closeForm}
                disabled={saving}
              >
                ✕ Close
              </button>

            </div>


            <form
              onSubmit={
                editingId
                  ? handleEditPatient
                  : handleAddPatient
              }
            >

              <div className="patient-form-grid">


                {/* NAME */}

                <div className="form-group">

                  <label>
                    Patient Name
                  </label>

                  <input
                    type="text"
                    name="name"
                    value={
                      formData.name
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Enter patient name"
                    required
                  />

                </div>


                {/* AGE */}

                <div className="form-group">

                  <label>
                    Age
                  </label>

                  <input
                    type="number"
                    name="age"
                    value={
                      formData.age
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Enter age"
                    min="1"
                    max="120"
                    required
                  />

                </div>


                {/* GENDER */}

                <div className="form-group">

                  <label>
                    Gender
                  </label>

                  <select
                    name="gender"
                    value={
                      formData.gender
                    }
                    onChange={
                      handleChange
                    }
                    required
                  >

                    <option value="">
                      Select Gender
                    </option>

                    <option value="Male">
                      Male
                    </option>

                    <option value="Female">
                      Female
                    </option>

                    <option value="Other">
                      Other
                    </option>

                  </select>

                </div>


                {/* CONTACT */}

                <div className="form-group">

                  <label>
                    Contact Number
                  </label>

                  <input
                    type="tel"
                    name="contact"
                    value={
                      formData.contact
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Enter contact number"
                    required
                  />

                </div>

              </div>


              <button
                type="submit"
                className="save-patient-button"
                disabled={saving}
              >

                {saving
                  ? "Saving..."
                  : editingId
                  ? "Update Patient"
                  : "Add Patient"}

              </button>

            </form>

          </div>

        )}


        {/* PATIENT SECTION */}

        <div className="patients-section">

          <div className="section-header">

            <h2>
              Recent Patients
            </h2>


            {!showForm && (

              <button
                type="button"
                className="add-patient-button"
                onClick={openAddForm}
              >
                + Add Patient
              </button>

            )}

          </div>


          {/* SEARCH */}

          <input
            type="text"
            className="patient-search"
            placeholder="Search patient by name..."
            value={
              searchTerm
            }
            onChange={(e) =>
              setSearchTerm(
                e.target.value
              )
            }
          />


          {/* LOADING */}

          {loading ? (

            <div className="no-patient">
              Loading patients...
            </div>

          ) : (

            /* TABLE */

            <div className="patient-table">

              <div className="patient-row patient-heading">

                <span>
                  Patient
                </span>

                <span>
                  Age
                </span>

                <span>
                  Last Visit
                </span>

                <span>
                  Status
                </span>

              </div>


              {filteredPatients.length >
              0 ? (

                filteredPatients.map(
                  (patient) => (

                    <div
                      className="patient-row"
                      key={
                        patient._id
                      }
                    >

                      <button
                        type="button"
                        className="patient-name"
                        onClick={() =>
                          setSelectedPatient(
                            patient
                          )
                        }
                      >
                        {patient.name}
                      </button>


                      <span>
                        {patient.age}
                      </span>


                      <span>
                        {patient.lastVisit ||
                          "—"}
                      </span>


                      <span
                        className={`status ${
                          patient.status
                            ?.toLowerCase()
                            .replace(
                              " ",
                              "-"
                            ) || ""
                        }`}
                      >
                        {patient.status ||
                          "Active"}
                      </span>

                    </div>

                  )
                )

              ) : (

                <div className="no-patient">
                  {searchTerm
                    ? "No patient found."
                    : "No patients added yet."}
                </div>

              )}

            </div>

          )}

        </div>


        {/* PATIENT DETAILS */}

        {selectedPatient && (

          <div className="patient-details-card">

            <div className="section-header">

              <h2>
                Patient Details
              </h2>


              <button
                type="button"
                className="add-patient-button"
                onClick={() =>
                  setSelectedPatient(
                    null
                  )
                }
              >
                ✕ Close
              </button>

            </div>


            <div className="patient-details-grid">

              <div>

                <strong>
                  Patient Name
                </strong>

                <p>
                  {selectedPatient.name}
                </p>

              </div>


              <div>

                <strong>
                  Age
                </strong>

                <p>
                  {selectedPatient.age}
                </p>

              </div>


              <div>

                <strong>
                  Gender
                </strong>

                <p>
                  {selectedPatient.gender}
                </p>

              </div>


              <div>

                <strong>
                  Contact
                </strong>

                <p>
                  {selectedPatient.contact}
                </p>

              </div>


              <div>

                <strong>
                  Last Visit
                </strong>

                <p>
                  {selectedPatient.lastVisit ||
                    "—"}
                </p>

              </div>


              <div>

                <strong>
                  Status
                </strong>

                <p>
                  {selectedPatient.status ||
                    "Active"}
                </p>

              </div>

            </div>


            {/* MANAGEMENT BUTTONS */}

            <div className="patient-management-buttons">

              <button
                type="button"
                className="edit-patient-button"
                onClick={() =>
                  openEditForm(
                    selectedPatient
                  )
                }
                disabled={saving}
              >
                ✏️ Edit Patient
              </button>


              <button
                type="button"
                className="delete-patient-button"
                onClick={() =>
                  handleDeletePatient(
                    selectedPatient
                  )
                }
                disabled={saving}
              >
                🗑️ Delete Patient
              </button>

            </div>

          </div>

        )}


        {/* BOTTOM ACTIONS */}

        <div className="doctor-actions">

          <button
            type="button"
            onClick={() =>
              navigate(
                "/medical-reports"
              )
            }
          >
            📄 View Medical Reports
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

export default DoctorDashboard;