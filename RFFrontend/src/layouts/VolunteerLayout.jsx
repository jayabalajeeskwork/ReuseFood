
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, User, LogOut, HeartHandshake } from "lucide-react";
import "./VolunteerLayout.css";

function VolunteerLayout() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const logout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="volunteer-layout">
      <aside className="volunteer-sidebar">
        <h2><HeartHandshake size={24} /> ReuseFood</h2>

        <div className="volunteer-user">
          <h3>{user.full_name || "Volunteer"}</h3>
          <p>Volunteer</p>
        </div>

        <nav>
          <NavLink to="/volunteer/dashboard">
            <LayoutDashboard size={19} /> Dashboard
          </NavLink>

          <NavLink to="/volunteer/profile">
            <User size={19} /> My Profile
          </NavLink>
        </nav>

        <button className="volunteer-logout" onClick={logout}>
          <LogOut size={19} /> Logout
        </button>
      </aside>

      <main className="volunteer-main">
        <Outlet />
      </main>
    </div>
  );
}

export default VolunteerLayout;
