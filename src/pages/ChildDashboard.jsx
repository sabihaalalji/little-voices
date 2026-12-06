
import logo from "../assets/little-voices-logo.png";

function ChildDashboard() {
  return (
    <div className="child-dashboard">
      <aside className="child-sidebar">
        <div className="sidebar-top">
          <div className="sidebar-brand">
            <img src={logo} alt="Little Voices" />
            <span>Little Voices</span>
          </div>

          <nav>
            <ul>
              <li><a href="#dashboard">My Dashboard</a></li>
              <li><a href="#activities">My Activities</a></li>
              <li><a href="#speech-practice">Speech Practice</a></li>
              <li><a href="#progress">My Progress</a></li>
              <li><a href="#rewards">My Rewards</a></li>
              <li><a href="#profile">My Profile</a></li>
            </ul>
          </nav>
        </div>

        <div className="sidebar-bottom">
          <p>Leo Parker</p>
          <button>Logout</button>
        </div>
      </aside>

      <main className="child-main">
        <section className="child-intro" id="dashboard">
          <div className="child-greet">
            <h1>Hello, Little Star!</h1>
            <p>Ready for today's adventure?</p>
          </div>

          <div className="child-streak">
            <h2>4 days</h2>
            <p>Your streak</p>
          </div>

          <div className="child-goal">
            <h2>10 min</h2>
            <p>Daily Goal</p>
          </div>
        </section>

        <section className="child-section" id="activities">
          <h2>Today's Activities</h2>
          <p>Let's complete your fun activities!</p>

          <div className="activity-list">
            <div className="activity-card">
              <h3>Word of the Day</h3>
              <p>Practise your new word.</p>
              <button>Start Activity</button>
            </div>

            <div className="activity-card">
              <h3>Listen and Repeat</h3>
              <p>Listen carefully and say the word.</p>
              <button>Start Activity</button>
            </div>

            <div className="activity-card">
              <h3>Sound Practice</h3>
              <p>Practise your target sounds.</p>
              <button>Start Activity</button>
            </div>
          </div>
        </section>

        <section className="child-section" id="speech-practice">
          <h2>Speech Buddy</h2>
          <p>Let's practise together!</p>

          <div className="speech-buddy-card">
            <h3>Today's Word</h3>
            <h1>Apple</h1>
            <p>Listen to the word and try saying it!</p>

            <button>Hear Example</button>
            <button>Start Speaking</button>
          </div>
        </section>

        <section className="child-section" id="progress">
          <h2>My Progress</h2>

          <div className="progress-cards">
            <div className="progress-card">
              <h3>52 min</h3>
              <p>Practice Time</p>
            </div>

            <div className="progress-card">
              <h3>12</h3>
              <p>Activities Completed</p>
            </div>

            <div className="progress-card">
              <h3>4 days</h3>
              <p>Current Streak</p>
            </div>
          </div>

          <div className="weekly-progress">
            <h3>My Weekly Progress</h3>
          </div>
        </section>

        <section className="child-section" id="rewards">
          <h2>My Rewards</h2>
          <p>Look at everything you've achieved!</p>

          <div className="rewards-card">
            <h3>24 Stars</h3>
            <p>Keep practising to earn more stars!</p>
          </div>

          <div className="badges">
            <div className="badge-card">
              <h3>Word Explorer</h3>
              <p>Learn new words</p>
            </div>

            <div className="badge-card">
              <h3>Brave Voice</h3>
              <p>Keep trying!</p>
            </div>

            <div className="badge-card">
              <h3>Practice Star</h3>
              <p>Complete your activities</p>
            </div>
          </div>
        </section>

        <section className="child-section" id="profile">
          <h2>My Profile</h2>

          <div className="profile-card">
            <h3>Leo Parker</h3>
            <p>My Little Voices profile</p>
            <p>My therapist: Not assigned yet</p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ChildDashboard;

