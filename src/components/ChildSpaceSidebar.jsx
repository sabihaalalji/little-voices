import { NavLink, useNavigate } from "react-router-dom";
import logo from "../assets/little-voices-logo.png";

function ChildSpaceSidebar({ child, childId }) {
  const navigate = useNavigate();

  return (
    <aside className="child-space-sidebar">
      <img src={logo} alt="Little Voices" />

      <nav>
        <NavLink to={`/child-dashboard/${childId}`} end>
          My Dashboard
        </NavLink>

        <NavLink to={`/child-dashboard/${childId}/activities`}>
          My Activities
        </NavLink>
      </nav>

      <div className="child-space-sidebar-bottom">
        <p>{child?.name}</p>
        <button onClick={() => navigate("/parent-dashboard")}>
          Exit My Space
        </button>
      </div>
    </aside>
  );
}

export default ChildSpaceSidebar;