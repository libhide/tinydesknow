import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { getVideos } from "./videos.js";

dotenv.config({ quiet: true });

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;

const template = readFileSync(path.join(__dirname, "index.html"), "utf8");

const app = express();
app.disable("x-powered-by");
app.use(cors());
app.use(express.static(path.join(__dirname, "public")));

// The page carries the whole video list and picks one in the browser, so the
// same HTML can be served to everyone straight from Vercel's CDN.
app.get("/", async (req, res) => {
  const { videos, isFresh } = await getVideos();

  res.set("Cache-Control", "public, max-age=0, must-revalidate");
  res.set(
    "Vercel-CDN-Cache-Control",
    `max-age=${isFresh ? 86400 : 60}, stale-while-revalidate=31536000`,
  );
  res.type("html").send(template.replace("__VIDEO_IDS__", videos.join(" ")));
});

app.get("/api/random-video", async (req, res) => {
  const { videos, lastUpdated } = await getVideos();

  res.set("Cache-Control", "no-store");
  res.json({
    videoId: videos[Math.floor(Math.random() * videos.length)],
    totalVideos: videos.length,
    cacheAge: lastUpdated,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
