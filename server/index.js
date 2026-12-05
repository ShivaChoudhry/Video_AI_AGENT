import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import mongoose from "mongoose";
import multer from "multer";
import { requireAuth, signToken } from "./middleware/auth.js";
import { Meeting } from "./models/Meeting.js";
import { User } from "./models/User.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, "../.env"), override: true });

const PORT = Number(process.env.PORT || 5001);
const PYTHON_API_URL = process.env.PYTHON_API_URL || "http://127.0.0.1:8000";
const MONGO_URI = process.env.MONGO_URI || "";

const DATA_DIR = path.join(__dirname, "data");
const MEETINGS_FILE = path.join(DATA_DIR, "meetings.json");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const UPLOAD_DIR = path.join(__dirname, "uploads");

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 500 * 1024 * 1024 },
});
const app = express();

app.use(cors());
app.use(express.json({ limit: "10mb" }));

let useMongo = false;
let mongoError = null;

async function initDatabase() {
  if (!MONGO_URI) {
    console.log("MONGO_URI not set — using local JSON store.");
    return;
  }
  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    useMongo = true;
    mongoError = null;
    console.log(`Connected to MongoDB (${mongoose.connection.name}).`);
  } catch (err) {
    mongoError = err.message;
    console.warn("MongoDB unavailable, falling back to local JSON store:", err.message);
  }
}

function readJsonFile(filePath) {
  if (!fs.existsSync(filePath)) return [];
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return [];
  }
}

function writeJsonFile(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  obj.id = obj._id ? String(obj._id) : obj.id;
  delete obj._id;
  delete obj.__v;
  return obj;
}

function sanitizeUser(user) {
  if (!user) return null;
  const normalized = normalizeDoc(user);
  return {
    id: normalized.id,
    name: normalized.name || "",
    email: normalized.email,
  };
}

// ---------------- USER HELPERS ----------------

async function findUserByEmail(email) {
  const cleanEmail = email.trim().toLowerCase();
  if (useMongo) {
    const doc = await User.findOne({ email: cleanEmail });
    return normalizeDoc(doc);
  }
  return readJsonFile(USERS_FILE).find((u) => u.email === cleanEmail) || null;
}

async function createUser({ name, email, passwordHash }) {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = (name || "").trim() || cleanEmail.split("@")[0];
  if (useMongo) {
    const doc = await User.create({
      name: cleanName,
      email: cleanEmail,
      passwordHash,
    });
    return sanitizeUser(doc);
  }
  const users = readJsonFile(USERS_FILE);
  const record = {
    id: crypto.randomUUID(),
    name: cleanName,
    email: cleanEmail,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeJsonFile(USERS_FILE, users);
  return sanitizeUser(record);
}

// ---------------- MEETING HELPERS ----------------

async function listMeetingsForUser(userId) {
  if (useMongo) {
    const docs = await Meeting.find({ userId }).sort({ createdAt: -1 }).lean();
    return docs.map((d) => normalizeDoc(d));
  }
  return readJsonFile(MEETINGS_FILE)
    .filter((m) => m.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

async function getMeetingForUser(id, userId) {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    const doc = await Meeting.findOne({ _id: id, userId });
    return normalizeDoc(doc);
  }
  return (
    readJsonFile(MEETINGS_FILE).find((m) => m.id === id && m.userId === userId) ||
    null
  );
}

async function saveNewMeeting(payload) {
  if (useMongo) {
    const doc = await Meeting.create(payload);
    return normalizeDoc(doc);
  }
  const meetings = readJsonFile(MEETINGS_FILE);
  const record = {
    id: crypto.randomUUID(),
    ...payload,
    qaHistory: payload.qaHistory || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  meetings.unshift(record);
  writeJsonFile(MEETINGS_FILE, meetings);
  return record;
}

async function appendQaTurn(id, userId, turn) {
  if (useMongo) {
    const doc = await Meeting.findOneAndUpdate(
      { _id: id, userId },
      { $push: { qaHistory: turn } },
      { new: true }
    );
    return normalizeDoc(doc);
  }
  const meetings = readJsonFile(MEETINGS_FILE);
  const idx = meetings.findIndex((m) => m.id === id && m.userId === userId);
  if (idx === -1) return null;
  meetings[idx].qaHistory = [...(meetings[idx].qaHistory || []), turn];
  meetings[idx].updatedAt = new Date().toISOString();
  writeJsonFile(MEETINGS_FILE, meetings);
  return meetings[idx];
}

async function deleteMeetingForUser(id, userId) {
  if (useMongo) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await Meeting.findOneAndDelete({ _id: id, userId });
    return Boolean(res);
  }
  const meetings = readJsonFile(MEETINGS_FILE);
  const filtered = meetings.filter((m) => !(m.id === id && m.userId === userId));
  writeJsonFile(MEETINGS_FILE, filtered);
  return filtered.length !== meetings.length;
}

// ---------------- HEALTH ----------------

app.get("/api/health", async (_req, res) => {
  let pythonOk = false;
  try {
    const pyRes = await fetch(`${PYTHON_API_URL}/api/health`);
    pythonOk = pyRes.ok;
  } catch {
    pythonOk = false;
  }

  res.json({
    status: "ok",
    server: "express",
    storage: useMongo ? "mongodb" : "json-store",
    mongoError,
    pythonEngine: pythonOk ? "connected" : "unreachable",
  });
});

// ---------------- AUTH ROUTES ----------------

app.post("/api/auth/register", async (req, res) => {
  const { name = "", email = "", password = "" } = req.body || {};
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }
  if (!password || password.length < 6) {
    return res
      .status(400)
      .json({ error: "Password must be at least 6 characters long." });
  }

  try {
    const existing = await findUserByEmail(cleanEmail);
    if (existing) {
      return res
        .status(409)
        .json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser({ name, email: cleanEmail, passwordHash });
    const token = signToken(user);
    return res.status(201).json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email = "", password = "" } = req.body || {};
  const cleanEmail = email.trim().toLowerCase();

  if (!cleanEmail || !password) {
    return res.status(400).json({ error: "Email and password are required." });
  }

  try {
    const userRecord = await findUserByEmail(cleanEmail);
    if (!userRecord) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const valid = await bcrypt.compare(password, userRecord.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = sanitizeUser(userRecord);
    const token = signToken(user);
    return res.json({ token, user });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ user: req.user });
});

app.post("/api/auth/logout", (_req, res) => {
  res.json({ loggedOut: true });
});

// ---------------- MEETING ROUTES (PROTECTED) ----------------

app.get("/api/meetings", requireAuth, async (req, res) => {
  try {
    const meetings = await listMeetingsForUser(req.user.id);
    res.json({ meetings });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/meetings/:id", requireAuth, async (req, res) => {
  try {
    const meeting = await getMeetingForUser(req.params.id, req.user.id);
    if (!meeting) return res.status(404).json({ error: "Meeting not found." });
    res.json({ meeting });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/meetings/:id", requireAuth, async (req, res) => {
  try {
    await deleteMeetingForUser(req.params.id, req.user.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post(
  "/api/meetings/process",
  requireAuth,
  upload.single("file"),
  async (req, res) => {
    const source = req.body?.source?.trim() || "";
    const language = req.body?.language?.trim() || "auto";
    const uploadedFile = req.file;

    if (!source && !uploadedFile) {
      return res.status(400).json({
        error: "Provide either a YouTube URL or an audio/video file.",
      });
    }

    try {
      const form = new FormData();
      if (language && language !== "auto") {
        form.append("language", language);
      }

      if (uploadedFile) {
        const blob = await fs.openAsBlob(uploadedFile.path, {
          type: uploadedFile.mimetype || "application/octet-stream",
        });
        form.append("file", blob, uploadedFile.originalname || "upload.mp4");
      } else {
        form.append("source", source);
      }

      const pyRes = await fetch(`${PYTHON_API_URL}/api/process`, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(10 * 60 * 1000),
      });

      const data = await pyRes.json();
      if (!pyRes.ok) {
        return res.status(pyRes.status).json({
          error: data.detail || "Python processing failed.",
        });
      }

      const meeting = await saveNewMeeting({
        userId: req.user.id,
        source: uploadedFile ? uploadedFile.originalname : source,
        sourceType: uploadedFile ? "upload" : "youtube",
        language: data.language_code || language,
        provider: data.provider,
        collectionName: data.collection_name,
        title: data.title,
        transcript: data.transcript,
        summary: data.summary,
        actionableItems: data.actionable_items,
        decisions: data.decisions,
        questions: data.questions,
      });

      res.status(201).json({ meeting });
    } catch (err) {
      res.status(500).json({ error: err.message });
    } finally {
      if (uploadedFile && fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
    }
  }
);

app.post("/api/meetings/:id/ask", requireAuth, async (req, res) => {
  const question = req.body?.question?.trim();
  if (!question) {
    return res.status(400).json({ error: "Question is required." });
  }

  try {
    const meeting = await getMeetingForUser(req.params.id, req.user.id);
    if (!meeting) {
      return res.status(404).json({ error: "Meeting not found." });
    }

    const pyRes = await fetch(`${PYTHON_API_URL}/api/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        question,
        collection_name: meeting.collectionName,
      }),
    });

    const data = await pyRes.json();
    if (!pyRes.ok) {
      return res.status(pyRes.status).json({
        error: data.detail || "RAG query failed.",
      });
    }

    if (data.exited) {
      return res.json({
        answer: data.answer,
        exited: true,
        qaHistory: meeting.qaHistory || [],
      });
    }

    const updated = await appendQaTurn(meeting.id, req.user.id, {
      question,
      answer: data.answer,
      createdAt: new Date().toISOString(),
    });

    res.json({
      answer: data.answer,
      exited: false,
      qaHistory: updated?.qaHistory || [],
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.use((err, _req, res, _next) => {
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ error: "File exceeds the 500 MB upload size limit." });
  }
  return res.status(400).json({ error: err?.message || "Upload failed." });
});

initDatabase().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Express MERN server listening on http://127.0.0.1:${PORT}`);
  });
  server.requestTimeout = 10 * 60 * 1000;
});
