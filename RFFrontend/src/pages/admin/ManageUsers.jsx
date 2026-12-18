
import { useEffect, useState } from "react";
import { Search, Edit, Trash2, UserCheck, UserX } from "lucide-react";
import api from "../../services/api";

const volunteerFields = [
  ["full_name", "Full Name", "text"],
  ["email", "Email", "email"],
  ["phone", "Phone", "text"],
  ["address", "Address", "text"],
  ["district", "District", "text"],
  ["state", "State", "text"],
  ["pincode", "Pincode", "text"],
  ["landmark", "Landmark", "text"],
  ["vehicle_number", "Vehicle Number", "text"],
  ["club_name", "Club Name", "text"],
];

const restaurantFields = [
  ["full_name", "Restaurant Name", "text"],
  ["owner_name", "Owner Name", "text"],
  ["email", "Email", "email"],
  ["phone", "Restaurant Phone", "text"],
  ["owner_mobile", "Owner Mobile", "text"],
  ["founded_on", "Founded On", "date"],
  ["fssai_number", "FSSAI Number", "text"],
  ["address", "Address", "text"],
  ["district", "District", "text"],
  ["state", "State", "text"],
  ["pincode", "Pincode", "text"],
  ["landmark", "Landmark", "text"],
];

function ManageUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");

  async function fetchUsers() {
    setLoading(true);

    try {
      const response = await api.get("users/admin/manage/");
      setUsers(response.data.users || []);
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
        "Unable to load users. Check your admin login."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const name = user.full_name?.toLowerCase() || "";
    const email = user.email?.toLowerCase() || "";

    return (
      (name.includes(search.toLowerCase()) ||
        email.includes(search.toLowerCase())) &&
      (role === "ALL" || user.role === role)
    );
  });

  async function openEdit(user) {
    try {
      setMessage("");
      setPasswordMessage("");
      setNewPassword("");

      const response = await api.get(
        `users/admin/manage/${user.id}/`
      );

      setEditingUser(response.data);
    } catch (error) {
      setMessage(
        error.response?.data?.detail ||
        error.response?.data?.error ||
        "Unable to load user details."
      );
    }
  }

  function updateField(field, value) {
    setEditingUser((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function saveUser() {
    if (!editingUser) return;

    setSaving(true);
    setMessage("");

    try {
      const fields = editingUser.role === "VOLUNTEER"
        ? volunteerFields
        : restaurantFields;

      const payload = {};

      fields.forEach(([field]) => {
        if (editingUser[field] !== undefined) {
          payload[field] = editingUser[field];
        }
      });

      if (editingUser.role === "VOLUNTEER") {
        payload.has_vehicle = !!editingUser.has_vehicle;

        if (!editingUser.has_vehicle) {
          payload.vehicle_number = "";
        }
      }

      await api.patch(
        `users/admin/manage/${editingUser.id}/`,
        payload
      );

      setEditingUser(null);
      setMessage("User details updated successfully.");
      fetchUsers();
    } catch (error) {
      const errors = error.response?.data;
      const firstError = errors
        ? Object.values(errors).flat()[0]
        : null;

      setMessage(
        firstError || "Unable to update user details."
      );
    } finally {
      setSaving(false);
    }
  }

  async function changeUserPassword() {
    if (!newPassword || newPassword.length < 8) {
      setPasswordMessage(
        "Password must contain at least 8 characters."
      );
      return;
    }

    setChangingPassword(true);
    setPasswordMessage("");

    try {
      const response = await api.post(
        `users/admin/manage/${editingUser.id}/`,
        { new_password: newPassword }
      );

      setNewPassword("");
      setPasswordMessage(
        response.data.message || "Password changed successfully."
      );
    } catch (error) {
      const errorData = error.response?.data?.error;
      const errorText = Array.isArray(errorData)
        ? errorData.join(", ")
        : errorData || "Unable to change password.";

      setPasswordMessage(errorText);
    } finally {
      setChangingPassword(false);
    }
  }

  async function toggleStatus(user) {
    try {
      await api.patch(`users/admin/manage/${user.id}/`, {
        is_active: !user.is_active,
      });

      setMessage("Account status updated.");
      fetchUsers();
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
        error.response?.data?.detail ||
        "Unable to update account."
      );
    }
  }

  async function deleteUser(user) {
    if (!window.confirm(`Delete ${user.full_name}?`)) return;

    try {
      await api.delete(
        `users/admin/manage/${user.id}/delete/`
      );

      setMessage("User deleted successfully.");
      fetchUsers();
    } catch (error) {
      setMessage(
        error.response?.data?.error ||
        "Unable to delete user."
      );
    }
  }

  const fields = editingUser?.role === "VOLUNTEER"
    ? volunteerFields
    : restaurantFields;

  return (
    <section className="manage-users">
      <div className="manage-heading">
        <div>
          <h2>Manage Users</h2>
          <p>View and manage all registered accounts.</p>
        </div>
        <h3>Total: {users.length}</h3>
      </div>

      <div className="user-filters">
        <div className="user-search">
          <Search size={18} />
          <input
            placeholder="Search name or email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="ALL">All Roles</option>
          <option value="ADMIN">Admin</option>
          <option value="VOLUNTEER">Volunteer</option>
          <option value="RESTAURANT">Restaurant</option>
        </select>
      </div>

      {message && <p className="user-message">{message}</p>}

      {loading ? (
        <p>Loading users...</p>
      ) : (
        <div className="user-table-wrapper">
          <table className="user-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Phone</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.map((user) => (
                <tr key={user.id}>
                  <td>{user.full_name}</td>
                  <td>{user.email}</td>
                  <td>
                    <span className={`role ${user.role.toLowerCase()}`}>
                      {user.role}
                    </span>
                  </td>
                  <td>{user.phone || "-"}</td>
                  <td>
                    <span className={user.is_active ? "active" : "inactive"}>
                      {user.is_active ? "Active" : "Disabled"}
                    </span>
                  </td>
                  <td>
                    {user.role !== "ADMIN" ? (
                      <div className="user-actions">
                        <button
                          title="Edit user"
                          onClick={() => openEdit(user)}
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          title={user.is_active ? "Disable user" : "Enable user"}
                          onClick={() => toggleStatus(user)}
                        >
                          {user.is_active
                            ? <UserX size={17} />
                            : <UserCheck size={17} />}
                        </button>

                        <button
                          title="Delete user"
                          className="delete-action"
                          onClick={() => deleteUser(user)}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ) : (
                      <span>-</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="6">No users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {editingUser && (
        <div className="edit-overlay">
          <div className="edit-form edit-user-form">
            <h3>
              Edit {editingUser.role === "VOLUNTEER"
                ? "Volunteer"
                : "Restaurant"}
            </h3>

            <p className="edit-role">
              Account role: {editingUser.role}
            </p>

            {fields.map(([field, label, type]) => (
              <div className="edit-field" key={field}>
                <label>{label}</label>
                <input
                  type={type}
                  value={editingUser[field] ?? ""}
                  onChange={(e) =>
                    updateField(field, e.target.value)
                  }
                />
              </div>
            ))}

            {editingUser.role === "VOLUNTEER" && (
              <label className="vehicle-check">
                <input
                  type="checkbox"
                  checked={!!editingUser.has_vehicle}
                  onChange={(e) =>
                    updateField("has_vehicle", e.target.checked)
                  }
                />
                Has Vehicle
              </label>
            )}

            <div className="password-section">
              <h4>Change User Password</h4>

              <input
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />

              <button
                type="button"
                onClick={changeUserPassword}
                disabled={changingPassword}
              >
                {changingPassword ? "Changing..." : "Change Password"}
              </button>

              {passwordMessage && (
                <p className="password-message">
                  {passwordMessage}
                </p>
              )}
            </div>

            <div className="edit-buttons">
              <button
                onClick={() => {
                  setEditingUser(null);
                  setNewPassword("");
                  setPasswordMessage("");
                }}
                disabled={saving || changingPassword}
              >
                Cancel
              </button>

              <button onClick={saveUser} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default ManageUsers;
