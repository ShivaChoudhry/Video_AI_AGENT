import React, { useEffect, useRef, useState } from "react";
import { Flame, Loader2, LogOut, Menu, Search } from "lucide-react";
import AuthView from "./components/AuthView";
import DashboardView from "./components/DashboardView";
import LibraryView from "./components/LibraryView";
import Sidebar from "./components/Sidebar";
import WorkspaceView from "./components/WorkspaceView";
import { parseJsonSafe } from "./utils/helpers";

const TOKEN_STORAGE_KEY = "meetmind_token";

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [view, setView] = useState("dashboard"); // "dashboard" | "chat" | "library"
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [health, setHealth] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [activeMeeting, setActiveMeeting] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef(null);

  // Ingestion state
  const [inputMode, setInputMode] = useState("youtube");
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [audioFile, setAudioFile] = useState(null);
  const [language, setLanguage] = useState("auto");
  const [processing, setProcessing] = useState(false);
  const [processStage, setProcessStage] = useState(0);
  const [error, setError] = useState("");

  // Continuous RAG Q&A state
  const [asking, setAsking] = useState(false);
  const [qaEnded, setQaEnded] = useState(false);

  useEffect(() => {
    fetchHealth();

    function handleKeyDown(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    verifyExistingSession();
  }, []);

  useEffect(() => {
    if (!processing) return;
    setProcessStage(1);
    const t1 = setTimeout(() => setProcessStage(2), 4000);
    const t2 = setTimeout(() => setProcessStage(3), 10000);
    const t3 = setTimeout(() => setProcessStage(4), 17000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [processing]);

  async function verifyExistingSession() {
    const saved = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!saved) {
      setAuthChecking(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${saved}` },
      });
      if (!res.ok) {
        clearSession();
      } else {
        const data = await res.json();
        setToken(saved);
        setUser(data.user);
        await fetchMeetings(saved);
      }
    } catch {
      clearSession();
    } finally {
      setAuthChecking(false);
    }
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken("");
    setUser(null);
    setMeetings([]);
    setActiveMeeting(null);
    setView("dashboard");
    setError("");
  }

  async function handleAuthSuccess(newToken, authedUser) {
    localStorage.setItem(TOKEN_STORAGE_KEY, newToken);
    setToken(newToken);
    setUser(authedUser);
    setView("dashboard");
    setError("");
    await fetchMeetings(newToken);
  }

  async function handleLogout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore network errors on stateless logout
    }
    clearSession();
  }

  async function fetchHealth() {
    try {
      const res = await fetch("/api/health");
      if (res.ok) setHealth(await res.json());
    } catch {
      setHealth({ status: "offline", pythonEngine: "unreachable" });
    }
  }

  async function fetchMeetings(authToken = token) {
    if (!authToken) return;
    try {
      const res = await fetch("/api/meetings", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      if (res.ok) {
        const data = await res.json();
        const list = data.meetings || [];
        setMeetings(list);
        setActiveMeeting((prev) => prev || list[0] || null);
      }
    } catch {
      // Ignore initial load error
    }
  }

  async function runIngest({ urlOverride, languageOverride, fileOverride } = {}) {
    setError("");
    const targetUrl = (urlOverride ?? youtubeUrl).trim();
    const targetLang = languageOverride ?? language;
    const targetFile = fileOverride ?? audioFile;

    if (!urlOverride && inputMode === "youtube" && !targetUrl) {
      setError("Please enter a YouTube URL.");
      return;
    }
    if (!urlOverride && inputMode === "upload" && !targetFile) {
      setError("Please choose an audio or video file to upload.");
      return;
    }

    setProcessing(true);
    try {
      const form = new FormData();
      form.append("language", targetLang);
      if (urlOverride || inputMode === "youtube") {
        form.append("source", targetUrl);
      } else {
        form.append("file", targetFile);
      }

      const res = await fetch("/api/meetings/process", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status}).`);
      }

      const created = data.meeting;
      setMeetings((prev) => [created, ...prev.filter((m) => m.id !== created.id)]);
      setActiveMeeting(created);
      setView("chat");
      setQaEnded(false);
      setYoutubeUrl("");
      setAudioFile(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
      setProcessStage(0);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    runIngest();
  }

  function handleQuickPreset(preset) {
    setInputMode("youtube");
    setYoutubeUrl(preset.url);
    setLanguage(preset.language);
    runIngest({ urlOverride: preset.url, languageOverride: preset.language });
  }

  async function handleAskQuestion(q) {
    if (!activeMeeting || asking || qaEnded) return;
    if (q.toLowerCase() === "exit" || q.toLowerCase() === "quit") {
      setQaEnded(true);
      return;
    }

    setAsking(true);
    setError("");
    try {
      const res = await fetch(`/api/meetings/${activeMeeting.id}/ask`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question: q }),
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(data.error || `Request failed (${res.status}).`);
      }

      if (data.exited) {
        setQaEnded(true);
        return;
      }

      const updatedMeeting = {
        ...activeMeeting,
        qaHistory: data.qaHistory || [
          ...(activeMeeting.qaHistory || []),
          { question: q, answer: data.answer, createdAt: new Date().toISOString() },
        ],
      };
      setActiveMeeting(updatedMeeting);
      setMeetings((prev) =>
        prev.map((m) => (m.id === updatedMeeting.id ? updatedMeeting : m))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setAsking(false);
    }
  }

  async function handleDeleteMeeting(e, id) {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/meetings/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        clearSession();
        return;
      }
      const remaining = meetings.filter((m) => m.id !== id);
      setMeetings(remaining);
      if (activeMeeting?.id === id) {
        setActiveMeeting(remaining[0] || null);
        if (remaining.length === 0) setView("dashboard");
      }
    } catch {
      // Ignore delete error
    }
  }

  function handleSelectMeeting(meeting) {
    setActiveMeeting(meeting);
    setView("chat");
    setQaEnded(false);
    setError("");
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const match = meetings.find(
      (m) =>
        (m.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
        (m.transcript || "").toLowerCase().includes(searchQuery.toLowerCase())
    );
    if (match) {
      handleSelectMeeting(match);
    } else {
      setView("library");
    }
  }

  if (authChecking) {
    return (
      <div className="app-shell auth-shell">
        <div className="ambient-bg" />
        <div style={{ position: "relative", zIndex: 1, display: "flex", alignItems: "center", gap: 10, color: "#24cfa6" }}>
          <Loader2 size={22} className="spin" /> Loading workspace...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView health={health} onAuthSuccess={handleAuthSuccess} />;
  }

  const breadcrumbLabel =
    view === "dashboard"
      ? "Dashboard"
      : view === "chat"
      ? "Main Chat & Insights"
      : "My Library";

  const ingestProps = {
    inputMode,
    setInputMode,
    youtubeUrl,
    setYoutubeUrl,
    audioFile,
    setAudioFile,
    language,
    setLanguage,
    processing,
    processStage,
    error,
    onSubmit: handleSubmit,
    onQuickPreset: handleQuickPreset,
  };

  return (
    <div className="app-shell">
      <div className="ambient-bg" />

      <Sidebar
        view={view}
        setView={(next) => {
          setView(next);
          setError("");
        }}
        meetings={meetings}
        activeMeeting={activeMeeting}
        onSelectMeeting={handleSelectMeeting}
        onDeleteMeeting={handleDeleteMeeting}
        onNewAnalysis={() => {
          setView("dashboard");
          setError("");
          setTimeout(() => {
            document
              .getElementById("ingest-panel")
              ?.scrollIntoView({ behavior: "smooth" });
          }, 80);
        }}
        onLogout={handleLogout}
        user={user}
        health={health}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className="content-frame">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              aria-label="Open menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
            >
              <Menu size={18} />
            </button>
            <div className="breadcrumb">
              <span>Intelligent RAG</span>
              <span>/</span>
              <strong>{breadcrumbLabel}</strong>
            </div>
          </div>

          <form className="topbar-search" onSubmit={handleSearchSubmit}>
            <Search size={15} className="topbar-search-icon" />
            <input
              ref={searchRef}
              placeholder="Search transcripts & sessions…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <span className="kbd-badge">⌘ K</span>
          </form>

          <div className="topbar-right">
            <div className="live-cognition-pill">
              <span
                className={`pulse-dot ${
                  health?.pythonEngine === "connected" ? "" : "offline"
                }`}
              />
              {health?.pythonEngine === "connected"
                ? "LIVE COGNITION"
                : "ENGINE OFFLINE"}
            </div>
            <button
              className="btn-glass"
              style={{ padding: "7px 12px", fontSize: "0.78rem" }}
              onClick={() => setView("library")}
            >
              <Flame size={14} color="#24cfa6" /> Library ({meetings.length})
            </button>
            <button
              className="btn-glass"
              style={{ padding: "7px 12px", fontSize: "0.78rem" }}
              onClick={handleLogout}
            >
              <LogOut size={14} color="#ef4444" /> Logout
            </button>
          </div>
        </header>

        <main className="page-container">
          {view === "dashboard" && (
            <DashboardView
              activeMeeting={activeMeeting}
              onOpenChat={() => setView("chat")}
              onOpenLibrary={() => setView("library")}
              ingestProps={ingestProps}
            />
          )}

          {view === "chat" && (
            <WorkspaceView
              activeMeeting={activeMeeting}
              onSwitchSession={() => setView("library")}
              onAskQuestion={handleAskQuestion}
              asking={asking}
              qaEnded={qaEnded}
              setQaEnded={setQaEnded}
              error={error}
            />
          )}

          {view === "library" && (
            <LibraryView
              meetings={meetings}
              activeMeeting={activeMeeting}
              onSelectMeeting={handleSelectMeeting}
              onDeleteMeeting={handleDeleteMeeting}
              onOpenChat={() => setView("chat")}
              health={health}
              ingestProps={ingestProps}
            />
          )}
        </main>

        <footer className="footer-bar">
          <div>
            <span style={{ color: "var(--mint)", fontWeight: 600 }}>
              MeetMind AI
            </span>{" "}
            · Audio &amp; Video Knowledge Workspace
          </div>
          <div>
            Sarvam AI (Hindi) · Gemini Free Tier (English) · ChromaDB +{" "}
            {health?.storage || "MongoDB"}
          </div>
        </footer>
      </div>
    </div>
  );
}
