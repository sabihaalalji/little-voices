
import { useState, useEffect } from "react";
import { collection, getDocs } from "firebase/firestore";
import { db } from "../firebase";
import logo from "../assets/little-voices-logo.png";

function AdminDashboard() {
  const [therapists, setTherapists] = useState([]);
  const [loading, setLoading] = useState(true);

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

        setTherapists(therapistList);
      } catch (error) {
        console.error("Error fetching therapists:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchTherapists();
  }, []);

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

          {loading ? (
            <p>Loading therapists...</p>
          ) : therapists.length === 0 ? (
            <p>No therapist accounts found.</p>
          ) : (
            therapists.map((therapist) => (
              <div key={therapist.id}>
                <h3>{therapist.name}</h3>
                <p>{therapist.email}</p>
                <span>{therapist.accountStatus}</span>
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
