
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, User, LogOut, Utensils } from "lucide-react";
import "./RestaurantLayout.css";
import { PlusCircle } from "lucide-react";
function RestaurantLayout() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const logout = () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="restaurant-layout">
      <aside className="restaurant-sidebar">
        <h2><Utensils size={23} /> ReuseFood</h2>

        <div className="restaurant-user">
          <strong>{user.full_name || "Restaurant"}</strong>
          <span>Restaurant</span>
        </div>

        <nav>
          <NavLink to="/restaurant/dashboard">
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
<NavLink to="/restaurant/add-order">
  <PlusCircle size={18} /> Add Food Order
</NavLink>

<NavLink to="/restaurant/orders">
  My Food Orders
</NavLink>
          <NavLink to="/restaurant/profile">
            <User size={18} /> My Profile
          </NavLink>
        </nav>

        <button className="restaurant-logout" onClick={logout}>
          <LogOut size={18} /> Logout
        </button>
      </aside>

      <main className="restaurant-content">
        <Outlet />
      </main>
    </div>
  );
}

export default RestaurantLayout;
