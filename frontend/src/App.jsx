import "./App.css";
import {
  BrowserRouter,
  Routes,
  Route,
} from "react-router-dom";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Features from "./components/Features";
import Footer from "./components/Footer";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import DiseasePrediction from "./pages/DiseasePrediction";
import MedicalReports from "./pages/MedicalReports";
import DoctorDashboard from "./pages/DoctorDashboard";
import ReportHistory from "./pages/ReportHistory";
import ReportDetails from "./pages/ReportDetails";

function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <Features />
      <Footer />
    </>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Home */}
        <Route
          path="/"
          element={<Home />}
        />

        {/* Authentication */}
        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/register"
          element={<Register />}
        />

        {/* Main Dashboard */}
        <Route
          path="/dashboard"
          element={<Dashboard />}
        />

        {/* Disease Prediction */}
        <Route
          path="/disease-prediction"
          element={<DiseasePrediction />}
        />

        {/* Medical Reports */}
        <Route
          path="/medical-reports"
          element={<MedicalReports />}
        />

        {/* Report History */}
        <Route
          path="/report-history"
          element={<ReportHistory />}
        />

        {/* Report Details */}
        <Route
          path="/report/:reportId"
          element={<ReportDetails />}
        />

        {/* Doctor Dashboard */}
        <Route
          path="/doctor-dashboard"
          element={<DoctorDashboard />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;