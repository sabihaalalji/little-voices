
import { NavLink, Outlet, useParams } from "react-router-dom";

function ChildSpaceLayout() {
  const { childId } = useParams();

  const navigation = [
    { name: "Overview", path: "",  end: true },
    { name: "Activities", path: "activities", },
    { name: "Speech Practice", path: "speech-practice", },
    { name: "Games", path: "games",  },
    { name: "My Progress", path: "progress",  },
    { name: "Rewards", path: "rewards", },
    { name: "My Profile", path: "profile",  },
  ];

  return (
    <div className="child-space-layout">
      <aside className="child-space-sidebar">
        <div className="child-space-logo">
          <h2>Little Voices</h2>
          <p>My Special Space</p>
        </div>

        <nav className="child-space-navigation">
          {navigation.map((item) => (
            <NavLink
              key={item.name}
              to={`/child-dashboard/${childId}${item.path ? `/${item.path}` : ""}`}
              end={item.end}
              className={({ isActive }) =>
                `child-space-nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="child-space-nav-icon">
                {item.icon}
              </span>
              <span>{item.name}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="child-space-main">
        <Outlet />
      </main>
    </div>
  );
}

export default ChildSpaceLayout;
