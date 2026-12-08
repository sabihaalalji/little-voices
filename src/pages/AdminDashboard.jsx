
import { useState, useEffect } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  setDoc,
  deleteDoc
} from "firebase/firestore";
import { db } from "../firebase";
import logo from "../assets/little-voices-logo.png";

function AdminDashboard() {
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTherapists = async () => {
      try {
        const snapshot = await getDocs(collection(db, "users"));

        const therapistList = snapshot.docs
          .map((document) => ({
            id: document.id,
            ...document.data()
          }))
          .filter((user) => user.role === "therapist");

        await Promise.all(
          therapistList
            .filter((therapist) => therapist.accountStatus === "active")
            .map((therapist) =>
              setDoc(doc(db, "therapistProfiles", therapist.id), {
                uid: therapist.id,
                name: therapist.name
              })
            )
        );

        setTherapists(therapistList);
      } catch (error) {
        console.error("Error fetching therapists:", error);
        setError("Could not load therapist applications.");
      } finally {
        setLoading(false);
      }
    };

    fetchTherapists();
  }, []);

  async function updateTherapistStatus(therapistId, status) {
    setUpdatingId(therapistId);
    setError("");

    try {
      await updateDoc(doc(db, "users", therapistId), {
        accountStatus: status
      });

      if (status === "active") {
        const therapist = therapists.find(
          (item) => item.id === therapistId
        );

        await setDoc(doc(db, "therapistProfiles", therapistId), {
          uid: therapistId,
          name: therapist.name
        });
      }

      if (status === "rejected") {
        await deleteDoc(doc(db, "therapistProfiles", therapistId));
      }

      setTherapists((currentTherapists) =>
        currentTherapists.map((therapist) =>
          therapist.id === therapistId
            ? { ...therapist, accountStatus: status }
            : therapist
        )
      );
    } catch (error) {
      console.error("Error updating therapist:", error);
      setError("Could not update therapist status. Please try again.");
    } finally {
      setUpdatingId("");
    }
  }

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <img src={logo} alt="Little Voices logo" />
        <h2>Little Voices</h2>
        <p>ADMIN SPACE</p>

        <nav>
          <a href="#overview">Overview</a>
          <a href="#therapists">Therapists</a>
          <a href="#parents">Parents</a>
        </nav>
      </aside>

      <main className="admin-main">
        <header>
          <h1>Admin Dashboard</h1>
          <p>Manage your Little Voices platform.</p>
        </header>

        <section id="therapists">
          <h2>Therapist Applications</h2>

          {error && <p className="auth-error">{error}</p>}

          {loading ? (
            <p>Loading therapists...</p>
          ) : therapists.length === 0 ? (
            <p>No therapist accounts found.</p>
          ) : (
            therapists.map((therapist) => (
              <div className="therapist-application" key={therapist.id}>
                <h3>{therapist.name}</h3>
                <p>{therapist.email}</p>
                <span>{therapist.accountStatus}</span>

                {therapist.accountStatus === "pending" && (
                  <div className="admin-actions">
                    <button
                      className="admin-approve"
                      onClick={() =>
                        updateTherapistStatus(therapist.id, "active")
                      }
                      disabled={updatingId === therapist.id}
                    >
                      {updatingId === therapist.id ? "Updating..." : "Approve"}
                    </button>

                    <button
                      className="admin-reject"
                      onClick={() =>
                        updateTherapistStatus(therapist.id, "rejected")
                      }
                      disabled={updatingId === therapist.id}
                    >
                      {updatingId === therapist.id ? "Updating..." : "Reject"}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;


