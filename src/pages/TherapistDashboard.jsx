import logo from "../assets/little-voices-logo.png";

function TherapistDashboard() {
  return (
    <div className="therapist-dashboard">
      <aside className="therapist-sidebar">
        <div className="therapist-logo">
          <img src={logo} alt="Little Voices logo" />
          <div>
            <h2>Little Voices</h2>
            <p>THERAPIST SPACE</p>
          </div>
        </div>

        <nav className="therapist-nav">
          <ul className="therapist-nav-links">
            <li><a href="#overview">Overview</a></li>
            <li><a href="#children">My Children</a></li>
            <li><a href="#activities">Activities</a></li>
            <li><a href="#progress-reports">Progress Reports</a></li>
            <li><a href="#sessions">Sessions</a></li>
            <li><a href="#messages">Messages</a></li>
            <li><a href="#profile">My Profile</a></li>
            <li><a href="#log-out">Logout</a></li>
          </ul>
        </nav>
      </aside>
    </div>
  );
}

export default TherapistDashboard;