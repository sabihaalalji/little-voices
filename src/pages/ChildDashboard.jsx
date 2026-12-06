import logo from "../assets/little-voices-logo.png";
import mascot from "../assets/mascot.jpg";
import { useState } from "react";

function ChildDashboard() {
  const [feedback, setFeedback] = useState("I'm ready to listen!");
  const speakWord = () => {
    const speech = new SpeechSynthesisUtterance("Apple");
    speech.lang = "en-US";
    speech.rate = 0.8;
    window.speechSynthesis.speak(speech);
  };
  const speakFeedback = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-US";
    speech.rate = 0.9;
    window.speechSynthesis.speak(speech);
  };
const startListening = () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    setFeedback("Speech recognition is not supported in this browser.");
    return;
  }

  const recognition = new SpeechRecognition();

  recognition.lang = "en-US";
  recognition.continuous = false;
  recognition.interimResults = false;

  setFeedback("I'm listening! Say Apple.");

  recognition.onresult = (event) => {
    const spokenWord = event.results[0][0].transcript;

    const recognised = spokenWord
      .toLowerCase()
      .replace(/[.,!?]/g, "")
      .trim();

    if (recognised.includes("apple")) {
      const message = "I heard Apple! Amazing practice!";
      setFeedback(message);
      speakFeedback(message);
    } else {
      const message = `I heard ${spokenWord}. Let's try Apple again!`;
      setFeedback(message);
      speakFeedback(message);
    }
  };

  recognition.onerror = () => {
    setFeedback("I couldn't hear you. Let's try again!");
  };

  recognition.start();
};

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
              <li>
                <a href="#dashboard">My Dashboard</a>
              </li>
              <li>
                <a href="#activities">My Activities</a>
              </li>
              <li>
                <a href="#speech-practice">Speech Practice</a>
              </li>
              <li>
                <a href="#progress">My Progress</a>
              </li>
              <li>
                <a href="#rewards">My Rewards</a>
              </li>
              <li>
                <a href="#profile">My Profile</a>
              </li>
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
          <div className="speech-heading">
            <div>
              <h2>Speech Buddy AI</h2>
              <p>Your personal speech practice companion!</p>
            </div>
            <span className="ai-label">AI POWERED</span>
          </div>

          <div className="speech-buddy-card">
            <div className="buddy-character">
              <img src={mascot} alt="Little Voices Speech Buddy" />
              <h3>Meet Buddy!</h3>
              <p>
                I'm here to help you practise new words. Let's learn together!
              </p>
              <span className="buddy-status">Your practice friend</span>
            </div>

            <div className="buddy-practice">
              <span className="practice-label">TODAY'S PRACTICE</span>
              <h3>Let's say this word!</h3>
              <div className="target-word">Apple</div>
              <p>Listen carefully, then try saying the word out loud.</p>

              <div className="buddy-buttons">
                <button onClick={speakWord}>Hear Example</button>
                <button onClick={startListening}>Start Speaking</button>
              </div>
              <div className="practice-feedback">{feedback}</div>

              <div className="practice-hint">
                Every little try is a big achievement!
              </div>
            </div>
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
