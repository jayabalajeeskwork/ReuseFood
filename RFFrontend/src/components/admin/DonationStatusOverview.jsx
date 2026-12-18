import { useEffect, useState } from "react";
import {
  Clock,
  Package,
  CheckCircle,
  XCircle,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";
import "./DonationStatusOverview.css";

function DonationStatusOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await api.get("orders/admin/dashboard-stats/");
        setStats(response.data);
      } catch (err) {
        setError("Unable to load donation status.");
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statuses = [
    {
      name: "Active",
      count: stats?.active_orders || 0,
      icon: Package,
      color: "#2563eb",
    },
    {
      name: "In Process",
      count: stats?.in_process_orders || 0,
      icon: Clock,
      color: "#d97706",
    },
    {
      name: "Completed",
      count: stats?.completed_orders || 0,
      icon: CheckCircle,
      color: "#16a34a",
    },
    {
      name: "Not Picked Up",
      count: stats?.not_picked_up_orders || 0,
      icon: XCircle,
      color: "#dc2626",
    },
    {
      name: "Expired",
      count: stats?.expired_orders || 0,
      icon: AlertCircle,
      color: "#64748b",
    },
  ];

  const total = stats?.total_orders || 0;

  return (
    <section className="donation-status-card">
      <div className="donation-status-heading">
        <div>
          <h3>Donation Status Overview</h3>
          <p>Current distribution of food donations.</p>
        </div>
        <Package size={24} />
      </div>

      {loading ? (
        <p className="donation-status-message">Loading status...</p>
      ) : error ? (
        <p className="donation-status-error">{error}</p>
      ) : (
        <>
          <div className="donation-status-total">
            <span>Total Donations</span>
            <strong>{total}</strong>
          </div>

          <div className="donation-status-list">
            {statuses.map((item) => {
              const percentage =
                total > 0 ? (item.count / total) * 100 : 0;

              const Icon = item.icon;

              return (
                <div className="donation-status-item" key={item.name}>
                  <div className="donation-status-info">
                    <div className="donation-status-name">
                      <Icon size={17} color={item.color} />
                      <span>{item.name}</span>
                    </div>

                    <strong>{item.count}</strong>
                  </div>

                  <div className="donation-status-track">
                    <div
                      className="donation-status-fill"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>

                  <span className="donation-status-percentage">
                    {percentage.toFixed(1)}%
                  </span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

export default DonationStatusOverview;