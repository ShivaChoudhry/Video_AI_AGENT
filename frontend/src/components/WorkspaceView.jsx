import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Bot,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileAudio,
  Flame,
  HelpCircle,
  ListChecks,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import { buildMarkdownReport, cleanTitle } from "../utils/helpers";

const TABS = [
  { id: "summary", label: "Summary", icon: Sparkles },
  { id: "actionableItems", label: "Action Items", icon: ListChecks },
  { id: "decisions", label: "Decisions", icon: CheckCircle2 },
  { id: "questions", label: "Questions", icon: HelpCircle },
  { id: "transcript", label: "Transcript", icon: FileAudio },
];

const NUMBERED_PROMPTS = [
  { num: "01", text: "Give me a crisp summary of the key points discussed." },
  { num: "02", text: "What were the most important insights or arguments?" },
  { num: "03", text: "List any actionable items, advice, or next steps." },
  { num: "04", text: "What specific examples or stories were shared?" },
];

export default function WorkspaceView({
  activeMeeting,
  onSwitchSession,
  onAskQuestion,
  asking,
  qaEnded,
  setQaEnded,
  error,
}) {
  const [activeTab, setActiveTab] = useState("summary");
  const [copied, setCopied] = useState(false);
  const [questionInput, setQuestionInput] = useState("");
  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeMeeting?.qaHistory?.length, asking]);

  if (!activeMeeting) {
    return (
      <div className="glass-panel" style={{ padding: 40, textAlign: "center" }}>
        <Flame size={34} color="#24cfa6" style={{ marginBottom: 12 }} />
        <h2 style={{ fontFamily: "var(--font-display)", marginBottom: 8 }}>
          No Active Session Selected
        </h2>
        <p style={{ color: "var(--text-muted)", marginBottom: 20 }}>
          Index a YouTube video or audio file on the Dashboard, or pick one from
          My Library.
        </p>
        <button className="btn-mint-gradient" onClick={onSwitchSession}>
          Go to Dashboard / Library
        </button>
      </div>
    );
  }

  function handleCopy() {
    navigator.clipboard.writeText(buildMarkdownReport(activeMeeting));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleDownloadMd() {
    const blob = new Blob([buildMarkdownReport(activeMeeting)], {
      type: "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${cleanTitle(activeMeeting.title)
      .slice(0, 48)
      .replace(/[^a-z0-9]+/gi, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function submitQuestion(customText) {
    const q = (customText ?? questionInput).trim();
    if (!q || asking || qaEnded) return;
    if (!customText) setQuestionInput("");
    onAskQuestion(q);
  }

  return (
    <>
      <div className="glass-panel selected-video-bar">
        <div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              color: "var(--mint)",
              marginBottom: 4,
            }}
          >
            SELECTED SESSION · {activeMeeting.collectionName}
          </div>
          <h1
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "1.35rem",
              lineHeight: 1.25,
            }}
          >
            {cleanTitle(activeMeeting.title)}
          </h1>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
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
            <span className="chip">Lang: {activeMeeting.language || "auto"}</span>
            <span className="chip">Source: {activeMeeting.sourceType}</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="btn-glass" onClick={handleCopy}>
            <ClipboardCopy size={15} />
            {copied ? "Copied!" : "Copy Markdown"}
          </button>
          <button className="btn-glass" onClick={handleDownloadMd}>
            <Download size={15} /> Export .md
          </button>
          <button className="btn-glass" onClick={onSwitchSession}>
            Switch Session
          </button>
        </div>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="workspace-main-grid">
        <div className="glass-panel" style={{ overflow: "hidden" }}>
          <div className="tabs-bar">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  className={`tab-btn ${activeTab === t.id ? "active" : ""}`}
                  onClick={() => setActiveTab(t.id)}
                >
                  <Icon size={15} /> {t.label}
                </button>
              );
            })}
          </div>
          <div className="insight-body">
            <ReactMarkdown>
              {activeMeeting[activeTab] || "_No content generated._"}
            </ReactMarkdown>
          </div>
        </div>

        <div className="glass-panel chat-shell" style={{ overflow: "hidden" }}>
          <div className="chat-topbar">
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontFamily: "var(--font-display)" }}>
              <MessageSquare size={17} color="#24cfa6" />
              Continuous RAG Q&amp;A
            </div>
            {!qaEnded ? (
              <button
                className="btn-glass"
                style={{ padding: "5px 10px", fontSize: "0.75rem" }}
                onClick={() => setQaEnded(true)}
              >
                End Loop (exit)
              </button>
            ) : (
              <span className="chip amber">Ended</span>
            )}
          </div>

          <div className="chat-stream">
            {(activeMeeting.qaHistory || []).length === 0 ? (
              <div
                style={{
                  padding: 16,
                  borderRadius: "var(--radius-md)",
                  background: "rgba(36, 207, 166, 0.06)",
                  border: "1px solid rgba(36, 207, 166, 0.25)",
                }}
              >
                <div style={{ fontSize: "0.84rem", color: "var(--text-dim)", lineHeight: 1.5 }}>
                  Ask unlimited transcript-grounded questions in a continuous loop.
                  Type <code>exit</code> anytime to stop.
                </div>
                <div className="prompt-cards-grid">
                  {NUMBERED_PROMPTS.map((item) => (
                    <button
                      key={item.num}
                      type="button"
                      className="numbered-prompt-card"
                      disabled={asking || qaEnded}
                      onClick={() => submitQuestion(item.text)}
                    >
                      <span className="prompt-num">{item.num}</span>
                      <span>{item.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  gap: 8,
                  flexWrap: "wrap",
                  paddingBottom: 4,
                }}
              >
                {NUMBERED_PROMPTS.slice(0, 2).map((item) => (
                  <button
                    key={item.num}
                    type="button"
                    className="preset-chip"
                    disabled={asking || qaEnded}
                    onClick={() => submitQuestion(item.text)}
                  >
                    {item.num} · {item.text}
                  </button>
                ))}
              </div>
            )}

            {(activeMeeting.qaHistory || []).map((item, idx) => (
              <React.Fragment key={idx}>
                <div className="msg-user">{item.question}</div>
                <div className="msg-assistant">
                  <ReactMarkdown>{item.answer}</ReactMarkdown>
                </div>
              </React.Fragment>
            ))}

            {asking && (
              <div
                className="msg-assistant"
                style={{ display: "flex", alignItems: "center", gap: 8 }}
              >
                <Bot size={16} color="#24cfa6" />
                <Loader2 size={15} className="spin" /> Retrieving chunks &amp;
                generating answer...
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {qaEnded ? (
            <div className="chat-ended-bar">
              <span>
                Q&amp;A loop ended (<code>exit</code> entered).
              </span>
              <button
                className="btn-mint-gradient"
                style={{ padding: "7px 14px", fontSize: "0.8rem" }}
                onClick={() => setQaEnded(false)}
              >
                Resume Q&amp;A
              </button>
            </div>
          ) : (
            <form
              className="chat-input-row"
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion();
              }}
            >
              <input
                placeholder="Ask anything about this session (or type 'exit')..."
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                disabled={asking}
              />
              <button
                type="submit"
                className="btn-mint-gradient"
                style={{ padding: "10px 16px" }}
                disabled={asking || !questionInput.trim()}
              >
                <Send size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    </>
  );
}
