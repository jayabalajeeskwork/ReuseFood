
import { Utensils, ClipboardList, CheckCircle, PackageCheck } from "lucide-react";
import "./RestaurantDashboard.css";

function RestaurantDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const cards = [
    { title: "Total Donations", count: 0, icon: <Utensils /> },
    { title: "Pending Requests", count: 0, icon: <ClipboardList /> },
    { title: "Accepted Requests", count: 0, icon: <CheckCircle /> },
    { title: "Completed Donations", count: 0, icon: <PackageCheck /> },
  ];

  return (
    <div className="restaurant-dashboard">
      <h2>Restaurant Dashboard</h2>
      <p>Welcome, {user.full_name || "Restaurant"}!</p>
      <p className="restaurant-description">
        Manage your surplus food donations and help reduce food wastage.
      </p>

      <div className="restaurant-cards">
        {cards.map((card) => (
          <div className="restaurant-card" key={card.title}>
            <div className="restaurant-card-icon">{card.icon}</div>
            <h3>{card.count}</h3>
            <p>{card.title}</p>
          </div>
        ))}
      </div>

      <section className="restaurant-activity">
        <h3>Recent Activity</h3>
        <p>No donation activity available yet.</p>
      </section>
    </div>
  );
}

export default RestaurantDashboard;
