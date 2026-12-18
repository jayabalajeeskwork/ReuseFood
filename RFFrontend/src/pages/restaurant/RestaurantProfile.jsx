
import { useEffect, useState } from "react";
import { User, Lock, Save } from "lucide-react";
import api from "../../services/api";
import "./RestaurantProfile.css";

function RestaurantProfile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    owner_name: "",
    phone: "",
    owner_mobile: "",
    founded_on: "",
    fssai_number: "",
    address: "",
    district: "",
    state: "",
    pincode: "",
    landmark: "",
  });

  const [password, setPassword] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get("users/restaurant/profile/");
      setProfile((previous) => ({ ...previous, ...response.data }));
    } catch (err) {
      setError("Unable to load restaurant profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setProfile({ ...profile, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e) => {
    setPassword({ ...password, [e.target.name]: e.target.value });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      await api.patch("users/restaurant/profile/", profile);
      setMessage("Profile updated successfully.");
    } catch (err) {
      const data = err.response?.data;
      setError(
        typeof data === "object"
          ? Object.entries(data).map(([key, value]) =>
              `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
            ).join(" | ")
          : "Unable to update profile."
      );
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (password.new_password !== password.confirm_password) {
      setError("New password and confirm password do not match.");
      return;
    }

    try {
      await api.post("users/change-password/", password);
      setMessage("Password changed successfully.");
      setPassword({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      const data = err.response?.data;
      setError(
        typeof data === "object"
          ? Object.values(data).flat().join(" ")
          : "Unable to change password."
      );
    }
  };

  if (loading) return <p>Loading profile...</p>;

  return (
    <div className="restaurant-profile">
      <h2><User size={23} /> My Profile</h2>
      <p className="restaurant-profile-subtitle">
        Manage your restaurant account information.
      </p>

      {message && <div className="restaurant-success">{message}</div>}
      {error && <div className="restaurant-error">{error}</div>}

      <form onSubmit={saveProfile}>
        <section className="restaurant-profile-section">
          <h3>Restaurant Information</h3>
          <p>Update your restaurant and owner details.</p>

          <div className="restaurant-profile-grid">
            <label>
              Restaurant Name
              <input name="full_name" value={profile.full_name} onChange={handleChange} required />
            </label>

            <label>
              Email Address
              <input type="email" name="email" value={profile.email} onChange={handleChange} required />
            </label>

            <label>
              Owner Name
              <input name="owner_name" value={profile.owner_name} onChange={handleChange} required />
            </label>

            <label>
              Restaurant Phone Number
              <input name="phone" value={profile.phone} onChange={handleChange} required />
            </label>

            <label>
              Owner Mobile Number
              <input name="owner_mobile" value={profile.owner_mobile} onChange={handleChange} required />
            </label>

            <label>
              Founded On
              <input type="date" name="founded_on" value={profile.founded_on || ""} onChange={handleChange} />
            </label>

            <label>
              FSSAI Number
              <input name="fssai_number" value={profile.fssai_number} onChange={handleChange} required />
            </label>
          </div>
        </section>

        <section className="restaurant-profile-section">
          <h3>Address Information</h3>

          <div className="restaurant-profile-grid">
            <label className="restaurant-full-width">
              Address
              <textarea name="address" value={profile.address} onChange={handleChange} required />
            </label>

            <label>
              District
              <input name="district" value={profile.district} onChange={handleChange} required />
            </label>

            <label>
              State
              <input name="state" value={profile.state} onChange={handleChange} required />
            </label>

            <label>
              Pincode
              <input name="pincode" value={profile.pincode} onChange={handleChange} required />
            </label>

            <label>
              Landmark
              <input name="landmark" value={profile.landmark || ""} onChange={handleChange} />
            </label>
          </div>
        </section>

        <button className="restaurant-save-button" type="submit">
          <Save size={17} /> Save Changes
        </button>
      </form>

      <form className="restaurant-profile-section restaurant-password-section" onSubmit={changePassword}>
        <h3><Lock size={20} /> Change Password</h3>
        <p>Update your account password securely.</p>

        <div className="restaurant-profile-grid">
          <label>
            Current Password
            <input type="password" name="old_password" value={password.old_password} onChange={handlePasswordChange} required />
          </label>

          <label>
            New Password
            <input type="password" name="new_password" value={password.new_password} onChange={handlePasswordChange} minLength="8" required />
          </label>

          <label>
            Confirm New Password
            <input type="password" name="confirm_password" value={password.confirm_password} onChange={handlePasswordChange} minLength="8" required />
          </label>
        </div>

        <button className="restaurant-save-button" type="submit">
          Change Password
        </button>
      </form>
    </div>
  );
}

export default RestaurantProfile;
