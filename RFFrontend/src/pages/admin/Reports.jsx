
import { useEffect, useState } from "react";
import { RefreshCw, BarChart3, Users, Utensils, PackageCheck } from "lucide-react";
import api from "../../services/api";
import "./Reports.css";

function Reports() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function fetchReports() {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("orders/admin/reports/");
      setReports(response.data);
    } catch (err) {
      setError(err.response?.data?.error || "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchReports();
  }, []);

  if (loading) {
    return <div className="reports-message">Loading reports...</div>;
  }

  if (error) {
    return (
      <div className="reports-message">
        <p>{error}</p>
        <button onClick={fetchReports}>Try Again</button>
      </div>
    );
  }

  const statusLabels = {
    ACTIVE: "Active",
    IN_PROCESS: "In Process",
    COMPLETED: "Completed",
    NOT_PICKED_UP: "Not Picked Up",
    EXPIRED: "Expired",
  };

  const statusColors = {
    ACTIVE: "#2563eb",
    IN_PROCESS: "#d97706",
    COMPLETED: "#16a34a",
    NOT_PICKED_UP: "#dc2626",
    EXPIRED: "#64748b",
  };

  const maxMonthly = Math.max(
    ...reports.monthly_donations.map((item) => item.total),
    1
  );

  const maxRestaurant = Math.max(
    ...reports.restaurants.map((item) => item.total_donations),
    1
  );

  const maxVolunteer = Math.max(
    ...reports.volunteers.map((item) => item.total_attempts),
    1
  );

  return (
    <section className="reports-page">
      <div className="reports-heading">
        <div>
          <h2>Reports & Analytics</h2>
          <p>Analyze donations and platform performance.</p>
        </div>

        <button onClick={fetchReports}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="reports-summary">
        <article>
          <PackageCheck />
          <span>Total Donations</span>
          <h3>{reports.total_donations}</h3>
        </article>

        <article>
          <BarChart3 />
          <span>Completed Pickups</span>
          <h3>{reports.completed_pickups}</h3>
        </article>

        <article>
          <Utensils />
          <span>Contributing Restaurants</span>
          <h3>{reports.restaurants.length}</h3>
        </article>

        <article>
          <Users />
          <span>Participating Volunteers</span>
          <h3>{reports.volunteers.length}</h3>
        </article>
      </div>

      <div className="reports-section">
        <h3>Donation Status Analysis</h3>

        {Object.entries(reports.status_counts).map(([key, count]) => {
          const percentage = reports.total_donations
            ? (count / reports.total_donations) * 100
            : 0;

          return (
            <div className="report-bar-row" key={key}>
              <div className="report-bar-label">
                <span>{statusLabels[key]}</span>
                <strong>{count}</strong>
              </div>

              <div className="report-bar-track">
                <div
                  className="report-bar-fill"
                  style={{
                    width: `${percentage}%`,
                    background: statusColors[key],
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="reports-section">
        <h3>Monthly Donation Trends</h3>

        <div className="monthly-chart">
          {reports.monthly_donations.map((item) => (
            <div className="monthly-column" key={item.month}>
              <strong>{item.total}</strong>
              <div className="monthly-track">
                <div
                  className="monthly-fill"
                  style={{
                    height: `${(item.total / maxMonthly) * 100}%`,
                  }}
                />
              </div>
              <span>{item.month}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="reports-section">
        <h3>Restaurant Contributions</h3>

        {reports.restaurants.length === 0 ? (
          <p>No restaurant donations found.</p>
        ) : (
          reports.restaurants.map((item) => (
            <div className="report-bar-row" key={item.restaurant_name}>
              <div className="report-bar-label">
                <span>{item.restaurant_name}</span>
                <strong>{item.total_donations}</strong>
              </div>

              <div className="report-bar-track">
                <div
                  className="report-bar-fill restaurant-fill"
                  style={{
                    width: `${(item.total_donations / maxRestaurant) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))
        )}
      </div>

      <div className="reports-section">
        <h3>Volunteer Pickup Performance</h3>

        {reports.volunteers.length === 0 ? (
          <p>No volunteer pickup attempts found.</p>
        ) : (
          <div className="reports-table-wrap">
            <table className="reports-table">
              <thead>
                <tr>
                  <th>Volunteer</th>
                  <th>Total Attempts</th>
                  <th>Successful</th>
                  <th>Unsuccessful</th>
                </tr>
              </thead>

              <tbody>
                {reports.volunteers.map((item) => (
                  <tr key={item.volunteer_name}>
                    <td>{item.volunteer_name}</td>
                    <td>{item.total_attempts}</td>
                    <td>{item.successful_pickups}</td>
                    <td>{item.unsuccessful_pickups}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default Reports;
