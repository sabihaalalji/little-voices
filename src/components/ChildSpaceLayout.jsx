
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import logo from "../assets/little-voices-logo.png";

function ChildSpaceLayout() {
  const { childId } = useParams();
  const navigate = useNavigate();

  const links = [
    { label: "My Dashboard", path: "" },
    { label: "My Activities", path: "activities" },
    { label: "Speech Practice", path: "speech-practice" },
    { label: "Play & Learn", path: "games" },
    { label: "My Progress", path: "progress" },
    { label: "My Rewards", path: "rewards" },
    { label: "My Profile", path: "profile" }
  ];

  return (
    <div className="child-dashboard">
      <aside className="dashboard-sidebar dashboard-sidebar--blue">
        <div>
          <div className="dashboard-sidebar-brand">
            <img src={logo} alt="Little Voices logo" />
          </div>

          <nav className="dashboard-sidebar-nav">
            {links.map((link) => (
              <NavLink
                key={link.path || "dashboard"}
                to={`/child-dashboard/${childId}/${link.path}`}
                end={link.path === ""}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="dashboard-sidebar-bottom">
          <p>My Little Space</p>
          <button onClick={() => navigate("/parent-dashboard")}>
            Exit My Space
          </button>
        </div>
      </aside>

      <main className="child-main">
        <Outlet />
      </main>
    </div>
  );
}

export default ChildSpaceLayout;
