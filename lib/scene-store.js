const { Storage } = require("@google-cloud/storage");

const BUCKET_NAME = process.env.GCS_BUCKET || "today-dreamt-scenes";
const storage = new Storage();
const bucket = storage.bucket(BUCKET_NAME);

function dateStr(date) {
  // Use London timezone to match Cloud Scheduler (midnight UK)
  return date.toLocaleDateString("en-CA", { timeZone: "Europe/London" });
}

function today() {
  return dateStr(new Date());
}

function isValidDate(date) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date);
}

async function saveScene(date, imageBuffer, metadata) {
  const ext = metadata.mimeType === "image/png" ? "png" : "jpg";

  // Upload sprite image
  await bucket.file(`${date}/sprite.${ext}`).save(imageBuffer, {
    contentType: metadata.mimeType,
  });

  // Upload audio if provided
  let hasAudio = false;
  if (metadata.audioBuffer) {
    const audioExt = (metadata.audioMimeType || "audio/mp3").includes("wav") ? "wav" : "mp3";
    await bucket.file(`${date}/soundscape.${audioExt}`).save(metadata.audioBuffer, {
      contentType: metadata.audioMimeType || "audio/mp3",
    });
    hasAudio = true;
  }

  // Save metadata
  const meta = {
    date,
    headline: metadata.headline,
    source: metadata.source,
    sourceUrl: metadata.sourceUrl,
    particleType: metadata.particleType,
    hasAudio,
    generatedAt: new Date().toISOString(),
  };
  await bucket.file(`${date}/meta.json`).save(JSON.stringify(meta, null, 2), {
    contentType: "application/json",
  });

  // Update latest pointer
  await bucket.file("latest.json").save(JSON.stringify({ date }, null, 2), {
    contentType: "application/json",
  });

  return meta;
}

async function getScene(date) {
  if (!isValidDate(date)) return null;

  try {
    const [data] = await bucket.file(`${date}/meta.json`).download();
    const meta = JSON.parse(data.toString());

    const v = meta.generatedAt ? new Date(meta.generatedAt).getTime() : Date.now();

    // Find the sprite file
    for (const ext of ["png", "jpg"]) {
      const [exists] = await bucket.file(`${date}/sprite.${ext}`).exists();
      if (exists) {
        meta.spriteUrl = `/api/scenes/${date}/sprite.${ext}?v=${v}`;
        break;
      }
    }

    // Find the audio file
    for (const ext of ["mp3", "wav"]) {
      const [exists] = await bucket.file(`${date}/soundscape.${ext}`).exists();
      if (exists) {
        meta.audioUrl = `/api/scenes/${date}/soundscape.${ext}?v=${v}`;
        meta.hasAudio = true;
        break;
      }
    }

    return meta;
  } catch {
    return null;
  }
}

async function getTodayScene() {
  try {
    const [data] = await bucket.file("latest.json").download();
    const { date } = JSON.parse(data.toString());
    return getScene(date);
  } catch {
    return null;
  }
}

async function hasScene(date) {
  if (!isValidDate(date)) return false;
  try {
    const [exists] = await bucket.file(`${date}/meta.json`).exists();
    return exists;
  } catch {
    return false;
  }
}

async function listScenes() {
  try {
    const [files] = await bucket.getFiles({ prefix: "", delimiter: "/" });
    // getFiles with delimiter returns prefixes as directories
    const [, , apiResponse] = await bucket.getFiles({ prefix: "", delimiter: "/" });
    const prefixes = apiResponse.prefixes || [];
    return prefixes
      .map(p => p.replace(/\/$/, ""))
      .filter(f => /^\d{4}-\d{2}-\d{2}$/.test(f))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

async function getSceneImage(date, filename) {
  if (!isValidDate(date)) return null;
  // Validate filename to prevent path traversal
  if (!/^(sprite\.(png|jpg)|soundscape\.(mp3|wav))$/.test(filename)) return null;

  try {
    const [data] = await bucket.file(`${date}/${filename}`).download();
    const ext = filename.split(".").pop();
    const contentTypes = {
      png: "image/png",
      jpg: "image/jpeg",
      mp3: "audio/mpeg",
      wav: "audio/wav",
    };
    return {
      buffer: data,
      contentType: contentTypes[ext] || "application/octet-stream",
    };
  } catch {
    return null;
  }
}

async function getRecentSceneMeta(limit = 7) {
  const dates = await listScenes();
  const metas = [];
  for (const date of dates.slice(0, limit)) {
    try {
      const [data] = await bucket.file(`${date}/meta.json`).download();
      metas.push(JSON.parse(data.toString()));
    } catch {
      // ignore
    }
  }
  return metas;
}

async function deleteScene(date) {
  if (!isValidDate(date)) return false;
  try {
    const [files] = await bucket.getFiles({ prefix: `${date}/` });
    await Promise.all(files.map(f => f.delete().catch(() => {})));
    return true;
  } catch {
    return false;
  }
}

module.exports = { saveScene, getScene, getTodayScene, hasScene, listScenes, today, getSceneImage, getRecentSceneMeta, deleteScene };
