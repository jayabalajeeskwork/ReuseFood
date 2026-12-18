import { useEffect, useState } from "react";
import { Package, RefreshCw } from "lucide-react";
import api from "../../services/api";
import "./RecentFoodOrders.css";

function RecentFoodOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("orders/admin/recent-orders/");
      setOrders(response.data.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load recent food orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatItems = (items) => {
    if (!Array.isArray(items) || items.length === 0) return "-";

    return items
      .map((item) => {
        const name = item.food_name || item.name || "Food";
        const quantity = item.quantity
          ? `${item.quantity} ${item.unit || ""}`.trim()
          : "";

        return quantity ? `${name} (${quantity})` : name;
      })
      .join(", ");
  };

  const getStatusClass = (status) => {
    return (status || "").toLowerCase().replaceAll("_", "-");
  };

  return (
    <section className="recent-food-orders">
      <div className="recent-food-orders-heading">
        <div>
          <h3>Recent Food Orders</h3>
          <p>Latest food donations received on ReuseFood.</p>
        </div>

        <button
          className="recent-food-refresh"
          onClick={fetchOrders}
          disabled={loading}
          title="Refresh orders"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      {loading ? (
        <p className="recent-food-message">Loading food orders...</p>
      ) : error ? (
        <p className="recent-food-error">{error}</p>
      ) : orders.length === 0 ? (
        <div className="recent-food-empty">
          <Package size={32} />
          <p>No food orders available.</p>
        </div>
      ) : (
        <div className="recent-food-table-wrapper">
          <table className="recent-food-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Restaurant</th>
                <th>Food Items</th>
                <th>Volunteer</th>
                <th>Status</th>
                <th>Created Date</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="recent-food-order-code">
                    {order.order_code}
                  </td>

                  <td>{order.restaurant_name}</td>

                  <td className="recent-food-items">
                    {formatItems(order.items)}
                  </td>

                  <td>
                    <div>{order.volunteer_name}</div>
                    {order.volunteer_mobile && (
                      <small>{order.volunteer_mobile}</small>
                    )}
                  </td>

                  <td>
                    <span
                      className={`recent-food-status ${getStatusClass(
                        order.status
                      )}`}
                    >
                      {(order.status || "").replaceAll("_", " ")}
                    </span>
                  </td>

                  <td>{formatDate(order.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default RecentFoodOrders;