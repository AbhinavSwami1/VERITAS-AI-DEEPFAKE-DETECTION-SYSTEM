import { NavLink } from "react-router-dom";
import "./Navbar.css";

export default function Navbar() {
  return (
    <div className="navbar-wrap">
      <header className="navbar">
        <NavLink to="/" className="brand">
          <span className="brand-mark">◆</span>
          <span className="brand-name">Veritas</span>
          <span className="brand-sub">AI</span>
        </NavLink>

        <nav className="nav-links">
          <NavLink
            to="/"
            className={({ isActive }) => `nav-link ${isActive ? "nav-link--active" : ""}`}
            end
          >
            Home
          </NavLink>
          <NavLink
            to="/tool"
            className={({ isActive }) => `nav-link nav-link--cta ${isActive ? "nav-link--active" : ""}`}
          >
            Try the Tool
          </NavLink>
        </nav>
      </header>
    </div>
  );
}