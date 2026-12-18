
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  Store,
  HeartHandshake,
  Utensils,
  Package,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import DonationStatusOverview from "../../components/admin/DonationStatusOverview";
import MonthlyDonationChart from "../../components/admin/MonthlyDonationChart";
import api from "../../services/api";
import "./AdminDashboard.css";
import RecentFoodOrders from "../../components/admin/RecentFoodOrders";
function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [orderStats, setOrderStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    setError("");

    try {
      const [usersResult, ordersResult] = await Promise.allSettled([
        api.get("users/admin/manage/"),
        api.get("orders/admin/dashboard-stats/"),
      ]);

      if (usersResult.status === "fulfilled") {
        setUsers(usersResult.value.data.users || []);
      } else {
        setError("Unable to load user information.");
      }

      if (ordersResult.status === "fulfilled") {
        setOrderStats(ordersResult.value.data);
      } else {
        setError((previous) =>
          previous
            ? `${previous} Food order statistics could not be loaded.`
            : "Unable to load food order statistics."
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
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
      value: orderStats.total_orders ?? 0,
      icon: Utensils,
      color: "purple",
    },
    {
      title: "Active Orders",
      value: orderStats.active_orders ?? 0,
      icon: Package,
      color: "green",
    },
    {
      title: "In Process",
      value: orderStats.in_process_orders ?? 0,
      icon: Clock,
      color: "blue",
    },
    {
      title: "Completed Pickups",
      value: orderStats.completed_orders ?? 0,
      icon: CheckCircle,
      color: "green",
    },
    {
      title: "Not Picked Up",
      value: orderStats.not_picked_up_orders ?? 0,
      icon: XCircle,
      color: "orange",
    },
    {
      title: "Expired Orders",
      value: orderStats.expired_orders ?? 0,
      icon: AlertCircle,
      color: "red",
    },
  ];

  if (loading) {
    return (
      <div className="dashboard-loading">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="admin-dashboard">
      <div className="dashboard-heading">
        <div>
          <h2>Welcome, Admin!</h2>
          <p>Monitor and manage your ReuseFood platform.</p>
        </div>

        <div className="dashboard-heading-actions">
          <button
            className="dashboard-refresh"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw size={16} />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          <button onClick={() => navigate("/admin/users")}>
            Manage Users <ArrowRight size={17} />
          </button>
        </div>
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
<MonthlyDonationChart />
<DonationStatusOverview />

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
          <p className="empty-users">
            No registered users found.
          </p>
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
                      {new Date(
                        user.date_joined
                      ).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    <RecentFoodOrders />
    </div>
  );
}

export default AdminDashboard;
