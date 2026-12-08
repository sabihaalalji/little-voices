

import logo from "../assets/little-voices-logo.png";
import { useState, useEffect } from "react";
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc
} from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db } from "../firebase";

function TherapistDashboard() {
  const [children, setChildren] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showActivityForm, setShowActivityForm] = useState(false);
  const [activityTitle, setActivityTitle] = useState("");
  const [activityDescription, setActivityDescription] = useState("");
  const [activityType, setActivityType] = useState("word-practice");
  const [targetWords, setTargetWords] = useState("");
  const [selectedChildIds, setSelectedChildIds] = useState([]);
  const [savingActivity, setSavingActivity] = useState(false);
  const [reviewingActivityId, setReviewingActivityId] = useState("");

  const activeActivities = activities.filter(
    (activity) => activity.status === "assigned"
  ).length;

  const pendingReviews = activities.filter(
    (activity) =>
      activity.status === "completed" &&
      activity.reviewStatus === "pending"
  ).length;

  const handleChildSelection = (childId) => {
    setSelectedChildIds((current) =>
      current.includes(childId)
        ? current.filter((id) => id !== childId)
        : [...current, childId]
    );
  };

  const fetchActivities = async (therapistId) => {
    const activitiesQuery = query(
      collection(db, "activities"),
      where("therapistId", "==", therapistId)
    );

    const activitiesSnapshot = await getDocs(activitiesQuery);

    const activitiesList = activitiesSnapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    setActivities(activitiesList);
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setError("Please log in to access your dashboard.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const childrenQuery = query(
          collection(db, "children"),
          where("therapistId", "==", user.uid)
        );

        const childrenSnapshot = await getDocs(childrenQuery);

        const childrenList = childrenSnapshot.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        setChildren(childrenList);

        await fetchActivities(user.uid);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        setError("Unable to load your dashboard information.");
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const handleAssignActivity = async () => {
    if (!activityTitle.trim()) {
      setError("Please enter an activity title.");
      return;
    }

    if (selectedChildIds.length === 0) {
      setError("Please select at least one child.");
      return;
    }

    const therapistId = auth.currentUser?.uid;

    if (!therapistId) {
      setError("You must be logged in as a therapist.");
      return;
    }

    setSavingActivity(true);
    setError("");

    try {
      const targetWordsList = targetWords
        .split(",")
        .map((word) => word.trim())
        .filter((word) => word !== "");

      await Promise.all(
        selectedChildIds.map((childId) =>
          addDoc(collection(db, "activities"), {
            title: activityTitle.trim(),
            description: activityDescription.trim(),
            type: activityType,
            targetWords: targetWordsList,
            childId,
            therapistId,
            status: "assigned",
            createdAt: serverTimestamp()
          })
        )
      );

      await fetchActivities(therapistId);

      setActivityTitle("");
      setActivityDescription("");
      setActivityType("word-practice");
      setTargetWords("");
      setSelectedChildIds([]);
      setShowActivityForm(false);

      alert("Activity assigned successfully!");
    } catch (error) {
      console.error("Error assigning activity:", error);
      setError(
        "Could not assign activity. Please check your Firestore permissions."
      );
    } finally {
      setSavingActivity(false);
    }
  };

  const handleReviewActivity = async (activityId) => {
    const therapistId = auth.currentUser?.uid;

    if (!therapistId) {
      setError("Please log in again.");
      return;
    }

    setReviewingActivityId(activityId);
    setError("");

    try {
      await updateDoc(doc(db, "activities", activityId), {
        reviewStatus: "reviewed",
        reviewedBy: therapistId,
        reviewedAt: serverTimestamp()
      });

      setActivities((current) =>
        current.map((activity) =>
          activity.id === activityId
            ? { ...activity, reviewStatus: "reviewed" }
            : activity
        )
      );
    } catch (error) {
      console.error("Error reviewing activity:", error);
      setError("Unable to mark this activity as reviewed.");
    } finally {
      setReviewingActivityId("");
    }
  };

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
        <header className="therapist-header" id="overview">
          <div>
            <h1>Welcome back, Therapist!</h1>
            <p>Here's what's happening with your little learners today.</p>
          </div>
        </header>

        {error && !showActivityForm && (
          <p className="error-message">{error}</p>
        )}

        <section className="therapist-stats">
          <div className="therapist-stat-card">
            <h3>My Children</h3>
            <p>{loading ? "..." : children.length}</p>
            <span>Children assigned to me</span>
          </div>

          <div className="therapist-stat-card">
            <h3>Active Activities</h3>
            <p>{loading ? "..." : activeActivities}</p>
            <span>Currently assigned</span>
          </div>

          <div className="therapist-stat-card">
            <h3>Sessions This Week</h3>
            <p>0</p>
            <span>Therapy sessions</span>
          </div>

          <div className="therapist-stat-card">
            <h3>Pending Reviews</h3>
            <p>{loading ? "..." : pendingReviews}</p>
            <span>Progress reports to review</span>
          </div>
        </section>

        <section className="therapist-children" id="children">
          <div className="therapist-section-heading">
            <div>
              <h2>My Little Learners</h2>
              <p>Keep track of the children you're supporting.</p>
            </div>

            <button onClick={() => setShowActivityForm(!showActivityForm)}>
              {showActivityForm ? "Close Form" : "Create Activity"}
            </button>
          </div>

          {showActivityForm && (
            <div className="activity-form">
              <h2>Create a New Activity</h2>

              <label>Activity Title</label>
              <input
                type="text"
                placeholder="e.g. Fruit Words"
                value={activityTitle}
                onChange={(e) => setActivityTitle(e.target.value)}
              />

              <label>Description</label>
              <textarea
                placeholder="Explain what the child should practise..."
                value={activityDescription}
                onChange={(e) => setActivityDescription(e.target.value)}
              />

              <label>Activity Type</label>
              <select
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
              >
                <option value="word-practice">Word Practice</option>
                <option value="sound-practice">Sound Practice</option>
                <option value="picture-naming">Picture Naming</option>
                <option value="sentence-building">Sentence Building</option>
              </select>

              <label>Target Words</label>
              <input
                type="text"
                placeholder="Apple, Banana, Orange"
                value={targetWords}
                onChange={(e) => setTargetWords(e.target.value)}
              />

              <h3>Assign to Children</h3>

              {loading ? (
                <p>Loading children...</p>
              ) : children.length === 0 ? (
                <p>No children have been assigned to you yet.</p>
              ) : (
                children.map((child) => (
                  <label key={child.id}>
                    <input
                      type="checkbox"
                      checked={selectedChildIds.includes(child.id)}
                      onChange={() => handleChildSelection(child.id)}
                    />
                    {child.name}
                  </label>
                ))
              )}

              {error && <p className="error-message">{error}</p>}

              <button
                onClick={handleAssignActivity}
                disabled={savingActivity}
              >
                {savingActivity ? "Assigning..." : "Assign Activity"}
              </button>
            </div>
          )}

          <div className="therapist-children-grid">
            {loading ? (
              <p>Loading children...</p>
            ) : children.length === 0 ? (
              <p>No children have been assigned to you yet.</p>
            ) : (
              children.map((child) => (
                <div className="therapist-child-card" key={child.id}>
                  <div className="therapist-child-avatar"></div>
                  <h3>{child.name}</h3>
                  <p>Age {child.age}</p>
                  <span>Daily goal: {child.dailyGoal} minutes</span>
                  <button>View Progress</button>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="therapist-activity" id="progress-reports">
          <div className="therapist-section-heading">
            <div>
              <h2>Pending Reviews</h2>
              <p>Review activities completed by your little learners.</p>
            </div>
          </div>

          <div className="therapist-activity-list">
            {loading ? (
              <p>Loading reviews...</p>
            ) : activities.filter(
                (activity) =>
                  activity.status === "completed" &&
                  activity.reviewStatus === "pending"
              ).length === 0 ? (
              <p>No activities are waiting for review. You're all caught up!</p>
            ) : (
              activities
                .filter(
                  (activity) =>
                    activity.status === "completed" &&
                    activity.reviewStatus === "pending"
                )
                .map((activity) => {
                  const child = children.find(
                    (item) => item.id === activity.childId
                  );

                  return (
                    <div className="therapist-activity-card" key={activity.id}>
                      <div>
                        <h3>{child?.name || "Learner"}</h3>
                        <p>{activity.title}</p>
                      </div>

                      <button
                        onClick={() => handleReviewActivity(activity.id)}
                        disabled={reviewingActivityId === activity.id}
                      >
                        {reviewingActivityId === activity.id
                          ? "Saving..."
                          : "Mark as Reviewed"}
                      </button>
                    </div>
                  );
                })
            )}
          </div>
        </section>

        <section className="therapist-sessions" id="sessions">
          <div className="therapist-section-heading">
            <div>
              <h2>Upcoming Sessions</h2>
              <p>Your scheduled therapy appointments will appear here.</p>
            </div>
          </div>

          <div className="therapist-session-list">
            <p>No upcoming sessions scheduled yet.</p>
          </div>
        </section>

        <section className="therapist-activity" id="activities">
          <div className="therapist-section-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>See the latest practice updates from your learners.</p>
            </div>
          </div>

          <div className="therapist-activity-list">
            {loading ? (
              <p>Loading activities...</p>
            ) : activities.length === 0 ? (
              <p>No activities have been assigned yet.</p>
            ) : (
              activities.map((activity) => {
                const child = children.find(
                  (item) => item.id === activity.childId
                );

                return (
                  <div className="therapist-activity-card" key={activity.id}>
                    <div className="therapist-activity-avatar"></div>
                    <div>
                      <h3>
                        {child?.name || "Learner"}: {activity.title}
                      </h3>
                      <p>{activity.description || activity.type}</p>
                    </div>
                    <span className="activity-status">
                      {activity.status === "completed"
                        ? "Completed"
                        : "Assigned"}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default TherapistDashboard;
