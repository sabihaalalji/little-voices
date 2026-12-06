import logo from "../assets/little-voices-logo.png";
import { Link } from "react-router-dom";
function ChildDashboard() {
  return (

   <>

   <aside className="child-sidebar">
  <div className="sidebar-top">
    <div className="sidebar-brand">
      <img src={logo} alt="Little Voices" />
      <span>Little Voices</span>
    </div>

    <nav>
      <ul>
        <nav>
  <ul>
 <li><a href="#dashboard">My Dashboard</a></li>  
<li><a href="#speech-practice">Speech Practice</a></li>
<li><a href="#progress">My Progress</a></li>
<li><a href="#rewards">My Rewards</a></li>
<li><a href="#profile">My Profile</a></li>
  </ul>
</nav>
      </ul>
    </nav>
  </div>

  <div className="sidebar-bottom">
    <p>Leo Parker</p>
    <button>Logout</button>
  </div>
</aside>
</>)}
export default ChildDashboard;