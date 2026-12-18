import { useEffect, useState } from "react";
import {
  Search,
  RefreshCw,
  Eye,
  Package,
  X,
} from "lucide-react";
import api from "../../services/api";
import "./FoodDonations.css";

function FoodDonations() {
  const [donations, setDonations] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDonations = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("orders/admin/donations/", {
        params: {
          search: search.trim(),
          status,
        },
      });

      setDonations(response.data.donations || []);
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load food donations."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDonations();
  }, [status]);

  const handleSearch = (event) => {
    event.preventDefault();
    fetchDonations();
  };

  const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusClass = (value) =>
    (value || "").toLowerCase().replaceAll("_", "-");

  const formatItems = (items) => {
    if (!Array.isArray(items)) return "-";

    return items.map((item) => (
      <div key={item.id || `${item.food_name}-${item.quantity}`}>
        {item.food_name || item.name} ({item.quantity} {item.unit})
      </div>
    ));
  };

  return (
    <div className="food-donations-page">
      <div className="food-donations-heading">
        <div>
          <h2>Food Donations</h2>
          <p>Monitor and review all food donations on ReuseFood.</p>
        </div>

        <button onClick={fetchDonations} disabled={loading}>
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="food-donations-filters">
        <form onSubmit={handleSearch}>
          <Search size={18} />
          <input
            type="text"
            placeholder="Search Order ID or Restaurant..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="ALL">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="IN_PROCESS">In Process</option>
          <option value="COMPLETED">Completed</option>
          <option value="NOT_PICKED_UP">Not Picked Up</option>
          <option value="EXPIRED">Expired</option>
        </select>
      </div>

      <div className="food-donations-count">
        Total donations: <strong>{donations.length}</strong>
      </div>

      {loading ? (
        <p className="food-donations-message">Loading donations...</p>
      ) : error ? (
        <p className="food-donations-error">{error}</p>
      ) : donations.length === 0 ? (
        <div className="food-donations-empty">
          <Package size={35} />
          <p>No food donations found.</p>
        </div>
      ) : (
        <div className="food-donations-table-wrapper">
          <table className="food-donations-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Restaurant</th>
                <th>Food Items</th>
                <th>Volunteer</th>
                <th>Status</th>
                <th>Created Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {donations.map((donation) => (
                <tr key={donation.id}>
                  <td className="food-donation-code">
                    {donation.order_code}
                  </td>

                  <td>{donation.restaurant_name}</td>

                  <td>
                    {Array.isArray(donation.items)
                      ? donation.items.map((item, index) => (
                          <div key={item.id || index}>
                            {item.food_name || item.name}
                            {" ("}
                            {item.quantity} {item.unit}
                            {")"}
                          </div>
                        ))
                      : "-"}
                  </td>

                  <td>{donation.volunteer_name}</td>

                  <td>
                    <span
                      className={`food-donation-status ${getStatusClass(
                        donation.status
                      )}`}
                    >
                      {(donation.status || "").replaceAll("_", " ")}
                    </span>
                  </td>

                  <td>{formatDate(donation.created_at)}</td>

                  <td>
                    <button
                      className="food-donation-view"
                      onClick={() => setSelectedDonation(donation)}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedDonation && (
        <div
          className="food-donation-modal-overlay"
          onClick={() => setSelectedDonation(null)}
        >
          <div
            className="food-donation-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="food-donation-modal-heading">
              <div>
                <h3>Donation Details</h3>
                <p>{selectedDonation.order_code}</p>
              </div>

              <button onClick={() => setSelectedDonation(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="food-donation-details">
              <h4>Restaurant Details</h4>
              <p><strong>Restaurant:</strong> {selectedDonation.restaurant_name}</p>

              <h4>Food Items</h4>
              {formatItems(selectedDonation.items)}

              <h4>Pickup Details</h4>
              <p>{selectedDonation.pickup_address}</p>
              <p>
                {selectedDonation.pickup_district},{" "}
                {selectedDonation.pickup_state} -{" "}
                {selectedDonation.pickup_pincode}
              </p>
              {selectedDonation.pickup_landmark && (
                <p><strong>Landmark:</strong> {selectedDonation.pickup_landmark}</p>
              )}

              <h4>Responsible Contacts</h4>
              {selectedDonation.contacts?.length ? (
                selectedDonation.contacts.map((contact, index) => (
                  <p key={contact.id || index}>
                    {contact.name} – {contact.mobile}
                  </p>
                ))
              ) : (
                <p>No contact details available.</p>
              )}

              <h4>Volunteer Details</h4>
              <p><strong>Name:</strong> {selectedDonation.volunteer_name}</p>
              <p><strong>Mobile:</strong> {selectedDonation.volunteer_mobile || "-"}</p>

              <h4>Order Information</h4>
              <p><strong>Status:</strong> {selectedDonation.status}</p>
              <p><strong>Created:</strong> {formatDate(selectedDonation.created_at)}</p>
              <p><strong>Expires:</strong> {formatDate(selectedDonation.expires_at)}</p>
              <p><strong>Expiry Duration:</strong> {selectedDonation.expiry_hours} hours</p>

              <h4>Pickup Attempt History</h4>
              {selectedDonation.pickup_attempts?.length ? (
                selectedDonation.pickup_attempts.map((attempt, index) => (
                  <div className="food-donation-attempt" key={index}>
                    <strong>{attempt.result.replaceAll("_", " ")}</strong>
                    <p>Volunteer: {attempt.volunteer_name}</p>
                    <p>Mobile: {attempt.volunteer_mobile || "-"}</p>
                    <p>Attempted: {formatDate(attempt.attempted_at)}</p>
                  </div>
                ))
              ) : (
                <p>No pickup attempts recorded.</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default FoodDonations;