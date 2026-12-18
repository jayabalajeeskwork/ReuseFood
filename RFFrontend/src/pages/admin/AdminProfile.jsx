
import { useEffect, useState } from "react";
import { User, Lock, Save } from "lucide-react";
import api from "../../services/api";
import "./AdminProfile.css";

function AdminProfile() {
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    role: "",
    date_joined: "",
  });

  const [password, setPassword] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await api.get("users/admin/profile/");
      setProfile(response.data);
    } catch {
      setError("Unable to load profile.");
    } finally {
      setLoading(false);
    }
  };

  const handleProfileChange = (e) => {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPassword({
      ...password,
      [e.target.name]: e.target.value,
    });
  };

  const updateProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    try {
      const response = await api.patch("users/admin/profile/", {
        full_name: profile.full_name,
        email: profile.email,
      });

      setProfile(response.data);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.email?.[0] ||
        err.response?.data?.full_name?.[0] ||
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
      const response = await api.post("users/change-password/", password);

      setMessage(response.data.message || "Password changed successfully.");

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
        "Unable to change password."
      );
    }
  };

  if (loading) {
    return <p className="profile-loading">Loading profile...</p>;
  }

  return (
    <div className="admin-profile">
      <div className="profile-heading">
        <h2>My Profile</h2>
        <p>Manage your administrator account information.</p>
      </div>

      {message && <div className="profile-success">{message}</div>}
      {error && <div className="profile-error">{error}</div>}

      <div className="profile-card">
        <div className="profile-card-heading">
          <User size={21} />
          <div>
            <h3>Personal Information</h3>
            <p>Update your account details.</p>
          </div>
        </div>

        <form onSubmit={updateProfile}>
          <div className="profile-form-grid">
            <div className="profile-field">
              <label>Full Name</label>
              <input
                type="text"
                name="full_name"
                value={profile.full_name}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="profile-field">
              <label>Email Address</label>
              <input
                type="email"
                name="email"
                value={profile.email}
                onChange={handleProfileChange}
                required
              />
            </div>

            <div className="profile-field">
              <label>Role</label>
              <input value={profile.role} disabled />
            </div>

            <div className="profile-field">
              <label>Registered Date</label>
              <input
                value={
                  profile.date_joined
                    ? new Date(profile.date_joined).toLocaleDateString()
                    : ""
                }
                disabled
              />
            </div>
          </div>

          <button className="profile-save-button" type="submit">
            <Save size={17} /> Save Changes
          </button>
        </form>
      </div>

      <div className="profile-card">
        <div className="profile-card-heading">
          <Lock size={21} />
          <div>
            <h3>Change Password</h3>
            <p>Update your account password securely.</p>
          </div>
        </div>

        <form onSubmit={changePassword}>
          <div className="profile-form-grid">
            <div className="profile-field">
              <label>Current Password</label>
              <input
                type="password"
                name="old_password"
                value={password.old_password}
                onChange={handlePasswordChange}
                required
              />
            </div>

            <div className="profile-field">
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

            <div className="profile-field">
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

          <button className="profile-save-button" type="submit">
            <Lock size={17} /> Change Password
          </button>
        </form>
      </div>
    </div>
  );
}

export default AdminProfile;
