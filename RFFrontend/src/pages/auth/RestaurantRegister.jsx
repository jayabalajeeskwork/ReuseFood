import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";

function RestaurantRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    owner_name: "",
    email: "",
    phone: "",
    owner_mobile: "",
    password: "",
    founded_on: "",
    fssai_number: "",
    address: "",
    district: "",
    state: "",
    pincode: "",
    landmark: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("auth/restaurant/register/", form);
      alert("Restaurant registration successful!");
      navigate("/login");
    } catch (err) {
      const data = err.response?.data;
      setError(
        typeof data === "object"
          ? Object.entries(data).map(([key, value]) =>
              `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
            ).join(" | ")
          : "Registration failed."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card register-card">
        <h1>Restaurant Registration</h1>
        <p className="auth-subtitle">Register your restaurant or catering service.</p>

        {error && <p className="error-message">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div>
              <label>Restaurant Name</label>
              <input name="full_name" value={form.full_name} onChange={handleChange} required />
            </div>

            <div>
              <label>Owner Name</label>
              <input name="owner_name" value={form.owner_name} onChange={handleChange} required />
            </div>

            <div>
              <label>Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </div>

            <div>
              <label>Password</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} minLength="8" required />
            </div>

            <div>
              <label>Restaurant Phone</label>
              <input name="phone" value={form.phone} onChange={handleChange} required />
            </div>

            <div>
              <label>Owner Mobile</label>
              <input name="owner_mobile" value={form.owner_mobile} onChange={handleChange} required />
            </div>

            <div>
              <label>Founded On</label>
              <input type="date" name="founded_on" value={form.founded_on} onChange={handleChange} required />
            </div>

            <div>
              <label>FSSAI Number</label>
              <input name="fssai_number" value={form.fssai_number} onChange={handleChange} required />
            </div>

            <div>
              <label>District</label>
              <input name="district" value={form.district} onChange={handleChange} required />
            </div>

            <div>
              <label>State</label>
              <input name="state" value={form.state} onChange={handleChange} required />
            </div>

            <div>
              <label>Pincode</label>
              <input name="pincode" value={form.pincode} onChange={handleChange} maxLength="6" required />
            </div>

            <div>
              <label>Landmark (Optional)</label>
              <input name="landmark" value={form.landmark} onChange={handleChange} />
            </div>

            <div className="full-width">
              <label>Restaurant Address</label>
              <textarea name="address" value={form.address} onChange={handleChange} required />
            </div>
          </div>

          <button className="auth-button" disabled={loading}>
            {loading ? "Registering..." : "Register Restaurant"}
          </button>
        </form>

        <p className="bottom-link">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default RestaurantRegister;