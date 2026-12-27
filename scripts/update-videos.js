// Rebuilds videos.json from the full playlist: pnpm update-videos
// Also run weekly by .github/workflows/update-videos.yml, without installing
// dependencies, so only use Node built-ins here and in videos.js.
import { readFile, writeFile } from "node:fs/promises";
import { fetchPlaylist, SNAPSHOT_PATH } from "../videos.js";

const current = JSON.parse(await readFile(SNAPSHOT_PATH, "utf8"));
const ids = await fetchPlaylist();

// A few videos going private is normal, a big drop means a bad response
if (ids.length < current.length * 0.9) {
  throw new Error(
    `Refusing to shrink the list from ${current.length} to ${ids.length} videos`,
  );
}

await writeFile(SNAPSHOT_PATH, JSON.stringify(ids, null, 2) + "\n");
console.log(`Saved ${ids.length} videos (was ${current.length})`);
