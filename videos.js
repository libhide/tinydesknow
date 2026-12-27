import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PLAYLIST_ID = "PL1B627337ED6F55F0";
const REFRESH_INTERVAL = 24 * 60 * 60 * 1000; // 1 day
const REQUEST_TIMEOUT = 5000;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const SNAPSHOT_PATH = path.join(__dirname, "videos.json");

/**
 * Fetches public video IDs from the playlist, which is ordered newest first.
 * Stops at the first page containing an already known ID, so passing the
 * current list means only new concerts are fetched (usually a single request).
 */
export async function fetchPlaylist(knownIds = new Set()) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY is not set");
  }

  const ids = [];
  let pageToken;

  do {
    const params = new URLSearchParams({
      part: "contentDetails,status",
      fields:
        "nextPageToken,items(contentDetails/videoId,status/privacyStatus)",
      playlistId: PLAYLIST_ID,
      maxResults: "50",
      key: apiKey,
    });
    if (pageToken) params.set("pageToken", pageToken);

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?${params}`,
      { signal: AbortSignal.timeout(REQUEST_TIMEOUT) },
    );
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "YouTube API error");
    }

    // Private and deleted videos stay in the playlist but can't be played
    const pageIds = data.items
      .filter((item) => item.status.privacyStatus !== "private")
      .map((item) => item.contentDetails.videoId);

    ids.push(...pageIds.filter((id) => !knownIds.has(id)));

    if (pageIds.some((id) => knownIds.has(id))) break;
    pageToken = data.nextPageToken;
  } while (pageToken);

  return ids;
}

let videos = JSON.parse(readFileSync(SNAPSHOT_PATH, "utf8"));
let lastUpdated = null;
let pendingRefresh = null;

async function refresh() {
  try {
    const newIds = await fetchPlaylist(new Set(videos));
    videos = [...newIds, ...videos];
    lastUpdated = new Date();
  } catch (error) {
    console.error("Failed to check for new videos:", error.message);
  } finally {
    pendingRefresh = null;
  }
}

/** Never throws: falls back to the list we already have if YouTube is down. */
export async function getVideos() {
  const isFresh = () =>
    lastUpdated !== null && Date.now() - lastUpdated < REFRESH_INTERVAL;

  if (!isFresh()) {
    pendingRefresh ??= refresh();
    await pendingRefresh;
  }

  return { videos, lastUpdated, isFresh: isFresh() };
}
