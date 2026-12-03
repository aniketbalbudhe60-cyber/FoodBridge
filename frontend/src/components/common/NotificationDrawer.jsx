import React from "react";
import { Bell, CheckCheck, X } from "lucide-react";

export default function NotificationDrawer({ open, notifications, onClose, onMarkRead }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-[#1E293B]">
            <Bell className="w-5 h-5 text-[#166534]" />
            <span>Notifications</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            aria-label="Close notifications"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {notifications.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              No notifications yet. Real-time WebSocket updates appear here automatically.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border text-sm transition ${
                  n.read
                    ? "bg-slate-50 border-slate-200 text-slate-600"
                    : "bg-white border-l-4 border-l-[#166534] border-slate-200 shadow-sm text-[#1E293B]"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold">{n.title}</div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => onMarkRead(n.id)}
                      className="text-xs px-2 py-1 rounded-md border border-slate-200 hover:bg-slate-100 inline-flex items-center gap-1 shrink-0"
                      title="Mark as read"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-[#166534]" />
                      Read
                    </button>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">{n.message}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}
