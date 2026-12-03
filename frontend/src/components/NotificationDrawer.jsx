import React from "react";
import { Bell, CheckCheck, X } from "lucide-react";

export default function NotificationDrawer({ open, notifications, onClose, onMarkRead }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" style={{ justifyItems: "end", padding: 0 }} onClick={onClose}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title" style={{ marginBottom: "0.25rem" }}>
          <h2 style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Bell size={18} color="#0f766e" /> Real-Time Rescue Alerts
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        {notifications.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>
            No notifications yet. Live WebSocket alerts appear here immediately.
          </p>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className={`notif-item ${n.read ? "" : "unread"}`}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem" }}>
                <strong style={{ fontSize: "0.88rem" }}>{n.title}</strong>
                {!n.read && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onMarkRead(n.id)}
                    title="Mark read"
                  >
                    <CheckCheck size={13} />
                  </button>
                )}
              </div>
              <p style={{ margin: "0.35rem 0 0", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                {n.message}
              </p>
            </div>
          ))
        )}
      </aside>
    </div>
  );
}
