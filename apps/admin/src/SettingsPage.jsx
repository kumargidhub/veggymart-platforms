
import { useEffect, useState } from "react";
import {
  Store,
  MapPin,
  Clock,
  CreditCard,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw,
  Save,
} from "lucide-react";
import { supabase } from "./lib/supabase";

const DEFAULT_SETTINGS = {
  store_name: "VeggyMart",
  phone: "",
  email: "",
  address: "",
  city: "Warangal",
  state: "Telangana",
  opening_time: "09:00",
  closing_time: "21:00",
  store_active: true,
  cod_enabled: true,
  online_payment_enabled: false,
};

const TABS = [
  { id: "general", label: "General", icon: Store },
  { id: "delivery", label: "Delivery Zones", icon: MapPin },
  { id: "hours", label: "Operating Hours", icon: Clock },
  { id: "payments", label: "Payments", icon: CreditCard },
];

const inputStyle = {
  width: "100%",
  padding: "11px 12px",
  border: "1px solid #dce3de",
  borderRadius: "8px",
  fontSize: "14px",
  boxSizing: "border-box",
  background: "#fff",
};

const labelStyle = {
  display: "block",
  fontSize: "14px",
  fontWeight: 600,
  color: "#315344",
  marginBottom: "7px",
};

const cardStyle = {
  background: "#fff",
  border: "1px solid #e5ebe6",
  borderRadius: "14px",
  padding: "24px",
  marginBottom: "20px",
};

function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [zones, setZones] = useState([]);
  const [zoneForm, setZoneForm] = useState({
    name: "",
    city: "",
    state: "Telangana",
    postal_codes: "",
    delivery_fee: "0",
    minimum_order_amount: "0",
    estimated_delivery_minutes: "",
    is_active: true,
  });

  const [editingZone, setEditingZone] = useState(null);
  const [showZoneForm, setShowZoneForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    setLoading(true);
    setError("");

    const [settingsResult, zonesResult] = await Promise.all([
      supabase.from("store_settings").select("*"),
      supabase
        .from("delivery_zones")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (settingsResult.error) {
      setError(settingsResult.error.message);
      setLoading(false);
      return;
    }

    if (zonesResult.error) {
      setError(zonesResult.error.message);
      setLoading(false);
      return;
    }

    const savedSettings = { ...DEFAULT_SETTINGS };

    (settingsResult.data || []).forEach(row => {
      if (row.setting_key in DEFAULT_SETTINGS) {
        const value = row.setting_value;

        savedSettings[row.setting_key] =
          value && typeof value === "object" && "value" in value
            ? value.value
            : value;
      }
    });

    setSettings(savedSettings);
    setZones(zonesResult.data || []);
    setLoading(false);
  }

  function updateSetting(e) {
    const { name, value, type, checked } = e.target;

    setSettings(previous => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveSettings(keys) {
    setSaving(true);
    setError("");
    setSuccess("");

    for (const key of keys) {
      const { data: existing, error: findError } = await supabase
        .from("store_settings")
        .select("id")
        .eq("setting_key", key)
        .limit(1);

      if (findError) {
        setError(findError.message);
        setSaving(false);
        return;
      }

      const payload = {
        setting_key: key,
        setting_value: settings[key],
        is_public: true,
        updated_at: new Date().toISOString(),
      };

      const query = existing?.length
        ? supabase
            .from("store_settings")
            .update(payload)
            .eq("id", existing[0].id)
        : supabase.from("store_settings").insert(payload);

      const { error: saveError } = await query;

      if (saveError) {
        setError(saveError.message);
        setSaving(false);
        return;
      }
    }

    setSaving(false);
    setSuccess("Settings saved successfully.");
  }

  function openCreateZone() {
    setEditingZone(null);
    setZoneForm({
      name: "",
      city: "",
      state: "Telangana",
      postal_codes: "",
      delivery_fee: "0",
      minimum_order_amount: "0",
      estimated_delivery_minutes: "",
      is_active: true,
    });
    setError("");
    setShowZoneForm(true);
  }

  function openEditZone(zone) {
    setEditingZone(zone.id);
    setZoneForm({
      name: zone.name || "",
      city: zone.city || "",
      state: zone.state || "",
      postal_codes: Array.isArray(zone.postal_codes)
        ? zone.postal_codes.join(", ")
        : "",
      delivery_fee: String(zone.delivery_fee ?? 0),
      minimum_order_amount: String(zone.minimum_order_amount ?? 0),
      estimated_delivery_minutes:
        zone.estimated_delivery_minutes ?? "",
      is_active: zone.is_active,
    });
    setError("");
    setShowZoneForm(true);
  }

  function updateZoneField(e) {
    const { name, value, type, checked } = e.target;

    setZoneForm(previous => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function saveZone(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (
      !zoneForm.name.trim() ||
      !zoneForm.city.trim() ||
      !zoneForm.state.trim()
    ) {
      setError("Enter the delivery zone name, city and state.");
      return;
    }

    const postalCodes = zoneForm.postal_codes
      .split(",")
      .map(code => code.trim())
      .filter(Boolean);

    const payload = {
      name: zoneForm.name.trim(),
      city: zoneForm.city.trim(),
      state: zoneForm.state.trim(),
      postal_codes: postalCodes,
      delivery_fee: Number(zoneForm.delivery_fee),
      minimum_order_amount: Number(zoneForm.minimum_order_amount),
      estimated_delivery_minutes:
        zoneForm.estimated_delivery_minutes === ""
          ? null
          : Number(zoneForm.estimated_delivery_minutes),
      is_active: zoneForm.is_active,
      updated_at: new Date().toISOString(),
    };

    if (
      !Number.isFinite(payload.delivery_fee) ||
      payload.delivery_fee < 0 ||
      !Number.isFinite(payload.minimum_order_amount) ||
      payload.minimum_order_amount < 0
    ) {
      setError("Enter valid delivery fee and minimum order amounts.");
      return;
    }

    setSaving(true);

    const query = editingZone
      ? supabase
          .from("delivery_zones")
          .update(payload)
          .eq("id", editingZone)
      : supabase.from("delivery_zones").insert(payload);

    const { error: saveError } = await query;

    setSaving(false);

    if (saveError) {
      setError(saveError.message);
      return;
    }

    setShowZoneForm(false);
    setSuccess(editingZone ? "Delivery zone updated." : "Delivery zone created.");
    await loadZones();
  }

  async function loadZones() {
    const { data, error: loadError } = await supabase
      .from("delivery_zones")
      .select("*")
      .order("created_at", { ascending: false });

    if (loadError) {
      setError(loadError.message);
      return;
    }

    setZones(data || []);
  }

  async function deleteZone(id) {
    if (!window.confirm("Delete this delivery zone?")) return;

    setError("");
    setSuccess("");

    const { error: deleteError } = await supabase
      .from("delivery_zones")
      .delete()
      .eq("id", id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setSuccess("Delivery zone deleted.");
    await loadZones();
  }

  if (loading) {
    return <div style={{ padding: "30px" }}>Loading settings...</div>;
  }

  return (
    <section style={{ maxWidth: "1200px", margin: "0 auto" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap",
          marginBottom: "24px",
        }}
      >
        <div>
          <h1 style={{ color: "#174f3b", margin: "0 0 8px" }}>
            Store Settings
          </h1>
          <p style={{ color: "#7b8580", margin: 0 }}>
            Configure your store, delivery areas and payment options.
          </p>
        </div>

        <button
          type="button"
          onClick={loadSettings}
          style={{
            ...inputStyle,
            width: "auto",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <RefreshCw size={17} /> Refresh
        </button>
      </div>

      {error && (
        <div style={messageStyle("error")}>{error}</div>
      )}

      {success && (
        <div style={messageStyle("success")}>{success}</div>
      )}

      <div
        style={{
          display: "flex",
          gap: "8px",
          flexWrap: "wrap",
          marginBottom: "22px",
        }}
      >
        {TABS.map(tab => {
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setError("");
                setSuccess("");
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "12px 17px",
                borderRadius: "9px",
                border: "1px solid",
                borderColor:
                  activeTab === tab.id ? "#1b6547" : "#dce3de",
                background:
                  activeTab === tab.id ? "#e8f3eb" : "#fff",
                color: "#174f3b",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Icon size={17} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === "general" && (
        <div style={cardStyle}>
          <h2 style={sectionHeading}>General Store Information</h2>

          <div style={formGrid}>
            <Field label="Store Name">
              <input
                style={inputStyle}
                name="store_name"
                value={settings.store_name}
                onChange={updateSetting}
              />
            </Field>

            <Field label="Contact Phone">
              <input
                style={inputStyle}
                name="phone"
                value={settings.phone}
                onChange={updateSetting}
                placeholder="Enter store phone number"
              />
            </Field>

            <Field label="Contact Email">
              <input
                style={inputStyle}
                type="email"
                name="email"
                value={settings.email}
                onChange={updateSetting}
                placeholder="Enter store email"
              />
            </Field>

            <Field label="City">
              <input
                style={inputStyle}
                name="city"
                value={settings.city}
                onChange={updateSetting}
              />
            </Field>

            <Field label="State">
              <input
                style={inputStyle}
                name="state"
                value={settings.state}
                onChange={updateSetting}
              />
            </Field>

            <Field label="Store Address">
              <input
                style={inputStyle}
                name="address"
                value={settings.address}
                onChange={updateSetting}
                placeholder="Enter complete store address"
              />
            </Field>
          </div>

          <label style={checkboxLabel}>
            <input
              type="checkbox"
              name="store_active"
              checked={Boolean(settings.store_active)}
              onChange={updateSetting}
            />
            Store is active and accepting orders
          </label>

          <SaveButton
            saving={saving}
            onClick={() =>
              saveSettings([
                "store_name",
                "phone",
                "email",
                "city",
                "state",
                "address",
                "store_active",
              ])
            }
          />
        </div>
      )}

      {activeTab === "hours" && (
        <div style={cardStyle}>
          <h2 style={sectionHeading}>Operating Hours</h2>
          <p style={{ color: "#7b8580" }}>
            Set the hours during which customers can place orders.
          </p>

          <div style={formGrid}>
            <Field label="Opening Time">
              <input
                style={inputStyle}
                type="time"
                name="opening_time"
                value={settings.opening_time}
                onChange={updateSetting}
              />
            </Field>

            <Field label="Closing Time">
              <input
                style={inputStyle}
                type="time"
                name="closing_time"
                value={settings.closing_time}
                onChange={updateSetting}
              />
            </Field>
          </div>

          <SaveButton
            saving={saving}
            onClick={() =>
              saveSettings(["opening_time", "closing_time"])
            }
          />
        </div>
      )}

      {activeTab === "payments" && (
        <div style={cardStyle}>
          <h2 style={sectionHeading}>Payment Methods</h2>
          <p style={{ color: "#7b8580" }}>
            Choose which payment methods are available at checkout.
          </p>

          <label style={checkboxLabel}>
            <input
              type="checkbox"
              name="cod_enabled"
              checked={Boolean(settings.cod_enabled)}
              onChange={updateSetting}
            />
            Cash on Delivery (COD)
          </label>

          <label style={checkboxLabel}>
            <input
              type="checkbox"
              name="online_payment_enabled"
              checked={Boolean(settings.online_payment_enabled)}
              onChange={updateSetting}
            />
            Online Payments
          </label>

          <p style={{ color: "#8a938e", fontSize: "13px" }}>
            Enabling online payments here only stores the setting.
            Your payment gateway must also be configured before checkout
            can accept online payments.
          </p>

          <SaveButton
            saving={saving}
            onClick={() =>
              saveSettings(["cod_enabled", "online_payment_enabled"])
            }
          />
        </div>
      )}

      {activeTab === "delivery" && (
        <>
          <div
            style={{
              ...cardStyle,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 style={{ ...sectionHeading, marginBottom: "6px" }}>
                Delivery Zones
              </h2>
              <p style={{ color: "#7b8580", margin: 0 }}>
                Manage delivery cities, postal codes and charges.
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateZone}
              style={primaryButton}
            >
              <Plus size={17} /> Add Delivery Zone
            </button>
          </div>

          <div style={cardStyle}>
            {zones.length === 0 ? (
              <div style={{ textAlign: "center", padding: "45px 15px" }}>
                <MapPin size={38} color="#8b9991" />
                <h3 style={{ color: "#174f3b" }}>
                  No delivery zones configured
                </h3>
                <p style={{ color: "#7b8580" }}>
                  Add your first delivery zone to configure service areas.
                </p>
              </div>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table style={tableStyle}>
                  <thead>
                    <tr>
                      <th style={thStyle}>Zone</th>
                      <th style={thStyle}>Postal Codes</th>
                      <th style={thStyle}>Delivery Fee</th>
                      <th style={thStyle}>Minimum Order</th>
                      <th style={thStyle}>ETA</th>
                      <th style={thStyle}>Status</th>
                      <th style={thStyle}>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {zones.map(zone => (
                      <tr key={zone.id}>
                        <td style={tdStyle}>
                          <strong>{zone.name}</strong>
                          <small style={subText}>
                            {zone.city}, {zone.state}
                          </small>
                        </td>

                        <td style={tdStyle}>
                          {Array.isArray(zone.postal_codes)
                            ? zone.postal_codes.join(", ") || "All"
                            : "—"}
                        </td>

                        <td style={tdStyle}>₹{zone.delivery_fee}</td>
                        <td style={tdStyle}>₹{zone.minimum_order_amount}</td>

                        <td style={tdStyle}>
                          {zone.estimated_delivery_minutes
                            ? `${zone.estimated_delivery_minutes} min`
                            : "—"}
                        </td>

                        <td style={tdStyle}>
                          <span
                            style={{
                              color: zone.is_active ? "#18794e" : "#b54747",
                              fontWeight: 600,
                            }}
                          >
                            {zone.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td style={tdStyle}>
                          <button
                            type="button"
                            onClick={() => openEditZone(zone)}
                            title="Edit"
                            style={iconButton}
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            type="button"
                            onClick={() => deleteZone(zone.id)}
                            title="Delete"
                            style={{ ...iconButton, color: "#c24141" }}
                          >
                            <Trash2 size={17} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {showZoneForm && (
        <div style={modalBackdrop}>
          <form style={modalStyle} onSubmit={saveZone}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "22px",
              }}
            >
              <div>
                <h2 style={{ margin: 0, color: "#174f3b" }}>
                  {editingZone ? "Edit Delivery Zone" : "Add Delivery Zone"}
                </h2>
                <p style={{ color: "#7b8580", marginBottom: 0 }}>
                  Configure the delivery area and charges.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowZoneForm(false)}
                style={iconButton}
              >
                <X />
              </button>
            </div>

            <div style={formGrid}>
              <Field label="Zone Name *">
                <input
                  style={inputStyle}
                  name="name"
                  value={zoneForm.name}
                  onChange={updateZoneField}
                  placeholder="e.g. Warangal City"
                  required
                />
              </Field>

              <Field label="City *">
                <input
                  style={inputStyle}
                  name="city"
                  value={zoneForm.city}
                  onChange={updateZoneField}
                  required
                />
              </Field>

              <Field label="State *">
                <input
                  style={inputStyle}
                  name="state"
                  value={zoneForm.state}
                  onChange={updateZoneField}
                  required
                />
              </Field>

              <Field label="Postal Codes">
                <input
                  style={inputStyle}
                  name="postal_codes"
                  value={zoneForm.postal_codes}
                  onChange={updateZoneField}
                  placeholder="506001, 506002"
                />
                <small style={subText}>
                  Separate multiple postal codes with commas.
                </small>
              </Field>

              <Field label="Delivery Fee (₹) *">
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  name="delivery_fee"
                  value={zoneForm.delivery_fee}
                  onChange={updateZoneField}
                  required
                />
              </Field>

              <Field label="Minimum Order Amount (₹) *">
                <input
                  style={inputStyle}
                  type="number"
                  min="0"
                  step="0.01"
                  name="minimum_order_amount"
                  value={zoneForm.minimum_order_amount}
                  onChange={updateZoneField}
                  required
                />
              </Field>

              <Field label="Estimated Delivery (Minutes)">
                <input
                  style={inputStyle}
                  type="number"
                  min="1"
                  name="estimated_delivery_minutes"
                  value={zoneForm.estimated_delivery_minutes}
                  onChange={updateZoneField}
                  placeholder="e.g. 45"
                />
              </Field>
            </div>

            <label style={checkboxLabel}>
              <input
                type="checkbox"
                name="is_active"
                checked={zoneForm.is_active}
                onChange={updateZoneField}
              />
              This delivery zone is active
            </label>

            {error && <div style={messageStyle("error")}>{error}</div>}

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "22px",
              }}
            >
              <button
                type="button"
                onClick={() => setShowZoneForm(false)}
                style={secondaryButton}
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                style={primaryButton}
              >
                <Save size={17} />
                {saving ? "Saving..." : "Save Delivery Zone"}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}

function Field({ label, children }) {
  return (
    <label style={{ display: "block", minWidth: 0 }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </label>
  );
}

function SaveButton({ saving, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={saving}
      style={{ ...primaryButton, marginTop: "24px" }}
    >
      <Save size={17} />
      {saving ? "Saving..." : "Save Changes"}
    </button>
  );
}

function messageStyle(type) {
  return {
    padding: "12px 15px",
    borderRadius: "8px",
    marginBottom: "16px",
    background: type === "error" ? "#fff0ef" : "#e9f7ee",
    color: type === "error" ? "#b33b32" : "#18794e",
    fontSize: "14px",
  };
}

const sectionHeading = {
  color: "#174f3b",
  margin: "0 0 22px",
  fontSize: "20px",
};

const formGrid = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
  gap: "20px",
};

const checkboxLabel = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  marginTop: "22px",
  color: "#315344",
  fontSize: "14px",
  fontWeight: 500,
};

const primaryButton = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "11px 17px",
  border: "none",
  borderRadius: "8px",
  background: "#185b41",
  color: "#fff",
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButton = {
  padding: "11px 17px",
  border: "1px solid #dce3de",
  borderRadius: "8px",
  background: "#fff",
  color: "#315344",
  cursor: "pointer",
};

const iconButton = {
  border: "none",
  background: "transparent",
  color: "#315344",
  cursor: "pointer",
  padding: "7px",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  textAlign: "left",
  fontSize: "14px",
};

const thStyle = {
  padding: "13px 12px",
  background: "#f5f8f5",
  color: "#315344",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "14px 12px",
  borderBottom: "1px solid #edf1ed",
  color: "#46574d",
  verticalAlign: "middle",
};

const subText = {
  display: "block",
  color: "#87928b",
  fontSize: "12px",
  marginTop: "5px",
};

const modalBackdrop = {
  position: "fixed",
  inset: 0,
  zIndex: 1000,
  background: "rgba(0,0,0,0.45)",
  display: "grid",
  placeItems: "center",
  padding: "20px",
};

const modalStyle = {
  width: "100%",
  maxWidth: "720px",
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#fff",
  borderRadius: "14px",
  padding: "25px",
  boxSizing: "border-box",
};

export default SettingsPage;
