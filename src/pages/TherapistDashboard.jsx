import DashboardSidebar from "../components/DashboardSidebar";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  collection,
  query,
  where,
  getDocs,
  getDoc,
  addDoc,
  serverTimestamp,
  doc,
  updateDoc
} from "firebase/firestore";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db } from "../firebase";

function ProgressChart({ child, assessments }) {
  const childAssessments = assessments
    .filter(
      (assessment) =>
        assessment.childId === child.id &&
        Number.isFinite(Number(assessment.score)) &&
        assessment.createdAt?.toDate
    )
    .sort(
      (a, b) =>
        a.createdAt.toDate() - b.createdAt.toDate()
    )
    .slice(-8);

  if (childAssessments.length === 0) {
    return (
      <div className="therapist-progress-chart" id={`progress-${child.id}`}>
        <h3>{child.name}'s Pronunciation Progress</h3>
        <p>No pronunciation scores recorded yet.</p>
      </div>
    );
  }

  const width = 700;
  const height = 280;
  const left = 45;
  const right = 25;
  const top = 25;
  const bottom = 65;
  const chartWidth = width - left - right;
  const chartHeight = height - top - bottom;

  const points = childAssessments.map((assessment, index) => {
    const score = Math.min(
      100,
      Math.max(0, Number(assessment.score))
    );

    const x =
      childAssessments.length === 1
        ? left + chartWidth / 2
        : left + (index / (childAssessments.length - 1)) * chartWidth;

    const y = top + ((100 - score) / 100) * chartHeight;

    return {
      x,
      y,
      score,
      date: assessment.createdAt.toDate(),
      targetWord: assessment.targetWord || "Practice"
    };
  });

  const linePoints = points
    .map((point) => `${point.x},${point.y}`)
    .join(" ");

  const gridValues = [0, 25, 50, 75, 100];

  return (
    <div
      className="therapist-progress-chart"
      id={`progress-${child.id}`}
    >
      <div className="therapist-section-heading">
        <div>
          <h3>{child.name}'s Pronunciation Progress</h3>
          <p>Latest {childAssessments.length} recorded assessments</p>
        </div>
      </div>

      <div className="progress-chart-wrapper">
        <svg
          className="progress-chart-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`${child.name}'s pronunciation scores over time`}
        >
          {gridValues.map((value) => {
            const y = top + ((100 - value) / 100) * chartHeight;

            return (
              <g key={value}>
                <line
                  x1={left}
                  y1={y}
                  x2={width - right}
                  y2={y}
                  stroke="currentColor"
                  opacity="0.15"
                  strokeDasharray="4 5"
                />
                <text
                  x={left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="12"
                  fill="currentColor"
                >
                  {value}%
                </text>
              </g>
            );
          })}

          {points.length > 1 && (
            <polyline
              points={linePoints}
              fill="none"
              stroke="#9270C5"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((point, index) => (
            <g key={`${point.date.toISOString()}-${index}`}>
              <circle
                cx={point.x}
                cy={point.y}
                r="6"
                fill="#9270C5"
                stroke="white"
                strokeWidth="2"
              >
                <title>
                  {point.targetWord}: {point.score}%
                </title>
              </circle>

              <text
                x={point.x}
                y={point.y - 13}
                textAnchor="middle"
                fontSize="12"
                fontWeight="600"
                fill="currentColor"
              >
                {point.score}%
              </text>

              <text
                x={point.x}
                y={height - 35}
                textAnchor="middle"
                fontSize="11"
                fill="currentColor"
              >
                {point.date.toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short"
                })}
              </text>

              <text
                x={point.x}
                y={height - 15}
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
              >
                {point.targetWord.length > 10
                  ? `${point.targetWord.slice(0, 9)}…`
                  : point.targetWord}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

function TherapistDashboard() {
  const navigate = useNavigate();

  const [assessments, setAssessments] = useState([]);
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

  const fetchActivities = async (therapistId) => {
    const activitiesQuery = query(
      collection(db, "activities"),
      where("therapistId", "==", therapistId)
    );

    const snapshot = await getDocs(activitiesQuery);

    const activitiesList = snapshot.docs.map((document) => ({
      id: document.id,
      ...document.data()
    }));

    setActivities(activitiesList);
  };

  useEffect(() => {
    let isMounted = true;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!isMounted) return;

      if (!user) {
        setChildren([]);
        setActivities([]);
        setAssessments([]);
        setError("Please log in to access your dashboard.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setError("");

      try {
        const therapistId = user.uid;

        const childrenQuery = query(
          collection(db, "children"),
          where("therapistId", "==", therapistId)
        );

        const [childrenSnapshot, activitiesSnapshot, assessmentsSnapshot] =
          await Promise.all([
            getDocs(childrenQuery),
            getDocs(
              query(
                collection(db, "activities"),
                where("therapistId", "==", therapistId)
              )
            ),
            getDocs(
              query(
                collection(db, "pronunciationAssessments"),
                where("therapistId", "==", therapistId)
              )
            )
          ]);

        if (!isMounted) return;

        const childrenList = childrenSnapshot.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        const activitiesList = activitiesSnapshot.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        const assessmentsList = assessmentsSnapshot.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        assessmentsList.sort((a, b) => {
          const dateA = a.createdAt?.toDate?.() || new Date(0);
          const dateB = b.createdAt?.toDate?.() || new Date(0);
          return dateB - dateA;
        });

        setChildren(childrenList);
        setActivities(activitiesList);
        setAssessments(assessmentsList);
      } catch (error) {
        console.error("Error fetching dashboard data:", error);

        if (isMounted) {
          setError("Unable to load your dashboard information.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const handleChildSelection = (childId) => {
    setSelectedChildIds((current) =>
      current.includes(childId)
        ? current.filter((id) => id !== childId)
        : [...current, childId]
    );
  };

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
        selectedChildIds.map(async (childId) => {
          const childSnapshot = await getDoc(
            doc(db, "children", childId)
          );

          if (!childSnapshot.exists()) {
            throw new Error("Child profile not found.");
          }

          const childData = childSnapshot.data();

          if (childData.therapistId !== therapistId) {
            throw new Error("This child is not assigned to you.");
          }

          await addDoc(collection(db, "activities"), {
            title: activityTitle.trim(),
            description: activityDescription.trim(),
            type: activityType,
            targetWords: targetWordsList,
            childId,
            parentId: childData.parentId,
            therapistId,
            status: "assigned",
            createdAt: serverTimestamp()
          });
        })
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
      setError("Could not assign activity. Please try again.");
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
            ? {
                ...activity,
                reviewStatus: "reviewed",
                reviewedBy: therapistId
              }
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

  const handleLogout = async (event) => {
    event.preventDefault();

    try {
      await signOut(auth);
      navigate("/login");
    } catch (error) {
      console.error("Error logging out:", error);
      setError("Unable to log out. Please try again.");
    }
  };

  const scrollToSection = (event, sectionId) => {
    event.preventDefault();

    document.getElementById(sectionId)?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  return (
    <div className="therapist-dashboard">
      <DashboardSidebar
  theme="lavender"
  links={[
    { label: "Overview", href: "#overview" },
    { label: "My Children", href: "#children" },
    { label: "Activities", href: "#activities" },
    { label: "Pending Reviews", href: "#progress-reports" },
    {
      label: "Pronunciation Progress",
      href: "#pronunciation-progress"
    }
  ]}
  bottomText="Therapist Space"
  buttonLabel="Logout"
  onButtonClick={handleLogout}
/>
      <main className="therapist-main">
        <header className="therapist-header" id="overview">
          <div>
            <h1>Welcome back, Therapist!</h1>
            <p>Here's what's happening with your little learners today.</p>
          </div>
        </header>

        {error && <p className="error-message">{error}</p>}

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
                  <button
                    onClick={() =>
                      document
                        .getElementById(`progress-${child.id}`)
                        ?.scrollIntoView({
                          behavior: "smooth",
                          block: "start"
                        })
                    }
                  >
                    View Progress
                  </button>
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

        <section
          className="therapist-assessments"
          id="pronunciation-progress"
        >
          <div className="therapist-section-heading">
            <div>
              <h2>Pronunciation Progress</h2>
              <p>
                Follow each learner's recorded pronunciation scores over time.
              </p>
            </div>
          </div>

          {loading ? (
            <p>Loading pronunciation results...</p>
          ) : assessments.length === 0 ? (
            <p>No pronunciation assessments recorded yet.</p>
          ) : children.length === 0 ? (
            <p>No children are available to display progress for.</p>
          ) : (
            <div className="therapist-progress-charts">
              {children.map((child) => (
                <ProgressChart
                  key={child.id}
                  child={child}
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

export default TherapistDashboard;



