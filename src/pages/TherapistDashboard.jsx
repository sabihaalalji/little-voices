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
      <main className="therapist-main">
  <header className="therapist-header">
    <div>
      <h1>Welcome back, Therapist!</h1>
      <p>Here's what's happening with your little learners today.</p>
    </div>
  </header>

    <section className="therapist-stats">
  <div className="therapist-stat-card">
    <h3>My Children</h3>
    <p>12</p>
    <span>Children assigned to me</span>
  </div>

  <div className="therapist-stat-card">
    <h3>Active Activities</h3>
    <p>8</p>
    <span>Currently assigned</span>
  </div>

  <div className="therapist-stat-card">
    <h3>Sessions This Week</h3>
    <p>6</p>
    <span>Therapy sessions</span>
  </div>

  <div className="therapist-stat-card">
    <h3>Pending Reviews</h3>
    <p>3</p>
    <span>Progress reports to review</span>
  </div>
</section>
</main>
    </div>
  );
}

export default TherapistDashboard;