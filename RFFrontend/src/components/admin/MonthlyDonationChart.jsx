import { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import api from "../../services/api";
import "./MonthlyDonationChart.css";

function MonthlyDonationChart() {
  const [months, setMonths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchMonthlyData = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("orders/admin/dashboard-stats/");
      setMonths(response.data.monthly_donations || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load monthly donation statistics."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMonthlyData();
  }, []);

  const highestTotal = Math.max(
    ...months.map((item) => item.total),
    1
  );

  return (
    <section className="monthly-donation-card">
      <div className="monthly-donation-heading">
        <div>
          <h3>Monthly Donations</h3>
          <p>Food donations received during the last six months.</p>
        </div>
        <BarChart3 size={24} />
      </div>

      {loading ? (
        <p className="monthly-donation-message">Loading statistics...</p>
      ) : error ? (
        <p className="monthly-donation-error">{error}</p>
      ) : (
        <>
          <div className="monthly-donation-chart">
            {months.map((item) => {
              const height =
                item.total === 0
                  ? 3
                  : Math.max((item.total / highestTotal) * 150, 8);

              return (
                <div className="monthly-donation-column" key={item.month}>
                  <span className="monthly-donation-count">
                    {item.total}
                  </span>

                  <div className="monthly-donation-bar-area">
                    <div
                      className="monthly-donation-bar"
                      style={{ height: `${height}px` }}
                      title={`${item.total} donations`}
                    />
                  </div>

                  <span className="monthly-donation-month">
                    {item.month}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="monthly-donation-footer">
            Total donations in this period:{" "}
            {months.reduce((sum, item) => sum + item.total, 0)}
          </div>
        </>
      )}
    </section>
  );
}

export default MonthlyDonationChart;