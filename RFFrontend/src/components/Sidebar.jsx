
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserCircle,
  LogOut,
  Utensils,
  Package,
  BarChart3,
} from "lucide-react";
import { Settings } from "lucide-react";
function Sidebar() {
  const navigate = useNavigate();

  function logout() {
    localStorage.clear();
    navigate("/login");
  }

  return (
    <aside className="sidebar">
      <h2><Utensils /> ReuseFood</h2>

      <nav>
        <NavLink to="/admin/dashboard"><LayoutDashboard /> Dashboard</NavLink>
        <NavLink to="/admin/users"><Users /> Manage Users</NavLink>
        <NavLink to="/admin/donations"><Package /> Food Donations</NavLink>
        <NavLink to="/admin/reports"><BarChart3 /> Reports</NavLink>
        <NavLink to="/admin/profile"><UserCircle /> My Profile</NavLink>
    <NavLink to="/admin/settings">
  <Settings /> Settings
</NavLink>
      </nav>

      <button onClick={logout}>
        <LogOut /> Logout
      </button>
    </aside>
  );
}

export default Sidebar;
