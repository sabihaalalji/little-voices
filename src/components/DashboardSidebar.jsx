
import logo from "../assets/little-voices-logo.png";
import { useState } from "react";

function DashboardSidebar({
  links,
  theme = "pink",
  bottomText,
  buttonLabel = "Logout",
  onButtonClick
}) {
  const [activeLink, setActiveLink] = useState(
    links[0]?.href || ""
  );

  return (
    <aside className={`dashboard-sidebar dashboard-sidebar--${theme}`}>
      <div>
        <div className="dashboard-sidebar-brand">
          <img src={logo} alt="Little Voices logo" />
        </div>

       <nav className="dashboard-sidebar-nav">
  {links.map((link) => (
    <a
      key={link.href}
      href={link.href}
      className={activeLink === link.href ? "active" : ""}
      onClick={(event) => {
        event.preventDefault();
        setActiveLink(link.href);

        const section = document.getElementById(
          link.href.substring(1)
        );

        section?.scrollIntoView({
          behavior: "smooth"
        });
      }}
    >
      {link.label}
    </a>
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
