import React from "react";
import {
  Flame,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { cleanTitle } from "../utils/helpers";

export default function Sidebar({
  view,
  setView,
  meetings,
  activeMeeting,
  onSelectMeeting,
  onDeleteMeeting,
  onNewAnalysis,
  onLogout,
  user,
  health,
  isOpen,
  onClose,
}) {
  const navItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "chat", label: "Video Chat & Insights", icon: MessageSquare },
    {
      id: "library",
      label: "My Library",
      icon: FolderKanban,
      count: meetings.length,
    },
  ];

  const isEngineReady = health?.pythonEngine === "connected";
  const initial = (user?.name || user?.email || "U")[0].toUpperCase();

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
      <div
        className="brand-card"
        onClick={() => {
          setView("dashboard");
          onClose?.();
        }}
      >
        <div className="brand-icon">
          <Flame size={20} />
        </div>
        <div>
          <div className="brand-title-row">
            <span className="brand-title">MeetMind AI</span>
            <span className="brand-tag">RAG v2</span>
          </div>
          <div className="brand-sub">Audio &amp; Video Intelligence</div>
        </div>
      </div>

      <button
        className="btn-mint-gradient"
        onClick={() => {
          onNewAnalysis();
          onClose?.();
        }}
      >
        <Plus size={17} /> New Conversation
      </button>

      <div>
        <div className="sidebar-section-label">Workspace</div>
        <nav className="nav-group">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                className={`nav-item ${view === item.id ? "active" : ""}`}
                onClick={() => {
                  setView(item.id);
                  onClose?.();
                }}
              >
                <span className="nav-item-left">
                  <Icon size={17} color={view === item.id ? "#24cfa6" : undefined} />
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="nav-count">{item.count}</span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div className="sidebar-section-label">Recent Sessions</div>
        <div className="recent-list">
          {meetings.length === 0 ? (
            <div style={{ padding: "8px 10px", fontSize: "0.78rem", color: "#6b7280" }}>
              No indexed sessions yet.
            </div>
          ) : (
            meetings.slice(0, 8).map((m) => (
              <div
                key={m.id}
                className={`recent-item ${
                  activeMeeting?.id === m.id && view === "chat" ? "active" : ""
                }`}
                onClick={() => {
                  onSelectMeeting(m);
                  onClose?.();
                }}
              >
                <Sparkles size={13} color="#24cfa6" style={{ flexShrink: 0 }} />
                <span className="recent-item-text">{cleanTitle(m.title)}</span>
                <button
                  className="recent-del"
                  title="Delete session"
                  onClick={(e) => onDeleteMeeting(e, m.id)}
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="sidebar-footer">
        <div className="pipeline-status-card">
          <div className="pipeline-status-top">
            <span style={{ color: "#9ca3af" }}>RAG PIPELINE</span>
            <span className="pipeline-ready">
              <span className={`pulse-dot ${isEngineReady ? "" : "offline"}`} />
              {isEngineReady ? "READY" : "OFFLINE"}
            </span>
          </div>
          <div className="pipeline-status-sub">
            Sarvam AI · Gemini · ChromaDB ({health?.storage || "local"})
          </div>
        </div>

        <div className="user-profile-card">
          <div className="user-avatar">{initial}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="user-name">{user?.name || "User"}</div>
            <div className="user-email">{user?.email}</div>
          </div>
          <button
            className="logout-icon-btn"
            title="Logout"
            onClick={onLogout}
          >
            <LogOut size={15} />
          </button>
        </div>
      </div>
    </aside>
    </>
  );
}
