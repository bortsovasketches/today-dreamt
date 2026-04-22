const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });

const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const { fetchDailyNews } = require("./lib/news");
const { generateScene } = require("./lib/generate");
const { generateSoundscape } = require("./lib/generate-audio");
const { saveScene, getScene, getTodayScene, hasScene, listScenes, today, getSceneImage, getRecentSceneMeta } = require("./lib/scene-store");
const { checkQuality } = require("./lib/quality-check");

const app = express();
const PORT = process.env.PORT || 3458;
const API_KEY = process.env.GEMINI_API_KEY;
const ADMIN_SECRET = process.env.ADMIN_SECRET || "";

if (!API_KEY) {
  console.error("GEMINI_API_KEY not set in .env file");
  process.exit(1);
}

if (!ADMIN_SECRET) {
  console.warn("WARNING: ADMIN_SECRET is not set. /api/generate will only work from localhost.");
}

// Security headers
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:"],
      mediaSrc: ["'self'"],
      connectSrc: ["'self'"],
    },
  },
}));

// Rate limiting
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests, please try again later." },
});

const generateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many generation requests." },
});

app.use("/api/", apiLimiter);

// Serve static frontend
app.use(express.static(path.join(__dirname, "public")));

// Serve scene sprite images from GCS
app.get("/api/scenes/:date/:filename", async (req, res) => {
  const { date, filename } = req.params;
  const image = await getSceneImage(date, filename);
  if (!image) {
    return res.status(404).json({ error: "Image not found" });
  }
  res.set("Content-Type", image.contentType);
  res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=60");
  res.send(image.buffer);
});

// API: get today's scene
app.get("/api/scene/today", async (req, res) => {
  res.set("Cache-Control", "no-cache");
  const scene = await getTodayScene();
  if (!scene) {
    return res.status(404).json({ error: "Today's dream hasn't been generated yet. Check back soon." });
  }
  res.json(scene);
});

// API: get scene by date
app.get("/api/scene/:date", async (req, res) => {
  const scene = await getScene(req.params.date);
  if (!scene) {
    return res.status(404).json({ error: "No dream found for this date." });
  }
  res.json(scene);
});

// API: list all available scenes
app.get("/api/scenes", async (req, res) => {
  res.json(await listScenes());
});

// Archive redirect (now a side panel on the main page)
app.get("/archive", (req, res) => {
  res.redirect("/");
});

// Per-dream permalink
app.get("/dream/:date", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dream.html"));
});

// API: manually trigger generation (admin only)
app.post("/api/generate", generateLimiter, express.json({ limit: "1kb" }), async (req, res) => {
  const ip = req.ip || req.connection.remoteAddress || "";
  const isLocal = ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1";
  const hasSecret = ADMIN_SECRET && req.headers["x-admin-secret"] === ADMIN_SECRET;

  if (!isLocal && !hasSecret) {
    return res.status(403).json({ error: "Forbidden" });
  }

  try {
    const force = req.body && req.body.force === true;
    const result = await runDailyGeneration({ force });
    res.json(result);
  } catch (err) {
    console.error("Generation error:", err.message);
    res.status(500).json({ error: "Generation failed. Check server logs." });
  }
});

// --- Daily generation logic ---

let isGenerating = false;

async function runDailyGeneration({ force = false } = {}) {
  if (isGenerating) {
    console.log("Generation already in progress, skipping.");
    return { status: "already_running" };
  }

  isGenerating = true;
  const date = today();

  const MAX_ATTEMPTS = 3;

  try {
    // Skip if already generated today (unless explicitly forced)
    if (!force && await hasScene(date)) {
      console.log(`Scene for ${date} already exists, skipping.`);
      return { status: "already_exists", date };
    }

    // Load recent scenes so we can avoid re-picking the same story
    const recent = await getRecentSceneMeta(7);
    const excludeHeadlines = recent.filter(m => m.date !== date).map(m => m.headline);
    const excludeUrls = recent.filter(m => m.date !== date).map(m => m.sourceUrl);
    if (excludeHeadlines.length > 0) {
      console.log(`Excluding ${excludeHeadlines.length} recent headline(s) from picker.`);
    }

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      console.log(`[${new Date().toISOString()}] Dream generation attempt ${attempt}/${MAX_ATTEMPTS} for ${date}...`);

      console.log("Fetching news (good news only)...");
      const news = await fetchDailyNews(API_KEY, { excludeHeadlines, excludeUrls });
      console.log(`Selected: "${news.headline}" (${news.source})`);

      console.log("Generating dream scene...");
      const { imageBuffer, mimeType, particleType } = await generateScene(API_KEY, news.headline, news.summary);
      console.log(`Image generated (${(imageBuffer.length / 1024).toFixed(0)} KB), particle type: ${particleType}`);

      console.log("Running quality check...");
      const imageBase64 = imageBuffer.toString("base64");
      const quality = await checkQuality(API_KEY, imageBase64, mimeType, news.headline, news.source);
      console.log(`Quality: ${quality.pass ? "PASS" : "FAIL"} — ${quality.reason}`);

      if (quality.pass || attempt === MAX_ATTEMPTS) {
        if (!quality.pass) {
          console.log(`Publishing anyway after ${MAX_ATTEMPTS} attempts (best effort).`);
        }

        // Generate ambient soundscape
        let audioBuffer = null;
        let audioMimeType = null;
        try {
          console.log("Generating dream soundscape...");
          const audio = await generateSoundscape(API_KEY, news.headline, particleType);
          audioBuffer = audio.audioBuffer;
          audioMimeType = audio.mimeType;
          console.log(`Soundscape generated (${(audioBuffer.length / 1024).toFixed(0)} KB)`);
        } catch (audioErr) {
          console.warn("Soundscape generation failed (non-fatal):", audioErr.message);
        }

        const meta = await saveScene(date, imageBuffer, {
          mimeType,
          headline: news.headline,
          source: news.source,
          sourceUrl: news.sourceUrl,
          particleType,
          audioBuffer,
          audioMimeType,
        });

        console.log(`Dream saved for ${date}: "${news.headline}"`);
        return meta;
      }

      console.log(`Attempt ${attempt} failed quality check, retrying with a new story...`);
    }
  } catch (err) {
    console.error("Generation failed:", err.message);
    throw err;
  } finally {
    isGenerating = false;
  }
}

// Startup — no auto-generation. Cloud Scheduler handles daily triggers.
app.listen(PORT, () => {
  console.log(`Today, Dreamt — server running on http://localhost:${PORT}`);
});
