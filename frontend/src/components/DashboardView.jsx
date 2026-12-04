import React from "react";
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Database,
  FileText,
  Flame,
  Play,
  ShieldCheck,
  Zap,
} from "lucide-react";
import IngestPanel from "./IngestPanel";
import { cleanTitle, extractYouTubeId, getThumbnailUrl } from "../utils/helpers";

export default function DashboardView({
  activeMeeting,
  onOpenChat,
  onOpenLibrary,
  ingestProps,
}) {
  const thumbUrl = getThumbnailUrl(activeMeeting);
  const ytId = extractYouTubeId(activeMeeting?.source);

  const marqueeItems = [
    "// PIPELINE:",
    "HINDI / HINGLISH → SARVAM AI (ENGLISH)",
    "ENGLISH → GEMINI FREE TIER",
    "CHROMA VECTOR STORE (1000-CHAR CHUNKS)",
    "CONTINUOUS RAG Q&A LOOP",
    "100% TRANSCRIPT-GROUNDED",
  ];

  return (
    <>
      <div className="top-stickers-row">
        <span className="pill-badge">
          <Flame size={14} /> MEETMIND AI · MULTILINGUAL RAG THAT DELIVERS
        </span>
        <span className="sticker-dashed">WATCHING 1-HR VIDEOS AT 1X?</span>
        <span className="sticker-mint">100% ENGLISH OUTPUT</span>
      </div>

      <section className="glass-panel hero-bento">
        <div>
          <h1 className="hero-heading">
            Why Watch 1-Hr Recordings?{" "}
            <span className="mint-text">Just Ask AI Directly.</span>
            <span className="hero-handwriting">let it cook fr</span>
          </h1>
          <p className="hero-desc">
            Turn any YouTube video or local meeting recording into an
            interactive ChromaDB vector brain. Hindi &amp; Hinglish speech
            routes to Sarvam AI, English routes to Gemini, and both produce
            clean English summaries, action items, decisions, and continuous
            transcript-grounded Q&amp;A.
          </p>
          <div className="hero-cta-row">
            <button
              className="btn-mint-gradient"
              onClick={() => {
                if (activeMeeting) {
                  onOpenChat();
                } else {
                  document
                    .getElementById("ingest-panel")
                    ?.scrollIntoView({ behavior: "smooth" });
                }
              }}
            >
              {activeMeeting ? "Ask Video Anything" : "Index First Recording"}{" "}
              <ArrowRight size={17} />
            </button>
            <button className="btn-glass" onClick={onOpenLibrary}>
              Explore Saved Library
            </button>
          </div>
        </div>

        <div className="hero-orb-wrap">
          <div className="hero-orb-outer">
            <div className="hero-orb-inner">
              <BrainCircuit size={54} />
            </div>
          </div>
        </div>
      </section>

      <div className="marquee-strip">
        <div className="marquee-track">
          {[...marqueeItems, ...marqueeItems].map((item, idx) => (
            <span
              key={idx}
              className={idx % 3 === 0 ? "marquee-accent" : undefined}
            >
              {item}
            </span>
          ))}
        </div>
      </div>

      <IngestPanel {...ingestProps} />

      {activeMeeting && (
        <section>
          <div className="section-head">
            <div>
              <div className="section-kicker">Current Active Vector Brain</div>
              <h2 className="section-title">Currently Indexed Session</h2>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {ytId && <span className="chip">ID: {ytId}</span>}
              <span className="chip mint">
                <span className="pulse-dot" /> READY FOR Q&amp;A
              </span>
            </div>
          </div>

          <article className="glass-panel featured-bento">
            <div className="thumb-wrap">
              {thumbUrl ? (
                <>
                  <img src={thumbUrl} alt={cleanTitle(activeMeeting.title)} />
                  <div className="play-badge">
                    <div className="play-circle">
                      <Play size={22} fill="currentColor" />
                    </div>
                  </div>
                </>
              ) : (
                <div className="thumb-fallback">
                  <BrainCircuit size={40} />
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem" }}>
                    UPLOADED AUDIO
                  </span>
                </div>
              )}
              <span className="source-pill-overlay">
                {activeMeeting.sourceType === "youtube" ? "YOUTUBE" : "LOCAL FILE"}
              </span>
            </div>

            <div>
              <div className="featured-status">
                <CheckCircle2 size={15} /> INDEXED IN CHROMADB ·{" "}
                {(activeMeeting.qaHistory || []).length} Q&amp;A TURNS SAVED
              </div>
              <h3 className="featured-title">{cleanTitle(activeMeeting.title)}</h3>
              <p className="featured-summary">{activeMeeting.summary}</p>
              <div className="tag-row">
                <span
                  className={`chip ${
                    activeMeeting.provider === "sarvam" ? "amber" : "mint"
                  }`}
                >
                  STT:{" "}
                  {activeMeeting.provider === "sarvam"
                    ? "Sarvam AI (saaras:v4)"
                    : "Gemini (gemini-3.5-flash-lite)"}
                </span>
                <span className="chip">MiniLM-L6-v2 Embeddings</span>
                <span className="chip">Lang: {activeMeeting.language || "auto"}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <button className="btn-mint-gradient" onClick={onOpenChat}>
                  Open Chat &amp; Insights <ArrowRight size={16} />
                </button>
                <span className="sticker-mint">CONTINUOUS LOOP READY</span>
              </div>
            </div>
          </article>
        </section>
      )}

      <section>
        <div className="section-head">
          <div>
            <div className="section-kicker">The Pipeline Architecture</div>
            <h2 className="section-title">How It Works Behind The Scenes</h2>
          </div>
        </div>

        <div className="bento-3">
          <div className="glass-panel bento-step-card">
            <div className="step-icon-box amber">
              <FileText size={20} />
            </div>
            <div className="step-kicker">01 / AUTO LANGUAGE ROUTING</div>
            <h4 className="step-heading">Sarvam AI + Gemini STT</h4>
            <p className="step-copy">
              Whisper detects the spoken language on the first 30 seconds. Hindi
              &amp; Hinglish route to Sarvam AI (25s chunks, translated to
              English), while English routes directly to Gemini.
            </p>
          </div>

          <div className="glass-panel bento-step-card">
            <div className="step-icon-box blue">
              <Database size={20} />
            </div>
            <div className="step-kicker">02 / VECTOR EMBEDDINGS</div>
            <h4 className="step-heading">ChromaDB + MiniLM-L6-v2</h4>
            <p className="step-copy">
              Transcripts are split into 1,000-character chunks with 200-char
              overlap and stored in an isolated ChromaDB collection per session
              for clean semantic retrieval.
            </p>
          </div>

          <div className="glass-panel bento-step-card">
            <div className="step-icon-box mint">
              <Zap size={20} />
            </div>
            <div className="step-kicker">03 / CONTINUOUS RAG CHAT</div>
            <h4 className="step-heading">Insights &amp; Multi-Turn Q&amp;A</h4>
            <p className="step-copy">
              Gemini extracts Title, Summary, Action Items, Decisions, and
              Questions, then powers a continuous RAG chat loop until you enter{" "}
              <code>exit</code>.
            </p>
          </div>
        </div>
      </section>

      <section className="guarantee-banner">
        <div className="guarantee-left">
          <div className="step-icon-box mint">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.08rem" }}>
              100% Transcript-Grounded Guarantee
            </h3>
            <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginTop: 4 }}>
              If it wasn&apos;t spoken in the video or meeting audio, the RAG
              assistant answers &quot;I don&apos;t know&quot; instead of guessing.
            </p>
          </div>
        </div>
        <button
          className="btn-glass"
          onClick={() => {
            if (activeMeeting) {
              onOpenChat();
            } else {
              document
                .getElementById("ingest-panel")
                ?.scrollIntoView({ behavior: "smooth" });
            }
          }}
        >
          Test Live Workspace <ArrowRight size={15} />
        </button>
      </section>
    </>
  );
}
