

import logo from "../assets/little-voices-logo.png";
import mascot from "../assets/mascot.jpg";
import { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs
} from "firebase/firestore";
import { db } from "../firebase";

function ChildDashboard() {
  const [feedback, setFeedback] = useState("I'm ready to listen!");
  const [child, setChild] = useState(null);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const location = useLocation();
  const navigate = useNavigate();
  const childId = location.state?.childId;

  // Fetch child profile and assigned activities
  useEffect(() => {
    const fetchChildData = async () => {
      try {
        setLoading(true);
        setError("");

        // Get child profile
        const childRef = doc(db, "children", childId);
        const childSnap = await getDoc(childRef);

        if (!childSnap.exists()) {
          setError("Child profile not found.");
          return;
        }

        setChild(childSnap.data());

        // Get activities assigned to this child
        const activitiesQuery = query(
          collection(db, "activities"),
          where("childId", "==", childId)
        );

        const activitiesSnap = await getDocs(activitiesQuery);

        const activitiesList = activitiesSnap.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        setActivities(activitiesList);
      } catch (error) {
        console.error("Error fetching child data:", error);
        setError("Unable to load your dashboard. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    if (childId) {
      fetchChildData();
    } else {
      setLoading(false);
      setError("No child profile was selected. Please enter through the Parent Dashboard.");
    }
  }, [childId]);

  // Get the word for the selected activity
  const activeTargetWord =
    selectedActivity?.targetWords?.[0] || "Apple";

  // Read the target word aloud
  const speakWord = () => {
    const speech = new SpeechSynthesisUtterance(activeTargetWord);
    speech.lang = "en-US";
    speech.rate = 0.8;
    window.speechSynthesis.speak(speech);
  };

  // Read feedback aloud
  const speakFeedback = (message) => {
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-US";
    speech.rate = 0.9;
    window.speechSynthesis.speak(speech);
  };

  // Start speech recognition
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

    setFeedback("I'm listening! Say " + activeTargetWord + ".");

    recognition.onresult = (event) => {
      const spokenWord = event.results[0][0].transcript;

      const recognised = spokenWord
        .toLowerCase()
        .replace(/[.,!?]/g, "")
        .trim();

      if (recognised.includes(activeTargetWord.toLowerCase())) {
        const message = `I heard ${activeTargetWord}! Amazing practice!`;
        setFeedback(message);
        speakFeedback(message);
      } else {
        const message = `I heard ${spokenWord}. Let's try ${activeTargetWord} again!`;
        setFeedback(message);
        speakFeedback(message);
      }
    };

    recognition.onerror = () => {
      setFeedback("I couldn't hear you. Let's try again!");
    };

    recognition.start();
  };

  // Select an activity and open Speech Buddy practice
  const startActivity = (activity) => {
    setSelectedActivity(activity);
    setFeedback("I'm ready to help you practise!");
    document.getElementById("speech-practice")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  if (loading) {
    return (
      <div className="child-dashboard">
        <main className="child-main">
          <p>Loading your space...</p>
        </main>
      </div>
    );
  }

  if (error || !child) {
    return (
      <div className="child-dashboard">
        <main className="child-main">
          <h2>Oops!</h2>
          <p>{error || "We couldn't find this child profile."}</p>
          <button onClick={() => navigate("/parent-dashboard")}>
            Back to Parent Space
          </button>
        </main>
      </div>
    );
  }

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
          <p>{child.name}</p>
          <button onClick={() => navigate("/parent-dashboard")}>
            Exit My Space
          </button>
        </div>
      </aside>

      <main className="child-main">
        <section className="child-intro" id="dashboard">
          <div className="child-greet">
            <h1>Hello, {child.name}!</h1>
            <p>Ready for today's adventure?</p>
          </div>

          <div className="child-streak">
            <h2>4 days</h2>
            <p>Your streak</p>
          </div>

          <div className="child-goal">
            <h2>{child.dailyGoal || 10} min</h2>
            <p>Daily Goal</p>
          </div>
        </section>

        {/* ACTIVITIES ASSIGNED BY THERAPIST */}
        <section className="child-section" id="activities">
          <h2>My Activities</h2>
          <p>Let's complete your fun activities!</p>

          {activities.length === 0 ? (
            <div className="activity-card">
              <h3>No activities yet!</h3>
              <p>Your therapist hasn't assigned an activity yet. Check back soon!</p>
            </div>
          ) : (
            <div className="activity-list">
              {activities.map((activity) => (
                <div className="activity-card" key={activity.id}>
                  <h3>{activity.title}</h3>

                  <p>{activity.description}</p>

                  <p>
                    <strong>Activity:</strong>{" "}
                    {activity.type.replaceAll("-", " ")}
                  </p>

                  {activity.targetWords?.length > 0 && (
                    <p>
                      <strong>Words to practise:</strong>{" "}
                      {activity.targetWords.join(", ")}
                    </p>
                  )}

                  <span>
                    {activity.status === "completed"
                      ? "Completed"
                      : "Ready to practise"}
                  </span>

                  {activity.status !== "completed" && (
                    <button onClick={() => startActivity(activity)}>
                      Start Activity
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* SPEECH BUDDY */}
        <section className="child-section" id="speech-practice">
          <div className="speech-heading">
            <div>
              <h2>Speech Buddy AI</h2>
              <p>Your personal speech practice companion!</p>
            </div>
            <span className="ai-label">SPEECH PRACTICE</span>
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
              <span className="practice-label">
                {selectedActivity ? "YOUR ASSIGNED PRACTICE" : "TODAY'S PRACTICE"}
              </span>

              <h3>
                {selectedActivity
                  ? selectedActivity.title
                  : "Let's say this word!"}
              </h3>

              <div className="target-word">{activeTargetWord}</div>

              <p>
                Listen carefully, then try saying the word out loud.
              </p>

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

        {/* PROGRESS */}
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

        {/* REWARDS */}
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

        {/* PROFILE */}
        <section className="child-section" id="profile">
          <h2>My Profile</h2>

          <div className="profile-card">
            <h3>{child.name}</h3>
            <p>My Little Voices profile</p>
            <p>Age: {child.age}</p>
            <p>My therapist: {child.therapistId ? "My therapist is connected!" : "Not assigned yet"}</p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ChildDashboard;
