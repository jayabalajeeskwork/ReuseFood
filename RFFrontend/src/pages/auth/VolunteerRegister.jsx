import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../services/api";

function VolunteerRegister() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    aadhaar_number: "",
    has_vehicle: false,
    vehicle_number: "",
    club_name: "",
    address: "",
    district: "",
    state: "",
    pincode: "",
    landmark: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await api.post("auth/volunteer/register/", form);
      alert("Volunteer registration successful!");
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
        <h1>Volunteer Registration</h1>
        <p className="auth-subtitle">Join us in distributing surplus food.</p>

        {error && <p className="error-message">{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div>
              <label>Full Name</label>
              <input name="full_name" value={form.full_name} onChange={handleChange} required />
            </div>

            <div>
              <label>Email</label>
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </div>

            <div>
              <label>Phone Number</label>
              <input name="phone" value={form.phone} onChange={handleChange} required />
            </div>

            <div>
              <label>Password</label>
              <input type="password" name="password" value={form.password} onChange={handleChange} minLength="8" required />
            </div>

            <div>
              <label>Aadhaar Number</label>
              <input name="aadhaar_number" value={form.aadhaar_number} onChange={handleChange} maxLength="12" placeholder="12 digits" required />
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

            <div className="full-width">
              <label>Address</label>
              <textarea name="address" value={form.address} onChange={handleChange} required />
            </div>

            <div>
              <label>Landmark (Optional)</label>
              <input name="landmark" value={form.landmark} onChange={handleChange} />
            </div>

            <div>
              <label>Club Name (Optional)</label>
              <input name="club_name" value={form.club_name} onChange={handleChange} />
            </div>

            <div className="full-width vehicle-option">
              <label>
                <input type="checkbox" name="has_vehicle" checked={form.has_vehicle} onChange={handleChange} />
                I have a vehicle
              </label>
            </div>

            {form.has_vehicle && (
              <div>
                <label>Vehicle Number</label>
                <input name="vehicle_number" value={form.vehicle_number} onChange={handleChange} required />
              </div>
            )}
          </div>

          <button className="auth-button" disabled={loading}>
            {loading ? "Registering..." : "Register as Volunteer"}
          </button>
        </form>

        <p className="bottom-link">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default VolunteerRegister;