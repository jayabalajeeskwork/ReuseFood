
import { useEffect, useState } from "react";
import { Save, RefreshCw, Settings as SettingsIcon } from "lucide-react";
import api from "../../services/api";
import "./Settings.css";

function Settings() {
  const [settings, setSettings] = useState({
    platform_name: "ReuseFood",
    contact_email: "",
    contact_phone: "",
    default_expiry_hours: 4,
    allowed_expiry_hours: [1, 2, 3, 4],
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function fetchSettings() {
    try {
      setLoading(true);
      setError("");
      setMessage("");

      const response = await api.get("orders/admin/settings/");
      const data = response.data;

      const allowed = [
        ...new Set(
          (data.allowed_expiry_hours || [])
            .map(Number)
            .filter((hour) => Number.isInteger(hour) && hour >= 1 && hour <= 4)
        ),
      ].sort((a, b) => a - b);

      const defaultExpiry = allowed.includes(
        Number(data.default_expiry_hours)
      )
        ? Number(data.default_expiry_hours)
        : allowed[0] || 4;

      setSettings({
        platform_name: data.platform_name || "ReuseFood",
        contact_email: data.contact_email || "",
        contact_phone: data.contact_phone || "",
        default_expiry_hours: defaultExpiry,
        allowed_expiry_hours: allowed.length ? allowed : [1, 2, 3, 4],
      });
    } catch (err) {
      setError(
        err.response?.data?.error || "Unable to load settings."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSettings();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]:
        name === "default_expiry_hours" ? Number(value) : value,
    }));

    setMessage("");
    setError("");
  }

  function handleExpiryChange(hour) {
    setSettings((previous) => {
      const exists = previous.allowed_expiry_hours.includes(hour);

      if (exists && previous.allowed_expiry_hours.length === 1) {
        setError("At least one expiry duration must remain selected.");
        return previous;
      }

      const updated = exists
        ? previous.allowed_expiry_hours.filter((item) => item !== hour)
        : [...previous.allowed_expiry_hours, hour];

      const sorted = updated.sort((a, b) => a - b);

      return {
        ...previous,
        allowed_expiry_hours: sorted,
        default_expiry_hours: sorted.includes(
          previous.default_expiry_hours
        )
          ? previous.default_expiry_hours
          : sorted[0],
      };
    });

    setMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!settings.allowed_expiry_hours.length) {
      setError("Select at least one allowed expiry duration.");
      return;
    }

    if (
      !settings.allowed_expiry_hours.includes(
        settings.default_expiry_hours
      )
    ) {
      setError("Default expiry must be one of the allowed durations.");
      return;
    }

    const payload = {
      ...settings,
      allowed_expiry_hours: [...settings.allowed_expiry_hours].sort(
        (a, b) => a - b
      ),
    };

    try {
      setSaving(true);

      const response = await api.put(
        "orders/admin/settings/",
        payload
      );

      if (response.data.settings) {
        setSettings(response.data.settings);
      }

      setMessage(
        response.data.message || "Settings saved successfully."
      );
    } catch (err) {
      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to save platform settings."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="settings-message">Loading settings...</div>;
  }

  return (
    <section className="settings-page">
      <div className="settings-heading">
        <div>
          <h2>
            <SettingsIcon size={23} /> Platform Settings
          </h2>
          <p>Manage your ReuseFood platform configuration.</p>
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          disabled={saving}
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {message && <div className="settings-success">{message}</div>}
      {error && <div className="settings-error">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className="settings-card">
          <h3>Platform Information</h3>
          <p>Configure the basic platform details.</p>

          <label>Platform Name</label>
          <input
            type="text"
            name="platform_name"
            value={settings.platform_name}
            onChange={handleChange}
            required
          />

          <label>Contact Email</label>
          <input
            type="email"
            name="contact_email"
            value={settings.contact_email}
            onChange={handleChange}
            placeholder="support@example.com"
          />

          <label>Contact Phone</label>
          <input
            type="tel"
            name="contact_phone"
            value={settings.contact_phone}
            onChange={handleChange}
            maxLength="15"
            placeholder="Enter contact number"
          />
        </div>

        <div className="settings-card">
          <h3>Donation Expiry Settings</h3>
          <p>Control how long food donations remain available.</p>

          <label>Default Expiry Duration</label>

          <select
            name="default_expiry_hours"
            value={settings.default_expiry_hours}
            onChange={handleChange}
            required
          >
            {settings.allowed_expiry_hours.map((hour) => (
              <option key={hour} value={hour}>
                {hour} {hour === 1 ? "Hour" : "Hours"}
              </option>
            ))}
          </select>

          <label>Allowed Expiry Durations</label>

          <div className="expiry-options">
            {[1, 2, 3, 4].map((hour) => (
              <label className="expiry-option" key={hour}>
                <input
                  type="checkbox"
                  checked={settings.allowed_expiry_hours.includes(hour)}
                  onChange={() => handleExpiryChange(hour)}
                  disabled={
                    settings.allowed_expiry_hours.length === 1 &&
                    settings.allowed_expiry_hours.includes(hour)
                  }
                />
                {hour} {hour === 1 ? "Hour" : "Hours"}
              </label>
            ))}
          </div>

          <small>
            Select the durations restaurants can choose. The default
            duration must be among the selected options.
          </small>
        </div>

        <div className="settings-actions">
          <button type="submit" disabled={saving}>
            <Save size={17} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </section>
  );
}

export default Settings;
