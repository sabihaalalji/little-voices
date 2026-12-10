import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where
} from "firebase/firestore";
import { auth, db } from "../firebase";
import ChildSpaceSidebar from "../components/ChildSpaceSidebar";
import mascot from "../assets/mascot.jpg";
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

function ChildActivities() {
  const { childId } = useParams();
  const navigate = useNavigate();

  const [child, setChild] = useState(null);
  const [activities, setActivities] = useState([]);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("Choose an activity to begin!");
  const [isRecording, setIsRecording] = useState(false);
  const [isScoring, setIsScoring] = useState(false);
  const [pronunciationScore, setPronunciationScore] = useState(null);
  const [completingActivity, setCompletingActivity] = useState(false);
  const [completionMessage, setCompletionMessage] = useState("");

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  useEffect(() => {
    const loadActivities = async () => {
      try {
        const childSnapshot = await getDoc(doc(db, "children", childId));

        if (!childSnapshot.exists()) {
          setError("Child profile not found.");
          return;
        }

        const childData = childSnapshot.data();
        setChild(childData);

        const activitiesQuery = query(
          collection(db, "activities"),
          where("childId", "==", childId),
          where("parentId", "==", childData.parentId)
        );

        const activitiesSnapshot = await getDocs(activitiesQuery);

        const activityList = activitiesSnapshot.docs.map((item) => ({
          id: item.id,
          ...item.data()
        }));

        setActivities(activityList);
      } catch (error) {
        console.error("Activities loading error:", error);
        setError("We couldn't load your activities. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadActivities();
  }, [childId]);

  const activeTargetWord = selectedActivity?.targetWords?.[0] || "";

  const speakWord = () => {
    if (!activeTargetWord || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(activeTargetWord);
    speech.lang = "en-US";
    speech.rate = 0.8;

    window.speechSynthesis.speak(speech);
  };

  const speakFeedback = (message) => {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-US";
    speech.rate = 0.9;

    window.speechSynthesis.speak(speech);
  };

  const startActivity = (activity) => {
    setSelectedActivity(activity);
    setFeedback("I'm ready to help you practise!");
    setPronunciationScore(null);
    setCompletionMessage("");

    document.getElementById("buddy-practice")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  const startListening = async () => {
    if (!selectedActivity || isScoring) return;

    if (isRecording) {
      mediaRecorderRef.current?.stop();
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

          const result = assessPronunciation(samples, activeTargetWord);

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
              : `Good try! Your score is ${score} percent. Let's practise ${activeTargetWord} again!`;

          setFeedback(message);
          speakFeedback(message);

          const currentUser = auth.currentUser;

          if (!currentUser) {
            setFeedback(`${message} Your score could not be saved.`);
            return;
          }

          await addDoc(collection(db, "pronunciationAssessments"), {
            childId,
            parentId: child.parentId,
            therapistId: child.therapistId || null,
            activityId: selectedActivity.id,
            targetWord: activeTargetWord,
            score,
            createdAt: serverTimestamp()
          });
        } catch (error) {
          console.error("Pronunciation assessment error:", error);
          setFeedback("Buddy couldn't assess that recording. Please try again.");
        } finally {
          setIsScoring(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setFeedback(`I'm listening! Say ${activeTargetWord}, then press Stop Recording.`);
    } catch (error) {
      console.error("Microphone error:", error);
      setFeedback("Please allow microphone access so Buddy can hear you.");
    }
  };

  const completeActivity = async () => {
    if (
      !selectedActivity ||
      completingActivity ||
      selectedActivity.status === "completed"
    ) {
      return;
    }

    try {
      setCompletingActivity(true);
      setCompletionMessage("");

      await updateDoc(doc(db, "activities", selectedActivity.id), {
        status: "completed",
        reviewStatus: "pending",
        completedAt: serverTimestamp(),
        completedBy: childId,
        updatedAt: serverTimestamp()
      });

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
      setCompletionMessage("Amazing work! You completed your activity and earned 5 stars!");
      setFeedback("You did it! I'm so proud of your practice!");

      speakFeedback("Amazing work! You completed your activity and earned five stars!");
    } catch (error) {
      console.error("Activity completion error:", error);
      setCompletionMessage("We couldn't save your progress. Please try again.");
    } finally {
      setCompletingActivity(false);
    }
  };

  useEffect(() => {
    return () => {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }

      window.speechSynthesis?.cancel();
    };
  }, []);

  if (loading) {
    return <p className="child-page-message">Loading your activities...</p>;
  }

  if (error || !child) {
    return (
      <div className="child-page-message">
        <p>{error || "Child profile not found."}</p>
        <button onClick={() => navigate("/parent-dashboard")}>
          Back to Parent Space
        </button>
      </div>
    );
  }

  return (
    <div className="child-space">
      <ChildSpaceSidebar child={child} childId={childId} />

      <main className="child-space-main">
        <section className="child-welcome">
          <p className="child-eyebrow">YOUR LEARNING TIME</p>
          <h1>My Activities</h1>
          <p>Choose an activity prepared by your therapist. Buddy will help you practise it.</p>
        </section>

        <section className="child-home-section">
          <h2>Activities from your therapist</h2>

          {activities.length === 0 ? (
            <div className="child-empty-card">
              <h3>No activities yet</h3>
              <p>Your therapist hasn't assigned an activity yet. Check back soon!</p>
            </div>
          ) : (
            <div className="child-activity-grid">
              {activities.map((activity) => (
                <article className="child-activity-card" key={activity.id}>
                  <h3>{activity.title}</h3>
                  <p>{activity.description}</p>
                  <p>
                    <strong>Activity type:</strong>{" "}
                    {activity.type?.replaceAll("-", " ") || "Practice"}
                  </p>

                  {activity.targetWords?.length > 0 && (
                    <p>
                      <strong>Words:</strong> {activity.targetWords.join(", ")}
                    </p>
                  )}

                  <span className="child-activity-status">
                    {activity.status === "completed" ? "Completed" : "Ready to practise"}
                  </span>

                  <button onClick={() => startActivity(activity)}>
                    {activity.status === "completed" ? "Review Activity" : "Start Activity"}
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="child-buddy-section" id="buddy-practice">
          <div className="child-buddy-heading">
            <p className="child-eyebrow">YOUR PRACTICE COMPANION</p>
            <h2>Meet Buddy</h2>
            <p>Buddy will help you complete the activity your therapist selected.</p>
          </div>

          <div className="child-buddy-card">
            <div className="child-buddy-character">
              <img src={mascot} alt="Buddy, your speech practice companion" />
              <h3>Hi, I'm Buddy!</h3>
              <p>Let's practise together. I'll listen and cheer you on.</p>
            </div>

            <div className="child-buddy-practice">
              {!selectedActivity ? (
                <div className="child-buddy-empty">
                  <h3>Choose an activity first</h3>
                  <p>When you start an activity above, it will appear here for us to practise together.</p>
                </div>
              ) : (
                <>
                  <p className="child-eyebrow">YOUR SELECTED ACTIVITY</p>
                  <h3>{selectedActivity.title}</h3>

                  <div className="child-target-word">
                    {activeTargetWord || "No target word provided"}
                  </div>

                  <p>Listen to the word, then try saying it out loud.</p>

                  <div className="child-buddy-buttons">
                    <button
                      onClick={speakWord}
                      disabled={!activeTargetWord}
                    >
                      Hear the Word
                    </button>

                    <button
                      onClick={startListening}
                      disabled={!activeTargetWord || isScoring}
                    >
                      {isRecording
                        ? "Stop Recording"
                        : isScoring
                          ? "Assessing..."
                          : "Start Speaking"}
                    </button>
                  </div>

                  <div className="child-practice-feedback">
                    {feedback}
                  </div>

                  {pronunciationScore !== null && (
                    <div className="child-pronunciation-score">
                      <h3>Your Practice Score</h3>
                      <p>{pronunciationScore}%</p>
                    </div>
                  )}

                  <button
                    className="child-complete-button"
                    onClick={completeActivity}
                    disabled={
                      completingActivity ||
                      selectedActivity.status === "completed"
                    }
                  >
                    {completingActivity
                      ? "Saving your progress..."
                      : selectedActivity.status === "completed"
                        ? "Activity Completed"
                        : "Complete Activity"}
                  </button>

                  {completionMessage && (
                    <p className="child-completion-message">
                      {completionMessage}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default ChildActivities;