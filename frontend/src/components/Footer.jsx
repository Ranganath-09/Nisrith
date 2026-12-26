import { BrandMark } from "./Navbar.jsx";

const technologies = ["Sarvam-105B", "Bulbul V4 Flash", "Saaras V4", "Mayura", "Vision 2.1", "Dictate"];

export default function Footer({ onReset }) {
  return (
    <footer className="footer">
      <div className="footer-brand">
        <BrandMark small />
        <div>
          <span className="footer-wordmark">Nisrit</span>
          <span className="footer-tagline">Read once. Remember deeply.</span>
        </div>
      </div>
      <div className="footer-stack" aria-label="Powered by Sarvam AI">
        <span className="footer-stack-label">Made possible with</span>
        <div className="stack-chips">
          {technologies.map((technology) => <span key={technology}>{technology}</span>)}
        </div>
      </div>
      <nav className="footer-links" aria-label="Footer links">
        <a href="https://github.com/Ranganath-09/Nisrith" rel="noreferrer" target="_blank">GitHub</a>
        <a href={`${import.meta.env.VITE_API_BASE || "http://localhost:8000"}/docs`} rel="noreferrer" target="_blank">API Docs</a>
        <button onClick={onReset} type="button">Reset session</button>
      </nav>
    </footer>
  );
}
