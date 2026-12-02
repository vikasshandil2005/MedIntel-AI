import { Link } from "react-router-dom";

function Navbar() {
  return (
    <nav className="navbar">
      <Link to="/" className="logo">
        🩺 MedIntel AI
      </Link>

      <div className="nav-links">
        <Link to="/">Home</Link>
        <Link to="/">Services</Link>
        <Link to="/">About</Link>
        <Link to="/">Contact</Link>
      </div>

      <Link to="/login" className="login-btn">
        Login
      </Link>
    </nav>
  );
}

export default Navbar;