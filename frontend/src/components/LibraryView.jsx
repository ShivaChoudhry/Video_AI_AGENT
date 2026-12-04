import React, { useState } from "react";
import {
  ArrowRight,
  BrainCircuit,
  FolderKanban,
  Search,
  Trash2,
} from "lucide-react";
import IngestPanel from "./IngestPanel";
import { cleanTitle, extractYouTubeId, getThumbnailUrl } from "../utils/helpers";

export default function LibraryView({
  meetings,
  activeMeeting,
  onSelectMeeting,
  onDeleteMeeting,
  onOpenChat,
  health,
  ingestProps,
}) {
  const [filter, setFilter] = useState("");

  const filtered = meetings.filter((m) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      cleanTitle(m.title).toLowerCase().includes(q) ||
      (m.summary || "").toLowerCase().includes(q) ||
      (m.source || "").toLowerCase().includes(q)
    );
  });

  return (
    <>
      <div className="section-head" style={{ marginBottom: 0 }}>
        <div>
          <div className="top-stickers-row" style={{ marginBottom: 10 }}>
            <span className="pill-badge">
              <FolderKanban size={13} /> RECORDING REPOSITORY · VECTOR INDEX
            </span>
            <span className="sticker-mint">ISOLATED COLLECTIONS</span>
          </div>
          <h1 className="section-title" style={{ fontSize: "2rem" }}>
            My Sessions Library
          </h1>
        </div>

        <button className="btn-mint-gradient" onClick={onOpenChat}>
          Open Video Chat <ArrowRight size={16} />
        </button>
      </div>

      <IngestPanel {...ingestProps} />

      <div className="stats-3">
        <div className="glass-panel stat-card">
          <div className="stat-label">Indexed Sessions</div>
          <div className="stat-value" style={{ color: "var(--mint)" }}>
            {meetings.length} Available
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-label">Vector Store</div>
          <div className="stat-value">
            ChromaDB ({health?.storage || "local"})
          </div>
        </div>
        <div className="glass-panel stat-card">
          <div className="stat-label">Embeddings &amp; Routing</div>
          <div className="stat-value">MiniLM-L6-v2 · Sarvam + Gemini</div>
        </div>
      </div>

      <div className="url-input-box" style={{ maxWidth: 480 }}>
        <Search size={17} color="#71717a" />
        <input
          placeholder="Search indexed titles, summaries, or sources..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <span className="chip">{filtered.length} found</span>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-panel" style={{ padding: 36, textAlign: "center", color: "var(--text-muted)" }}>
          No matching recordings found. Index a YouTube video or audio file above.
        </div>
      ) : (
        <div className="library-grid">
          {filtered.map((m) => {
            const thumb = getThumbnailUrl(m);
            const ytId = extractYouTubeId(m.source);
            const isActive = activeMeeting?.id === m.id;
            return (
              <article
                key={m.id}
                className="glass-panel library-card"
                style={{
                  borderColor: isActive ? "rgba(36, 207, 166, 0.5)" : undefined,
                }}
              >
                <div className="thumb-wrap" style={{ aspectRatio: "16 / 9" }}>
                  {thumb ? (
                    <img src={thumb} alt={cleanTitle(m.title)} />
                  ) : (
                    <div className="thumb-fallback">
                      <BrainCircuit size={32} />
                    </div>
                  )}
                  <span className="source-pill-overlay">
                    {ytId ? `YT · ${ytId}` : "AUDIO UPLOAD"}
                  </span>
                </div>

                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <span
                    className={`chip ${
                      m.provider === "sarvam" ? "amber" : "mint"
                    }`}
                  >
                    {m.provider?.toUpperCase()}
                  </span>
                  <span className="chip">{(m.qaHistory || []).length} Q&amp;A</span>
                  {isActive && <span className="chip mint">ACTIVE BRAIN</span>}
                </div>

                <h3
                  style={{
                    fontFamily: "var(--font-display)",
                    fontSize: "1.06rem",
                    lineHeight: 1.3,
                  }}
                >
                  {cleanTitle(m.title)}
                </h3>

                <p
                  style={{
                    fontSize: "0.84rem",
                    color: "var(--text-muted)",
                    lineHeight: 1.5,
                    display: "-webkit-box",
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: "vertical",
                    overflow: "hidden",
                    flex: 1,
                  }}
                >
                  {m.summary}
                </p>

                <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                  <button
                    className="btn-mint-gradient"
                    style={{ flex: 1, padding: "10px 14px", fontSize: "0.84rem" }}
                    onClick={() => onSelectMeeting(m)}
                  >
                    Launch Chat <ArrowRight size={15} />
                  </button>
                  <button
                    className="btn-glass"
                    style={{ padding: "10px 12px" }}
                    title="Delete session"
                    onClick={(e) => onDeleteMeeting(e, m.id)}
                  >
                    <Trash2 size={15} color="#ef4444" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
