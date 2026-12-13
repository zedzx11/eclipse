import express from "express";
import http from "http";
import { Server } from "socket.io";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "ffmpeg-static";
import ffprobePath from "ffprobe-static";
import fs from "fs";
import path from "path";
import crypto from "crypto";

if (ffmpegPath) ffmpeg.setFfmpegPath(ffmpegPath);
if (ffprobePath?.path) ffmpeg.setFfprobePath(ffprobePath.path);

const PORT = process.env.PORT || 3000;
const TTL_MS = 15 * 60 * 1000;
const MAX_UPLOAD_BYTES = 2 * 1024 ** 3;

const UPLOADS_DIR = path.resolve("uploads");
const OUTPUTS_DIR = path.resolve("outputs");
const DATA_DIR = path.resolve("data");
const FEEDBACK_FILE = path.join(DATA_DIR, "feedback.json");

for (const dir of [UPLOADS_DIR, OUTPUTS_DIR, DATA_DIR]) {
  fs.mkdirSync(dir, { recursive: true });
}
if (!fs.existsSync(FEEDBACK_FILE)) {
  fs.writeFileSync(FEEDBACK_FILE, "[]", "utf8");
}

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.resolve("public")));
if (fs.existsSync(path.resolve("dist"))) {
  app.use(express.static(path.resolve("dist")));
}

const jobs = new Map();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || ".mp4";
    cb(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, cb) => {
    const ok =
      /\.(mp4|mov)$/i.test(file.originalname) ||
      ["video/mp4", "video/quicktime"].includes(file.mimetype);
    cb(ok ? null : new Error("Only .mp4 and .mov files are supported."), ok);
  },
});

function parseFps(rateStr) {
  if (!rateStr || typeof rateStr !== "string") return 60;
  const [num, den] = rateStr.split("/").map(Number);
  if (!num) return 60;
  return den ? Math.round((num / den) * 100) / 100 : num;
}

function probeVideo(filePath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(filePath, (err, data) => {
      if (err) return reject(err);
      const vStream = (data.streams || []).find((s) => s.codec_type === "video") || {};
      const stat = fs.statSync(filePath);
      const bitrate = Number(data.format?.bit_rate || vStream.bit_rate || 0);
      resolve({
        size: stat.size,
        bitrate,
        fps: parseFps(vStream.r_frame_rate || vStream.avg_frame_rate),
        width: Number(vStream.width || 0),
        height: Number(vStream.height || 0),
      });
    });
  });
}

function getEncodeSettings(mode, custom = {}) {
  if (mode === "standard") {
    return { width: 1080, height: 1920, fps: 60, crf: 17, maxrate: "9000k", bufsize: "18000k" };
  }
  if (mode === "custom") {
    const height = custom.height === 720 ? 720 : 1080;
    const width = Math.round((height * 9) / 16);
    const fps = custom.fps === 30 ? 30 : 60;
    const crf = [15, 16, 20].includes(Number(custom.crf)) ? Number(custom.crf) : 16;
    return { width, height, fps, crf, maxrate: "10000k", bufsize: "20000k" };
  }
  return { width: 1080, height: 1920, fps: 60, crf: 16, maxrate: "10000k", bufsize: "20000k" };
}

app.post("/api/upload", upload.single("video"), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video file received." });
  const id = path.basename(req.file.filename, path.extname(req.file.filename));
  try {
    const meta = await probeVideo(req.file.path);
    jobs.set(id, {
      id,
      name: req.file.originalname,
      inputPath: req.file.path,
      outputPath: null,
      meta,
      createdAt: Date.now(),
    });
    res.json({ id, name: req.file.originalname, ...meta });
  } catch {
    fs.rmSync(req.file.path, { force: true });
    res.status(400).json({ error: "Could not read video metadata." });
  }
});

app.post("/api/process/:id", async (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Upload session not found or expired." });

  const { mode = "zellpress", custom = {} } = req.body || {};
  const cfg = getEncodeSettings(mode, custom);
  const outName = `${job.id}-out.mp4`;
  const outPath = path.join(OUTPUTS_DIR, outName);
  job.outputPath = outPath;

  res.json({ ok: true, id: job.id });

  const durationSec = Math.max(1, (job.meta.size * 8) / Math.max(1, job.meta.bitrate || 5_000_000));
  const scaleFilter = `scale=${cfg.width}:${cfg.height}:force_original_aspect_ratio=decrease,pad=${cfg.width}:${cfg.height}:(ow-iw)/2:(oh-ih)/2`;

  ffmpeg(job.inputPath)
    .videoCodec("libx264")
    .videoFilters(scaleFilter)
    .outputOptions([
      "-preset veryfast",
      `-crf ${cfg.crf}`,
      `-maxrate ${cfg.maxrate}`,
      `-bufsize ${cfg.bufsize}`,
      `-r ${cfg.fps}`,
      "-pix_fmt yuv420p",
      "-color_primaries bt709",
      "-color_trc bt709",
      "-colorspace bt709",
      "-movflags +faststart",
    ])
    .audioCodec("aac")
    .audioBitrate("192k")
    .output(outPath)
    .on("progress", (p) => {
      let percent = typeof p.percent === "number" && Number.isFinite(p.percent) ? p.percent : 0;
      if (!percent && p.timemark) {
        const [h, m, s] = p.timemark.split(":").map(Number);
        const sec = (h || 0) * 3600 + (m || 0) * 60 + (s || 0);
        percent = Math.min(99, (sec / durationSec) * 100);
      }
      io.to(job.id).emit("progress", {
        percent: Math.min(99, Math.max(0, percent)),
        fps: Math.round(p.currentFps || 0),
      });
    })
    .on("end", async () => {
      try {
        const resultMeta = await probeVideo(outPath);
        setTimeout(() => {
          fs.rmSync(job.inputPath, { force: true });
          fs.rmSync(outPath, { force: true });
          jobs.delete(job.id);
        }, TTL_MS).unref();

        io.to(job.id).emit("done", {
          downloadUrl: `/api/download/${job.id}`,
          ttl: TTL_MS,
          original: job.meta,
          result: resultMeta,
        });
      } catch (err) {
        io.to(job.id).emit("failed", { error: err.message || "Failed to inspect output file." });
      }
    })
    .on("error", (err) => {
      io.to(job.id).emit("failed", { error: err.message || "FFmpeg processing failed." });
    })
    .run();
});

app.get("/api/download/:id", (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job || !job.outputPath || !fs.existsSync(job.outputPath)) {
    return res.status(404).json({ error: "Processed file not found or expired." });
  }
  const safeBase = path.basename(job.name, path.extname(job.name)).replace(/[^a-zA-Z0-9._-]/g, "_");
  res.download(job.outputPath, `${safeBase}_eclipse.mp4`);
});

app.post("/api/feedback", (req, res) => {
  const { worked, device, mode, note } = req.body || {};
  const entry = {
    id: crypto.randomUUID(),
    worked: Boolean(worked),
    device: ["pc", "mobile", "both"].includes(device) ? device : "pc",
    mode: typeof mode === "string" ? mode.slice(0, 32) : "zellpress",
    note: typeof note === "string" ? note.trim().slice(0, 400) : "",
    createdAt: new Date().toISOString(),
  };
  try {
    const existing = JSON.parse(fs.readFileSync(FEEDBACK_FILE, "utf8") || "[]");
    existing.push(entry);
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(existing, null, 2), "utf8");
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: "Failed to write feedback." });
  }
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ error: err?.message || "Request error." });
});

io.on("connection", (socket) => {
  socket.on("join", (roomId) => {
    if (typeof roomId === "string" && roomId.length > 0) {
      socket.join(roomId);
    }
  });
});

setInterval(() => {
  const cutoff = Date.now() - TTL_MS * 2;
  for (const [id, job] of jobs.entries()) {
    if (job.createdAt < cutoff) {
      fs.rmSync(job.inputPath, { force: true });
      if (job.outputPath) fs.rmSync(job.outputPath, { force: true });
      jobs.delete(id);
    }
  }
}, 60_000).unref();

server.listen(PORT, () => {
  console.log(`EcLipse server listening on http://localhost:${PORT}`);
});