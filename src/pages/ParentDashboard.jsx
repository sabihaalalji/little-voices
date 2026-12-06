
import { useState } from "react";
import logo from "../assets/little-voices-logo.png";

function ParentDashboard() {
  const [showForm, setShowForm] = useState(false);

  return (
    <div className="parent-dashboard">
      <aside className="parent-sidebar">
        <div className="parent-brand">
          <img src={logo} alt="Little Voices logo" />
        </div>

        <nav className="parent-nav">
          <a href="#overview" className="active">Overview</a>
          <a href="#children">My Children</a>
          <a href="#progress">Progress</a>
          <a href="#settings">Settings</a>
        </nav>

        <div className="parent-sidebar-bottom">
          <button>Logout</button>
        </div>
      </aside>

      <main className="parent-main">
        <section className="parent-welcome" id="overview">
          <div>
            <span className="parent-eyebrow">YOUR LITTLE VOICES SPACE</span>
            <h1>Welcome to your Parent Space!</h1>
            <p>
              Every little step matters. Follow your child's journey
              and celebrate every achievement along the way.
            </p>
          </div>
        </section>

        <section className="parent-section" id="children">
          <div className="parent-section-heading">
            <div>
              <h2>My Children</h2>
              <p>Manage your children's profiles and speech practice.</p>
            </div>

            <button
              className="add-child-button"
              onClick={() => setShowForm(true)}
            >
              + Add Child
            </button>
          </div>

          {showForm && (
            <div className="child-form-card">
              <h3>Create a Child Profile</h3>
              <p>Let's get your little one's space ready!</p>

              <form>
                <label>Child's Name</label>
                <input
                  type="text"
                  placeholder="Enter child's name"
                />

                <label>Child's Age</label>
                <input
                  type="number"
                  placeholder="Enter child's age"
                  min="1"
                  max="17"
                />

                <label>Daily Practice Goal</label>
                <select defaultValue="10">
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes</option>
                  <option value="15">15 minutes</option>
                  <option value="20">20 minutes</option>
                </select>

                <div className="child-form-buttons">
                  <button type="button" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit">Create Profile</button>
                </div>
              </form>
            </div>
          )}

          {!showForm && (
            <div className="children-empty">
              <div className="empty-icon">♡</div>
              <h3>Your family space starts here!</h3>
              <p>
                You haven't added a child profile yet.
                Create one to begin your Little Voices journey.
              </p>
              <button
                className="empty-add-button"
                onClick={() => setShowForm(true)}
              >
                + Create Child Profile
              </button>
            </div>
          )}
        </section>

        <section className="parent-section" id="progress">
          <h2>Progress Overview</h2>
          <p>Keep track of your child's speech practice and achievements.</p>
          <div className="parent-progress-placeholder">
            <div>
              <h3>Your child's progress will appear here</h3>
              <p>
                Once a child profile is created and practice begins,
                you'll be able to follow their progress.
              </p>
            </div>
          </div>
        </section>

        <section className="parent-section" id="settings">
          <h2>Settings</h2>
          <p>Manage your parent account and preferences.</p>
        </section>
      </main>
    </div>
  );
}

export default ParentDashboard;

