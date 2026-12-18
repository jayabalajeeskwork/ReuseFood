
import { useEffect, useState } from "react";
import {
  Package,
  Clock,
  MapPin,
  Phone,
  RefreshCw,
  CheckCircle,
  XCircle,
  LogOut,
} from "lucide-react";

import api from "../../services/api";
import "./VolunteerDashboard.css";

function VolunteerDashboard() {
  const [availableOrders, setAvailableOrders] = useState([]);
  const [myOrders, setMyOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [currentTime, setCurrentTime] = useState(new Date());

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const loadOrders = async () => {
    try {
      setError("");

      const [availableResponse, myResponse] = await Promise.all([
        api.get("orders/volunteer/available/"),
        api.get("orders/volunteer/my-orders/"),
      ]);

      setAvailableOrders(availableResponse.data.orders || []);
      setMyOrders(myResponse.data.orders || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load food orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();

    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const showMessage = (text) => {
    setMessage(text);
    setError("");
  };

  const performAction = async (orderId, action, confirmation, successText) => {
    if (!window.confirm(confirmation)) return;

    try {
      setMessage("");
      setError("");

      const response = await api.post(
        `orders/volunteer/${orderId}/${action}/`
      );

      showMessage(response.data.message || successText);
      await loadOrders();
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to complete this action."
      );
    }
  };

  const getRemainingTime = (expiryDate) => {
    const difference = new Date(expiryDate) - currentTime;

    if (difference <= 0) return "Expired";

    const hours = Math.floor(difference / 3600000);
    const minutes = Math.floor((difference % 3600000) / 60000);
    const seconds = Math.floor((difference % 60000) / 1000);

    return `${hours}h ${minutes}m ${seconds}s`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const renderItems = (items) => (
    <div className="volunteer-food-items">
      {items?.map((item) => (
        <div key={item.id}>
          <strong>{item.food_name}</strong>
          <span>
            {item.quantity} {item.unit}
          </span>
        </div>
      ))}
    </div>
  );

  if (loading) {
    return <div className="volunteer-loading">Loading dashboard...</div>;
  }

  return (
    <div className="volunteer-dashboard">
      <div className="volunteer-heading">
        <div>
          <h2>Welcome, {user.full_name || user.name || "Volunteer"}!</h2>
          <p>Help reduce food waste and support people in need.</p>
        </div>

        <button className="volunteer-refresh" onClick={loadOrders}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {message && <div className="volunteer-success">{message}</div>}
      {error && <div className="volunteer-error">{error}</div>}

      <div className="volunteer-stats">
        <div className="volunteer-stat">
          <Package size={25} />
          <div>
            <h3>{availableOrders.length}</h3>
            <p>Available Donations</p>
          </div>
        </div>

        <div className="volunteer-stat">
          <CheckCircle size={25} />
          <div>
            <h3>{myOrders.length}</h3>
            <p>My Accepted Orders</p>
          </div>
        </div>
      </div>

      <section className="volunteer-section">
        <div className="volunteer-section-heading">
          <h3>Available Food Orders</h3>
          <p>Choose an order you can collect before its expiry.</p>
        </div>

        {availableOrders.length === 0 ? (
          <div className="volunteer-empty">
            No food orders are currently available.
          </div>
        ) : (
          <div className="volunteer-order-grid">
            {availableOrders.map((order) => (
              <div className="volunteer-order-card" key={order.id}>
                <div className="volunteer-order-top">
                  <strong>{order.order_code}</strong>
                  <span className="volunteer-status active">AVAILABLE</span>
                </div>

                <h4>{order.restaurant_name}</h4>

                <div className="volunteer-card-label">Food Items</div>
                {renderItems(order.items)}

                <div className="volunteer-detail">
                  <MapPin size={16} />
                  <span>
                    {order.pickup_address}, {order.pickup_district},{" "}
                    {order.pickup_state} - {order.pickup_pincode}
                  </span>
                </div>

                {order.pickup_landmark && (
                  <p className="volunteer-landmark">
                    Landmark: {order.pickup_landmark}
                  </p>
                )}

                <div className="volunteer-detail volunteer-expiry">
                  <Clock size={16} />
                  <span>
                    Remaining: {getRemainingTime(order.expires_at)}
                  </span>
                </div>

                <p className="volunteer-date">
                  Created: {formatDate(order.created_at)}
                </p>

                <button
                  className="volunteer-button accept"
                  onClick={() =>
                    performAction(
                      order.id,
                      "accept",
                      `Accept food order ${order.order_code}?`,
                      "Food order accepted successfully."
                    )
                  }
                >
                  Accept Order
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="volunteer-section">
        <div className="volunteer-section-heading">
          <h3>My Accepted Orders</h3>
          <p>Manage the food orders assigned to you.</p>
        </div>

        {myOrders.length === 0 ? (
          <div className="volunteer-empty">
            You have not accepted any food orders.
          </div>
        ) : (
          <div className="volunteer-order-grid">
            {myOrders.map((order) => (
              <div className="volunteer-order-card" key={order.id}>
                <div className="volunteer-order-top">
                  <strong>{order.order_code}</strong>
                  <span className="volunteer-status in-process">
                    IN PROCESS
                  </span>
                </div>

                <h4>{order.restaurant_name}</h4>

                <div className="volunteer-card-label">Food Items</div>
                {renderItems(order.items)}

                <div className="volunteer-detail">
                  <MapPin size={16} />
                  <span>
                    {order.pickup_address}, {order.pickup_district},{" "}
                    {order.pickup_state} - {order.pickup_pincode}
                  </span>
                </div>

                <div className="volunteer-card-label">
                  Responsible Persons
                </div>

                <div className="volunteer-contacts">
                  {order.contacts?.map((contact) => (
                    <div key={contact.person_number}>
                      <span>
                        Person {contact.person_number}: {contact.name}
                      </span>
                      <a href={`tel:${contact.mobile}`}>
                        <Phone size={14} />
                        {contact.mobile}
                      </a>
                    </div>
                  ))}
                </div>

                <p className="volunteer-date">
                  Accepted: {formatDate(order.accepted_at)}
                </p>

                <div className="volunteer-detail volunteer-expiry">
                  <Clock size={16} />
                  <span>
                    Original expiry: {formatDate(order.expires_at)}
                  </span>
                </div>

                <div className="volunteer-action-group">
                  <button
                    className="volunteer-button complete"
                    onClick={() =>
                      performAction(
                        order.id,
                        "complete",
                        `Confirm that food order ${order.order_code} was successfully picked up?`,
                        "Food pickup completed successfully."
                      )
                    }
                  >
                    <CheckCircle size={16} />
                    Mark Picked Up
                  </button>

                  <button
                    className="volunteer-button unsuccessful"
                    onClick={() =>
                      performAction(
                        order.id,
                        "not-picked-up",
                        `Confirm that food order ${order.order_code} was not picked up?`,
                        "Pickup outcome recorded."
                      )
                    }
                  >
                    <XCircle size={16} />
                    Not Picked Up
                  </button>

                  <button
                    className="volunteer-button drop"
                    onClick={() =>
                      performAction(
                        order.id,
                        "drop",
                        `Release order ${order.order_code} without recording a pickup attempt?`,
                        "Order released successfully."
                      )
                    }
                  >
                    <LogOut size={16} />
                    Drop Order
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default VolunteerDashboard;
