// Rebuilds videos.json from the full playlist: pnpm update-videos
import dotenv from "dotenv";
import { writeFile } from "node:fs/promises";
import { fetchPlaylist, SNAPSHOT_PATH } from "../videos.js";

dotenv.config({ quiet: true });

const ids = await fetchPlaylist();
await writeFile(SNAPSHOT_PATH, JSON.stringify(ids, null, 2) + "\n");
console.log(`Saved ${ids.length} videos`);
