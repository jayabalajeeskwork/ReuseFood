
import { useEffect, useState } from "react";
import { User, Lock, Save, ShieldCheck, MapPin, Car } from "lucide-react";
import api from "../../services/api";
import "./VolunteerProfile.css";

function VolunteerProfile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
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
      const response = await api.get("users/volunteer/profile/");
      setProfile((previous) => ({ ...previous, ...response.data }));
    } catch {
      setError("Unable to load volunteer profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    const { name, value, type, checked } = e.target;

    setProfile((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handlePasswordChange = (e) => {
    setPassword((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const payload = {
        full_name: profile.full_name,
        email: profile.email,
        phone: profile.phone,
        has_vehicle: profile.has_vehicle,
        vehicle_number: profile.has_vehicle ? profile.vehicle_number : "",
        club_name: profile.club_name,
        address: profile.address,
        district: profile.district,
        state: profile.state,
        pincode: profile.pincode,
        landmark: profile.landmark,
      };

      const response = await api.patch(
        "users/volunteer/profile/",
        payload
      );

      setProfile((previous) => ({
        ...previous,
        ...response.data,
      }));

      const user = JSON.parse(localStorage.getItem("user") || "{}");

      localStorage.setItem(
        "user",
        JSON.stringify({
          ...user,
          full_name: response.data.full_name,
          email: response.data.email,
        })
      );

      setMessage("Profile updated successfully.");
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.email?.[0] ||
        data?.full_name?.[0] ||
        data?.error ||
        "Unable to update profile."
      );
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (password.new_password !== password.confirm_password) {
      setError("New passwords do not match.");
      return;
    }

    try {
      const response = await api.post(
        "users/change-password/",
        password
      );

      setMessage(
        response.data.message || "Password changed successfully."
      );

      setPassword({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
    } catch (err) {
      const data = err.response?.data;

      setError(
        data?.error ||
        data?.old_password?.[0] ||
        data?.new_password?.[0] ||
        data?.confirm_password?.[0] ||
        "Unable to change password."
      );
    }
  };

  if (loading) {
    return <p className="volunteer-profile-loading">Loading profile...</p>;
  }

  return (
    <div className="volunteer-profile">
      <div className="volunteer-profile-heading">
        <h2>My Profile</h2>
        <p>Manage your volunteer account information.</p>
      </div>

      {message && (
        <div className="volunteer-profile-success">{message}</div>
      )}

      {error && (
        <div className="volunteer-profile-error">{error}</div>
      )}

      {/* Personal Information */}
      <div className="volunteer-profile-card">
        <div className="volunteer-profile-card-heading">
          <User size={21} />
          <div>
            <h3>Personal Information</h3>
            <p>View and update your personal details.</p>
          </div>
        </div>

        <form onSubmit={updateProfile}>
          <div className="volunteer-profile-grid">
            <div className="volunteer-profile-field">
              <label>Full Name</label>
              <input
                name="full_name"
                value={profile.full_name}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Phone Number</label>
              <input
                type="tel"
                name="phone"
                value={profile.phone}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Aadhaar Number</label>
              <input
                value={profile.aadhaar_number || ""}
                readOnly
                disabled
              />
              <small className="profile-private-note">
                <ShieldCheck size={14} />
                Private information. Cannot be edited here.
              </small>
            </div>

            <div className="volunteer-profile-field">
              <label>Club Name</label>
              <input
                name="club_name"
                value={profile.club_name || ""}
                onChange={handleProfileChange}
              />
            </div>
          </div>

          {/* Vehicle Information */}
          <h3 className="volunteer-section-title">
            <Car size={19} /> Vehicle Information
          </h3>

          <div className="volunteer-vehicle-option">
            <input
              type="checkbox"
              id="has_vehicle"
              name="has_vehicle"
              checked={!!profile.has_vehicle}
              onChange={handleProfileChange}
            />
            <label htmlFor="has_vehicle">I have a vehicle</label>
          </div>

          {profile.has_vehicle && (
            <div className="volunteer-profile-field vehicle-field">
              <label>Vehicle Number</label>
              <input
                name="vehicle_number"
                value={profile.vehicle_number || ""}
                onChange={handleProfileChange}
                required
              />
            </div>
          )}

          {/* Address Information */}
          <h3 className="volunteer-section-title">
            <MapPin size={19} /> Address Information
          </h3>

          <div className="volunteer-profile-grid">
            <div className="volunteer-profile-field">
              <label>Address</label>
              <input
                name="address"
                value={profile.address}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>District</label>
              <input
                name="district"
                value={profile.district}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>State</label>
              <input
                name="state"
                value={profile.state}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Pincode</label>
              <input
                name="pincode"
                value={profile.pincode}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Landmark</label>
              <input
                name="landmark"
                value={profile.landmark || ""}
                onChange={handleProfileChange}
              />
            </div>
          </div>

          <button className="volunteer-profile-button" type="submit">
            <Save size={17} /> Save Changes
          </button>
        </form>
      </div>

      {/* Change Password */}
      <div className="volunteer-profile-card">
        <div className="volunteer-profile-card-heading">
          <Lock size={21} />
          <div>
            <h3>Change Password</h3>
            <p>Update your account password securely.</p>
          </div>
        </div>

        <form onSubmit={changePassword}>
          <div className="volunteer-profile-grid">
            <div className="volunteer-profile-field">
              <label>Current Password</label>
              <input
                type="password"
                name="old_password"
                value={password.old_password}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>New Password</label>
              <input
                type="password"
                name="new_password"
                value={password.new_password}
                onChange={handlePasswordChange}
                minLength="8"
                required
              />
            </div>

            <div className="volunteer-profile-field">
              <label>Confirm New Password</label>
              <input
                type="password"
                name="confirm_password"
                value={password.confirm_password}
                onChange={handlePasswordChange}
                minLength="8"
                required
              />
            </div>
          </div>

          <button className="volunteer-profile-button" type="submit">
            <Lock size={17} /> Change Password
          </button>
        </form>
      </div>
    </div>
  );
}

export default VolunteerProfile;
