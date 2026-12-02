import { useNavigate } from "react-router-dom";

function Dashboard() {
  const navigate = useNavigate();

  const user = JSON.parse(
    localStorage.getItem("medintelUser")
  );

  const handleLogout = () => {
    localStorage.removeItem("medintelUser");
    localStorage.removeItem("medintelLoggedIn");

    navigate("/login");
  };

  return (
    <div className="dashboard-page">

      {/* HEADER */}

      <div className="dashboard-header">

        <div>
          <p className="dashboard-label">
            MEDINTEL AI
          </p>

          <h1>
            Healthcare Dashboard
          </h1>

          <p>
            AI-powered tools to support smarter
            healthcare decisions.
          </p>

          {user && (
            <p className="dashboard-welcome">
              Welcome, <strong>{user.name}</strong>
            </p>
          )}
        </div>

        <button
          className="logout-button"
          onClick={handleLogout}
        >
          Logout
        </button>

      </div>


      {/* DASHBOARD CARDS */}

      <div className="dashboard-cards">

        {/* Disease Prediction */}

        <div className="dashboard-card">

          <div className="card-icon">
            🩺
          </div>

          <h2>
            Disease Prediction
          </h2>

          <p>
            Analyze patient symptoms and health
            information to identify possible
            disease risks.
          </p>

          <button
            onClick={() =>
              navigate(
                "/disease-prediction"
              )
            }
          >
            Start Prediction
          </button>

        </div>


        {/* Medical Reports */}

        <div className="dashboard-card">

          <div className="card-icon">
            📄
          </div>

          <h2>
            Medical Reports
          </h2>

          <p>
            Upload and analyze medical reports
            with AI-assisted insights.
          </p>

          <button
            onClick={() =>
              navigate(
                "/medical-reports"
              )
            }
          >
            Analyze Report
          </button>

        </div>


        {/* Report History */}

        <div className="dashboard-card">

          <div className="card-icon">
            📚
          </div>

          <h2>
            Report History
          </h2>

          <p>
            View your previously analyzed
            medical reports and AI insights.
          </p>

          <button
            onClick={() =>
              navigate(
                "/report-history"
              )
            }
          >
            View History
          </button>

        </div>


        {/* Doctor Dashboard */}

        <div className="dashboard-card">

          <div className="card-icon">
            👨‍⚕️
          </div>

          <h2>
            Doctor Dashboard
          </h2>

          <p>
            Manage patients and access important
            healthcare information.
          </p>

          <button
            onClick={() =>
              navigate(
                "/doctor-dashboard"
              )
            }
          >
            Open Dashboard
          </button>

        </div>

      </div>

    </div>
  );
}

export default Dashboard;