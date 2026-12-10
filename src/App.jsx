
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { ThemeProvider } from "./context/ThemeContext";
import ProtectedRoute from "./components/ProtectedRoute";
import ChildDashboard from "./pages/ChildDashboard";
import ParentDashboard from "./pages/ParentDashboard";
import TherapistDashboard from "./pages/TherapistDashboard";
import AdminDashboard from "./pages/AdminDashboard";
import "./App.css";

function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/parent-dashboard"
          element={
            <ProtectedRoute allowedRoles={["parent"]}>
              <ParentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/therapist-dashboard"
          element={
            <ProtectedRoute allowedRoles={["therapist"]}>
              <TherapistDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin-dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="overview" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId/activities"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="activities" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId/speech-practice"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="speech-practice" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId/games"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="games" />
            </ProtectedRoute>
          }
        />
       
<Route
  path="/child-dashboard/:childId/sing-along"
  element={
    <ProtectedRoute
      allowedRoles={["parent"]}
      requireChildOwnership
    >
      <ChildDashboard section="sing-along" />
    </ProtectedRoute>
  }
/>

        <Route
          path="/child-dashboard/:childId/progress"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="progress" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId/rewards"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="rewards" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/child-dashboard/:childId/profile"
          element={
            <ProtectedRoute
              allowedRoles={["parent"]}
              requireChildOwnership
            >
              <ChildDashboard section="profile" />
            </ProtectedRoute>
          }
        />
      </Routes>
    </ThemeProvider>
  );
}

export default App;
