
import { useEffect, useState } from "react";
import {
  Package,
  Eye,
  RefreshCw,
  MapPin,
  User,
  Clock,
  Pencil,
  Trash2,
  X,
  History,
} from "lucide-react";
import api from "../../services/api";
import "./MyFoodOrders.css";

function MyFoodOrders() {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [editForm, setEditForm] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [settingsError, setSettingsError] = useState("");

  const [expirySettings, setExpirySettings] = useState({
    default_expiry_hours: 4,
    allowed_expiry_hours: [1, 2, 3, 4],
  });

  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // LOAD ADMIN EXPIRY SETTINGS
  const loadExpirySettings = async () => {
    try {
      setSettingsLoaded(false);
      setSettingsError("");

      const response = await api.get("orders/admin/settings/");

      const allowed = [
        ...new Set(
          (response.data.allowed_expiry_hours || [])
            .map(Number)
            .filter(
              (value) =>
                Number.isInteger(value) && value >= 1 && value <= 4
            )
        ),
      ].sort((a, b) => a - b);

      if (allowed.length === 0) {
        throw new Error("No expiry durations configured.");
      }

      const configuredDefault = Number(
        response.data.default_expiry_hours
      );

      const defaultExpiry = allowed.includes(configuredDefault)
        ? configuredDefault
        : allowed[0];

      const settings = {
        default_expiry_hours: defaultExpiry,
        allowed_expiry_hours: allowed,
      };

      setExpirySettings(settings);
      setSettingsLoaded(true);

      return settings;
    } catch (err) {
      setSettingsLoaded(false);

      const message =
        err.response?.data?.error ||
        "Unable to load admin expiry settings. Please refresh.";

      setSettingsError(message);
      return null;
    }
  };

  // LOAD RESTAURANT ORDERS
  const loadOrders = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("orders/restaurant/my-orders/");
      const orderList = response.data.orders || [];

      setOrders(orderList);

      if (selectedOrder) {
        const updatedOrder = orderList.find(
          (order) => order.id === selectedOrder.id
        );

        setSelectedOrder(updatedOrder || null);
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Unable to load your food orders."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
    loadExpirySettings();
  }, []);

  const handleRefresh = async () => {
    await Promise.all([
      loadOrders(),
      loadExpirySettings(),
    ]);
  };

  const getStatusClass = (status) =>
    status.toLowerCase().replaceAll("_", "-");

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getRemainingTime = (expiry) => {
    const remaining = new Date(expiry).getTime() - Date.now();

    if (remaining <= 0) return "Expired";

    const hours = Math.floor(remaining / 3600000);
    const minutes = Math.floor((remaining % 3600000) / 60000);

    if (hours > 0) return `${hours}h ${minutes}m`;

    return `${minutes} minutes`;
  };

  const canManageOrder = (order) =>
    order.status === "ACTIVE" &&
    new Date(order.expires_at).getTime() > Date.now();

  // OPEN EDIT MODAL WITH LATEST ADMIN SETTINGS
  const openEdit = async (order) => {
    const latestSettings = await loadExpirySettings();

    if (!latestSettings) {
      setError("Unable to open edit form because expiry settings could not be loaded.");
      return;
    }

    const person2 = order.contacts.find(
      (contact) => contact.person_number === 2
    );

    const person3 = order.contacts.find(
      (contact) => contact.person_number === 3
    );

    const currentExpiry = Number(order.expiry_hours);

    const selectedExpiry =
      latestSettings.allowed_expiry_hours.includes(currentExpiry)
        ? currentExpiry
        : latestSettings.default_expiry_hours;

    setEditForm({
      items: order.items.map((item) => ({
        food_name: item.food_name,
        quantity: item.quantity,
        unit: item.unit,
      })),
      expiry_hours: selectedExpiry,
      same_address: false,
      pickup: {
        address: order.pickup_address,
        district: order.pickup_district,
        state: order.pickup_state,
        pincode: order.pickup_pincode,
        landmark: order.pickup_landmark || "",
      },
      person2: {
        name: person2?.name || "",
        mobile: person2?.mobile || "",
      },
      person3: {
        name: person3?.name || "",
        mobile: person3?.mobile || "",
      },
    });

    setEditingOrder(order);
    setError("");
  };

  const updateField = (field, value) => {
    setEditForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const updateItem = (index, field, value) => {
    setEditForm((previous) => ({
      ...previous,
      items: previous.items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const addItem = () => {
    setEditForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        { food_name: "", quantity: "", unit: "Plates" },
      ],
    }));
  };

  const removeItem = (index) => {
    setEditForm((previous) => ({
      ...previous,
      items: previous.items.filter((_, i) => i !== index),
    }));
  };

  const updatePickup = (field, value) => {
    setEditForm((previous) => ({
      ...previous,
      pickup: {
        ...previous.pickup,
        [field]: value,
      },
    }));
  };

  const updatePerson = (person, field, value) => {
    setEditForm((previous) => ({
      ...previous,
      [person]: {
        ...previous[person],
        [field]: value,
      },
    }));
  };

  // UPDATE ORDER
  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!editForm || !editingOrder) return;

    if (
      editForm.items.some(
        (item) =>
          !item.food_name.trim() ||
          !item.quantity ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0
      )
    ) {
      alert("Enter valid food names and quantities.");
      return;
    }

    if (
      !editForm.pickup.address.trim() ||
      !editForm.pickup.district.trim() ||
      !editForm.pickup.state.trim() ||
      !/^\d{6}$/.test(editForm.pickup.pincode)
    ) {
      alert("Enter a valid pickup address and 6-digit pincode.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      // Check the latest admin configuration before saving.
      const latestSettings = await loadExpirySettings();

      if (!latestSettings) {
        alert("Unable to load the latest admin expiry settings. Please try again.");
        return;
      }

      const selectedExpiry = Number(editForm.expiry_hours);

      if (
        !latestSettings.allowed_expiry_hours.includes(selectedExpiry)
      ) {
        const newDefault = latestSettings.default_expiry_hours;

        setEditForm((previous) => ({
          ...previous,
          expiry_hours: newDefault,
        }));

        alert(
          `The admin has changed the allowed expiry durations. Your selection has been updated to ${newDefault} hours. Please review and save again.`
        );

        return;
      }

      const response = await api.put(
        `orders/restaurant/${editingOrder.id}/update/`,
        {
          ...editForm,
          expiry_hours: selectedExpiry,
        }
      );

      alert(response.data.message || "Order updated successfully.");

      setEditingOrder(null);
      setEditForm(null);

      await loadOrders();
    } catch (err) {
      alert(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to update food order."
      );
    } finally {
      setSaving(false);
    }
  };

  // DELETE ORDER
  const handleDelete = async (order) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${order.order_code}?`
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `orders/restaurant/${order.id}/delete/`
      );

      alert("Food order deleted successfully.");
      await loadOrders();
    } catch (err) {
      alert(
        err.response?.data?.error ||
        "Unable to delete food order."
      );

      await loadOrders();
    }
  };

  const openView = (order) => {
    setSelectedOrder(order);
  };

  if (loading && orders.length === 0) {
    return (
      <div className="my-food-orders">
        <div className="orders-message">Loading food orders...</div>
      </div>
    );
  }

  return (
    <div className="my-food-orders">
      <div className="orders-heading">
        <div>
          <h2>My Food Orders</h2>
          <p>View and manage your surplus food orders.</p>
        </div>

        <button
          className="refresh-orders"
          onClick={handleRefresh}
          disabled={loading || saving}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="orders-summary">
        <div className="orders-summary-card">
          <Package size={22} />
          <div>
            <h3>{orders.length}</h3>
            <p>Total Orders</p>
          </div>
        </div>

        <div className="orders-summary-card">
          <Clock size={22} />
          <div>
            <h3>
              {orders.filter((o) => o.status === "ACTIVE").length}
            </h3>
            <p>Active Orders</p>
          </div>
        </div>

        <div className="orders-summary-card">
          <User size={22} />
          <div>
            <h3>
              {orders.filter((o) => o.status === "IN_PROCESS").length}
            </h3>
            <p>In Process</p>
          </div>
        </div>
      </div>

      {error && <div className="orders-error">{error}</div>}
      {settingsError && (
        <div className="orders-error">{settingsError}</div>
      )}

      {orders.length === 0 ? (
        <div className="orders-empty">
          <Package size={42} />
          <h3>No Food Orders Yet</h3>
          <p>Your created food orders will appear here.</p>
        </div>
      ) : (
        <div className="orders-table-wrapper">
          <table className="orders-table">
            <thead>
              <tr>
                <th>Order ID</th>
                <th>Food Items</th>
                <th>Created Date</th>
                <th>Expiry</th>
                <th>Status</th>
                <th>Volunteer</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="order-code">{order.order_code}</td>

                  <td>
                    {order.items.map((item) => (
                      <div key={item.id} className="order-food-name">
                        {item.food_name}
                        <span>
                          {item.quantity} {item.unit}
                        </span>
                      </div>
                    ))}
                  </td>

                  <td>{formatDate(order.created_at)}</td>

                  <td>
                    {order.status === "ACTIVE"
                      ? getRemainingTime(order.expires_at)
                      : formatDate(order.expires_at)}
                  </td>

                  <td>
                    <span
                      className={`order-status ${getStatusClass(order.status)}`}
                    >
                      {order.status.replaceAll("_", " ")}
                    </span>
                  </td>

                  <td>
                    {order.volunteer?.name ? (
                      <div>
                        <strong>{order.volunteer.name}</strong>
                        <small>
                          {order.volunteer.mobile || "Mobile unavailable"}
                        </small>
                      </div>
                    ) : (
                      <span className="not-assigned">Not accepted</span>
                    )}
                  </td>

                  <td>
                    <div className="order-action-buttons">
                      <button
                        className="view-order-button"
                        onClick={() => openView(order)}
                      >
                        <Eye size={16} />
                        View
                      </button>

                      {canManageOrder(order) && (
                        <>
                          <button
                            className="edit-order-button"
                            onClick={() => openEdit(order)}
                            disabled={saving}
                          >
                            <Pencil size={15} />
                            Edit
                          </button>

                          <button
                            className="delete-order-button"
                            onClick={() => handleDelete(order)}
                            disabled={saving}
                          >
                            <Trash2 size={15} />
                            Delete
                          </button>
                        </>
                      )}
                    </div>

                    {order.status === "IN_PROCESS" && (
                      <small className="order-locked-message">
                        Accepted by volunteer
                      </small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW ORDER MODAL */}
      {selectedOrder && (
        <div
          className="order-modal-overlay"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            className="order-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="order-modal-heading">
              <div>
                <h3>Order Details</h3>
                <p>{selectedOrder.order_code}</p>
              </div>

              <button onClick={() => setSelectedOrder(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="order-modal-content">
              <h4>Food Items</h4>

              {selectedOrder.items.map((item) => (
                <div className="modal-food-item" key={item.id}>
                  <span>{item.food_name}</span>
                  <strong>
                    {item.quantity} {item.unit}
                  </strong>
                </div>
              ))}

              <h4>Pickup Address</h4>

              <p className="modal-address">
                <MapPin size={17} />
                {selectedOrder.pickup_address},{" "}
                {selectedOrder.pickup_district},{" "}
                {selectedOrder.pickup_state} -{" "}
                {selectedOrder.pickup_pincode}
              </p>

              {selectedOrder.pickup_landmark && (
                <p>Landmark: {selectedOrder.pickup_landmark}</p>
              )}

              <h4>Responsible Persons</h4>

              {selectedOrder.contacts.map((contact) => (
                <div className="modal-contact" key={contact.person_number}>
                  <strong>
                    Person {contact.person_number}: {contact.name}
                  </strong>
                  <span>{contact.mobile}</span>
                </div>
              ))}

              <h4>Volunteer Details</h4>

              {selectedOrder.volunteer?.name ? (
                <div className="modal-contact">
                  <strong>{selectedOrder.volunteer.name}</strong>
                  <span>
                    {selectedOrder.volunteer.mobile || "Mobile unavailable"}
                  </span>
                </div>
              ) : (
                <p>No volunteer is currently assigned to this order.</p>
              )}

              <h4 className="pickup-history-heading">
                <History size={18} />
                Pickup Attempt History
              </h4>

              {selectedOrder.pickup_history?.length > 0 ? (
                <div className="pickup-history-list">
                  {selectedOrder.pickup_history.map((attempt, index) => (
                    <div className="pickup-history-card" key={index}>
                      <div className="pickup-history-top">
                        <strong>{attempt.volunteer_name}</strong>

                        <span
                          className={`pickup-history-status ${
                            attempt.result === "COMPLETED"
                              ? "history-completed"
                              : "history-not-picked"
                          }`}
                        >
                          {attempt.result.replaceAll("_", " ")}
                        </span>
                      </div>

                      {attempt.volunteer_email && (
                        <p>{attempt.volunteer_email}</p>
                      )}

                      <small>
                        <Clock size={14} />
                        {formatDate(attempt.attempted_at)}
                      </small>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-pickup-history">
                  No pickup attempts have been recorded yet.
                </p>
              )}

              <h4>Order Information</h4>

              <p>Status: {selectedOrder.status.replaceAll("_", " ")}</p>
              <p>Created: {formatDate(selectedOrder.created_at)}</p>
              <p>Expires: {formatDate(selectedOrder.expires_at)}</p>
            </div>
          </div>
        </div>
      )}

      {/* EDIT ORDER MODAL */}
      {editingOrder && editForm && (
        <div className="order-modal-overlay">
          <form
            className="order-modal edit-order-modal"
            onSubmit={handleUpdate}
          >
            <div className="order-modal-heading">
              <div>
                <h3>Edit Food Order</h3>
                <p>{editingOrder.order_code}</p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEditingOrder(null);
                  setEditForm(null);
                }}
              >
                <X size={20} />
              </button>
            </div>

            <div className="order-edit-content">
              <h4>Food Items</h4>

              {editForm.items.map((item, index) => (
                <div className="edit-food-row" key={index}>
                  <input
                    placeholder="Food name"
                    value={item.food_name}
                    onChange={(e) =>
                      updateItem(index, "food_name", e.target.value)
                    }
                    required
                  />

                  <input
                    type="number"
                    min="0.01"
                    step="any"
                    placeholder="Quantity"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, "quantity", e.target.value)
                    }
                    required
                  />

                  <select
                    value={item.unit}
                    onChange={(e) =>
                      updateItem(index, "unit", e.target.value)
                    }
                  >
                    {[
                      "Plates",
                      "Pieces",
                      "Packets",
                      "Kg",
                      "Litres",
                      "Boxes",
                      "Other",
                    ].map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="remove-edit-item"
                    onClick={() => removeItem(index)}
                    disabled={editForm.items.length === 1}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}

              <button
                type="button"
                className="add-edit-item"
                onClick={addItem}
              >
                + Add Food Item
              </button>

              <h4>Expiry Duration</h4>

              <select
                value={editForm.expiry_hours}
                onChange={(e) =>
                  updateField("expiry_hours", Number(e.target.value))
                }
                disabled={!settingsLoaded || saving}
                required
              >
                {expirySettings.allowed_expiry_hours.map((hour) => (
                  <option key={hour} value={hour}>
                    {hour} {hour === 1 ? "Hour" : "Hours"}
                    {hour === expirySettings.default_expiry_hours
                      ? " (Default)"
                      : ""}
                  </option>
                ))}
              </select>

              <small>
                Admin configured default:{" "}
                {expirySettings.default_expiry_hours} hours.
                Updating this order restarts its expiry countdown.
              </small>

              <h4>Pickup Address</h4>

              {["address", "district", "state", "pincode", "landmark"].map(
                (field) => (
                  <input
                    key={field}
                    placeholder={
                      field.charAt(0).toUpperCase() + field.slice(1)
                    }
                    value={editForm.pickup[field]}
                    onChange={(e) => updatePickup(field, e.target.value)}
                    required={field !== "landmark"}
                  />
                )
              )}

              <h4>Additional Responsible Persons</h4>

              {["person2", "person3"].map((person, index) => (
                <div className="edit-person-fields" key={person}>
                  <strong>Person {index + 2}</strong>

                  <input
                    placeholder="Full Name"
                    value={editForm[person].name}
                    onChange={(e) =>
                      updatePerson(person, "name", e.target.value)
                    }
                    required
                  />

                  <input
                    placeholder="Mobile Number"
                    value={editForm[person].mobile}
                    onChange={(e) =>
                      updatePerson(person, "mobile", e.target.value)
                    }
                    required
                  />
                </div>
              ))}
            </div>

            <div className="edit-order-actions">
              <button
                type="button"
                onClick={() => {
                  setEditingOrder(null);
                  setEditForm(null);
                }}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || !settingsLoaded}
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default MyFoodOrders;
