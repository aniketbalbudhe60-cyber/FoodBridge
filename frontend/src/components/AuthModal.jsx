import React, { useState } from "react";
import { X } from "lucide-react";

const QUICK_ACCOUNTS = [
  { label: "Donor", email: "donor@foodbridge.org", role: "DONOR" },
  { label: "NGO Shelter", email: "ngo@foodbridge.org", role: "NGO" },
  { label: "Volunteer", email: "volunteer@foodbridge.org", role: "VOLUNTEER" },
  { label: "Admin", email: "admin@foodbridge.org", role: "ADMIN" },
];

export default function AuthModal({ onClose, onLogin, onRegister, onQuickDemo }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "DONOR",
    organizationName: "",
    address: "MG Road, Bengaluru",
    capacityKg: 150,
    vehicleType: "VAN",
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (mode === "login") {
        await onLogin(form.email, form.password);
      } else {
        await onRegister({
          ...form,
          capacityKg: Number(form.capacityKg),
          latitude: 12.9716,
          longitude: 77.5946,
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title">
          <h2>{mode === "login" ? "Sign In to FoodBridge" : "Create Account"}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: "0.45rem" }}>
            Quick Role Switch (Demo / Seeded Accounts):
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
            {QUICK_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                className="btn btn-outline btn-sm"
                onClick={async () => {
                  await onQuickDemo(acc.email);
                  onClose();
                }}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="form-grid">
          {mode === "register" && (
            <>
              <div className="field">
                <label>Full Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Priya Nair"
                />
              </div>
              <div className="field">
                <label>Role</label>
                <select
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="DONOR">Food Donor (Restaurant / Caterer)</option>
                  <option value="NGO">NGO / Shelter</option>
                  <option value="VOLUNTEER">Volunteer Courier</option>
                </select>
              </div>
              <div className="field full">
                <label>Organization Name</label>
                <input
                  value={form.organizationName}
                  onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
                  placeholder="GreenLeaf Kitchen / Hope Shelter"
                />
              </div>
            </>
          )}

          <div className="field full">
            <label>Email</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@organization.org"
            />
          </div>

          <div className="field full">
            <label>Password</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
            />
          </div>

          {error && <div className="error-text full">{error}</div>}

          <div className="field full" style={{ marginTop: "0.35rem" }}>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Please wait..." : mode === "login" ? "Sign In" : "Register & Sign In"}
            </button>
          </div>
        </form>

        <div style={{ marginTop: "1rem", textAlign: "center", fontSize: "0.85rem" }}>
          {mode === "login" ? (
            <>
              New to FoodBridge?{" "}
              <button
                type="button"
                style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 700 }}
                onClick={() => setMode("register")}
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already registered?{" "}
              <button
                type="button"
                style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 700 }}
                onClick={() => setMode("login")}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
