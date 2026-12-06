
import { Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import { ThemeProvider } from "./context/ThemeContext";
import "./App.css";
import ChildDashboard from "./pages/ChildDashboard";

function App() {
  return (
    <ThemeProvider>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/child-dashboard" element={<ChildDashboard />} />
        
      </Routes>
    </ThemeProvider>
  );
}

export default App;
