function Features() {
  return (
    <section className="features">
      <div className="features-container">

        <h2>Our Features</h2>
        <p className="features-subtitle">
          Smart healthcare tools designed to support doctors and patients.
        </p>

        <div className="features-list">

          <div className="feature-card">
            <div className="feature-icon">🩺</div>
            <h3>Disease Prediction</h3>
            <p>
              Analyze patient symptoms and health information
              to support early disease risk assessment.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">📄</div>
            <h3>Medical Report Analysis</h3>
            <p>
              Upload and analyze medical reports to understand
              important health information more easily.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">👨‍⚕️</div>
            <h3>Doctor Dashboard</h3>
            <p>
              Help doctors manage patients and access
              important healthcare information.
            </p>
          </div>

          <div className="feature-card">
            <div className="feature-icon">👤</div>
            <h3>Patient Dashboard</h3>
            <p>
              Give patients a simple place to view their
              healthcare information and reports.
            </p>
          </div>

        </div>
      </div>
    </section>
  );
}

export default Features;