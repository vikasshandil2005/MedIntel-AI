import { Link } from "react-router-dom";

function Hero() {
  return (
    <section className="hero">
      <h1>AI Powered Medical Decision Support System</h1>

      <p>
        Helping doctors and patients with AI-driven disease prediction,
        medical report analysis, and smart healthcare solutions.
      </p>

      <div className="hero-buttons">
        <Link to="/disease-prediction" className="hero-btn primary">
          Get Started
        </Link>

        <a href="#features" className="hero-btn secondary">
          Learn More
        </a>
      </div>
    </section>
  );
}

export default Hero;