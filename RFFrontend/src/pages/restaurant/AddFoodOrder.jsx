
import { useEffect, useState } from "react";
import { Plus, Trash2, Package, MapPin, User } from "lucide-react";
import api from "../../services/api";
import "./AddFoodOrder.css";

function AddFoodOrder() {
  const [hotel, setHotel] = useState({});
  const [sameAddress, setSameAddress] = useState(true);

  const [expirySettings, setExpirySettings] = useState({
    default_expiry_hours: 4,
    allowed_expiry_hours: [1, 2, 3, 4],
  });

  const [expiryHours, setExpiryHours] = useState("4");
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [items, setItems] = useState([
    { food_name: "", quantity: "", unit: "Plates" },
  ]);

  const [pickup, setPickup] = useState({
    address: "",
    district: "",
    state: "",
    pincode: "",
    landmark: "",
  });

  const [person2, setPerson2] = useState({ name: "", mobile: "" });
  const [person3, setPerson3] = useState({ name: "", mobile: "" });

  useEffect(() => {
    loadHotelProfile();
    loadExpirySettings();
  }, []);

  const loadHotelProfile = async () => {
    try {
      const response = await api.get("users/restaurant/profile/");
      setHotel(response.data);

      setPickup({
        address: response.data.address || "",
        district: response.data.district || "",
        state: response.data.state || "",
        pincode: response.data.pincode || "",
        landmark: response.data.landmark || "",
      });
    } catch {
      setError("Unable to load restaurant details.");
    }
  };

  const loadExpirySettings = async () => {
    try {
      setSettingsLoaded(false);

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

      if (!allowed.length) {
        throw new Error("No expiry durations are configured.");
      }

      const configuredDefault = Number(
        response.data.default_expiry_hours
      );

      const defaultExpiry = allowed.includes(configuredDefault)
        ? configuredDefault
        : allowed[0];

      setExpirySettings({
        default_expiry_hours: defaultExpiry,
        allowed_expiry_hours: allowed,
      });

      setExpiryHours((current) =>
        allowed.includes(Number(current))
          ? current
          : String(defaultExpiry)
      );

      setSettingsLoaded(true);

      return {
        allowed_expiry_hours: allowed,
        default_expiry_hours: defaultExpiry,
      };
    } catch {
      setSettingsLoaded(false);
      throw new Error(
        "Unable to load admin expiry settings. Please refresh the page or contact the admin."
      );
    }
  };

  const addItem = () => {
    setItems([
      ...items,
      { food_name: "", quantity: "", unit: "Plates" },
    ]);
  };

  const removeItem = (index) => {
    if (items.length === 1) return;
    setItems(items.filter((_, i) => i !== index));
  };

  const updateItem = (index, field, value) => {
    setItems(
      items.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const updatePickup = (e) => {
    setPickup({
      ...pickup,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (
      items.some(
        (item) =>
          !item.food_name.trim() ||
          !item.quantity ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0
      )
    ) {
      setError("Enter a food name and valid quantity for every item.");
      return;
    }

    if (
      !sameAddress &&
      (!pickup.address.trim() ||
        !pickup.district.trim() ||
        !pickup.state.trim() ||
        !/^\d{6}$/.test(pickup.pincode))
    ) {
      setError("Enter a valid alternative pickup address and 6-digit pincode.");
      return;
    }

    if (
      !hotel.owner_name ||
      !hotel.owner_mobile ||
      !person2.name.trim() ||
      !person2.mobile.trim() ||
      !person3.name.trim() ||
      !person3.mobile.trim()
    ) {
      setError("Complete all three responsible persons' contact details.");
      return;
    }

    try {
      setLoading(true);

      // Fetch the latest admin settings before creating the order.
      const latestSettings = await loadExpirySettings();

      const selectedExpiry = Number(expiryHours);

      if (
        !latestSettings.allowed_expiry_hours.includes(selectedExpiry)
      ) {
        setExpiryHours(
          String(latestSettings.default_expiry_hours)
        );

        setError(
          "The admin has changed the allowed expiry durations. Please review the updated expiry selection and submit again."
        );
        return;
      }

      const orderData = {
        items: items.map((item) => ({
          food_name: item.food_name.trim(),
          quantity: Number(item.quantity),
          unit: item.unit,
        })),
        expiry_hours: selectedExpiry,
        same_address: sameAddress,
        pickup: sameAddress ? {} : pickup,
        person2,
        person3,
      };

      const response = await api.post(
        "orders/restaurant/create/",
        orderData
      );

      setMessage(
        `Food order created successfully! Your Order ID is ${response.data.order_code}`
      );

      setItems([
        { food_name: "", quantity: "", unit: "Plates" },
      ]);

      setExpiryHours(
        String(latestSettings.default_expiry_hours)
      );

      setPerson2({ name: "", mobile: "" });
      setPerson3({ name: "", mobile: "" });

      setSameAddress(true);

      setPickup({
        address: hotel.address || "",
        district: hotel.district || "",
        state: hotel.state || "",
        pincode: hotel.pincode || "",
        landmark: hotel.landmark || "",
      });
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        err.message ||
        "Unable to create food order. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-food-order">
      <h2>Create Food Order</h2>
      <p className="order-subtitle">
        Share your surplus food with people who need it.
      </p>

      {message && <div className="order-success">{message}</div>}
      {error && <div className="order-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <section className="order-section">
          <h3>
            <Package size={19} /> Food Details
          </h3>
          <p>Add one or more food items to this order.</p>

          {items.map((item, index) => (
            <div className="food-item-row" key={index}>
              <label>
                Food Name
                <input
                  value={item.food_name}
                  onChange={(e) =>
                    updateItem(index, "food_name", e.target.value)
                  }
                  placeholder="Example: Vegetable Rice"
                  required
                />
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  min="0.01"
                  step="any"
                  value={item.quantity}
                  onChange={(e) =>
                    updateItem(index, "quantity", e.target.value)
                  }
                  placeholder="Enter quantity"
                  required
                />
              </label>

              <label>
                Unit
                <select
                  value={item.unit}
                  onChange={(e) =>
                    updateItem(index, "unit", e.target.value)
                  }
                >
                  <option>Plates</option>
                  <option>Pieces</option>
                  <option>Packets</option>
                  <option>Kg</option>
                  <option>Litres</option>
                  <option>Boxes</option>
                  <option>Other</option>
                </select>
              </label>

              <button
                type="button"
                className="remove-food"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
                title="Remove food item"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}

          <button
            type="button"
            className="add-food-button"
            onClick={addItem}
          >
            <Plus size={17} /> Add Another Food
          </button>
        </section>

        <section className="order-section">
          <h3>Order Expiry</h3>
          <p>Choose how long this order should remain available.</p>

          <label>
            Expiry After (Hours)
            <select
              value={expiryHours}
              onChange={(e) => setExpiryHours(e.target.value)}
              disabled={!settingsLoaded || loading}
              required
            >
              {expirySettings.allowed_expiry_hours.map((hours) => (
                <option key={hours} value={hours}>
                  {hours} {hours === 1 ? "Hour" : "Hours"}
                  {hours === expirySettings.default_expiry_hours
                    ? " (Default)"
                    : ""}
                </option>
              ))}
            </select>
          </label>

          <small>
            {settingsLoaded
              ? `Admin configured default: ${expirySettings.default_expiry_hours} hours.`
              : "Loading expiry settings..."}
          </small>
        </section>

        <section className="order-section">
          <h3>
            <MapPin size={19} /> Pickup Address
          </h3>

          <label className="same-address-option">
            <input
              type="checkbox"
              checked={sameAddress}
              onChange={(e) => {
                const checked = e.target.checked;
                setSameAddress(checked);

                setPickup(
                  checked
                    ? {
                        address: hotel.address || "",
                        district: hotel.district || "",
                        state: hotel.state || "",
                        pincode: hotel.pincode || "",
                        landmark: hotel.landmark || "",
                      }
                    : {
                        address: "",
                        district: "",
                        state: "",
                        pincode: "",
                        landmark: "",
                      }
                );
              }}
            />
            Pickup address is the same as hotel address
          </label>

          {sameAddress ? (
            <div className="hotel-address">
              <strong>{hotel.full_name || "Restaurant"}</strong>
              <p>{hotel.address}</p>
              <p>
                {[hotel.district, hotel.state, hotel.pincode]
                  .filter(Boolean)
                  .join(", ")}
              </p>
              {hotel.landmark && (
                <p>Landmark: {hotel.landmark}</p>
              )}
            </div>
          ) : (
            <div className="order-grid">
              <label className="order-wide">
                Pickup Address *
                <textarea
                  name="address"
                  value={pickup.address}
                  onChange={updatePickup}
                  required
                />
              </label>

              <label>
                District *
                <input
                  name="district"
                  value={pickup.district}
                  onChange={updatePickup}
                  required
                />
              </label>

              <label>
                State *
                <input
                  name="state"
                  value={pickup.state}
                  onChange={updatePickup}
                  required
                />
              </label>

              <label>
                Pincode *
                <input
                  name="pincode"
                  value={pickup.pincode}
                  onChange={updatePickup}
                  maxLength="6"
                  pattern="[0-9]{6}"
                  required
                />
              </label>

              <label>
                Landmark
                <input
                  name="landmark"
                  value={pickup.landmark}
                  onChange={updatePickup}
                />
              </label>
            </div>
          )}
        </section>

        <section className="order-section">
          <h3>
            <User size={19} /> Responsible Persons
          </h3>
          <p>
            These contacts will be shared with the volunteer who accepts
            this order.
          </p>

          <div className="contact-person">
            <h4>Person 1 – Restaurant Owner</h4>

            <div className="order-grid">
              <label>
                Owner Name
                <input value={hotel.owner_name || ""} disabled />
              </label>

              <label>
                Owner Mobile
                <input value={hotel.owner_mobile || ""} disabled />
              </label>
            </div>

            <small>
              Automatically taken from your restaurant profile.
            </small>
          </div>

          <div className="contact-person">
            <h4>Person 2</h4>

            <div className="order-grid">
              <label>
                Name
                <input
                  value={person2.name}
                  onChange={(e) =>
                    setPerson2({ ...person2, name: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Mobile Number
                <input
                  type="tel"
                  value={person2.mobile}
                  onChange={(e) =>
                    setPerson2({ ...person2, mobile: e.target.value })
                  }
                  required
                />
              </label>
            </div>
          </div>

          <div className="contact-person">
            <h4>Person 3</h4>

            <div className="order-grid">
              <label>
                Name
                <input
                  value={person3.name}
                  onChange={(e) =>
                    setPerson3({ ...person3, name: e.target.value })
                  }
                  required
                />
              </label>

              <label>
                Mobile Number
                <input
                  type="tel"
                  value={person3.mobile}
                  onChange={(e) =>
                    setPerson3({ ...person3, mobile: e.target.value })
                  }
                  required
                />
              </label>
            </div>
          </div>
        </section>

        <button
          type="submit"
          className="create-order-button"
          disabled={loading || !settingsLoaded}
        >
          {loading ? "Creating Order..." : "Create Food Order"}
        </button>
      </form>
    </div>
  );
}

export default AddFoodOrder;
