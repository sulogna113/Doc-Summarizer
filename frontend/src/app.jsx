import { useState, useRef, useCallback, useEffect } from "react";

const API = "http://localhost:8000";

// ── Helpers ───────────────────────────────────────────────────────────────

function readTime(text) {
  const words = text.trim().split(/\s+/).length;
  const mins = Math.ceil(words / 200);
  return mins < 1 ? "< 1 min read" : `${mins} min read`;
}

// ── Icons (inline SVG, matching LexiSum style) ────────────────────────────

const Icons = {
  clock: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  file: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  link: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  upload: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>,
  bell: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>,
  settings: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  history: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.9L1 10"/></svg>,
  pin: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>,
  folder: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
  archive: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>,
  help: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>,
  mail: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  sliders: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>,
  sparkles: <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z"/></svg>,
  shield: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  academic: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>,
  briefcase: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg>,
  chat: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  x: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  check: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
  copy: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  plus: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
};

// ── Toggle Switch ─────────────────────────────────────────────────────────

function Toggle({ on, onChange }) {
  return (
    <div onClick={() => onChange(!on)} style={{
      width: 44, height: 24, borderRadius: 12,
      background: on ? "#1db87a" : "#d1d5db",
      cursor: "pointer", position: "relative",
      transition: "background 0.2s", flexShrink: 0,
    }}>
      <div style={{
        position: "absolute", top: 3, left: on ? 23 : 3,
        width: 18, height: 18, borderRadius: "50%",
        background: "#fff", transition: "left 0.2s",
        boxShadow: "0 1px 3px rgba(0,0,0,0.2)",
      }} />
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────

function Spinner({ size = 16, color = "#1db87a" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ animation: "lexi-spin 0.8s linear infinite", display: "block" }}>
      <circle cx="12" cy="12" r="10" stroke={color} strokeWidth="3" fill="none"
        strokeDasharray="31" strokeDashoffset="10" />
    </svg>
  );
}

// ── Result Panel ──────────────────────────────────────────────────────────

function ResultPanel({ result, loading, type }) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    const text = Array.isArray(result) ? result.map((r, i) => `${i + 1}. ${r}`).join("\n") : result;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  if (!result && !loading) return null;

  return (
    <div style={{
      marginTop: 24,
      border: "1px solid #e5e7eb",
      borderRadius: 12,
      overflow: "hidden",
      background: "#fff",
    }}>
      <div style={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "12px 16px",
        borderBottom: "1px solid #f3f4f6",
        background: "#fafafa",
      }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          {type === "summary" ? "Summary" : type === "keypoints" ? "Key Points" : type === "sentiment" ? "Sentiment Analysis" : "Answer"}
        </span>
        {result && (
          <button onClick={copy} style={{
            display: "flex", alignItems: "center", gap: 5,
            background: "none", border: "none", cursor: "pointer",
            fontSize: 12, color: copied ? "#1db87a" : "#9ca3af",
            padding: "4px 8px", borderRadius: 6,
            transition: "color 0.15s",
          }}>
            {copied ? Icons.check : Icons.copy}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <div style={{ padding: "16px 20px" }}>
        {loading ? (
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#9ca3af", fontSize: 14 }}>
            <Spinner size={16} />
            Processing your document…
          </div>
        ) : Array.isArray(result) ? (
          <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {result.map((pt, i) => (
              <li key={i} style={{
                display: "flex", gap: 10, padding: "8px 0",
                borderBottom: i < result.length - 1 ? "1px solid #f9fafb" : "none",
                fontSize: 14, color: "#374151", lineHeight: 1.6,
              }}>
                <span style={{
                  minWidth: 20, height: 20, borderRadius: "50%",
                  background: "#ecfdf5", color: "#1db87a",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 10, fontWeight: 700, flexShrink: 0, marginTop: 2,
                }}>{i + 1}</span>
                {pt}
              </li>
            ))}
          </ul>
        ) : (
          <p style={{ margin: 0, fontSize: 14, color: "#374151", lineHeight: 1.75, whiteSpace: "pre-wrap" }}>
            {result}
          </p>
        )}
      </div>
    </div>
  );
}

// ── Chat Panel ────────────────────────────────────────────────────────────

function ChatPanel({ sessionId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const endRef = useRef();

  const send = async () => {
    const q = input.trim();
    if (!q || loading || !sessionId) return;
    setInput("");
    setMessages(prev => [...prev, { role: "user", text: q }]);
    setLoading(true);
    try {
      const r = await fetch(`${API}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId, question: q }),
      });
      const d = await r.json();
      setMessages(prev => [...prev, { role: "assistant", text: d.result }]);
    } catch {
      setMessages(prev => [...prev, { role: "assistant", text: "Error contacting server." }]);
    } finally {
      setLoading(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  };

  return (
    <div style={{ marginTop: 24, border: "1px solid #e5e7eb", borderRadius: 12, overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #f3f4f6", background: "#fafafa" }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#6b7280", textTransform: "uppercase", letterSpacing: "0.05em" }}>
          Ask the Document
        </span>
      </div>
      <div style={{ padding: 16, maxHeight: 320, overflowY: "auto", display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.length === 0 && (
          <p style={{ margin: 0, fontSize: 13, color: "#9ca3af" }}>Ask any question about your document…</p>
        )}
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.role === "user" ? "flex-end" : "flex-start",
            maxWidth: "80%",
            padding: "9px 13px",
            borderRadius: m.role === "user" ? "12px 12px 4px 12px" : "12px 12px 12px 4px",
            background: m.role === "user" ? "#ecfdf5" : "#f9fafb",
            border: `1px solid ${m.role === "user" ? "#a7f3d0" : "#e5e7eb"}`,
            fontSize: 13, color: "#374151", lineHeight: 1.6,
          }}>{m.text}</div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", padding: "9px 13px", background: "#f9fafb", borderRadius: "12px 12px 12px 4px", border: "1px solid #e5e7eb" }}>
            <Spinner size={14} />
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div style={{ padding: "10px 12px", borderTop: "1px solid #f3f4f6", display: "flex", gap: 8 }}>
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === "Enter" && send()}
          placeholder="Ask a question…"
          style={{
            flex: 1, border: "1px solid #e5e7eb", borderRadius: 8,
            padding: "8px 12px", fontSize: 13, outline: "none",
            fontFamily: "inherit", color: "#111827",
          }}
        />
        <button onClick={send} disabled={!input.trim() || loading} style={{
          padding: "8px 14px", borderRadius: 8,
          background: input.trim() && !loading ? "#1db87a" : "#e5e7eb",
          color: input.trim() && !loading ? "#fff" : "#9ca3af",
          border: "none", cursor: input.trim() && !loading ? "pointer" : "default",
          fontSize: 13, fontWeight: 500, transition: "all 0.15s",
        }}>Send</button>
      </div>
    </div>
  );
}

// ── History Item ──────────────────────────────────────────────────────────

function HistoryItem({ name, active, onClick }) {
  return (
    <div onClick={onClick} style={{
      padding: "8px 12px",
      borderRadius: 8,
      background: active ? "#f0fdf8" : "transparent",
      cursor: "pointer",
      fontSize: 13,
      color: active ? "#1db87a" : "#6b7280",
      display: "flex", alignItems: "center", gap: 8,
      transition: "background 0.15s",
    }}
      onMouseEnter={e => !active && (e.currentTarget.style.background = "#f9fafb")}
      onMouseLeave={e => !active && (e.currentTarget.style.background = "transparent")}
    >
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: active ? "#1db87a" : "#d1d5db", flexShrink: 0 }} />
      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────

export default function LexiSum() {
  const [text, setText] = useState("");
  const [sessionId, setSessionId] = useState(null);
  const [wordCount, setWordCount] = useState(0);
  const [uploading, setUploading] = useState(false);

  const [targetLength, setTargetLength] = useState("Short");
  const [tone, setTone] = useState("Academic");
  const [extractKeywords, setExtractKeywords] = useState(true);
  const [autoCategorize, setAutoCategorize] = useState(false);

  const [activeMode, setActiveMode] = useState(null); // "summary"|"keypoints"|"sentiment"|"ask"
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [history, setHistory] = useState([]);
  const [activeHistory, setActiveHistory] = useState(null);

  const fileRef = useRef();

  // Upload file
  const handleFile = async (file) => {
    if (!file) return;
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["pdf", "docx", "txt"].includes(ext)) {
      setError("Only PDF, DOCX, TXT files are supported.");
      return;
    }
    setUploading(true);
    setError(null);
    setResult(null);
    setActiveMode(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const r = await fetch(`${API}/upload`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) { setError(d.detail || "Upload failed."); return; }
      setSessionId(d.session_id);
      setWordCount(d.word_count);
      setHistory(prev => [{ id: d.session_id, name: file.name }, ...prev.slice(0, 9)]);
      setActiveHistory(d.session_id);
    } catch {
      setError("Cannot reach the backend. Is it running on port 8000?");
    } finally {
      setUploading(false);
    }
  };

  const handlePaste = async () => {
    if (!text.trim()) { setError("Please enter some text first."); return; }
    setUploading(true);
    setError(null);
    setResult(null);
    setActiveMode(null);
    const blob = new Blob([text], { type: "text/plain" });
    const file = new File([blob], "pasted-text.txt");
    const form = new FormData();
    form.append("file", file);
    try {
      const r = await fetch(`${API}/upload`, { method: "POST", body: form });
      const d = await r.json();
      if (!r.ok) { setError(d.detail || "Upload failed."); return; }
      setSessionId(d.session_id);
      setWordCount(d.word_count);
      setHistory(prev => [{ id: d.session_id, name: "Pasted text" }, ...prev.slice(0, 9)]);
      setActiveHistory(d.session_id);
    } catch {
      setError("Cannot reach the backend.");
    } finally {
      setUploading(false);
    }
  };

  const runSummarise = async () => {
    if (!sessionId) { setError("Upload a document first."); return; }
    setLoading(true); setResult(null); setError(null); setActiveMode("summary");
    try {
      const r = await fetch(`${API}/summarise`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          length: targetLength.toLowerCase(),
        }),
      });
      const d = await r.json();
      setResult(d.result);
    } catch { setError("Server error."); }
    finally { setLoading(false); }
  };

  const toneMap = {
    "Academic": "keypoints",
    "Executive": "keypoints",
    "Conversational": "summary",
  };

  // When tone changes and there's a result, re-run
  const handleSummarise = () => {
    if (tone === "Academic" || tone === "Executive") runKeyPoints();
    else runSummarise();
  };

  const runKeyPoints = async () => {
    if (!sessionId) { setError("Upload a document first."); return; }
    setLoading(true); setResult(null); setError(null); setActiveMode("keypoints");
    try {
      const r = await fetch(`${API}/keypoints`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session_id: sessionId }),
      });
      const d = await r.json();
      setResult(d.result);
    } catch { setError("Server error."); }
    finally { setLoading(false); }
  };

  const mainAction = () => {
    if (tone === "Executive") runKeyPoints();
    else runSummarise();
  };

  const charCount = text.length;
  const hasSession = !!sessionId;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Serif+Display&display=swap');
        @keyframes lexi-spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; }
        body { margin: 0; font-family: 'DM Sans', sans-serif; background: #f9fafb; color: #111827; }
        textarea:focus { outline: none; }
        input:focus { outline: none; }
        button { font-family: 'DM Sans', sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #e5e7eb; border-radius: 4px; }
      `}</style>

      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>

        {/* ── NAV ── */}
        <nav style={{
          height: 56, background: "#fff",
          borderBottom: "1px solid #e5e7eb",
          display: "flex", alignItems: "center",
          padding: "0 24px", gap: 32, position: "sticky", top: 0, zIndex: 100,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginRight: 8 }}>
            <div style={{
              width: 28, height: 28, background: "#111827",
              borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <span style={{ color: "#1db87a", fontSize: 14, fontWeight: 700 }}>L</span>
            </div>
            <span style={{ fontFamily: "'DM Serif Display', serif", fontSize: 17, color: "#111827", letterSpacing: "-0.01em" }}>
              LexiSum AI
            </span>
          </div>

          {["Dashboard", "Workspace", "Library"].map(item => (
            <span key={item} style={{
              fontSize: 14, color: item === "Workspace" ? "#111827" : "#6b7280",
              cursor: "pointer", fontWeight: item === "Workspace" ? 500 : 400,
              borderBottom: item === "Workspace" ? "2px solid #1db87a" : "2px solid transparent",
              paddingBottom: 2,
            }}>{item}</span>
          ))}

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 14 }}>
            <button onClick={mainAction} style={{
              background: "#1db87a", color: "#fff",
              border: "none", borderRadius: 8,
              padding: "8px 16px", fontSize: 13, fontWeight: 600,
              cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
            }}>
              {Icons.plus} New Summary
            </button>
            <span style={{ color: "#9ca3af", cursor: "pointer" }}>{Icons.bell}</span>
            <span style={{ color: "#9ca3af", cursor: "pointer" }}>{Icons.settings}</span>
            <div style={{
              width: 32, height: 32, borderRadius: "50%",
              background: "#1db87a", color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 13, fontWeight: 600, cursor: "pointer",
            }}>S</div>
          </div>
        </nav>

        {/* ── BODY ── */}
        <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

          {/* ── SIDEBAR ── */}
          <aside style={{
            width: 240, background: "#fff",
            borderRight: "1px solid #e5e7eb",
            display: "flex", flexDirection: "column",
            padding: "20px 12px",
            overflowY: "auto",
          }}>
            <div style={{ marginBottom: 20, padding: "0 4px" }}>
              <p style={{ margin: "0 0 4px", fontSize: 12, fontWeight: 700, color: "#111827", letterSpacing: "0.02em" }}>
                Research History
              </p>
              <p style={{ margin: 0, fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Last 30 days
              </p>
            </div>

            {[
              { label: "Recent Summaries", icon: Icons.history },
              { label: "Pinned Notes", icon: Icons.pin },
              { label: "Collections", icon: Icons.folder },
              { label: "Archive", icon: Icons.archive },
            ].map(({ label, icon }) => (
              <div key={label} style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "9px 10px", borderRadius: 8, cursor: "pointer",
                color: "#6b7280", fontSize: 13,
                transition: "background 0.15s",
              }}
                onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                onMouseLeave={e => e.currentTarget.style.background = "transparent"}
              >
                <span style={{ opacity: 0.7 }}>{icon}</span>
                {label}
              </div>
            ))}

            {history.length > 0 && (
              <>
                <div style={{ margin: "16px 0 8px 4px", fontSize: 10, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                  Recent
                </div>
                {history.map(h => (
                  <HistoryItem key={h.id} name={h.name}
                    active={activeHistory === h.id}
                    onClick={() => setActiveHistory(h.id)} />
                ))}
              </>
            )}

            <div style={{ marginTop: "auto", padding: "16px 4px 0" }}>
              <div style={{
                background: "#f0fdf8", border: "1px solid #a7f3d0",
                borderRadius: 10, padding: "14px",
              }}>
                <p style={{ margin: "0 0 6px", fontSize: 13, fontWeight: 600, color: "#111827" }}>Upgrade to Pro</p>
                <p style={{ margin: "0 0 12px", fontSize: 12, color: "#6b7280", lineHeight: 1.5 }}>
                  Unlock unlimited summaries and advanced analytics.
                </p>
                <button style={{
                  width: "100%", background: "#111827", color: "#fff",
                  border: "none", borderRadius: 6, padding: "8px",
                  fontSize: 11, fontWeight: 700, cursor: "pointer",
                  letterSpacing: "0.06em",
                }}>LEARN MORE</button>
              </div>

              <div style={{ marginTop: 12 }}>
                {[
                  { label: "Help Center", icon: Icons.help },
                  { label: "Contact Support", icon: Icons.mail },
                ].map(({ label, icon }) => (
                  <div key={label} style={{
                    display: "flex", alignItems: "center", gap: 8,
                    padding: "8px 10px", borderRadius: 8,
                    color: "#6b7280", fontSize: 13, cursor: "pointer",
                  }}
                    onMouseEnter={e => e.currentTarget.style.background = "#f9fafb"}
                    onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                  >
                    {icon} {label}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* ── MAIN ── */}
          <main style={{ flex: 1, overflowY: "auto", padding: "28px 36px" }}>
            <div style={{ maxWidth: 760 }}>
              <p style={{ margin: "0 0 4px", fontSize: 11, fontWeight: 600, color: "#1db87a", textTransform: "uppercase", letterSpacing: "0.1em" }}>
                Create
              </p>
              <h1 style={{ margin: "0 0 8px", fontSize: 22, fontWeight: 600, color: "#111827", fontFamily: "'DM Serif Display', serif" }}>
                New Summary
              </h1>
              <p style={{ margin: "0 0 20px", fontSize: 14, color: "#6b7280", lineHeight: 1.6 }}>
                Paste your source text below or upload a file. LexiSum will extract the core arguments and data points for you.
              </p>

              {error && (
                <div style={{
                  display: "flex", alignItems: "center", gap: 8,
                  background: "#fef2f2", border: "1px solid #fecaca",
                  borderRadius: 8, padding: "10px 14px", marginBottom: 16,
                  fontSize: 13, color: "#dc2626",
                }}>
                  <span style={{ fontWeight: 600 }}>✕</span> {error}
                  <button onClick={() => setError(null)} style={{
                    marginLeft: "auto", background: "none", border: "none",
                    cursor: "pointer", color: "#dc2626", padding: 0,
                  }}>{Icons.x}</button>
                </div>
              )}

              {/* Text area */}
              <div style={{
                border: "2px solid",
                borderColor: hasSession ? "#1db87a" : "#e5e7eb",
                borderRadius: 12, background: "#fff", overflow: "hidden",
                transition: "border-color 0.2s",
              }}>
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Begin typing or paste your content here…"
                  style={{
                    width: "100%", minHeight: 280,
                    padding: "18px 20px",
                    fontSize: 14, color: "#374151", lineHeight: 1.75,
                    border: "none", resize: "none",
                    fontFamily: "'DM Sans', sans-serif",
                    background: "transparent",
                  }}
                />
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between",
                  padding: "10px 16px",
                  borderTop: "1px solid #f3f4f6",
                  background: "#fafafa",
                }}>
                  <div style={{ display: "flex", gap: 16, color: "#9ca3af", fontSize: 12 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      {Icons.file} {charCount.toLocaleString()} characters
                    </span>
                    {text && (
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        {Icons.clock} {readTime(text)}
                      </span>
                    )}
                    {hasSession && (
                      <span style={{ color: "#1db87a", fontWeight: 500 }}>
                        ✓ {wordCount.toLocaleString()} words indexed
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input ref={fileRef} type="file" accept=".pdf,.docx,.txt"
                      style={{ display: "none" }}
                      onChange={e => handleFile(e.target.files[0])} />
                    <button onClick={() => fileRef.current.click()} disabled={uploading} title="Upload file"
                      style={{
                        background: "none", border: "1px solid #e5e7eb",
                        borderRadius: 6, padding: "5px 8px", cursor: "pointer",
                        color: "#6b7280", display: "flex", alignItems: "center", gap: 5,
                        fontSize: 12,
                      }}>
                      {uploading ? <Spinner size={13} /> : Icons.upload}
                      {uploading ? "Uploading…" : "Upload file"}
                    </button>
                    <button onClick={handlePaste} disabled={!text.trim() || uploading} title="Index pasted text"
                      style={{
                        background: "none", border: "1px solid #e5e7eb",
                        borderRadius: 6, padding: "5px 8px", cursor: text.trim() ? "pointer" : "default",
                        color: text.trim() ? "#6b7280" : "#d1d5db",
                        display: "flex", alignItems: "center", gap: 5, fontSize: 12,
                      }}>
                      {Icons.link} Index text
                    </button>
                  </div>
                </div>
              </div>

              {/* Extra actions row */}
              {hasSession && (
                <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  {[
                    { label: "Extract Key Points", action: runKeyPoints, mode: "keypoints" },
                    { label: "Sentiment Analysis", action: async () => {
                      if (!sessionId) return;
                      setLoading(true); setResult(null); setError(null); setActiveMode("sentiment");
                      try {
                        const r = await fetch(`${API}/sentiment`, {
                          method: "POST", headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ session_id: sessionId }),
                        });
                        const d = await r.json();
                        setResult(d.result);
                      } catch { setError("Server error."); }
                      finally { setLoading(false); }
                    }, mode: "sentiment" },
                    { label: "Ask the Document", action: () => setActiveMode("ask"), mode: "ask" },
                  ].map(({ label, action, mode }) => (
                    <button key={mode} onClick={action} style={{
                      padding: "7px 14px",
                      border: `1px solid ${activeMode === mode ? "#1db87a" : "#e5e7eb"}`,
                      borderRadius: 8, background: activeMode === mode ? "#ecfdf5" : "#fff",
                      color: activeMode === mode ? "#1db87a" : "#6b7280",
                      fontSize: 12, fontWeight: 500, cursor: "pointer",
                      transition: "all 0.15s",
                    }}>{label}</button>
                  ))}
                </div>
              )}

              {/* Results */}
              {activeMode === "ask" && hasSession ? (
                <ChatPanel sessionId={sessionId} />
              ) : (
                <ResultPanel result={result} loading={loading} type={activeMode} />
              )}
            </div>
          </main>

          {/* ── RIGHT PANEL ── */}
          <aside style={{
            width: 260, background: "#fff",
            borderLeft: "1px solid #e5e7eb",
            padding: "24px 20px",
            overflowY: "auto", flexShrink: 0,
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 24 }}>
              <span style={{ color: "#6b7280" }}>{Icons.sliders}</span>
              <span style={{ fontSize: 15, fontWeight: 600, color: "#111827" }}>Summary Settings</span>
            </div>

            {/* Target length */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Target Length
              </p>
              <div style={{ display: "flex", gap: 0, border: "1px solid #e5e7eb", borderRadius: 8, overflow: "hidden" }}>
                {["Short", "Medium", "Long"].map(l => (
                  <button key={l} onClick={() => setTargetLength(l)} style={{
                    flex: 1, padding: "8px 0",
                    background: targetLength === l ? "#fff" : "transparent",
                    border: "none",
                    borderRight: l !== "Long" ? "1px solid #e5e7eb" : "none",
                    color: targetLength === l ? "#1db87a" : "#6b7280",
                    fontSize: 13, fontWeight: targetLength === l ? 600 : 400,
                    cursor: "pointer",
                    boxShadow: targetLength === l ? "inset 0 -2px 0 #1db87a" : "none",
                    transition: "all 0.15s",
                  }}>{l}</button>
                ))}
              </div>
            </div>

            {/* Output tone */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Output Tone
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {[
                  { label: "Academic", sub: "Formal, structured, citations", icon: Icons.academic },
                  { label: "Executive", sub: "Bullet points, key takeaways", icon: Icons.briefcase },
                  { label: "Conversational", sub: "Simplified language, casual", icon: Icons.chat },
                ].map(({ label, sub, icon }) => (
                  <div key={label} onClick={() => setTone(label)} style={{
                    display: "flex", alignItems: "center", gap: 12,
                    padding: "10px 12px", borderRadius: 10,
                    border: `1px solid ${tone === label ? "#1db87a" : "#e5e7eb"}`,
                    background: tone === label ? "#f0fdf8" : "#fff",
                    cursor: "pointer", transition: "all 0.15s",
                  }}>
                    <span style={{ color: tone === label ? "#1db87a" : "#9ca3af", flexShrink: 0 }}>{icon}</span>
                    <div>
                      <p style={{ margin: 0, fontSize: 13, fontWeight: 500, color: tone === label ? "#1db87a" : "#374151" }}>{label}</p>
                      <p style={{ margin: 0, fontSize: 11, color: "#9ca3af" }}>{sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Advanced options */}
            <div style={{ marginBottom: 28 }}>
              <p style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Advanced Options
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {[
                  { label: "Extract Keywords", value: extractKeywords, set: setExtractKeywords },
                  { label: "Auto-Categorize", value: autoCategorize, set: setAutoCategorize },
                ].map(({ label, value, set }) => (
                  <div key={label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 13, color: "#374151" }}>{label}</span>
                    <Toggle on={value} onChange={set} />
                  </div>
                ))}
              </div>
            </div>

            {/* Summarize button */}
            <button
              onClick={mainAction}
              disabled={loading || uploading || (!hasSession && !text.trim())}
              style={{
                width: "100%", padding: "13px",
                background: loading || uploading ? "#d1fae5" : "#1db87a",
                color: "#fff", border: "none", borderRadius: 10,
                fontSize: 15, fontWeight: 600, cursor: loading || uploading ? "wait" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                transition: "background 0.2s",
                boxShadow: "0 2px 8px rgba(29,184,122,0.25)",
              }}
            >
              {loading ? <Spinner size={16} color="#fff" /> : Icons.sparkles}
              {loading ? "Processing…" : "Summarize"}
            </button>

            <div style={{ marginTop: 16, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, color: "#9ca3af", fontSize: 11 }}>
              {Icons.shield} AI ENGINE: LEXI-V4 PRO
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
