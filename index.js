import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const app = express();
const PORT = process.env.PORT || 3000;
const ANILIST_URL = "https://graphql.anilist.co";
const allowedOrigins = (process.env.FRONTEND_ORIGIN || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

// Small in-memory cache. It resets when this server restarts.
const cache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

app.use(helmet());
app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server requests and local development.
    if (!origin || origin.includes("localhost") || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Origin is not allowed by CORS"));
  }
}));
app.use(express.json({ limit: "20kb" }));
app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Terlalu banyak request. Coba lagi sebentar." }
}));

function getCached(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}
function setCached(key, value) {
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

async function anilistRequest(query, variables = {}) {
  const response = await fetch(ANILIST_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query, variables }),
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`AniList returned ${response.status}: ${body.slice(0, 180)}`);
  }
  const payload = await response.json();
  if (payload.errors?.length) throw new Error(payload.errors[0].message || "AniList API error");
  return payload.data;
}

function mapAnime(item) {
  return {
    id: item.id,
    title: item.title?.english || item.title?.romaji || item.title?.native || "Untitled",
    titleRomaji: item.title?.romaji || null,
    titleNative: item.title?.native || null,
    description: (item.description || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, "").trim(),
    poster: item.coverImage?.extraLarge || item.coverImage?.large || null,
    banner: item.bannerImage || null,
    year: item.seasonYear || item.startDate?.year || null,
    season: item.season || null,
    format: item.format || null,
    status: item.status || null,
    episodes: item.episodes || null,
    duration: item.duration || null,
    score: item.averageScore ? item.averageScore / 10 : null,
    genres: item.genres || [],
    studios: item.studios?.nodes?.map((studio) => studio.name) || [],
    siteUrl: item.siteUrl || null,
    source: "AniList"
  };
}

const MEDIA_FIELDS = `
  id
  title { romaji english native }
  description(asHtml: false)
  coverImage { large extraLarge }
  bannerImage
  seasonYear
  season
  format
  status
  episodes
  duration
  averageScore
  genres
  siteUrl
  studios(isMain: true) { nodes { name } }
  startDate { year }
`;

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "haizenime-metadata-api" });
});

// GET /api/anime?page=1&search=clannad&genre=Romance
app.get("/api/anime", async (req, res) => {
  const page = Math.max(1, Math.min(50, Number.parseInt(req.query.page || "1", 10) || 1));
  const search = String(req.query.search || "").trim().slice(0, 80);
  const genre = String(req.query.genre || "").trim().slice(0, 40);
  const cacheKey = `list:${page}:${search.toLowerCase()}:${genre.toLowerCase()}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json({ ...cached, cached: true });

  const query = `
    query ($page: Int, $perPage: Int, $search: String, $genre: String) {
      Page(page: $page, perPage: $perPage) {
        pageInfo { currentPage hasNextPage total }
        media(type: ANIME, search: $search, genre: $genre, sort: POPULARITY_DESC, isAdult: false) {
          ${MEDIA_FIELDS}
        }
      }
    }
  `;
  try {
    const data = await anilistRequest(query, {
      page, perPage: 20,
      ...(search ? { search } : {}),
      ...(genre && genre !== "All" ? { genre } : {})
    });
    const result = {
      pageInfo: data.Page.pageInfo,
      results: data.Page.media.map(mapAnime)
    };
    setCached(cacheKey, result);
    res.json(result);
  } catch (error) {
    console.error("GET /api/anime:", error.message);
    res.status(502).json({ error: "Gagal mengambil metadata anime. Coba lagi nanti." });
  }
});

// GET /api/anime/:id
app.get("/api/anime/:id", async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: "ID anime tidak valid." });
  const cacheKey = `detail:${id}`;
  const cached = getCached(cacheKey);
  if (cached) return res.json({ ...cached, cached: true });

  const query = `
    query ($id: Int) {
      Media(id: $id, type: ANIME) {
        ${MEDIA_FIELDS}
        relations {
          edges {
            relationType
            node { id type title { romaji english } format }
          }
        }
      }
    }
  `;
  try {
    const data = await anilistRequest(query, { id });
    if (!data.Media) return res.status(404).json({ error: "Anime tidak ditemukan." });
    const result = {
      anime: {
        ...mapAnime(data.Media),
        relations: (data.Media.relations?.edges || [])
          .filter((edge) => edge.node?.type === "ANIME")
          .map((edge) => ({
            id: edge.node.id,
            relation: edge.relationType,
            title: edge.node.title?.english || edge.node.title?.romaji || "Untitled",
            format: edge.node.format
          }))
      }
    };
    setCached(cacheKey, result);
    res.json(result);
  } catch (error) {
    console.error("GET /api/anime/:id:", error.message);
    res.status(502).json({ error: "Gagal mengambil detail anime. Coba lagi nanti." });
  }
});

app.use((err, _req, res, _next) => {
  console.error(err.message);
  res.status(500).json({ error: "Terjadi kesalahan pada server." });
});

app.listen(PORT, () => {
  console.log(`HAIZENIME Metadata API listening on port ${PORT}`);
});
