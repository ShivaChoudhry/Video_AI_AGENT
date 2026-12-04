import React from "react";
import {
  Clipboard,
  Flame,
  Link2,
  Loader2,
  Sparkles,
  Upload,
  Youtube,
  Zap,
} from "lucide-react";

const SAMPLE_PRESETS = [
  {
    label: "SRK Conversation (EN)",
    url: "https://youtu.be/etRcxxm3Cco?si=K9ig21gpR74od7Yq",
    language: "auto",
  },
  {
    label: "Hinglish Vlog (Sarvam)",
    url: "https://youtu.be/-uf_y25If9s?si=yTV_HGPGCEJm51pa",
    language: "hinglish",
  },
  {
    label: "Infosys AI Keynote (EN)",
    url: "https://www.youtube.com/watch?v=HhwOdUDqVIk",
    language: "en",
  },
];

export default function IngestPanel({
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
  onSubmit,
  onQuickPreset,
}) {
  async function handlePaste() {
    try {
      const text = await navigator.clipboard.readText();
      if (text) setYoutubeUrl(text.trim());
    } catch {
      // Clipboard permission denied; user can paste manually
    }
  }

  return (
    <section className="glass-panel indexing-card" id="ingest-panel">
      <div className="indexing-header">
        <div>
          <div className="pill-badge">
            <Flame size={13} /> SMART MULTILINGUAL PIPELINE · SARVAM × GEMINI × CHROMA
          </div>
          <h3 className="indexing-title">
            Paste Any YouTube URL or Upload Audio &amp; Index Vectors ⚡
          </h3>
          <p className="indexing-desc">
            Hindi &amp; Hinglish speech automatically routes to{" "}
            <strong style={{ color: "#fbbf24" }}>Sarvam AI</strong> (translated
            to English), while English speech routes to{" "}
            <strong style={{ color: "#24cfa6" }}>Gemini Free Tier</strong>.
            Insights &amp; ChromaDB vectors are built in one pass.
          </p>
        </div>
        <span className="sticker-mint">AUTOMATIC PIPELINE 🚀</span>
      </div>

      <div className="mode-switch">
        <button
          type="button"
          className={`mode-btn ${inputMode === "youtube" ? "active" : ""}`}
          onClick={() => setInputMode("youtube")}
        >
          <Link2 size={15} /> YouTube URL
        </button>
        <button
          type="button"
          className={`mode-btn ${inputMode === "upload" ? "active" : ""}`}
          onClick={() => setInputMode("upload")}
        >
          <Upload size={15} /> Upload Audio / Video
        </button>
      </div>

      <form onSubmit={onSubmit}>
        {inputMode === "youtube" ? (
          <div className="url-input-box">
            <Youtube size={20} color="#ef4444" style={{ flexShrink: 0 }} />
            <input
              type="url"
              placeholder="Paste YouTube video link (e.g. https://youtu.be/...)"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              disabled={processing}
            />
            <select
              className="lang-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              disabled={processing}
            >
              <option value="auto">Auto Detect</option>
              <option value="hinglish">Hindi / Hinglish → Sarvam</option>
              <option value="en">English → Gemini</option>
            </select>
            <button
              type="button"
              className="btn-glass"
              style={{ padding: "8px 12px" }}
              onClick={handlePaste}
              disabled={processing}
            >
              <Clipboard size={14} /> Paste
            </button>
            <button
              type="submit"
              className="btn-mint-gradient"
              disabled={processing || !youtubeUrl.trim()}
            >
              {processing ? (
                <>
                  <Loader2 size={16} className="spin" /> Processing...
                </>
              ) : (
                <>
                  <Zap size={16} /> Analyze &amp; Index
                </>
              )}
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <label className="dropzone">
              <Upload size={24} color="#24cfa6" />
              <strong>
                {audioFile
                  ? audioFile.name
                  : "Click to select a local audio or video file"}
              </strong>
              <span style={{ fontSize: "0.8rem", color: "#9ca3af" }}>
                Supports WAV, MP3, M4A, WEBM, MP4
              </span>
              <input
                type="file"
                accept="audio/*,video/*"
                hidden
                disabled={processing}
                onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              />
            </label>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <select
                className="lang-select"
                style={{ flex: 1, minWidth: 220, padding: "12px 14px" }}
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                disabled={processing}
              >
                <option value="auto">Auto Detect Language</option>
                <option value="hinglish">Hindi / Hinglish → Sarvam AI</option>
                <option value="en">English → Gemini Free Tier</option>
              </select>
              <button
                type="submit"
                className="btn-mint-gradient"
                disabled={processing || !audioFile}
              >
                {processing ? (
                  <>
                    <Loader2 size={16} className="spin" /> Processing...
                  </>
                ) : (
                  <>
                    <Zap size={16} /> Analyze &amp; Index File
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </form>

      {inputMode === "youtube" && (
        <div className="presets-row">
          <span className="presets-label">SAMPLE QUICK TESTS:</span>
          {SAMPLE_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="preset-chip"
              disabled={processing}
              onClick={() => onQuickPreset(preset)}
            >
              <Sparkles size={12} color="#24cfa6" /> {preset.label}
            </button>
          ))}
        </div>
      )}

      {processing && (
        <div className="pipeline-progress">
          <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
            Running Audio, STT, Extraction &amp; Chroma Indexing...
          </div>
          <div className="pipeline-steps">
            {[
              "01. Audio & Chunking",
              "02. Sarvam / Gemini STT",
              "03. Insights & Summary",
              "04. Chroma Vector DB",
            ].map((label, idx) => (
              <div
                key={label}
                className={`p-step ${processStage >= idx + 1 ? "active" : ""}`}
              >
                {label}
              </div>
            ))}
          </div>
        </div>
      )}

      {error && <div className="error-banner">{error}</div>}
    </section>
  );
}
