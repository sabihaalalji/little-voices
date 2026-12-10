
import DashboardSidebar from "../components/DashboardSidebar";
import mascot from "../assets/mascot.jpg";
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Mic,
  Gamepad2,
  TrendingUp,
  Star,
  Trophy,
  BookOpen,
  Target,
  CheckCircle,
  Clock,
  User,
  Heart
} from "lucide-react";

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

function ChildDashboard({ section = "overview" }) {
  const { childId } = useParams();
  const navigate = useNavigate();

  const storageKey = `littleVoicesActivity_${childId}`;

  const [feedback, setFeedback] = useState("I'm ready to listen!");
  const [child, setChild] = useState(null);
  const [activities, setActivities] = useState([]);

  const [selectedActivity, setSelectedActivity] = useState(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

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

        const savedActivity = sessionStorage.getItem(storageKey);

        if (savedActivity) {
          try {
            const parsedActivity = JSON.parse(savedActivity);
            const matchingActivity = activitiesList.find(
              (activity) => activity.id === parsedActivity.id
            );

            if (matchingActivity) {
              setSelectedActivity(matchingActivity);
              sessionStorage.setItem(
                storageKey,
                JSON.stringify(matchingActivity)
              );
            }
          } catch {
            sessionStorage.removeItem(storageKey);
          }
        }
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
      setError("No child profile was selected.");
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

  const basePath = `/child-dashboard/${childId}`;

  const navigationLinks = [
    { label: "My Dashboard", href: basePath, end: true },
    { label: "My Activities", href: `${basePath}/activities` },
    { label: "Speech Practice", href: `${basePath}/speech-practice` },
    { label: "Sing Along", href: `${basePath}/sing-along` },
    { label: "Play & Learn", href: `${basePath}/games` },
    { label: "My Progress", href: `${basePath}/progress` },
    { label: "My Rewards", href: `${basePath}/rewards` },
    { label: "My Profile", href: `${basePath}/profile` }
  ];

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

    if (isScoring) return;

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

          const result = assessPronunciation(
            samples,
            activeTargetWord
          );

          if (result.error) {
            throw new Error(result.error);
          }

          const score = Math.round(result.prob * 100);

          if (!Number.isFinite(score)) {
            throw new Error("Pronunciada returned an invalid score.");
          }

          setPronunciationScore(score);

          const message =
            score >= 70
              ? `Great practice! Your pronunciation score is ${score} percent!`
              : `Good try! Your pronunciation score is ${score} percent. Let's practise ${activeTargetWord} again!`;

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
              score,
              createdAt: serverTimestamp()
            });
          } catch (saveError) {
            console.error("Error saving pronunciation assessment:", saveError);

            setFeedback(
              `${message} Your score was calculated but could not be saved.`
            );
          }
        } catch (error) {
          console.error("Pronunciation assessment error:", error);

          setFeedback(
            `Assessment error: ${error?.message || "Unknown error"}`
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

    sessionStorage.setItem(
      storageKey,
      JSON.stringify(activity)
    );

    setFeedback("I'm ready to help you practise!");
    setPronunciationScore(null);
    setCompletionMessage("");
    setShowCelebration(false);

    navigate(`${basePath}/speech-practice`);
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

      sessionStorage.setItem(
        storageKey,
        JSON.stringify(updatedActivity)
      );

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
      <DashboardSidebar
        theme="blue"
        links={navigationLinks}
        bottomText={child.name}
        buttonLabel="Exit My Space"
        onButtonClick={() => navigate("/parent-dashboard")}
      />

      <main className="child-main">
        {section === "overview" && (
          <div className="child-overview">
            <section className="overview-welcome">
              <div className="overview-welcome-text">
                <span className="overview-eyebrow">MY LITTLE SPACE</span>
                <h1>Hello, {child.name}!</h1>
                <p>
                  Welcome back! Ready to practise, play and learn
                  something new today?
                </p>

                <button
                  className="overview-primary-button"
                  onClick={() => navigate(`${basePath}/activities`)}
                >
                  Explore My Activities
                </button>
              </div>

              <div className="overview-welcome-stats">
                <div className="overview-stat">
                  <Star size={23} />
                  <div>
                    <strong>{stars}</strong>
                    <span>Stars earned</span>
                  </div>
                </div>

                <div className="overview-stat">
                  <CheckCircle size={23} />
                  <div>
                    <strong>{completedCount}</strong>
                    <span>Completed</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="overview-section">
              <div className="overview-heading">
                <div>
                  <h2>What would you like to do?</h2>
                  <p>Choose a space to explore.</p>
                </div>
              </div>

              <div className="overview-feature-grid">
                <button
                  className="overview-feature-card feature-speech"
                  onClick={() => navigate(`${basePath}/speech-practice`)}
                >
                  <span className="overview-icon">
                    <Mic size={27} />
                  </span>
                  <span className="overview-feature-title">
                    Speech Practice
                  </span>
                  <span className="overview-feature-description">
                    Practise your words with Buddy.
                  </span>
                </button>

                <button
                  className="overview-feature-card feature-games"
                  onClick={() => navigate(`${basePath}/games`)}
                >
                  <span className="overview-icon">
                    <Gamepad2 size={27} />
                  </span>
                  <span className="overview-feature-title">
                    Play and Learn
                  </span>
                  <span className="overview-feature-description">
                    Learn through fun games and activities.
                  </span>
                </button>

                <button
                  className="overview-feature-card feature-progress"
                  onClick={() => navigate(`${basePath}/progress`)}
                >
                  <span className="overview-icon">
                    <TrendingUp size={27} />
                  </span>
                  <span className="overview-feature-title">
                    My Progress
                  </span>
                  <span className="overview-feature-description">
                    See how far you have come.
                  </span>
                </button>
              </div>
            </section>

            <section className="overview-buddy">
              <div className="overview-buddy-image">
                <img src={mascot} alt="Buddy, your speech practice friend" />
              </div>

              <div className="overview-buddy-content">
                <span className="overview-eyebrow">YOUR PRACTICE FRIEND</span>
                <h2>Meet Buddy!</h2>
                <p>
                  Buddy is here to help you practise new words.
                  Listen, speak and keep learning at your own pace.
                </p>

                <button
                  className="overview-secondary-button"
                  onClick={() => navigate(`${basePath}/speech-practice`)}
                >
                  Practise with Buddy
                </button>
              </div>
            </section>

            <section className="overview-section">
              <div className="overview-heading overview-heading-row">
                <div>
                  <h2>My Activities</h2>
                  <p>Your therapist's activities are waiting for you.</p>
                </div>

                <button
                  className="overview-text-button"
                  onClick={() => navigate(`${basePath}/activities`)}
                >
                  See All Activities
                </button>
              </div>

              {activities.length === 0 ? (
                <div className="overview-empty">
                  <BookOpen size={30} />
                  <h3>No activities yet</h3>
                  <p>
                    Your therapist has not assigned an activity yet.
                    Check back soon!
                  </p>
                </div>
              ) : (
                <div className="overview-activity-list">
                  {activities.slice(0, 2).map((activity) => (
                    <div
                      className="overview-activity-card"
                      key={activity.id}
                    >
                      <div className="overview-activity-icon">
                        <BookOpen size={23} />
                      </div>

                      <div className="overview-activity-info">
                        <h3>{activity.title}</h3>
                        <p>
                          {activity.description || "Ready for you to practise."}
                        </p>
                      </div>

                      <span
                        className={`overview-activity-status ${
                          activity.status === "completed"
                            ? "status-completed"
                            : "status-pending"
                        }`}
                      >
                        {activity.status === "completed"
                          ? "Completed"
                          : "To do"}
                      </span>

                      <button
                        className="overview-activity-button"
                        onClick={() => startActivity(activity)}
                      >
                        {activity.status === "completed"
                          ? "Practise Again"
                          : "Start"}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="overview-bottom-grid">
              <section className="overview-rewards-card">
                <div className="overview-rewards-icon">
                  <Trophy size={30} />
                </div>

                <div>
                  <span className="overview-eyebrow">MY REWARDS</span>
                  <h2>{stars} Stars</h2>
                  <p>
                    You earn 5 stars every time you complete an activity.
                    Keep practising to earn more!
                  </p>

                  <button
                    className="overview-text-button"
                    onClick={() => navigate(`${basePath}/rewards`)}
                  >
                    View My Rewards
                  </button>
                </div>
              </section>

              <section className="overview-progress-card">
                <div className="overview-progress-heading">
                  <div>
                    <span className="overview-eyebrow">MY JOURNEY</span>
                    <h2>Progress Snapshot</h2>
                  </div>
                  <Target size={27} />
                </div>

                <div className="overview-progress-row">
                  <span>Activities completed</span>
                  <strong>{completedCount} / {activities.length}</strong>
                </div>

                <div className="overview-progress-track">
                  <div
                    className="overview-progress-fill"
                    style={{
                      width: `${
                        activities.length > 0
                          ? (completedCount / activities.length) * 100
                          : 0
                      }%`
                    }}
                  />
                </div>

                <div className="overview-progress-footer">
                  <Clock size={16} />
                  <span>{pendingCount} activities left to complete</span>
                </div>

                <button
                  className="overview-text-button"
                  onClick={() => navigate(`${basePath}/progress`)}
                >
                  View My Progress
                </button>
              </section>
            </div>
          </div>
        )}

        {section === "activities" && (
          <section className="child-section activities-page" id="activities">
            <div className="activities-header">
              <span>LET'S LEARN TOGETHER</span>
              <h1>My Activities</h1>
              <p>Let's complete your fun activities!</p>
            </div>

            <div className="activities-count">
              <div>
                <BookOpen size={24} />
                <span>
                  <strong>{activities.length}</strong>
                  Total activities
                </span>
              </div>

              <div>
                <CheckCircle size={24} />
                <span>
                  <strong>{completedCount}</strong>
                  Completed
                </span>
              </div>

              <div>
                <Star size={24} />
                <span>
                  <strong>{stars}</strong>
                  Stars earned
                </span>
              </div>
            </div>

            <div className="activities-heading">
              <h2>Ready for some fun?</h2>
              <p>Your therapist has picked these activities for you.</p>
            </div>

            {activities.length === 0 ? (
              <div className="activities-empty">
                <BookOpen size={38} />
                <h3>No activities yet!</h3>
                <p>
                  Your therapist hasn't assigned an activity yet.
                  Check back soon!
                </p>
              </div>
            ) : (
              <div className="activities-grid">
                {activities.map((activity) => (
                  <div className="my-activity-card" key={activity.id}>
                    <div className="my-activity-icon">
                      <BookOpen size={25} />
                    </div>

                    <span className={`my-activity-status ${
                      activity.status === "completed"
                        ? "completed"
                        : "pending"
                    }`}>
                      {activity.status === "completed"
                        ? "Completed"
                        : "Ready to practise"}
                    </span>

                    <h3>{activity.title}</h3>

                    <p>
                      {activity.description || "Let's practise something new!"}
                    </p>

                    {activity.type && (
                      <span className="my-activity-type">
                        {activity.type.replaceAll("-", " ")}
                      </span>
                    )}

                    {activity.targetWords?.length > 0 && (
                      <div className="my-activity-words">
                        <strong>Words to practise</strong>
                        <p>{activity.targetWords.join(" · ")}</p>
                      </div>
                    )}

                    <button onClick={() => startActivity(activity)}>
                      {activity.status === "completed"
                        ? "Practise Again"
                        : "Start Activity"}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {section === "speech-practice" && (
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
                <span className="buddy-status">
                  Your practice friend
                </span>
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
                  <button onClick={speakWord}>
                    Hear Example
                  </button>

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

                <div className="practice-feedback">
                  {feedback}
                </div>

                {pronunciationScore !== null && (
                  <div className="pronunciation-score">
                    <h3>Your Pronunciation Score</h3>
                    <p>{pronunciationScore}%</p>
                  </div>
                )}

                {selectedActivity && (
                  <div
                    className={`complete-activity ${
                      showCelebration ? "celebrate" : ""
                    }`}
                  >
                    {showCelebration && (
                      <div
                        className="celebration-stars"
                        aria-hidden="true"
                      >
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

                {!selectedActivity && (
                  <p>
                    Choose an activity from My Activities to practise
                    your assigned words with Buddy.
                  </p>
                )}

                <div className="practice-hint">
                  Every little try is a big achievement!
                </div>
              </div>
            </div>
          </section>
        )}

        {section === "games" && (
          <section className="child-section" id="games">
            <div className="child-section-heading">
              <h2>Play & Learn 🎮</h2>
              <p>Choose a game and have fun practising!</p>
            </div>

            <div className="child-games-grid">
              <div className="child-game-card">
                <h3>Word Matching</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/5017e4fd222b413eaed96a583be928bf?themeId=1&templateId=46&fontStackId=0"
                    title="Word Matching"
                    allowFullScreen
                  />
                </div>
              </div>

              <div className="child-game-card">
                <h3>Game 2</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/63646abc7dcd490f869370dce5cc052a?themeId=1&templateId=3&fontStackId=0"
                    title="Wordwall Game 2"
                    allowFullScreen
                  />
                </div>
              </div>

              <div className="child-game-card">
                <h3>Game 3</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/77c5b572f8694a4581af01bfe3c88a47?themeId=1&templateId=5&fontStackId=0"
                    title="Wordwall Game 3"
                    allowFullScreen
                  />
                </div>
              </div>

              <div className="child-game-card">
                <h3>Game 4</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/3329f369ec134459b0385145fa6def1c?themeId=21&templateId=69&fontStackId=0"
                    title="Wordwall Game 4"
                    allowFullScreen
                  />
                </div>
              </div>

              <div className="child-game-card">
                <h3>Game 5</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/fd723eff58d546c89813a845597a3411?themeId=1&templateId=8&fontStackId=0"
                    title="Wordwall Game 5"
                    allowFullScreen
                  />
                </div>
              </div>

              <div className="child-game-card">
                <h3>Game 6</h3>
                <div className="child-game-frame">
                  <iframe
                    src="https://wordwall.net/embed/80823f93bcd24a80b718f43fabf81dc2?themeId=22&templateId=71&fontStackId=0"
                    title="Wordwall Game 6"
                    allowFullScreen
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {section === "sing-along" && (
          <section className="child-section sing-along-page">
            <div className="sing-along-heading">
              <span>LET'S MAKE SOME MUSIC</span>
              <h2>Let's Sing Together!</h2>
              <p>Choose your favourite song and sing along!</p>
            </div>

            <div className="sing-song-grid">
              {[
                {
                  title: "Mary Had a Little Lamb",
                  emoji: "🐑",
                  link: "https://rosierhymes.com/rhyme/mary-had-a-little-lamb"
                },
                {
                  title: "Jingle Bells",
                  emoji: "🔔",
                  link: "https://rosierhymes.com/rhyme/Jingle-Bells"
                },
                {
                  title: "Incy Wincy Spider",
                  emoji: "🕷️",
                  link: "https://rosierhymes.com/rhyme/Incy-Wincy-Spider"
                },
                {
                  title: "Baa Baa Black Sheep",
                  emoji: "🐑",
                  link: "https://rosierhymes.com/rhyme/Baa-Baa-Black-Sheep"
                },
                {
                  title: "Twinkle Twinkle Little Star",
                  emoji: "⭐",
                  link: "https://rosierhymes.com/rhyme/twinkle-twinkle-little-star"
                }
              ].map((song) => (
                <div className="sing-song-card" key={song.title}>
                  <div className="sing-song-art">
                    {song.emoji}
                  </div>

                  <h3>{song.title}</h3>

                  <a
                    href={song.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="sing-song-button"
                  >
                    Listen to Song
                  </a>
                </div>
              ))}
            </div>
          </section>
        )}

        {section === "progress" && (
          <section className="child-section child-progress" id="progress">
            <div className="child-page-heading">
              <span>MY LITTLE JOURNEY</span>
              <h2>My Progress</h2>
              <p>Look at all the wonderful things you've been working on!</p>
            </div>

            <div className="progress-cards">
              <div className="progress-card completed-card">
                <span>🌟</span>
                <h3>{completedCount}</h3>
                <p>Activities Completed</p>
              </div>

              <div className="progress-card remaining-card">
                <span>📚</span>
                <h3>{pendingCount}</h3>
                <p>Activities Remaining</p>
              </div>

              <div className="progress-card total-card">
                <span>🎯</span>
                <h3>{activities.length}</h3>
                <p>Total Activities</p>
              </div>
            </div>

            <div className="weekly-progress">
              <span>MY ACHIEVEMENTS</span>
              <h3>You're doing great, {child.name}!</h3>
              <p>
                You've completed {completedCount} out of {activities.length} assigned activities.
                Keep practising and celebrating every little step!
              </p>
              <div className="progress-summary">
                <strong>{activities.length > 0
                  ? Math.round((completedCount / activities.length) * 100)
                  : 0}%</strong>
                <span>of your activities completed</span>
              </div>
            </div>
          </section>
        )}

        {section === "rewards" && (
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
              <div className={`badge-card ${completedCount >= 1 ? "earned" : "locked"}`}>
                <div className="badge-icon word-badge">
                  <BookOpen size={34} />
                </div>
                <span className="badge-status">
                  {completedCount >= 1 ? "✓ Earned" : "🔒 Locked"}
                </span>
                <h3>Word Explorer</h3>
                <p>Complete your first activity and explore new words!</p>
                <div className="badge-progress">
                  <div>
                    <span>Progress</span>
                    <strong>{Math.min(completedCount, 1)}/1</strong>
                  </div>
                  <div className="badge-progress-track">
                    <span style={{ width: `${Math.min(completedCount, 1) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className={`badge-card ${completedCount >= 3 ? "earned" : "locked"}`}>
                <div className="badge-icon voice-badge">
                  <Mic size={34} />
                </div>
                <span className="badge-status">
                  {completedCount >= 3 ? "✓ Earned" : "🔒 Locked"}
                </span>
                <h3>Brave Voice</h3>
                <p>Complete 3 activities and keep practising your voice!</p>
                <div className="badge-progress">
                  <div>
                    <span>Progress</span>
                    <strong>{Math.min(completedCount, 3)}/3</strong>
                  </div>
                  <div className="badge-progress-track">
                    <span style={{ width: `${Math.min(completedCount / 3, 1) * 100}%` }} />
                  </div>
                </div>
              </div>

              <div className={`badge-card ${completedCount >= 5 ? "earned" : "locked"}`}>
                <div className="badge-icon star-badge">
                  <Star size={34} />
                </div>
                <span className="badge-status">
                  {completedCount >= 5 ? "✓ Earned" : "🔒 Locked"}
                </span>
                <h3>Practice Star</h3>
                <p>Complete 5 activities and become a practice star!</p>
                <div className="badge-progress">
                  <div>
                    <span>Progress</span>
                    <strong>{Math.min(completedCount, 5)}/5</strong>
                  </div>
                  <div className="badge-progress-track">
                    <span style={{ width: `${Math.min(completedCount / 5, 1) * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {section === "profile" && (
          <section className="child-section child-profile" id="profile">
            <div className="child-page-heading">
              <span>MY LITTLE SPACE</span>
              <h2>My Profile</h2>
              <p>Here's a little bit about you!</p>
            </div>

            <div className="profile-card">
              <div className="profile-header">
                <div className="profile-avatar">
                  {child.name?.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3>{child.name}</h3>
                  <p>Little Voices Member</p>
                </div>
                <span className="profile-status">My Space</span>
              </div>

              <div className="profile-details">
                <div className="profile-detail">
                  <User size={24} />
                  <div>
                    <small>My Age</small>
                    <strong>{child.age ? `${child.age} years old` : "Not added yet"}</strong>
                  </div>
                </div>

                <div className="profile-detail">
                  <Star size={24} />
                  <div>
                    <small>My Stars</small>
                    <strong>{stars} Stars</strong>
                  </div>
                </div>

                <div className="profile-detail">
                  <BookOpen size={24} />
                  <div>
                    <small>Activities Completed</small>
                    <strong>{completedCount}</strong>
                  </div>
                </div>

                <div className="profile-detail">
                  <Heart size={24} />
                  <div>
                    <small>My Therapist</small>
                    <strong>{child.therapistId ? "Connected!" : "Not assigned yet"}</strong>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default ChildDashboard;
