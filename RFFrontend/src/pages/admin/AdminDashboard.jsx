
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Store,
  HeartHandshake,
  Utensils,
  ArrowRight,
} from "lucide-react";
import api from "../../services/api";
import "./AdminDashboard.css";

function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await api.get("users/admin/manage/");
      setUsers(response.data.users || []);
    } catch (error) {
      setError("Unable to load dashboard information.");
    } finally {
      setLoading(false);
    }
  };

  const volunteers = users.filter(
    (user) => user.role === "VOLUNTEER"
  );

  const restaurants = users.filter(
    (user) => user.role === "RESTAURANT"
  );

  const recentUsers = [...users]
    .sort(
      (a, b) =>
        new Date(b.date_joined) - new Date(a.date_joined)
    )
    .slice(0, 5);

  const statistics = [
    {
      title: "Total Users",
      value: users.length,
      icon: Users,
      color: "blue",
    },
    {
      title: "Restaurants",
      value: restaurants.length,
      icon: Store,
      color: "orange",
    },
    {
      title: "Volunteers",
      value: volunteers.length,
      icon: HeartHandshake,
      color: "green",
    },
    {
      title: "Food Donations",
      value: 0,
      icon: Utensils,
      color: "purple",
    },
  ];

  if (loading) {
    return <div className="dashboard-loading">Loading dashboard...</div>;
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-heading">
        <div>
          <h2>Welcome, Admin!</h2>
          <p>Monitor and manage your ReuseFood platform.</p>
        </div>

        <button onClick={() => navigate("/admin/users")}>
          Manage Users <ArrowRight size={17} />
        </button>
      </div>

      {error && <p className="dashboard-error">{error}</p>}

      <div className="dashboard-statistics">
        {statistics.map((item) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={item.title}>
              <div className={`stat-icon ${item.color}`}>
                <Icon size={23} />
              </div>

              <div>
                <p>{item.title}</p>
                <h3>{item.value}</h3>
              </div>
            </div>
          );
        })}
      </div>

      <div className="recent-users">
        <div className="recent-heading">
          <div>
            <h3>Recently Registered Users</h3>
            <p>Latest users who joined ReuseFood.</p>
          </div>

          <button onClick={() => navigate("/admin/users")}>
            View All <ArrowRight size={16} />
          </button>
        </div>

        {recentUsers.length === 0 ? (
          <p className="empty-users">No registered users found.</p>
        ) : (
          <div className="recent-table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                </tr>
              </thead>

              <tbody>
                {recentUsers.map((user) => (
                  <tr key={user.id}>
                    <td>{user.full_name}</td>
                    <td>{user.email}</td>
                    <td>{user.role}</td>
                    <td>
                      <span
                        className={
                          user.is_active
                            ? "user-status active"
                            : "user-status inactive"
                        }
                      >
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {new Date(user.date_joined).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboard;
