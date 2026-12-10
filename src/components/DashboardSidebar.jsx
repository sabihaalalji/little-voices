
import logo from "../assets/little-voices-logo.png";
import { NavLink } from "react-router-dom";

function DashboardSidebar({
  links,
  theme = "pink",
  bottomText,
  buttonLabel = "Logout",
  onButtonClick
}) {
  return (
    <aside className={`dashboard-sidebar dashboard-sidebar--${theme}`}>
      <div>
        <div className="dashboard-sidebar-brand">
          <img src={logo} alt="Little Voices logo" />
        </div>

        <nav className="dashboard-sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.href}
              to={link.href}
              end={link.end}
              className={({ isActive }) =>
                isActive ? "active" : ""
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="dashboard-sidebar-bottom">
        {bottomText && <p>{bottomText}</p>}

        <button onClick={onButtonClick}>
          {buttonLabel}
        </button>
      </div>
    </aside>
  );
}

export default DashboardSidebar;
