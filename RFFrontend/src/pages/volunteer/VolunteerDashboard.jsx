
import {
  Utensils,
  ClipboardList,
  CheckCircle,
  Truck,
  Clock,
} from "lucide-react";
import "./VolunteerDashboard.css";

function VolunteerDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const statistics = [
    {
      title: "Available Donations",
      value: 0,
      icon: Utensils,
      color: "orange",
    },
    {
      title: "My Requests",
      value: 0,
      icon: ClipboardList,
      color: "blue",
    },
    {
      title: "Accepted Requests",
      value: 0,
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "Completed Pickups",
      value: 0,
      icon: Truck,
      color: "purple",
    },
  ];

  return (
    <div className="volunteer-dashboard">
      <div className="volunteer-heading">
        <h2>Welcome, {user.full_name || "Volunteer"}!</h2>
        <p>Help reduce food waste and support people in need.</p>
      </div>

      <div className="volunteer-statistics">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="volunteer-stat-card" key={item.title}>
              <div className={`volunteer-stat-icon ${item.color}`}>
                <Icon size={24} />
              </div>

              <div>
                <p>{item.title}</p>
                <h3>{item.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="volunteer-activity">
        <div className="volunteer-activity-heading">
          <Clock size={21} />
          <div>
            <h3>Recent Activity</h3>
            <p>Your latest donation requests and pickups.</p>
          </div>
        </div>

        <div className="volunteer-empty">
          <Utensils size={35} />
          <h3>No Activity Yet</h3>
          <p>Your donation requests and pickup activities will appear here.</p>
        </div>
      </div>
    </div>
  );
}

export default VolunteerDashboard;
