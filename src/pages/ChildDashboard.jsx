
import logo from "../assets/little-voices-logo.png";
import mascot from "../assets/mascot.jpg";
import { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  doc,
  getDoc,
  collection,
  query,
  where,
  getDocs,
  updateDoc,
  addDoc,
  serverTimestamp
} from "firebase/firestore";
import { auth, db } from "../firebase";
import {
  initializePronunciada,
  assessPronunciation
} from "../utils/pronunciada";

async function convertAudioToSamples(audioBlob) {
  const audioContext = new AudioContext();

  try {
    const audioData = await audioBlob.arrayBuffer();
    const decodedAudio = await audioContext.decodeAudioData(audioData);

    const sampleRate = 16000;
    const frameCount = Math.ceil(decodedAudio.duration * sampleRate);

    const offlineContext = new OfflineAudioContext(
      1,
      frameCount,
      sampleRate
    );

    const source = offlineContext.createBufferSource();
    source.buffer = decodedAudio;
    source.connect(offlineContext.destination);
    source.start();

    const resampledAudio = await offlineContext.startRendering();

    return resampledAudio.getChannelData(0).slice();
  } finally {
    await audioContext.close();
  }
}

function ChildDashboard() {
  const [feedback, setFeedback] = useState("I'm ready to listen!");
  const [child, setChild] = useState(null);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completingActivity, setCompletingActivity] = useState(false);
  const [completionMessage, setCompletionMessage] = useState("");
  const [showCelebration, setShowCelebration] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [pronunciationScore, setPronunciationScore] = useState(null);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const location = useLocation();
  const navigate = useNavigate();
  const childId = location.state?.childId;

  useEffect(() => {
    const fetchChildData = async () => {
      try {
        setLoading(true);
        setError("");

        const childRef = doc(db, "children", childId);
        const childSnap = await getDoc(childRef);

        if (!childSnap.exists()) {
          setError("Child profile not found.");
          return;
        }

        const childData = childSnap.data();
        setChild(childData);

        const activitiesQuery = query(
          collection(db, "activities"),
          where("childId", "==", childId),
          where("parentId", "==", childData.parentId)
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
      setError(
        "No child profile was selected. Please enter through the Parent Dashboard."
      );
    }
  }, [childId]);

  const completedActivities = activities.filter(
    (activity) => activity.status === "completed"
  );

  const completedCount = completedActivities.length;
  const pendingCount = activities.length - completedCount;
  const stars = completedCount * 5;

  const activeTargetWord =
    selectedActivity?.targetWords?.[0] || "Apple";

  const speakWord = () => {
    const speech = new SpeechSynthesisUtterance(activeTargetWord);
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

  const startListening = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      return;
    }

    if (isScoring) {
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setFeedback("Your browser does not support microphone recording.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true
      });

      audioChunksRef.current = [];

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        setIsRecording(false);
        setIsScoring(true);
        setFeedback("Buddy is listening to your pronunciation...");

        stream.getTracks().forEach((track) => track.stop());

        try {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: recorder.mimeType
          });

          if (!audioBlob.size) {
            throw new Error("No audio was recorded.");
          }

          const samples = await convertAudioToSamples(audioBlob);

          await initializePronunciada();

          const result = assessPronunciation(samples);

          if (result.error) {
            throw new Error(result.error);
          }

          const pronunciationScore = Math.round(result.prob * 100);

          if (!Number.isFinite(pronunciationScore)) {
            throw new Error("Pronunciada returned an invalid score.");
          }

          setPronunciationScore(pronunciationScore);

          const message =
            pronunciationScore >= 70
              ? `Great practice! Your pronunciation score is ${pronunciationScore} percent!`
              : `Good try! Your pronunciation score is ${pronunciationScore} percent. Let's practise ${activeTargetWord} again!`;

          setFeedback(message);
          speakFeedback(message);

          const currentUser = auth.currentUser;

          if (!currentUser) {
            setFeedback(
              `${message} Your score could not be saved because your session has ended.`
            );
            return;
          }

          try {
            await addDoc(collection(db, "pronunciationAssessments"), {
              childId,
              parentId: child.parentId,
              therapistId: child.therapistId || null,
              activityId: selectedActivity?.id || null,
              targetWord: activeTargetWord,
              score: pronunciationScore,
              createdAt: serverTimestamp()
            });

            console.log("Pronunciation assessment saved successfully.");
          } catch (saveError) {
            console.error("Error saving pronunciation assessment:", saveError);

            setFeedback(
              `${message} Your score was calculated but could not be saved. Please try again later.`
            );
          }
        } catch (error) {
          console.error("Pronunciation assessment error:", error);
          setFeedback(
            "Buddy couldn't assess that recording. Please try again!"
          );
        } finally {
          setIsScoring(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setFeedback(
        `I'm listening! Say ${activeTargetWord}, then press Stop Recording.`
      );
    } catch (error) {
      console.error("Microphone error:", error);
      setFeedback(
        "Please allow microphone access so Buddy can hear you."
      );
    }
  };

  const startActivity = (activity) => {
    setSelectedActivity(activity);
    setFeedback("I'm ready to help you practise!");
    setPronunciationScore(null);
    setCompletionMessage("");
    setShowCelebration(false);

    document.getElementById("speech-practice")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  const completeActivity = async () => {
    if (!selectedActivity || !childId || completingActivity) {
      return;
    }

    if (selectedActivity.status === "completed") {
      return;
    }

    try {
      setCompletingActivity(true);
      setCompletionMessage("");

      const activityRef = doc(
        db,
        "activities",
        selectedActivity.id
      );

      await updateDoc(activityRef, {
        status: "completed",
        reviewStatus: "pending",
        completedAt: serverTimestamp(),
        completedBy: childId,
        updatedAt: serverTimestamp()
      });

      setShowCelebration(true);

      const updatedActivity = {
        ...selectedActivity,
        status: "completed",
        reviewStatus: "pending"
      };

      setActivities((previousActivities) =>
        previousActivities.map((activity) =>
          activity.id === selectedActivity.id
            ? updatedActivity
            : activity
        )
      );

      setSelectedActivity(updatedActivity);

      setCompletionMessage(
        "Amazing work! You completed your activity and earned 5 stars!"
      );

      setFeedback("You did it! I'm so proud of your practice!");

      speakFeedback(
        "Amazing work! You completed your activity and earned five stars!"
      );
    } catch (error) {
      console.error("Error completing activity:", error);
      setCompletionMessage(
        "We couldn't save your progress. Please try again."
      );
    } finally {
      setCompletingActivity(false);
    }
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
            <h2>{completedCount}</h2>
            <p>Activities completed</p>
          </div>

          <div className="child-goal">
            <h2>{child.dailyGoal || 10} min</h2>
            <p>Daily Goal</p>
          </div>
        </section>

        <section className="child-section" id="activities">
          <h2>My Activities</h2>
          <p>Let's complete your fun activities!</p>

          {activities.length === 0 ? (
            <div className="activity-card">
              <h3>No activities yet!</h3>
              <p>
                Your therapist hasn't assigned an activity yet.
                Check back soon!
              </p>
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
                I'm here to help you practise new words.
                Let's learn together!
              </p>
              <span className="buddy-status">Your practice friend</span>
            </div>

            <div className="buddy-practice">
              <span className="practice-label">
                {selectedActivity
                  ? "YOUR ASSIGNED PRACTICE"
                  : "TODAY'S PRACTICE"}
              </span>

              <h3>
                {selectedActivity
                  ? selectedActivity.title
                  : "Let's say this word!"}
              </h3>

              <div className="target-word">
                {activeTargetWord}
              </div>

              <p>
                Listen carefully, then try saying the word out loud.
              </p>

              <div className="buddy-buttons">
                <button onClick={speakWord}>Hear Example</button>

                <button
                  onClick={startListening}
                  disabled={isScoring}
                >
                  {isRecording
                    ? "Stop Recording"
                    : isScoring
                      ? "Assessing..."
                      : "Start Speaking"}
                </button>
              </div>

              <div className="practice-feedback">{feedback}</div>

              {pronunciationScore !== null && (
                <div className="pronunciation-score">
                  <h3>Your Pronunciation Score</h3>
                  <p>{pronunciationScore}%</p>
                </div>
              )}

              {selectedActivity && (
                <div className={`complete-activity ${showCelebration ? "celebrate" : ""}`}>
                  {showCelebration && (
                    <div className="celebration-stars" aria-hidden="true">
                      {Array.from({ length: 16 }).map((_, index) => (
                        <span key={index}>★</span>
                      ))}
                    </div>
                  )}

                  <button
                    onClick={completeActivity}
                    disabled={
                      completingActivity ||
                      selectedActivity.status === "completed"
                    }
                  >
                    {completingActivity
                      ? "Saving your progress..."
                      : selectedActivity.status === "completed"
                        ? "Completed! ⭐"
                        : "Complete Activity"}
                  </button>

                  {completionMessage && (
                    <p>{completionMessage}</p>
                  )}
                </div>
              )}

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
              <h3>{completedCount}</h3>
              <p>Activities Completed</p>
            </div>

            <div className="progress-card">
              <h3>{pendingCount}</h3>
              <p>Activities Remaining</p>
            </div>

            <div className="progress-card">
              <h3>{activities.length}</h3>
              <p>Total Activities</p>
            </div>
          </div>

          <div className="weekly-progress">
            <h3>My Progress</h3>
            <p>
              You've completed {completedCount} out of{" "}
              {activities.length} assigned activities!
            </p>
          </div>
        </section>

        <section className="child-section" id="rewards">
          <h2>My Rewards</h2>
          <p>Look at everything you've achieved!</p>

          <div className="rewards-card">
            <h3>{stars} Stars ⭐</h3>
            <p>
              You earn 5 stars every time you complete an activity!
            </p>
          </div>

          <div className="badges">
            <div className="badge-card">
              <h3>Word Explorer</h3>
              <p>
                {completedCount >= 1
                  ? "You've earned this badge!"
                  : "Complete your first activity to unlock!"}
              </p>
            </div>

            <div className="badge-card">
              <h3>Brave Voice</h3>
              <p>
                {completedCount >= 3
                  ? "You've earned this badge!"
                  : "Complete 3 activities to unlock!"}
              </p>
            </div>

            <div className="badge-card">
              <h3>Practice Star</h3>
              <p>
                {completedCount >= 5
                  ? "You've earned this badge!"
                  : "Complete 5 activities to unlock!"}
              </p>
            </div>
          </div>
        </section>

        <section className="child-section" id="profile">
          <h2>My Profile</h2>

          <div className="profile-card">
            <h3>{child.name}</h3>
            <p>My Little Voices profile</p>
            <p>Age: {child.age}</p>
            <p>
              My therapist:{" "}
              {child.therapistId
                ? "My therapist is connected!"
                : "Not assigned yet"}
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ChildDashboard;

