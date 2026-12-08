
import { useState, useEffect } from "react";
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
import { useNavigate } from "react-router-dom";
import logo from "../assets/little-voices-logo.png";

function ParentDashboard() {
  const [showForm, setShowForm] = useState(false);

  const [children, setChildren] = useState([]);
  const [loadingChildren, setLoadingChildren] = useState(true);
  const [childrenError, setChildrenError] = useState("");

  const [therapists, setTherapists] = useState([]);
  const [selectedTherapists, setSelectedTherapists] = useState({});
  const [assigningChildId, setAssigningChildId] = useState("");
  const [assignmentMessage, setAssignmentMessage] = useState("");

  const [childName, setChildName] = useState("");
  const [childAge, setChildAge] = useState("");
  const [dailyGoal, setDailyGoal] = useState("10");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    let unsubscribeChildren;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeChildren) {
        unsubscribeChildren();
        unsubscribeChildren = undefined;
      }

      if (!user) {
        setChildren([]);
        setLoadingChildren(false);
        navigate("/login");
        return;
      }

      setLoadingChildren(true);
      setChildrenError("");

      const childrenQuery = query(
        collection(db, "children"),
        where("parentId", "==", user.uid)
      );

      unsubscribeChildren = onSnapshot(
        childrenQuery,
        (snapshot) => {
          const childrenData = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data()
          }));

          setChildren(childrenData);
          setLoadingChildren(false);
        },
        (error) => {
          console.error("Error fetching children:", error);
          setChildrenError("Unable to load child profiles.");
          setLoadingChildren(false);
        }
      );
    });

    return () => {
      unsubscribeAuth();

      if (unsubscribeChildren) {
        unsubscribeChildren();
      }
    };
  }, [navigate]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setTherapists([]);
        return;
      }

      try {
        const snapshot = await getDocs(
          collection(db, "therapistProfiles")
        );

        const therapistList = snapshot.docs.map((document) => ({
          id: document.id,
          ...document.data()
        }));

        setTherapists(therapistList);
      } catch (error) {
        console.error("Error fetching therapists:", error);
        setAssignmentMessage("Unable to load approved therapists.");
      }
    });

    return () => unsubscribe();
  }, []);

  async function handleAssignTherapist(childId) {
    const therapistId = selectedTherapists[childId];

    if (!therapistId) {
      setAssignmentMessage("Please select a therapist first.");
      return;
    }

    setAssigningChildId(childId);
    setAssignmentMessage("");

    try {
      await updateDoc(doc(db, "children", childId), {
        therapistId: therapistId
      });

      setAssignmentMessage("Therapist assigned successfully!");
    } catch (error) {
      console.error("Error assigning therapist:", error);
      setAssignmentMessage("Could not assign therapist. Please try again.");
    } finally {
      setAssigningChildId("");
    }
  }

  const handleCreateChild = async (e) => {
    e.preventDefault();

    if (!auth.currentUser) {
      setError("Please log in again before creating a profile.");
      return;
    }

    if (!childName.trim() || !childAge) {
      setError("Please fill in all the fields.");
      return;
    }

    const age = Number(childAge);

    if (!Number.isInteger(age) || age < 1 || age > 17) {
      setError("Please enter a valid age between 1 and 17.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await addDoc(collection(db, "children"), {
        name: childName.trim(),
        age,
        dailyGoal: Number(dailyGoal),
        parentId: auth.currentUser.uid,
        therapistId: null,
        createdAt: serverTimestamp()
      });

      setSuccess(`${childName.trim()}'s profile was created successfully!`);
      setChildName("");
      setChildAge("");
      setDailyGoal("10");
      setShowForm(false);
    } catch (error) {
      console.error("Error creating child profile:", error);
      setError("We couldn't create the profile. Please try again.");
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
          <button onClick={handleLogout}>Logout</button>
        </div>
      </aside>

      <main className="parent-main">
        {success && (
          <p className="form-success">{success}</p>
        )}

        <section className="parent-welcome" id="overview">
          <div>
            <span className="parent-eyebrow">
              YOUR LITTLE VOICES SPACE
            </span>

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
              onClick={openChildForm}
            >
              + Add Child
            </button>
          </div>

          {assignmentMessage && (
            <p className="form-success">{assignmentMessage}</p>
          )}

          {showForm && (
            <div className="child-form-card">
              <h3>Create a Child Profile</h3>

              <p>Let's get your little one's space ready!</p>

              <form onSubmit={handleCreateChild}>
                <label htmlFor="childName">Child's Name</label>

                <input
                  id="childName"
                  type="text"
                  placeholder="Enter child's name"
                  value={childName}
                  onChange={(e) => setChildName(e.target.value)}
                  required
                />

                <label htmlFor="childAge">Child's Age</label>

                <input
                  id="childAge"
                  type="number"
                  placeholder="Enter child's age"
                  min="1"
                  max="17"
                  value={childAge}
                  onChange={(e) => setChildAge(e.target.value)}
                  required
                />

                <label htmlFor="dailyGoal">Daily Practice Goal</label>

                <select
                  id="dailyGoal"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(e.target.value)}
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

                  <button type="submit" disabled={saving}>
                    {saving ? "Creating..." : "Create Profile"}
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
                <p className="form-error">{childrenError}</p>
              ) : children.length === 0 ? (
                <div className="children-empty">
                  <div className="empty-icon">♡</div>

                  <h3>Your family space starts here!</h3>

                  <p>
                    You haven't added a child profile yet.
                    Create one to begin your Little Voices journey.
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
                  {children.map((child) => (
                    <div
                      className="child-profile-card"
                      key={child.id}
                    >
                      <div className="child-profile-avatar">♡</div>

                      <h3>{child.name}</h3>

                      <p>Age: {child.age}</p>

                      <p>Daily Goal: {child.dailyGoal} minutes</p>

                      <p>
                        Assigned Therapist: {
                          therapists.find(
                            (therapist) => therapist.id === child.therapistId
                          )?.name || "Not assigned yet"
                        }
                      </p>

                      <select
                        value={
                          selectedTherapists[child.id] ??
                          child.therapistId ??
                          ""
                        }
                        onChange={(event) =>
                          setSelectedTherapists((current) => ({
                            ...current,
                            [child.id]: event.target.value
                          }))
                        }
                      >
                        <option value="">Choose a therapist</option>

                        {therapists.map((therapist) => (
                          <option key={therapist.id} value={therapist.id}>
                            {therapist.name}
                          </option>
                        ))}
                      </select>

                      <button
                        onClick={() => handleAssignTherapist(child.id)}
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
                        onClick={() =>
                          navigate("/child-dashboard", {
                            state: { childId: child.id }
                          })
                        }
                      >
                        Enter Child Space
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section className="parent-section" id="progress">
          <h2>Progress Overview</h2>

          <p>
            Keep track of your child's speech practice and achievements.
          </p>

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




