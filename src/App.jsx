import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Film,
  FolderSync,
  Gauge,
  Heart,
  Loader2,
  MessageSquarePlus,
  Monitor,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Upload,
} from "lucide-react";

const APP_NAME = "EcLipse";
const TAGLINE = "Tiktok Anti compression tool for editors";
const DESCRIPTION =
  "tiktok takes your quality, so why not take on tiktok with a free non compression tool 👀. your on the tool rn.";

const CREATOR_NAME = "zedz";
const CREATOR_HANDLE = "@justzedz11";
const CREATOR_URL = "https://www.tiktok.com/@justzedz11";
const CREATOR_BIO =
  "canadian-bengali tiktok editor || 15? 16? || Neymar glazer || Made this for fun, Send feedback for help ♥";
const LOGO_SRC = "/favicon.png";
const PFP_SRC = "/neymar%20pfp.png";
const SIDE_BG_SRC = "/neymar-10.jpg";

const ELIANA_HANDLE = "@elianasfavw";
const JULIKA_HANDLE = "@julikalog";

const RULES = [
  {
    id: "pc-only",
    icon: Monitor,
    title: "PC Web TikTok Only",
    text: "You cannot upload the processed video on mobile TikTok—upload through TikTok on PC web.",
  },
  {
    id: "no-video-edit",
    icon: Ban,
    title: "No Video Edits After",
    text: "Do not edit, trim, crop, or re-render the video after it has been processed.",
  },
  {
    id: "no-audio-edit",
    icon: Music,
    title: "No Audio Edits After",
    text: "Do not edit or swap the audio after processing.",
  },
  {
    id: "transfer-ok",
    icon: FolderSync,
    title: "Transferring Is Safe",
    text: "Transferring or moving the processed edit between devices or folders will not affect the method.",
  },
];

const MODES = [
  {
    id: "zellpress",
    icon: Gauge,
    title: "EcLipse Standard",
    tag: "Recommended",
    text: "1080p 60fps locked timing, 10 Mbps steady cap, bt709 color.",
  },
  {
    id: "standard",
    icon: Sparkles,
    title: "Mobile Safe",
    tag: "1080p · 60fps",
    text: "1080p 60fps constant pacing with a 9 Mbps cap.",
  },
  {
    id: "custom",
    icon: SlidersHorizontal,
    title: "Custom",
    tag: "Tweakable",
    text: "Pick 1080p/720p, 30/60fps, and quality level.",
  },
];

const fmtSize = (b) => {
  const n = Number(b) || 0;
  return n >= 1e9 ? `${(n / 1e9).toFixed(2)} GB` : `${(n / 1e6).toFixed(1)} MB`;
};
const fmtRate = (b) => (b ? `${(Number(b) / 1e6).toFixed(1)} Mbps` : "Auto");
const fmtClock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const btn =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition cursor-pointer";
const primary = `${btn} bg-blue-500 text-slate-950 font-semibold shadow-[0_0_24px_-4px_rgba(59,130,246,0.75)] hover:bg-blue-400 disabled:opacity-50 disabled:cursor-not-allowed`;
const ghost = `${btn} border border-blue-900/70 bg-slate-950/60 text-slate-200 hover:border-blue-500/60 hover:text-blue-200`;

const Pill = ({ children }) => (
  <span className="rounded-md border border-blue-800/60 bg-blue-950/60 px-2.5 py-1 font-mono text-xs text-blue-200">
    {children}
  </span>
);

const Bar = ({ value }) => (
  <div className="h-1.5 overflow-hidden rounded-full bg-blue-950/90">
    <div
      className="h-full rounded-full bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.85)] transition-[width] duration-200"
      style={{ width: `${Math.min(100, Math.max(0, Number(value) || 0))}%` }}
    />
  </div>
);

const Seg = ({ label, value, opts, onChange }) => (
  <div>
    <div className="mb-2 text-xs font-medium text-blue-200/80">{label}</div>
    <div className="inline-flex flex-wrap rounded-lg border border-blue-900/70 bg-slate-950/80 p-0.5">
      {opts.map(([v, t]) => (
        <button
          key={t}
          type="button"
          onClick={() => onChange(v)}
          className={`rounded-md px-3 py-1.5 font-mono text-xs transition cursor-pointer ${
            value === v ? "bg-blue-500/20 text-blue-200" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  </div>
);

function ElLogo({ className = "h-8 w-8", missing = false, onError }) {
  if (missing) {
    return (
      <span
        aria-label="EcLipse emblem"
        className={`${className} inline-flex shrink-0 items-center justify-center rounded-full border border-blue-500/50 bg-blue-950/80 font-mono text-[10px] font-bold tracking-tight text-blue-200`}
      >
        EL
      </span>
    );
  }
  return (
    <img
      src={LOGO_SRC}
      alt="EcLipse EL emblem"
      onError={onError}
      className={`${className} shrink-0 rounded-full object-cover drop-shadow-[0_0_10px_rgba(59,130,246,0.55)]`}
    />
  );
}

function uploadFile(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const fd = new FormData();
    fd.append("video", file);
    xhr.open("POST", "/api/upload");
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress((e.loaded / e.total) * 100);
    xhr.onload = () => {
      let body = {};
      try {
        body = JSON.parse(xhr.responseText);
      } catch {}
      xhr.status < 300 ? resolve(body) : reject(new Error(body.error || "Upload failed."));
    };
    xhr.onerror = () => reject(new Error("Network error during upload."));
    xhr.send(fd);
  });
}

async function parseApiJson(response, fallbackMsg) {
  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`${fallbackMsg} (non-JSON response from server)`);
  }
  if (!response.ok) {
    throw new Error(data?.error || `${fallbackMsg} (HTTP ${response.status})`);
  }
  return data;
}

// CompressBase's embeddable method API. Per their terms the "Powered by CompressBase" link must stay
// visible next to the tool, and the output's "Patched by Compressbase" comment must be left alone.
const METHOD_API = "https://compressbase.com/method-api/client.mjs";

function MethodPanel({ getFile, baseName, hint }) {
  const [method, setMethod] = useState("editing-news");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [outUrl, setOutUrl] = useState("");

  useEffect(() => () => outUrl && URL.revokeObjectURL(outUrl), [outUrl]);

  async function apply() {
    setBusy(true);
    setOutUrl("");
    setStatus("Loading the method...");
    try {
      const { patchVideo } = await import(/* @vite-ignore */ METHOD_API);
      const input = await getFile();
      const result = await patchVideo(input, {
        postingDevice: method,
        assetsBaseURL: "https://compressbase.com",
        onStatus: setStatus,
      });
      setOutUrl(URL.createObjectURL(result));
      setStatus("Ready. The patch ran on this device.");
    } catch (e) {
      setStatus(e?.message || "The method failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-blue-900/70 bg-[#081226]/85 p-4">
      <div>
        <div className="text-sm font-semibold text-white">CompressBase method</div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">{hint}</p>
      </div>
      <Seg label="Method" value={method} onChange={setMethod} opts={[["editing-news", "Editing News (Better)"], ["zilem", "Nova (Beta)"]]} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={apply} disabled={busy} className={primary}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />} Apply method
        </button>
        {outUrl && (
          <a href={outUrl} download={`${baseName}_quality_fps.mp4`} className={primary}>
            <Download className="h-4 w-4" /> Download patched MP4
          </a>
        )}
      </div>
      {status && <p role="status" className="text-xs text-slate-300">{status}</p>}
      <p className="text-xs text-slate-500">
        Powered by{" "}
        <a href="https://compressbase.com/" target="_blank" rel="noreferrer" className="text-blue-300 underline">CompressBase</a>
      </p>
    </div>
  );
}

export default function App() {
  const [page, setPage] = useState("tool");
  const [stage, setStage] = useState("idle");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [showSafeZone, setShowSafeZone] = useState(false);
  const [upPct, setUpPct] = useState(0);
  const [mode, setMode] = useState("zellpress");
  const [custom, setCustom] = useState({ height: 1080, fps: 60, crf: 16 });
  const [pct, setPct] = useState(0);
  const [encFps, setEncFps] = useState(0);
  const [queuePos, setQueuePos] = useState(0);
  const [result, setResult] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const [logoMissing, setLogoMissing] = useState(false);
  const [pfpMissing, setPfpMissing] = useState(false);
  const [sideBgMissing, setSideBgMissing] = useState(false);

  const [elianaFound, setElianaFound] = useState(false);
  const [julikaFound, setJulikaFound] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");
  const elianaClicks = useRef(0);
  const julikaClicks = useRef(0);
  const typedBuf = useRef("");

  const [fbWorked, setFbWorked] = useState(true);
  const [fbDevice, setFbDevice] = useState("pc");
  const [fbNote, setFbNote] = useState("");
  const [fbSubmitting, setFbSubmitting] = useState(false);
  const [fbStatus, setFbStatus] = useState("");
  const [fbError, setFbError] = useState("");

  const socket = useRef(null);
  const jobId = useRef(null);
  const picker = useRef(null);
  const originalFile = useRef(null);

  useEffect(() => {
    const s = io();
    socket.current = s;
    s.on("connect", () => jobId.current && s.emit("join", jobId.current));
    s.on("queued", (q) => setQueuePos(q.position ?? 0));
    s.on("progress", (p) => {
      setQueuePos(0);
      setPct(p.percent ?? 0);
      setEncFps(p.fps ?? 0);
    });
    s.on("done", (r) => {
      setResult({ ...r, expires: Date.now() + r.ttl });
      setPct(100);
      setStage("done");
    });
    s.on("failed", (e) => {
      setError(e.error);
      setStage("ready");
    });
    return () => s.disconnect();
  }, []);

  useEffect(() => {
    if (stage !== "done") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [stage]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    const onKey = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key.length !== 1) return;
      typedBuf.current = (typedBuf.current + e.key.toLowerCase()).slice(-8);
      if (typedBuf.current.endsWith("eliana")) setElianaFound(true);
      if (typedBuf.current.endsWith("julika")) setJulikaFound(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function handleElianaPipClick() {
    elianaClicks.current += 1;
    if (elianaClicks.current >= 3) {
      setElianaFound(true);
      elianaClicks.current = 0;
    }
  }

  function handleJulikaFooterClick() {
    julikaClicks.current += 1;
    if (julikaClicks.current >= 3) {
      setJulikaFound(true);
      julikaClicks.current = 0;
    }
  }

  async function copyText(text, key) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(""), 1800);
    } catch {
      setCopiedKey("");
    }
  }

  async function pick(f) {
    if (!f) return;
    if (!/\.(mp4|mov)$/i.test(f.name)) return setError("Only .mp4 and .mov files are supported.");
    if (f.size > 2 * 1024 ** 3) return setError("That file is over the 2 GB limit.");
    setError("");
    setUpPct(0);
    setStage("uploading");
    const objectUrl = URL.createObjectURL(f);
    originalFile.current = f;
    try {
      const meta = await uploadFile(f, setUpPct);
      jobId.current = meta.id;
      socket.current.emit("join", meta.id);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(objectUrl);
      setFile(meta);
      setStage("ready");
    } catch (e) {
      URL.revokeObjectURL(objectUrl);
      setError(e.message);
      setStage("idle");
    }
  }

  async function run() {
    if (!file || stage === "encoding") return;
    setError("");
    setPct(0);
    setEncFps(0);
    setQueuePos(0);
    setStage("encoding");
    try {
      const r = await fetch(`/api/process/${file.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, custom }),
      });
      await parseApiJson(r, "Couldn't start processing");
    } catch (e) {
      setError(e.message || "Couldn't start processing.");
      setStage("ready");
    }
  }

  function goBackToPicker() {
    jobId.current = null;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl("");
    setShowSafeZone(false);
    setFile(null);
    setResult(null);
    setError("");
    setPct(0);
    setEncFps(0);
    setStage("idle");
  }

  async function submitFeedback(e) {
    e.preventDefault();
    if (fbSubmitting) return;
    setFbError("");
    setFbStatus("");
    setFbSubmitting(true);
    try {
      const r = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ worked: fbWorked, device: fbDevice, mode, note: fbNote }),
      });
      await parseApiJson(r, "Could not save feedback");
      setFbNote("");
      setFbStatus("Feedback submitted. Thanks for using EcLipse.");
    } catch (err) {
      setFbError(err?.message || "Could not save feedback.");
    } finally {
      setFbSubmitting(false);
    }
  }

  const rows = (m) => [
    ["File Size", fmtSize(m?.size)],
    ["Bitrate", fmtRate(m?.bitrate)],
    ["Frame Rate", `${m?.fps ?? 0} fps`],
    ["Resolution", `${m?.width ?? 0}×${m?.height ?? 0}`],
  ];
  const left = result ? result.expires - now : 0;
  const delta = result && result.original?.size ? (result.result.size / result.original.size - 1) * 100 : 0;
  const isVertical916 = file && file.height > file.width && Math.abs(file.width / file.height - 9 / 16) < 0.03;

  return (
    <div className="min-h-screen bg-[#050b18] text-slate-100 selection:bg-blue-500/30">
      <style>{`
        @keyframes eclipseOrbit {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        @keyframes eclipsePartFadeIn {
          0% {
            opacity: 0;
            transform: translateY(10px);
            filter: blur(2px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
            filter: blur(0);
          }
        }
        .eclipse-pfp-orbit {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 84px;
          height: 84px;
          border-radius: 9999px;
          padding: 2.5px;
          overflow: hidden;
          background: rgba(7, 19, 41, 0.95);
          box-shadow: 0 0 24px -4px rgba(59, 130, 246, 0.65);
          flex-shrink: 0;
        }
        .eclipse-pfp-orbit::before {
          content: "";
          position: absolute;
          inset: -120%;
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 255deg,
            rgba(96, 165, 250, 0.98) 305deg,
            rgba(37, 99, 235, 0.6) 340deg,
            transparent 360deg
          );
          animation: eclipseOrbit 7s linear infinite;
        }
        .eclipse-pfp-inner {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          overflow: hidden;
          background: #071329;
          border: 1px solid rgba(30, 58, 138, 0.7);
        }
        .eclipse-side-fade {
          -webkit-mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 0.92) 0%,
            rgba(0, 0, 0, 0.52) 42%,
            rgba(0, 0, 0, 0.12) 72%,
            transparent 100%
          );
          mask-image: linear-gradient(
            to right,
            rgba(0, 0, 0, 0.92) 0%,
            rgba(0, 0, 0, 0.52) 42%,
            rgba(0, 0, 0, 0.12) 72%,
            transparent 100%
          );
        }
        .eclipse-fade {
          opacity: 0;
          animation: eclipsePartFadeIn 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards;
          animation-delay: var(--fade-delay, 0ms);
        }
        .eclipse-egg-fade {
          animation: eclipsePartFadeIn 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(65%_100%_at_50%_0%,rgba(37,99,235,0.22),transparent)]" />

      {!sideBgMissing && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-y-0 left-0 z-0 hidden w-[28vw] max-w-sm overflow-hidden md:block"
        >
          <div className="eclipse-side-fade relative h-full w-full opacity-70">
            <img
              src={SIDE_BG_SRC}
              alt=""
              onError={() => setSideBgMissing(true)}
              className="h-full w-full object-cover object-[50%_22%] contrast-125"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#050b18]/10 via-[#050b18]/35 to-[#050b18]" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#050b18]/85 via-transparent to-[#050b18]/45" />
          </div>
        </div>
      )}
<main className="relative z-10 mx-auto max-w-4xl px-5 pb-20 pt-7">
        <header
          style={{ "--fade-delay": "40ms" }}
          className="eclipse-fade flex flex-wrap items-center justify-between gap-4 border-b border-blue-950/90 pb-4"
        >
          <div className="flex items-center gap-3">
            <ElLogo className="h-9 w-9" missing={logoMissing} onError={() => setLogoMissing(true)} />
            <span className="text-base font-semibold tracking-tight text-white">{APP_NAME}</span>
            <button
              type="button"
              onClick={handleElianaPipClick}
              aria-label="Secret badge"
              className="h-2 w-2 rounded-full bg-blue-400/70 shadow-[0_0_8px_rgba(96,165,250,0.85)] cursor-pointer"
            />
          </div>

          <nav className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage("tool")}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                page === "tool"
                  ? "bg-blue-500/20 text-blue-200 border border-blue-500/50 shadow-[0_0_16px_-4px_rgba(59,130,246,0.6)]"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              Tool
            </button>
            <button
              type="button"
              onClick={() => setPage("feedback")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                page === "feedback"
                  ? "bg-blue-500/20 text-blue-200 border border-blue-500/50 shadow-[0_0_16px_-4px_rgba(59,130,246,0.6)]"
                  : "text-slate-400 hover:text-slate-200 border border-transparent"
              }`}
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-blue-400" />
              Feedback
            </button>
          </nav>
        </header>

        <section className="mt-10 flex flex-col items-center space-y-4 text-center">
          <div style={{ "--fade-delay": "110ms" }} className="eclipse-fade flex flex-wrap items-center justify-center gap-3">
            <ElLogo className="h-10 w-10 sm:h-12 sm:w-12" missing={logoMissing} onError={() => setLogoMissing(true)} />
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              {APP_NAME}
            </h1>
          </div>

          <div style={{ "--fade-delay": "180ms" }} className="eclipse-fade">
            <Pill>{TAGLINE}</Pill>
          </div>

          <p
            style={{ "--fade-delay": "240ms" }}
            className="eclipse-fade max-w-2xl text-base leading-relaxed text-blue-100/80"
          >
            {DESCRIPTION}
          </p>

          <div
            role="note"
            style={{ "--fade-delay": "300ms" }}
            className="eclipse-fade flex w-full max-w-2xl items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-950/40 px-4 py-3 text-left text-xs leading-relaxed text-blue-200/90 shadow-[0_0_24px_-10px_rgba(59,130,246,0.5)]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
            <span>
              <strong className="font-semibold text-white">Release Note:</strong> Output quality still depends on TikTok&apos;s server encoding and your original source clip.
            </span>
          </div>

          <div className="grid w-full gap-3 pt-1 text-left sm:grid-cols-2">
            {RULES.map((r, idx) => {
              const Icon = r.icon;
              return (
                <div
                  key={r.id}
                  style={{ "--fade-delay": `${360 + idx * 70}ms` }}
                  className="eclipse-fade rounded-xl border border-blue-900/70 bg-[#081226]/80 p-3.5 shadow-[0_0_18px_-10px_rgba(59,130,246,0.45)]"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-blue-200">
                    <Icon className="h-4 w-4 shrink-0 text-blue-400" />
                    <span>{r.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{r.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        {elianaFound && (
          <div className="eclipse-egg-fade mt-6 rounded-xl border border-blue-400/50 bg-blue-950/60 p-4 shadow-[0_0_30px_-8px_rgba(59,130,246,0.65)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Heart className="h-4 w-4 text-blue-400 fill-blue-400/30" />
                <div className="text-sm">
                  <span className="font-medium text-white">ideas given by tara</span>{" "}
                  <span className="font-mono font-semibold text-blue-300">{ELIANA_HANDLE}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => copyText(ELIANA_HANDLE, "eliana")} className={ghost}>
                  {copiedKey === "eliana" ? <Check className="h-3.5 w-3.5 text-blue-300" /> : <Copy className="h-3.5 w-3.5 text-blue-400" />}
                  {copiedKey === "eliana" ? "Copied" : "Copy @"}
                </button>
                <a href={`https://www.tiktok.com/${ELIANA_HANDLE}`} target="_blank" rel="noreferrer" className={primary}>
                  Support <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {julikaFound && (
          <div className="eclipse-egg-fade mt-4 rounded-xl border border-blue-400/50 bg-blue-950/60 p-4 shadow-[0_0_30px_-8px_rgba(59,130,246,0.65)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Heart className="h-4 w-4 text-blue-400 fill-blue-400/30" />
                <div className="text-sm">
                  <span className="font-medium text-white">secret shout out</span>{" "}
                  <span className="text-blue-200">
                    i love <span className="font-mono font-semibold text-blue-300">{JULIKA_HANDLE}</span>
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => copyText(`i love ${JULIKA_HANDLE}`, "julika")} className={ghost}>
                  {copiedKey === "julika" ? <Check className="h-3.5 w-3.5 text-blue-300" /> : <Copy className="h-3.5 w-3.5 text-blue-400" />}
                  {copiedKey === "julika" ? "Copied" : "Copy"}
                </button>
                <a href={`https://www.tiktok.com/${JULIKA_HANDLE}`} target="_blank" rel="noreferrer" className={primary}>
                  Visit <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        )}

        {page === "tool" ? (
          <>
            {error && (
              <div role="alert" className="eclipse-egg-fade mt-6 rounded-lg border border-red-500/40 bg-red-950/50 px-4 py-3 text-sm text-red-200">
                {error}
              </div>
            )}

            {(stage === "idle" || stage === "uploading") && (
              <div
                role="button"
                tabIndex={0}
                style={{ "--fade-delay": "640ms" }}
                onClick={() => stage === "idle" && picker.current.click()}
                onKeyDown={(e) => e.key === "Enter" && stage === "idle" && picker.current.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  stage === "idle" && pick(e.dataTransfer.files[0]);
                }}
                className={`eclipse-fade mt-8 cursor-pointer rounded-2xl border border-dashed p-10 text-center transition ${
                  drag
                    ? "border-blue-400 bg-blue-500/10 shadow-[0_0_32px_-8px_rgba(59,130,246,0.7)]"
                    : "border-blue-900/80 bg-[#081226]/80 hover:border-blue-500/60"
                }`}
              >
                <input ref={picker} type="file" hidden accept=".mp4,.mov,video/mp4,video/quicktime" onChange={(e) => pick(e.target.files[0])} />
                {stage === "idle" ? (
                  <>
                    <Upload className="mx-auto h-7 w-7 text-blue-400" />
                    <p className="mt-3 text-base font-medium text-white">Drop your .mp4 or .mov edit</p>
                    <p className="mt-1 text-xs text-slate-400">Up to 2 GB · Auto-deletes after 15 minutes</p>
                  </>
                ) : (
                  <div className="mx-auto max-w-md space-y-3">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-300">Uploading...</span>
                      <span className="font-mono text-blue-300">{(Number(upPct) || 0).toFixed(0)}%</span>
                    </div>
                    <Bar value={upPct} />
                  </div>
                )}
              </div>
            )}

            {stage === "ready" && file && (
              <div className="eclipse-egg-fade mt-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button type="button" onClick={goBackToPicker} className={ghost}>
                    <ArrowLeft className="h-4 w-4 text-blue-400" /> Go Back
                  </button>
                  <div className="flex flex-wrap gap-2">
                    <Pill>{file.width}×{file.height}</Pill>
                    <Pill>{file.fps} FPS</Pill>
                    <Pill>{fmtRate(file.bitrate)}</Pill>
                    <Pill>{fmtSize(file.size)}</Pill>
                  </div>
                </div>

                <div className="grid gap-5 rounded-xl border border-blue-900/70 bg-[#081226]/85 p-5 sm:grid-cols-[190px_1fr]">
                  {previewUrl && (
                    <div className="space-y-2">
                      <div className="relative flex items-center justify-center overflow-hidden rounded-lg border border-blue-900/70 bg-black">
                        <video src={previewUrl} controls playsInline muted className="max-h-60 w-full object-contain" />
                        {showSafeZone && (
                          <div className="pointer-events-none absolute inset-0 border border-blue-400/40">
                            <div className="absolute right-2 top-1/3 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-blue-200">
                              UI Icons
                            </div>
                            <div className="absolute inset-x-0 bottom-0 flex items-end bg-gradient-to-t from-black/80 to-transparent p-2">
                              <span className="rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-blue-200">
                                Caption / Sound
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowSafeZone((v) => !v)}
                        className="flex w-full items-center justify-center gap-1.5 rounded-md border border-blue-900/70 bg-blue-950/50 px-2.5 py-1.5 text-xs text-blue-200 hover:border-blue-500/60 transition cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5 text-blue-400" />
                        {showSafeZone ? "Hide UI Guide" : "Show UI Guide"}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-col justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono uppercase text-blue-300/70">Selected Edit</div>
                      <div className="mt-1 break-all text-base font-medium text-white">{file.name}</div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-blue-950 pt-3 text-xs text-slate-300">
                      {isVertical916 ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-400" />
                          <span>9:16 vertical format.</span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="h-4 w-4 shrink-0 text-blue-400" />
                          <span>Format is {file.width}×{file.height}.</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {MODES.map((m) => {
                    const Icon = m.icon;
                    const active = mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setMode(m.id)}
                        className={`rounded-xl border p-4 text-left transition cursor-pointer ${
                          active
                            ? "border-blue-400 bg-blue-500/10 shadow-[0_0_24px_-8px_rgba(59,130,246,0.65)]"
                            : "border-blue-900/60 bg-[#081226]/75 hover:border-blue-700"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Icon className={`h-4 w-4 ${active ? "text-blue-300" : "text-slate-400"}`} />
                          <span className="rounded bg-blue-950/90 px-2 py-0.5 text-[11px] text-blue-200/80">{m.tag}</span>
                        </div>
                        <div className="mt-3 font-semibold text-white">{m.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-slate-400">{m.text}</p>
                      </button>
                    );
                  })}
                </div>

                {mode === "custom" && (
                  <div className="flex flex-wrap gap-6 rounded-xl border border-blue-900/70 bg-[#081226]/85 p-4">
                    <Seg label="Resolution" value={custom.height} onChange={(height) => setCustom((p) => ({ ...p, height }))} opts={[[1080, "1080p"], [720, "720p"]]} />
                    <Seg label="FPS" value={custom.fps} onChange={(fps) => setCustom((p) => ({ ...p, fps }))} opts={[[60, "60 FPS"], [30, "30 FPS"]]} />
                    <Seg label="Quality" value={custom.crf} onChange={(crf) => setCustom((p) => ({ ...p, crf }))} opts={[[15, "High"], [16, "Balanced"], [20, "Smaller"]]} />
                  </div>
                )}

                {/\.mp4$/i.test(file.name) && (
                  <MethodPanel
                    baseName={file.name.replace(/\.[^.]+$/, "")}
                    hint="Patches your original MP4 on this device. Nothing is re-encoded and our server isn't used."
                    getFile={async () => originalFile.current}
                  />
                )}

                <div className="flex justify-end">
                  <button type="button" onClick={run} className={primary}>
                    <Sparkles className="h-4 w-4" /> Process Edit
                  </button>
                </div>
              </div>
            )}

            {stage === "encoding" && (
              <div className="eclipse-egg-fade mt-8 rounded-2xl border border-blue-900/70 bg-[#081226]/90 p-7 space-y-4 shadow-[0_0_30px_-10px_rgba(59,130,246,0.5)]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-sm font-medium text-white">
                    <Loader2 className="h-4 w-4 animate-spin text-blue-400" />
                    <span>{queuePos > 0 ? `Waiting in line, you're #${queuePos}` : "Processing edit..."}</span>
                  </div>
                  <span className="font-mono text-sm text-blue-300">{(Number(pct) || 0).toFixed(0)}%</span>
                </div>
                <Bar value={pct} />
                <div className="flex justify-between font-mono text-xs text-slate-400">
                  <span>{encFps} fps</span>
                  <span>Keep tab open</span>
                </div>
              </div>
            )}

            {stage === "done" && result && (
              <div className="eclipse-egg-fade mt-8 space-y-5 rounded-xl border border-blue-900/70 bg-[#081226]/90 p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-lg font-semibold text-white">Ready</div>
                    <div className="mt-1 text-xs text-slate-400">
                      Size delta:{" "}
                      <span className="font-mono text-blue-300">
                        {delta > 0 ? `+${delta.toFixed(1)}%` : `${delta.toFixed(1)}%`}
                      </span>{" "}
                      · Expires in <span className="font-mono text-slate-200">{fmtClock(left)}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <a href={result.downloadUrl} className={primary}>
                      <Download className="h-4 w-4" /> Download MP4
                    </a>
                    <button type="button" onClick={() => setPage("feedback")} className={ghost}>
                      <MessageSquarePlus className="h-4 w-4 text-blue-400" /> Feedback
                    </button>
                    <button type="button" onClick={goBackToPicker} className={ghost}>
                      <RotateCcw className="h-4 w-4" /> New Edit
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  {[["Original", result.original], ["Output", result.result]].map(([heading, meta]) => (
                    <div key={heading} className="rounded-lg border border-blue-950 bg-slate-950/70 p-4">
                      <div className="mb-2.5 font-mono text-xs uppercase text-blue-300/80">{heading}</div>
                      <dl className="space-y-1.5 text-xs">
                        {rows(meta).map(([k, v]) => (
                          <div key={k} className="flex justify-between gap-2">
                            <dt className="text-slate-400">{k}</dt>
                            <dd className="font-mono text-slate-100">{v}</dd>
                          </div>
                        ))}
                      </dl>
                    </div>
                  ))}
                </div>

                <MethodPanel
                  baseName={(file?.name ?? "edit").replace(/\.[^.]+$/, "")}
                  hint="Optional: apply the method to the processed file above. It runs on this device."
                  getFile={async () => {
                    const r = await fetch(result.downloadUrl);
                    if (!r.ok) throw new Error("The processed file has expired. Process it again.");
                    return new File([await r.blob()], "edit.mp4", { type: "video/mp4" });
                  }}
                />
              </div>
            )}
          </>
        ) : (
          <section className="eclipse-egg-fade mt-8">
            <div className="rounded-xl border border-blue-900/70 bg-[#081226]/90 p-6">
              <div>
                <h2 className="text-xl font-semibold text-white">Send Feedback</h2>
                <p className="mt-1 text-xs text-slate-400">
                  Submissions go straight to the owner and are not shown publicly.
                </p>
              </div>

              <form onSubmit={submitFeedback} className="mt-5 space-y-4">
                <div>
                  <div className="mb-2 text-xs font-medium text-blue-200">Did it work?</div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFbWorked(true)}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                        fbWorked
                          ? "border-blue-400 bg-blue-500/15 text-white shadow-[0_0_20px_-6px_rgba(59,130,246,0.7)]"
                          : "border-blue-900/60 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <ThumbsUp className="h-4 w-4 text-blue-400" /> Worked
                    </button>
                    <button
                      type="button"
                      onClick={() => setFbWorked(false)}
                      className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium transition cursor-pointer ${
                        !fbWorked
                          ? "border-blue-400 bg-blue-500/15 text-white shadow-[0_0_20px_-6px_rgba(59,130,246,0.7)]"
                          : "border-blue-900/60 bg-slate-950/70 text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <ThumbsDown className="h-4 w-4 text-blue-400" /> Didn&apos;t Work
                    </button>
                  </div>
                </div>

                <Seg label="Tested On" value={fbDevice} onChange={setFbDevice} opts={[["pc", "PC Web"], ["mobile", "Mobile"], ["both", "Both"]]} />

                <div>
                  <label htmlFor="fb-note" className="mb-2 block text-xs font-medium text-blue-200">
                    Details (optional)
                  </label>
                  <textarea
                    id="fb-note"
                    rows={3}
                    maxLength={400}
                    value={fbNote}
                    onChange={(e) => setFbNote(e.target.value)}
                    placeholder="What happened when you uploaded or played it?"
                    className="w-full rounded-lg border border-blue-900/70 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none"
                  />
                </div>

                {fbError && (
                  <div role="alert" className="rounded-lg border border-red-500/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
                    {fbError}
                  </div>
                )}
                {fbStatus && (
                  <div role="status" className="rounded-lg border border-blue-500/40 bg-blue-950/50 px-3.5 py-2.5 text-xs text-blue-200">
                    {fbStatus}
                  </div>
                )}

                <div className="flex justify-end">
                  <button type="submit" disabled={fbSubmitting} className={primary}>
                    {fbSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    Send Feedback
                  </button>
                </div>
              </form>
            </div>
          </section>
        )}

        <section
          style={{ "--fade-delay": "740ms" }}
          className="eclipse-fade mt-12 rounded-2xl border border-blue-900/70 bg-[#081226]/85 p-5 shadow-[0_0_24px_-10px_rgba(59,130,246,0.5)]"
        >
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <span className="eclipse-pfp-orbit">
              <span className="eclipse-pfp-inner flex items-center justify-center">
                {!pfpMissing ? (
                  <img
                    src={PFP_SRC}
                    alt={`${CREATOR_NAME} Neymar profile picture`}
                    onError={() => setPfpMissing(true)}
                    className="h-full w-full object-cover grayscale"
                  />
                ) : (
                  <Film className="h-7 w-7 text-blue-400" />
                )}
              </span>
            </span>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-semibold text-white">{CREATOR_NAME}</span>
                  <span className="font-mono text-xs text-blue-300">{CREATOR_HANDLE}</span>
                </div>
                <a
                  href={CREATOR_URL}
                  target="_blank"
                  rel="noreferrer"
                  className={ghost}
                >
                  TikTok <ExternalLink className="h-3.5 w-3.5 text-blue-400" />
                </a>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">{CREATOR_BIO}</p>
            </div>
          </div>
        </section>

        <footer
          style={{ "--fade-delay": "820ms" }}
          className="eclipse-fade mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-blue-950/90 pt-5 text-xs text-slate-500"
        >
          <div className="flex items-center gap-2">
            <ElLogo className="h-5 w-5" missing={logoMissing} onError={() => setLogoMissing(true)} />
            <span>{APP_NAME}</span>
          </div>
          <button type="button" onClick={handleJulikaFooterClick} className="text-slate-500 hover:text-blue-300 transition cursor-pointer">
            {APP_NAME} · {TAGLINE}
          </button>
        </footer>
      </main>
    </div>
  );
}