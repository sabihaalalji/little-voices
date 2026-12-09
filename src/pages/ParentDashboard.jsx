import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  addDoc,
  collection,
  serverTimestamp,
  query,
  where,
  onSnapshot,
  getDocs,
  updateDoc,
  doc
} from "firebase/firestore";
import { auth, db } from "../firebase";
import { signOut, onAuthStateChanged } from "firebase/auth";
import DashboardSidebar from "../components/DashboardSidebar";

function ChildProgressCard({ child, activities, assessments }) {
  const childActivities = activities.filter(
    (activity) => activity.childId === child.id
  );

  const childAssessments = assessments
    .filter(
      (assessment) =>
        assessment.childId === child.id &&
        Number.isFinite(Number(assessment.score))
    )
    .sort((a, b) => {
      const dateA = a.createdAt?.toDate?.() || new Date(0);
      const dateB = b.createdAt?.toDate?.() || new Date(0);
      return dateA - dateB;
    });

  const completedActivities = childActivities.filter(
    (activity) => activity.status === "completed"
  );

  const assignedActivities = childActivities.filter(
    (activity) => activity.status === "assigned"
  );

  const latestAssessment =
    childAssessments[childAssessments.length - 1];

  const practicedWords = [
    ...new Set(
      childAssessments
        .map((assessment) => assessment.targetWord)
        .filter(Boolean)
    )
  ];

  const recentActivities = [...childActivities]
    .sort((a, b) => {
      const dateA = a.createdAt?.toDate?.() || new Date(0);
      const dateB = b.createdAt?.toDate?.() || new Date(0);
      return dateB - dateA;
    })
    .slice(0, 4);

  const chartAssessments = childAssessments.slice(-6);

  const chartPoints = chartAssessments.map((assessment, index) => {
    const score = Math.min(100, Math.max(0, Number(assessment.score)));

    const x =
      chartAssessments.length === 1
        ? 250
        : 35 +
          (index / (chartAssessments.length - 1)) * 430;

    const y = 150 - (score / 100) * 120;

    return {
      x,
      y,
      score,
      word: assessment.targetWord || "Practice"
    };
  });

  const chartLine = chartPoints
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  return (
    <div className="parent-progress-card">
      <div className="parent-progress-card-heading">
        <div>
          <h3>{child.name}'s Progress</h3>
          <p>Follow your little learner's practice journey.</p>
        </div>

        <span className="parent-progress-age">
          Age {child.age}
        </span>
      </div>

      <div className="parent-progress-stats">
        <div>
          <strong>{completedActivities.length}</strong>
          <span>Activities completed</span>
        </div>

        <div>
          <strong>{assignedActivities.length}</strong>
          <span>Activities to practise</span>
        </div>

        <div>
          <strong>
            {latestAssessment
              ? `${latestAssessment.score}%`
              : "—"}
          </strong>
          <span>Latest pronunciation score</span>
        </div>
      </div>

      <div className="parent-progress-detail-grid">
        <div className="parent-progress-detail">
          <h4>Pronunciation Progress</h4>

          {childAssessments.length === 0 ? (
            <p>
              No pronunciation assessments have been recorded yet.
              Results will appear here after practice.
            </p>
          ) : (
            <>
              <p>
                Latest result:{" "}
                <strong>{latestAssessment.score}%</strong>
                {latestAssessment.targetWord
                  ? ` for ${latestAssessment.targetWord}`
                  : ""}
              </p>

              <div className="parent-chart-wrapper">
                <svg
                  viewBox="0 0 500 180"
                  role="img"
                  aria-label={`${child.name}'s pronunciation scores`}
                >
                  {[0, 25, 50, 75, 100].map((value) => {
                    const y = 150 - (value / 100) * 120;

                    return (
                      <g key={value}>
                        <line
                          x1="35"
                          y1={y}
                          x2="465"
                          y2={y}
                          stroke="currentColor"
                          opacity="0.15"
                          strokeDasharray="4 5"
                        />

                        <text
                          x="27"
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="currentColor"
                        >
                          {value}
                        </text>
                      </g>
                    );
                  })}

                  {chartPoints.length > 1 && (
                    <polyline
                      points={chartLine}
                      fill="none"
                      stroke="#C87598"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {chartPoints.map((point, index) => (
                    <g key={`${point.word}-${index}`}>
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r="5"
                        fill="#C87598"
                      >
                        <title>
                          {point.word}: {point.score}%
                        </title>
                      </circle>

                      <text
                        x={point.x}
                        y={point.y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="600"
                        fill="currentColor"
                      >
                        {point.score}%
                      </text>
                    </g>
                  ))}
                </svg>
              </div>

              <p className="parent-chart-caption">
                Showing the latest {chartPoints.length} assessments.
              </p>
            </>
          )}
        </div>

        <div className="parent-progress-detail">
          <h4>Words Practised</h4>

          {practicedWords.length === 0 ? (
            <p>
              Words will appear here as pronunciation assessments
              are recorded.
            </p>
          ) : (
            <div className="parent-word-list">
              {practicedWords.map((word) => (
                <span key={word}>{word}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="parent-recent-practice">
        <h4>Recent Practice Activity</h4>

        {recentActivities.length === 0 ? (
          <p>No activities have been assigned yet.</p>
        ) : (
          recentActivities.map((activity) => (
            <div
              className="parent-practice-row"
              key={activity.id}
            >
              <div>
                <strong>{activity.title}</strong>
                <p>
                  {activity.description || activity.type}
                </p>
              </div>

              <span
                className={`parent-activity-status parent-status-${activity.status}`}
              >
                {activity.status === "completed"
                  ? "Completed"
                  : activity.status === "assigned"
                    ? "Assigned"
                    : activity.status}
              </span>
            </div>
          ))
        )}
      </div>

      <p className="parent-therapist-note">
        {completedActivities.length > 0
          ? `${child.name} has completed ${completedActivities.length} practice ${
              completedActivities.length === 1
                ? "activity"
                : "activities"
            }. Keep celebrating every step!`
          : `Every practice session is a step forward for ${child.name}.`}
      </p>
    </div>
  );
}

function ParentDashboard() {
  const navigate = useNavigate();

  const [showForm, setShowForm] = useState(false);

  const [children, setChildren] = useState([]);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [childrenError, setChildrenError] = useState("");

  const [therapists, setTherapists] = useState([]);
  const [selectedTherapists, setSelectedTherapists] = useState({});
  const [assigningChildId, setAssigningChildId] = useState("");
  const [assignmentMessage, setAssignmentMessage] = useState("");

  const [activities, setActivities] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [progressError, setProgressError] = useState("");

  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [dailyGoal, setDailyGoal] = useState("10");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let unsubscribeChildren;
    let unsubscribeActivities;
    let unsubscribeAssessments;
    let isMounted = true;

    const unsubscribeAuth = onAuthStateChanged(
      auth,
      async (user) => {
        if (unsubscribeChildren) unsubscribeChildren();
        if (unsubscribeActivities) unsubscribeActivities();
        if (unsubscribeAssessments) unsubscribeAssessments();

        unsubscribeChildren = undefined;
        unsubscribeActivities = undefined;
        unsubscribeAssessments = undefined;

        if (!user) {
          setChildren([]);
          setActivities([]);
          setAssessments([]);
          setTherapists([]);
          setLoadingChildren(false);
          setLoadingProgress(false);
          navigate("/login");
          return;
        }

        setLoadingChildren(true);
        setLoadingProgress(true);
        setChildrenError("");
        setProgressError("");

        const childrenQuery = query(
          collection(db, "children"),
          where("parentId", "==", user.uid)
        );

        const activitiesQuery = query(
          collection(db, "activities"),
          where("parentId", "==", user.uid)
        );

        const assessmentsQuery = query(
          collection(db, "pronunciationAssessments"),
          where("parentId", "==", user.uid)
        );

        unsubscribeChildren = onSnapshot(
          childrenQuery,
          (snapshot) => {
            if (!isMounted) return;

            const childrenData = snapshot.docs.map(
              (document) => ({
                id: document.id,
                ...document.data()
              })
            );

            setChildren(childrenData);
            setLoadingChildren(false);
          },
          (error) => {
            console.error("Error fetching children:", error);

            if (isMounted) {
              setChildrenError(
                "Unable to load child profiles."
              );
              setLoadingChildren(false);
            }
          }
        );

        unsubscribeActivities = onSnapshot(
          activitiesQuery,
          (snapshot) => {
            if (!isMounted) return;

            setActivities(
              snapshot.docs.map((document) => ({
                id: document.id,
                ...document.data()
              }))
            );

            setLoadingProgress(false);
          },
          (error) => {
            console.error("Error fetching activities:", error);

            if (isMounted) {
              setProgressError(
                "Unable to load practice activities."
              );
              setLoadingProgress(false);
            }
          }
        );

        unsubscribeAssessments = onSnapshot(
          assessmentsQuery,
          (snapshot) => {
            if (!isMounted) return;

            setAssessments(
              snapshot.docs.map((document) => ({
                id: document.id,
                ...document.data()
              }))
            );

            setLoadingProgress(false);
          },
          (error) => {
            console.error("Error fetching assessments:", error);

            if (isMounted) {
              setProgressError(
                "Unable to load pronunciation results."
              );
            }
          }
        );

        try {
          const therapistSnapshot = await getDocs(
            collection(db, "therapistProfiles")
          );

          if (!isMounted) return;

          const therapistList = therapistSnapshot.docs.map(
            (document) => ({
              id: document.id,
              ...document.data()
            })
          );

          setTherapists(therapistList);
        } catch (error) {
          console.error("Error fetching therapists:", error);

          if (isMounted) {
            setAssignmentMessage(
              "Unable to load approved therapists."
            );
          }
        }
      }
    );

    return () => {
      isMounted = false;
      unsubscribeAuth();

      if (unsubscribeChildren) unsubscribeChildren();
      if (unsubscribeActivities) unsubscribeActivities();
      if (unsubscribeAssessments) unsubscribeAssessments();
    };
  }, [navigate]);

  const handleAssignTherapist = async (childId) => {
    const therapistId = selectedTherapists[childId];

    if (!therapistId) {
      setAssignmentMessage(
        "Please select a therapist first."
      );
      return;
    }

    setAssigningChildId(childId);
    setAssignmentMessage("");

    try {
      await updateDoc(doc(db, "children", childId), {
        therapistId
      });

      setAssignmentMessage(
        "Therapist assigned successfully!"
      );
    } catch (error) {
      console.error("Error assigning therapist:", error);
      setAssignmentMessage(
        "Could not assign therapist. Please try again."
      );
    } finally {
      setAssigningChildId("");
    }
  };

  const handleCreateChild = async (event) => {
    event.preventDefault();

    if (!auth.currentUser) {
      setError(
        "Please log in again before creating a profile."
      );
      return;
    }

    if (!childName.trim() || !childAge) {
      setError("Please fill in all the fields.");
      return;
    }

    const age = Number(childAge);
    const goal = Number(dailyGoal);

    if (!Number.isInteger(age) || age < 1 || age > 17) {
      setError(
        "Please enter a valid age between 1 and 17."
      );
      return;
    }

    if (![5, 10, 15, 20].includes(goal)) {
      setError("Please choose a valid daily practice goal.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await addDoc(collection(db, "children"), {
        name: childName.trim(),
        age,
        dailyGoal: goal,
        parentId: auth.currentUser.uid,
        therapistId: null,
        createdAt: serverTimestamp()
      });

      setSuccess(
        `${childName.trim()}'s profile was created successfully!`
      );

      setChildName("");
      setChildAge("");
      setDailyGoal("10");
      setShowForm(false);
    } catch (error) {
      console.error("Error creating child profile:", error);
      setError(
        "We couldn't create the profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Error logging out:", error);
      setError("Unable to log out. Please try again.");
    }
  };

  const openChildForm = () => {
    setError("");
    setSuccess("");
    setShowForm(true);
  };

  const closeChildForm = () => {
    setShowForm(false);
    setError("");
  };

  return (
    <div className="parent-dashboard">
      <DashboardSidebar
        theme="pink"
        links={[
          { label: "Overview", href: "#overview" },
          { label: "My Children", href: "#children" },
          { label: "Progress", href: "#progress" }
        ]}
        bottomText="Parent Space"
        buttonLabel="Logout"
        onButtonClick={handleLogout}
      />

      <main className="parent-main">
        <section className="parent-welcome" id="overview">
          <div>
            <span className="parent-eyebrow">
              YOUR LITTLE VOICES SPACE
            </span>

            <h1>Welcome to your Parent Space!</h1>

            <p>
              Every little step matters. Follow your child's
              journey and celebrate every achievement along
              the way.
            </p>
          </div>
        </section>

        {success && (
          <p className="form-success">{success}</p>
        )}

        {error && (
          <p className="form-error">{error}</p>
        )}

        <section className="parent-section" id="children">
          <div className="parent-section-heading">
            <div>
              <h2>My Children</h2>
              <p>
                Manage your children's profiles and speech
                practice.
              </p>
            </div>

            <button
              className="add-child-button"
              onClick={openChildForm}
            >
              + Add Child
            </button>
          </div>

          {assignmentMessage && (
            <p className="form-success">
              {assignmentMessage}
            </p>
          )}

          {showForm && (
            <div className="child-form-card">
              <div className="child-form-heading">
                <div>
                  <span className="child-form-eyebrow">
                    A NEW LITTLE LEARNER
                  </span>
                  <h3>Create a Child Profile</h3>
                  <p>
                    Let's get your little one's space ready!
                  </p>
                </div>

                <button
                  type="button"
                  className="child-form-close"
                  onClick={closeChildForm}
                  disabled={saving}
                  aria-label="Close form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={handleCreateChild}>
                <label htmlFor="childName">
                  Child's Name
                </label>

                <input
                  id="childName"
                  type="text"
                  placeholder="Enter child's name"
                  value={childName}
                  onChange={(event) =>
                    setChildName(event.target.value)
                  }
                  required
                />

                <label htmlFor="childAge">
                  Child's Age
                </label>

                <input
                  id="childAge"
                  type="number"
                  placeholder="Enter child's age"
                  min="1"
                  max="17"
                  value={childAge}
                  onChange={(event) =>
                    setChildAge(event.target.value)
                  }
                  required
                />

                <label htmlFor="dailyGoal">
                  Daily Practice Goal
                </label>

                <select
                  id="dailyGoal"
                  value={dailyGoal}
                  onChange={(event) =>
                    setDailyGoal(event.target.value)
                  }
                >
                  <option value="5">5 minutes</option>
                  <option value="10">10 minutes</option>
                  <option value="15">15 minutes</option>
                  <option value="20">20 minutes</option>
                </select>

                {error && (
                  <p className="form-error">{error}</p>
                )}

                <div className="child-form-buttons">
                  <button
                    type="button"
                    onClick={closeChildForm}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? "Creating..."
                      : "Create Profile"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {!showForm && (
            <>
              {loadingChildren ? (
                <p>Loading your children's profiles...</p>
              ) : childrenError ? (
                <p className="form-error">
                  {childrenError}
                </p>
              ) : children.length === 0 ? (
                <div className="children-empty">
                  <div className="empty-icon">♡</div>
                  <h3>Your family space starts here!</h3>
                  <p>
                    You haven't added a child profile yet.
                    Create one to begin your Little Voices
                    journey.
                  </p>

                  <button
                    className="empty-add-button"
                    onClick={openChildForm}
                  >
                    + Create Child Profile
                  </button>
                </div>
              ) : (
                <div className="children-grid">
                  {children.map((child) => {
                    const assignedTherapist =
                      therapists.find(
                        (therapist) =>
                          therapist.id === child.therapistId
                      );

                    return (
                      <div
                        className="child-profile-card"
                        key={child.id}
                      >
                        <div className="child-profile-avatar">
                          ♡
                        </div>

                        <h3>{child.name}</h3>

                        <p>
                          <strong>Age:</strong> {child.age}
                        </p>

                        <p>
                          <strong>Daily Goal:</strong>{" "}
                          {child.dailyGoal} minutes
                        </p>

                        <div className="child-therapist-info">
                          <strong>Assigned Therapist</strong>
                          <span>
                            {assignedTherapist?.name ||
                              "Not assigned yet"}
                          </span>
                        </div>

                        <label
                          className="therapist-select-label"
                          htmlFor={`therapist-${child.id}`}
                        >
                          Choose a therapist
                        </label>

                        <select
                          id={`therapist-${child.id}`}
                          value={
                            selectedTherapists[child.id] ??
                            child.therapistId ??
                            ""
                          }
                          onChange={(event) =>
                            setSelectedTherapists(
                              (current) => ({
                                ...current,
                                [child.id]: event.target.value
                              })
                            )
                          }
                        >
                          <option value="">
                            Choose a therapist
                          </option>

                          {therapists.map((therapist) => (
                            <option
                              key={therapist.id}
                              value={therapist.id}
                            >
                              {therapist.name}
                            </option>
                          ))}
                        </select>

                        <button
                          className="assign-therapist-button"
                          onClick={() =>
                            handleAssignTherapist(child.id)
                          }
                          disabled={
                            !selectedTherapists[child.id] ||
                            assigningChildId === child.id
                          }
                        >
                          {assigningChildId === child.id
                            ? "Assigning..."
                            : "Assign Therapist"}
                        </button>

                        <button
                          className="enter-child-button"
                          onClick={() =>
                            navigate("/child-dashboard", {
                              state: { childId: child.id }
                            })
                          }
                        >
                          Enter Child Space
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </section>

        <section className="parent-section" id="progress">
          <div className="parent-section-heading">
            <div>
              <h2>Progress Overview</h2>
              <p>
                Follow your children's practice, achievements
                and pronunciation development.
              </p>
            </div>
          </div>

          {progressError && (
            <p className="form-error">{progressError}</p>
          )}

          {loadingProgress ? (
            <p>Loading progress...</p>
          ) : children.length === 0 ? (
            <div className="parent-progress-placeholder">
              <h3>Your family's progress journey starts here!</h3>
              <p>
                Add a child profile to start following their
                speech practice.
              </p>
            </div>
          ) : (
            <div className="parent-progress-list">
              {children.map((child) => (
                <ChildProgressCard
                  key={child.id}
                  child={child}
                  activities={activities}
                  assessments={assessments}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default ParentDashboard;