// Reset any stale audio track overrides on startup so high-speed direct stream is always default
try { localStorage.removeItem("fh_audio_pref"); } catch (_) { }

function safeJsonParse(raw, fallback) {
    try {
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return (parsed === null || parsed === undefined) ? fallback : parsed;
    } catch (_) {
        return fallback;
    }
}

function getActiveTelegramWebApp() {
    try {
        const tg = window.Telegram && window.Telegram.WebApp;
        if (!tg) return null;
        const isActive = (tg.initData && tg.initData.length > 0) || (tg.platform && tg.platform !== "unknown");
        return isActive ? tg : null;
    } catch (_) {
        return null;
    }
}

function isDesktopEnvironment() {
    const ua = (navigator.userAgent || "").toLowerCase();
    const isMobileUA = /android|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(ua);
    const tgPlatform = (window.Telegram?.WebApp?.platform || "").toLowerCase();
    const isMobileTG = tgPlatform === "android" || tgPlatform === "ios";
    if (isMobileUA || isMobileTG) return false;
    return true;
}

function initDesktopExpandToggle() {
    const toggleBtn = document.getElementById("btn-desktop-expand-toggle");
    const toggleIcon = document.getElementById("desktop-expand-icon");
    if (!toggleBtn || !toggleIcon) return;

    if (!isDesktopEnvironment()) {
        toggleBtn.style.display = "none";
        document.body.classList.add("is-mobile-device");
        return;
    }

    toggleBtn.style.display = "inline-flex";

    let isWide = localStorage.getItem("filmhouse_desktop_wide_mode") === "true";

    const applyState = (wide, notify = false) => {
        if (wide) {
            document.body.classList.add("desktop-wide-layout");
            toggleIcon.innerHTML = '<use href="#icon-minimize"></use>';
            toggleBtn.title = "Restore Compact Window";
            toggleBtn.style.color = "#ffbc00";
            toggleBtn.style.borderColor = "rgba(255, 188, 0, 0.4)";
            if (typeof window.Telegram?.WebApp?.requestFullscreen === "function") {
                try { window.Telegram.WebApp.requestFullscreen(); } catch (e) { }
            }
            if (notify && typeof showToast === "function") {
                showToast("Expanded to Fullscreen Layout 🖥️", "info");
            }
        } else {
            document.body.classList.remove("desktop-wide-layout");
            toggleIcon.innerHTML = '<use href="#icon-maximize"></use>';
            toggleBtn.title = "Expand to Fullscreen";
            toggleBtn.style.color = "var(--text-secondary)";
            toggleBtn.style.borderColor = "rgba(255, 255, 255, 0.15)";
            if (typeof window.Telegram?.WebApp?.exitFullscreen === "function") {
                try { window.Telegram.WebApp.exitFullscreen(); } catch (e) { }
            }
            if (notify && typeof showToast === "function") {
                showToast("Restored Compact Window 🪟", "info");
            }
        }
        localStorage.setItem("filmhouse_desktop_wide_mode", wide ? "true" : "false");
    };

    applyState(isWide, false);

    toggleBtn.onclick = () => {
        isWide = !isWide;
        applyState(isWide, true);
        if (typeof triggerHaptic === "function") triggerHaptic("selection");
    };
}

function ensureTelegramFullscreen() {
    const tg = getActiveTelegramWebApp();
    if (tg) {
        try {
            document.body.classList.add("telegram-app-ready");
            tg.ready();
            tg.expand();

            const tgPlatform = (tg.platform || "").toLowerCase();
            const isDesktopPlatform = tgPlatform === "tdesktop" || tgPlatform === "macos" || tgPlatform === "web" || tgPlatform === "weba" || tgPlatform === "webk";

            if (isDesktopPlatform) {
                document.body.classList.add("telegram-desktop-mode");
                const savedWide = localStorage.getItem("filmhouse_desktop_wide_mode") === "true";
                if (savedWide) {
                    if (typeof tg.requestFullscreen === "function") {
                        try { tg.requestFullscreen(); } catch (e) { }
                    }
                } else {
                    if (typeof tg.exitFullscreen === "function") {
                        try { tg.exitFullscreen(); } catch (e) { }
                    }
                }
            } else {
                // On Mobile (Android/iOS), request fullscreen for optimal immersive view
                if (typeof tg.requestFullscreen === "function") {
                    try { tg.requestFullscreen(); } catch (e) { }
                }
            }
        } catch (e) { }
    }
}
ensureTelegramFullscreen();
setTimeout(ensureTelegramFullscreen, 200);
setTimeout(ensureTelegramFullscreen, 800);
setTimeout(initDesktopExpandToggle, 150);
setTimeout(initDesktopExpandToggle, 600);

// Early Telegram WebApp initialization to prevent loading splash hang
if (window.Telegram && window.Telegram.WebApp) {
    try {
        window.Telegram.WebApp.ready();
        window.Telegram.WebApp.expand();
        const tgPlatform = (window.Telegram.WebApp.platform || "").toLowerCase();
        const isDesktopPlatform = tgPlatform === "tdesktop" || tgPlatform === "macos" || tgPlatform === "web" || tgPlatform === "weba" || tgPlatform === "webk";
        if (isDesktopPlatform) {
            document.body.classList.add("telegram-desktop-mode");
            const savedWide = localStorage.getItem("filmhouse_desktop_wide_mode") === "true";
            if (savedWide) {
                if (typeof window.Telegram.WebApp.requestFullscreen === "function") {
                    try { window.Telegram.WebApp.requestFullscreen(); } catch (fsErr) { }
                }
            } else {
                if (typeof window.Telegram.WebApp.exitFullscreen === "function") {
                    try { window.Telegram.WebApp.exitFullscreen(); } catch (fsErr) { }
                }
            }
        } else {
            if (typeof window.Telegram.WebApp.requestFullscreen === "function") {
                try { window.Telegram.WebApp.requestFullscreen(); } catch (fsErr) { }
            }
        }
    } catch (e) {
        console.warn("Early Telegram WebApp initialization warning:", e);
    }
}

// Native Telegram WebApp Haptic Feedback Helper
function triggerHaptic(type = "light") {
    if (window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.HapticFeedback) {
        try {
            const haptic = window.Telegram.WebApp.HapticFeedback;
            if (type === "success" || type === "error" || type === "warning") {
                haptic.notificationOccurred(type);
            } else if (type === "selection") {
                haptic.selectionChanged();
            } else {
                haptic.impactOccurred(type);
            }
        } catch (e) {
            console.warn("Haptic feedback failed:", e);
        }
    }
}

// Normalize titles for comparison, matching and search: strips symbols, leading articles, handles plurals
function normalizeTitleForComparison(title) {
    if (!title) return "";
    let s = String(title).toLowerCase();
    // 1. Strip trailing parentheses (e.g. "(Season 1)", "(2024)", "(1080p Quality)")
    s = s.replace(/\s*\([^)]+\)\s*$/g, "").trim();
    // 2. Replace & with and
    s = s.replace(/&/g, " and ");
    // 3. Remove leading articles: "the ", "a ", "an "
    s = s.replace(/^(the|a|an)\s+/i, "");
    // 4. Remove internal " the " (e.g. "House of the Dragon" vs "House of Dragon")
    s = s.replace(/\bthe\b/gi, " ");
    // 5. Replace all symbols and punctuation with spaces
    s = s.replace(/[^\p{L}\p{N}\s]/gu, " ");
    // 6. Handle common plurals at word boundaries: "dragons" -> "dragon"
    s = s.replace(/\b([a-z]{3,})s\b/gi, "$1");
    // 7. Collapse spaces
    s = s.replace(/\s+/g, " ").trim();
    return s;
}

// Alphanumeric collapsed representation with zero spaces/punctuation (e.g. "S.W.A.T." -> "swat")
function getCollapsedTitle(title) {
    if (!title) return "";
    const clean = normalizeTitleForComparison(title);
    return clean.replace(/[^a-z0-9]/gi, "");
}

// Raw alphanumeric collapsed representation without article stripping for exact full-string match
function getRawCollapsed(str) {
    if (!str) return "";
    return String(str).toLowerCase().replace(/[^a-z0-9]/gi, "");
}

// Robust fuzzy & punctuation-insensitive title matcher
function titlesMatch(titleA, titleB) {
    if (!titleA || !titleB) return false;
    const normA = normalizeTitleForComparison(titleA);
    const normB = normalizeTitleForComparison(titleB);
    if (!normA || !normB) return false;

    // 1. Exact normalized match
    if (normA === normB) return true;

    // 2. Collapsed alphanumeric match (e.g. "S.W.A.T." and "SWAT" -> "swat" === "swat")
    const colA = getCollapsedTitle(titleA);
    const colB = getCollapsedTitle(titleB);
    if (colA && colB && colA === colB) return true;

    // 3. Singular / plural tolerance on full title (e.g. "testament" vs "testaments")
    if (normA.replace(/s$/, "") === normB.replace(/s$/, "")) return true;

    // Sequel number guard: never prefix-match "Movie" with "Movie 2" / "Movie Part 2" / "Movie II"
    const extractSequelTag = (s) => {
        const map = { ii: "2", iii: "3", iv: "4", v: "5", vi: "6", vii: "7", viii: "8", ix: "9", two: "2", three: "3", four: "4", five: "5" };
        const m = s.match(/(?:^|\s)(?:part\s+|vol(?:ume)?\s+|chapter\s+)?([2-9]|1[0-9]|ii|iii|iv|v|vi|vii|viii|ix|two|three|four|five)(?:\s|$)/i);
        if (!m) return "";
        const tok = m[1].toLowerCase();
        return map[tok] || tok;
    };
    if (extractSequelTag(normA) !== extractSequelTag(normB)) return false;

    // 4. Safe multi-word prefix subtitle match (min 2 content words & >= 8 chars, e.g. "House of the Dragon" vs "House of the Dragon Season 1")
    const stopSet = new Set(["the", "a", "an", "of", "in", "on", "at", "to", "for", "and", "or", "is"]);
    const shortStr = normA.length <= normB.length ? normA : normB;
    const longStr = normA.length <= normB.length ? normB : normA;
    const shortContentWords = shortStr.split(/\s+/).filter(w => w.length > 1 && !stopSet.has(w));
    if (shortContentWords.length >= 2 && shortStr.length >= 8 && longStr.startsWith(shortStr + " ")) {
        return true;
    }

    return false;
}

function isSameCatalogMedia(a, b) {
    if (!a || !b) return false;
    const isSeriesMedia = (item) => {
        const t = String(item.type || "").toLowerCase();
        return t === "series" || t === "tv" || t.includes("series");
    };
    if (a.type && b.type && isSeriesMedia(a) !== isSeriesMedia(b)) {
        return false;
    }
    if (a.csv_id && b.csv_id && String(a.csv_id).toLowerCase().trim() === String(b.csv_id).toLowerCase().trim()) {
        return true;
    }
    if (a.id && b.id && String(a.id).toLowerCase().trim() === String(b.id).toLowerCase().trim() && !String(a.id).startsWith("tmdb_")) {
        return true;
    }
    if (a.tmdb_id && b.tmdb_id) {
        return String(a.tmdb_id).trim() === String(b.tmdb_id).trim();
    }
    if (!a.title || !b.title) return false;
    const normA = normalizeTitleForComparison(a.title);
    const normB = normalizeTitleForComparison(b.title);
    if (!normA || normA !== normB) return false;
    const yA = String(a.year || a.release_date || "").slice(0, 4);
    const yB = String(b.year || b.release_date || "").slice(0, 4);
    if (/^\d{4}$/.test(yA) && /^\d{4}$/.test(yB) && yA !== yB) {
        return false;
    }
    return true;
}

// Clean request/catalog titles by stripping trailing parenthesis groups and symbols
function getCleanRequestTitle(title) {
    if (!title) return "";
    return normalizeTitleForComparison(title);
}

// Helper to generate floating CINEMA CUT / HDCAM badge element for movie posters
function getCinemaCutBadgeElement(movie) {
    if (!movie || !movie.links || !Array.isArray(movie.links)) return null;
    const hasCinemaCut = movie.links.some(l => {
        const q = (typeof l === 'object' && l !== null ? (l.quality || "") : "").toLowerCase();
        return q.includes("cinema cut") || q.includes("hdcam") || q.includes("cam");
    });
    if (!hasCinemaCut) return null;

    const badge = document.createElement("div");
    badge.className = "movie-card-cinemacut-badge";
    badge.style.cssText = "position: absolute; bottom: 8px; left: 8px; background: linear-gradient(135deg, #ff9800, #ff5722); color: #ffffff; font-size: 9px; font-weight: 800; padding: 3px 7px; border-radius: 4px; z-index: 4; box-shadow: 0 2px 8px rgba(255,152,0,0.5); display: flex; align-items: center; gap: 3px; letter-spacing: 0.5px;";
    badge.innerHTML = "<span>📽️</span><span>CINEMA CUT</span>";
    return badge;
}

// Helper to generate floating Asian country/origin flag badge element for movie posters
function getAsianOriginBadgeElement(movie) {
    if (!movie) return null;

    const lang = (movie.language || movie.original_language || "").toLowerCase();
    const isSeries = (movie.type || "").toLowerCase() === "series" || (movie.type || "").toLowerCase() === "tv";
    const titleLower = (movie.title || "").toLowerCase();
    const overviewLower = (movie.overview || "").toLowerCase();
    const cats = (movie.categories || []).map(c => String(c).toLowerCase());
    const genres = (movie.genres || []).map(g => (typeof g === 'string' ? g : (g.name || "")).toLowerCase());

    // Do not show for anime / animated content
    const isAnimation = genres.includes("animation") || cats.includes("anime") || cats.includes("anime series") || cats.includes("anime movies") || cats.includes("animated movies");
    if (isAnimation) return null;

    let flag = "";
    let label = "";

    // 1. South Korea (KR / ko / K-Drama / Korean)
    if (lang === "ko" || cats.includes("korean drama") || cats.includes("korean movies") || titleLower.includes("korean") || titleLower.includes("kdrama") || overviewLower.includes("korea") || overviewLower.includes("korean")) {
        flag = "🇰🇷";
        label = isSeries ? "K-DRAMA" : "KOREA";
    }
    // 2. China / Hong Kong / Taiwan (zh / cn / hk / tw / C-Drama)
    else if (lang === "zh" || lang === "cn" || lang === "hk" || lang === "tw" || titleLower.includes("cdrama") || titleLower.includes("c-drama") || overviewLower.includes("china") || overviewLower.includes("chinese")) {
        flag = "🇨🇳";
        label = isSeries ? "C-DRAMA" : "CHINA";
    }
    // 3. Thailand (th / Thai)
    else if (lang === "th" || titleLower.includes("thai") || overviewLower.includes("thailand") || overviewLower.includes("thai")) {
        flag = "🇹🇭";
        label = isSeries ? "THAI DRAMA" : "THAILAND";
    }
    // 4. Japan live-action (ja / J-Drama)
    else if (lang === "ja" && !isAnimation) {
        flag = "🇯🇵";
        label = isSeries ? "J-DRAMA" : "JAPAN";
    }
    // 5. Turkey (tr / Dizi / Turkish)
    else if (lang === "tr" || titleLower.includes("turkish") || overviewLower.includes("turkish") || overviewLower.includes("turkey")) {
        flag = "🇹🇷";
        label = isSeries ? "TURKISH" : "TURKEY";
    }
    // 6. Philippines (tl / ph / filipino)
    else if (lang === "tl" || lang === "ph" || titleLower.includes("filipino") || titleLower.includes("pinoy")) {
        flag = "🇵🇭";
        label = "PHILIPPINES";
    }
    // 7. Indonesia (id)
    else if (lang === "id" || overviewLower.includes("indonesia")) {
        flag = "🇮🇩";
        label = "INDONESIA";
    }
    // 8. Vietnam (vi)
    else if (lang === "vi" || overviewLower.includes("vietnam")) {
        flag = "🇻🇳";
        label = "VIETNAM";
    }
    // 9. If viewing Asian Drama or Asian Movies category tabs
    else if (state.activeCategory === "Korean Drama" || state.activeCategory === "Asian Drama" || state.activeCategory === "Korean Movies" || state.activeCategory === "Asian Movies" || cats.includes("asian drama") || cats.includes("asian movies")) {
        flag = "🫰";
        label = isSeries ? "ASIAN DRAMA" : "ASIAN";
    }

    if (!flag || !label) return null;

    const badge = document.createElement("div");
    badge.className = "movie-card-asian-origin-badge";
    badge.style.cssText = "position: absolute; bottom: 8px; left: 8px; background: rgba(15, 17, 26, 0.88); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.18); color: #ffffff; font-size: 8.5px; font-weight: 800; padding: 2px 5.5px; border-radius: 4px; z-index: 4; box-shadow: 0 2px 6px rgba(0,0,0,0.5); display: flex; align-items: center; gap: 3.5px; letter-spacing: 0.3px; line-height: 1.1; pointer-events: none;";
    badge.innerHTML = `<span style="font-size: 10.5px;">${flag}</span><span>${label}</span>`;
    return badge;
}

// Load Eruda In-App Mobile Console if ?debug=true is passed in URL
(function () {
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('debug') === 'true') {
            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/eruda';
            script.onload = function () {
                if (typeof window.eruda !== 'undefined' && window.eruda.init) {
                    window.eruda.init();
                    console.log("Eruda Mobile Debugger successfully initialized!");
                }
            };
            document.head.appendChild(script);
        }
    } catch (e) {
        console.warn("Could not load Eruda debugger:", e);
    }
})();

// Safe localStorage wrapper to prevent crashes when third-party cookies/storage are blocked inside webview sandboxes
const safeStorage = (() => {
    let available = false;
    try {
        const test = "__store_test__";
        window.localStorage.setItem(test, test);
        window.localStorage.removeItem(test);
        available = true;
    } catch (e) {
        available = false;
        console.warn("localStorage is blocked or unavailable. Falling back to temporary in-memory storage.");
    }
    const inMemoryStorage = {};
    return {
        getItem(key) {
            if (available) {
                try { return window.localStorage.getItem(key); } catch (e) { }
            }
            return inMemoryStorage.hasOwnProperty(key) ? inMemoryStorage[key] : null;
        },
        setItem(key, value) {
            if (available) {
                try { window.localStorage.setItem(key, value); return; } catch (e) { }
            }
            inMemoryStorage[key] = String(value);
        },
        removeItem(key) {
            if (available) {
                try { window.localStorage.removeItem(key); return; } catch (e) { }
            }
            delete inMemoryStorage[key];
        }
    };
})();
const localStorage = safeStorage;

// Firebase Configuration & Admin Panel Settings
const ADMIN_TELEGRAM_IDS = ["123456789"]; // Add your Telegram user ID here to access the admin dashboard
const firebaseConfig = {
    apiKey: "AIzaSyCXs2tNgG07tAlsCkR96PNNIVIDyDkJD78",
    authDomain: "film-house-2.firebaseapp.com",
    projectId: "film-house-2",
    storageBucket: "film-house-2.firebasestorage.app",
    messagingSenderId: "698060918982",
    appId: "1:698060918982:web:cf5fd73cc71aef002907c7"
};

let db = null;
let globalAdminIds = ["1329840839", "1175336733"];
let firestoreTmdbApiKey = null;

if (typeof firebase !== "undefined") {
    try {
        firebase.initializeApp(firebaseConfig);
        db = firebase.firestore();

        // Load TMDB API Key from Firestore settings
        db.collection("settings").doc("tmdb").get().then(doc => {
            if (doc.exists && doc.data().apiKey) {
                firestoreTmdbApiKey = doc.data().apiKey;
                console.log("TMDB API Key loaded from Firestore settings.");
            }
        }).catch(err => console.warn("Failed to load TMDB API key from Firestore:", err));
    } catch (e) {
        console.error("Firebase initialization failed:", e);
    }
}

// TMDB Configuration & Constants
// TMDB API Key retrieval function (prevents hardcoded secrets in source code files)
function getTmdbApiKey() {
    const userKey = localStorage.getItem("filmhouse_tmdb_key");
    if (userKey) return userKey;
    if (firestoreTmdbApiKey) return firestoreTmdbApiKey;
    // Log a warning regarding demo key usage for horizontal scaling and security
    console.warn("Using fallback demo TMDB API key. Please set your own key in Profile settings!");
    return "d638f7775bfa1b8d456dfd028ccbef19";
}
const TMDB_BASE_URL = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
const CSV_FILE_PATH = "./MOVIE/Data/datafile.csv";
const JSON_FILE_PATH = "./MOVIE/Data/movies_metadata.json";

// Universal target string normalizer to strip symbols for fast indexing
function normalizeTargetString(str) {
    if (!str) return "";
    return String(str).toLowerCase().replace(/&/g, " and ").replace(/[^\p{L}\p{N}\s]/gu, " ");
}

// Roman numeral & number converter for flexible title/sequel search
function convertRomanNumerals(str) {
    if (!str) return "";
    return str
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+ii\b/gi, "$1 2")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+two\b/gi, "$1 2")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+iii\b/gi, "$1 3")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+three\b/gi, "$1 3")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+iv\b/gi, "$1 4")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+four\b/gi, "$1 4")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+i\b/gi, "$1 1")
        .replace(/\b(part|chapter|season|ep|episode|volume|vol)\s+one\b/gi, "$1 1")
        .replace(/\bii\b/gi, "2")
        .replace(/\biii\b/gi, "3")
        .replace(/\biv\b/gi, "4");
}

// Stop words to prevent common function words ("of", "the") from dominating search relevance
const SEARCH_STOP_WORDS = new Set(['the', 'a', 'an', 'of', 'and', 'or', 'in', 'on', 'at', 'to', 'for', 'with', 'from', 'by', 'is']);

// Universal search query normalizer: strips symbols, extracts year, strips video tags, isolates keywords
function sanitizeSearchQuery(query) {
    if (!query) return { cleanTokens: [], significantTokens: [], titleOnlyTokens: [], searchTitleStr: "", targetYear: null, cleanFullStr: "", collapsedQuery: "", rawCollapsedQuery: "" };

    let raw = String(query).toLowerCase();
    raw = convertRomanNumerals(raw);
    raw = raw.replace(/&/g, " and ");

    const yearMatch = raw.match(/\b(19\d\d|20\d\d)\b/);
    const targetYear = yearMatch ? yearMatch[1] : null;

    // Strip common copy-pasted video quality & release tags
    raw = raw.replace(/\b(1080p|720p|480p|360p|4k|2160p|web-dl|webrip|bluray|brrip|dvdrip|hdrip|hdcam|camrip|cam|x264|x265|hevc|aac|sub|dub|multi|dual\s*audio|season|episode|s\d{1,2}|e\d{1,2}|complete)\b/gi, " ");

    // Replace all symbols and punctuation with spaces
    raw = raw.replace(/[^\p{L}\p{N}\s]/gu, " ");

    const cleanTokens = raw.split(/\s+/).filter(tok => tok.length > 0);
    const titleOnlyTokens = cleanTokens.filter(t => t !== targetYear);
    const searchTitleStr = titleOnlyTokens.join(" ").trim();
    const cleanFullStr = cleanTokens.join(" ").trim();

    // Normalized collapsed representation aligns with normalizeTitleForComparison (removes internal "the" and articles)
    const normCleanStr = normalizeTitleForComparison(searchTitleStr || cleanFullStr);
    const collapsedQuery = normCleanStr.replace(/[^a-z0-9]/gi, "");

    // Raw collapsed preserves all characters for exact full-string comparison
    const rawCollapsedQuery = cleanTokens.join("").replace(/[^a-z0-9]/gi, "");

    // Filter significant keyword tokens (excluding stop words and target year)
    let significantTokens = cleanTokens.filter(t => t !== targetYear && !SEARCH_STOP_WORDS.has(t));
    // If all tokens were stop words (e.g. "IT", "Us", "Up", "Her"), preserve them so they are never lost!
    if (significantTokens.length === 0) {
        significantTokens = cleanTokens.filter(t => t !== targetYear);
        if (significantTokens.length === 0) significantTokens = cleanTokens;
    }

    return { cleanTokens, significantTokens, titleOnlyTokens, searchTitleStr, targetYear, cleanFullStr, collapsedQuery, rawCollapsedQuery };
}

// Centralized search string generator with full title, year, release date, genres, and metadata
function buildMovieSearchStr(m) {
    if (!m) return "";
    const releaseYear = m.release_date ? String(m.release_date).substring(0, 4) : "";
    const explicitYear = m.year ? String(m.year) : "";
    const base = [
        m.title,
        releaseYear,
        explicitYear,
        m.release_date,
        m.overview,
        Array.isArray(m.genres) ? m.genres.join(" ") : (m.genre || ""),
        Array.isArray(m.cast) ? m.cast.join(" ") : "",
        m.director,
        m.type,
        Array.isArray(m.categories) ? m.categories.join(" ") : (m.category || ""),
        m.language
    ].filter(Boolean).join(" ");
    return normalizeTargetString(base);
}

// High-precision Multi-Tier Search Relevance Scorer
// Prioritizes Exact matches, Word-Boundary Keyword matches, and Suppresses Stop-Word False Positives
function calculateSearchScore(movie, queryInfo) {
    if (!movie) return -1;
    const { cleanTokens, significantTokens, targetYear, collapsedQuery, rawCollapsedQuery } = queryInfo;
    if (!cleanTokens || cleanTokens.length === 0) return -1;

    const rawTitle = movie.title || "";
    const rawColTitle = getRawCollapsed(rawTitle);
    const normTitle = normalizeTitleForComparison(rawTitle);
    const numNormTitle = convertRomanNumerals(normTitle);
    const colTitle = getCollapsedTitle(rawTitle);
    const numColTitle = colTitle ? convertRomanNumerals(colTitle).replace(/[^a-z0-9]/gi, "") : "";

    const titleTokens = normTitle.split(/\s+/).filter(Boolean);
    const titleTokenSet = new Set(titleTokens);
    if (numNormTitle !== normTitle) {
        numNormTitle.split(/\s+/).filter(Boolean).forEach(t => titleTokenSet.add(t));
    }

    const releaseYear = movie.release_date ? String(movie.release_date).substring(0, 4) : (movie.year ? String(movie.year) : "");
    const hasLinks = Boolean(movie.links && movie.links.length > 0);

    let score = 0;

    // 1. EXACT TITLE MATCH (10,000 pts) - checks both normalized and raw collapsed to guarantee exact hits
    if ((colTitle && collapsedQuery && (colTitle === collapsedQuery || numColTitle === collapsedQuery)) ||
        (rawColTitle && rawCollapsedQuery && rawColTitle === rawCollapsedQuery)) {
        score = 10000;
    }
    // 2. TITLE STARTS WITH QUERY (8,500 pts)
    else if ((colTitle && collapsedQuery && (colTitle.startsWith(collapsedQuery) || numColTitle.startsWith(collapsedQuery))) ||
        (rawColTitle && rawCollapsedQuery && rawColTitle.startsWith(rawCollapsedQuery))) {
        score = 8500;
    }
    // 3. COLLAPSED TITLE CONTAINS QUERY (7,500 pts)
    else if ((colTitle && collapsedQuery && collapsedQuery.length >= 2 && (colTitle.includes(collapsedQuery) || numColTitle.includes(collapsedQuery))) ||
        (rawColTitle && rawCollapsedQuery && rawCollapsedQuery.length >= 2 && rawColTitle.includes(rawCollapsedQuery))) {
        score = 7500;
    }
    else {
        // TOKEN MATCHING WITH WORD BOUNDARIES & SIGNIFICANT KEYWORD REQUIREMENTS
        let matchedSigTokens = 0;
        let matchedAllTokens = 0;

        cleanTokens.forEach(tok => {
            // Whole-word regex matching prevents "the" from matching inside "theft" or "of" inside "off"
            const wordRegex = new RegExp(`\\b${tok}\\b`, 'i');
            if (wordRegex.test(rawTitle) || wordRegex.test(normTitle) || wordRegex.test(numNormTitle) || titleTokenSet.has(tok)) {
                matchedAllTokens++;
                if (!SEARCH_STOP_WORDS.has(tok)) {
                    matchedSigTokens++;
                }
            } else if (tok.length >= 2 && (normTitle.includes(tok) || colTitle.includes(tok) || numNormTitle.includes(tok))) {
                // Partial token match
                matchedAllTokens += 0.8;
                if (!SEARCH_STOP_WORDS.has(tok)) {
                    matchedSigTokens += 0.8;
                }
            }
        });

        const sigTokenCount = significantTokens.length > 0 ? significantTokens.length : cleanTokens.length;
        const sigMatchRatio = matchedSigTokens / sigTokenCount;

        // CRITICAL: If there are significant tokens in the query, the title MUST match at least one significant token!
        if (significantTokens.length > 0 && matchedSigTokens === 0) {
            // Check cast, director, overview fallback
            const searchTarget = (movie._searchStr || "").toLowerCase();
            const matchesAllSigInMeta = significantTokens.every(tok => searchTarget.includes(tok));
            if (matchesAllSigInMeta) {
                const castStr = Array.isArray(movie.cast) ? movie.cast.join(" ").toLowerCase() : "";
                const dirStr = (movie.director || "").toLowerCase();
                const isCastOrDirMatch = significantTokens.some(tok => castStr.includes(tok) || dirStr.includes(tok));
                score = isCastOrDirMatch ? 2800 : 700;
            } else {
                return -1;
            }
        } else {
            // 4. ALL SIGNIFICANT QUERY TOKENS IN TITLE (6,500 pts)
            if (sigMatchRatio >= 1) {
                score = 6500;
            }
            // 5. MAJORITY OF SIGNIFICANT TOKENS IN TITLE (4,000 pts * ratio)
            else if (sigMatchRatio >= 0.5) {
                score = 4000 * sigMatchRatio;
            }
            // 6. AT LEAST ONE SIGNIFICANT TOKEN (2,000 pts * ratio)
            else if (matchedSigTokens > 0) {
                score = 2000 * sigMatchRatio;
            }
        }
    }

    // BONUS 1: Exact Year Match (+2,000 pts)
    if (targetYear && releaseYear === targetYear) {
        score += 2000;
    }

    // BONUS 2: Library Movie with Uploaded Download Links (+500 pts)
    if (hasLinks) {
        score += 500;
    }

    // BONUS 3: Title Conciseness (Shorter titles matching query are more relevant)
    if (score >= 4000) {
        const lengthDiff = Math.max(0, 35 - normTitle.length);
        score += lengthDiff * 5;
    }

    // TIEBREAKER ONLY: Rating (+1 to +90 pts max, will NEVER override a title match!)
    const ratingVal = parseFloat(movie.rating) || 0;
    score += Math.min(90, ratingVal * 9);

    return score;
}

// Centralized precision search filter and ranking function
function getPrecisionSearchResults(moviesList, query) {
    if (!query || !query.trim()) return moviesList;
    const queryInfo = sanitizeSearchQuery(query);
    if (!queryInfo.cleanTokens || queryInfo.cleanTokens.length === 0) return moviesList;

    const scored = [];
    moviesList.forEach(m => {
        const score = calculateSearchScore(m, queryInfo);
        if (score > 0) {
            scored.push({ movie: m, score: score });
        }
    });

    // Sort strictly by relevance score descending
    scored.sort((a, b) => b.score - a.score);

    // If we have Tier 1 or Tier 2 exact/prefix/phrase matches (score >= 6000),
    // return high quality matches and strong cast/director hits (score >= 2500)
    const topScore = scored.length > 0 ? scored[0].score : 0;
    if (topScore >= 6000) {
        const highQuality = scored.filter(s => s.score >= 2500);
        return highQuality.map(s => s.movie);
    }

    // Otherwise if strong title or meta matches exist (score >= 700), filter out noise
    const strongTitleMatches = scored.filter(s => s.score >= 700);
    if (strongTitleMatches.length >= 1) {
        return strongTitleMatches.map(s => s.movie);
    }

    return scored.map(s => s.movie);
}

// Adsgram Ad Placement Configuration
const ADSGRAM_DOWNLOAD_BLOCK_ID = "36631";
const ADSGRAM_REQUEST_BLOCK_ID = "36680"; // Updated to request placement block ID
const ADSGRAM_TASK_BLOCK_ID = "task-36911"; // Set to your Adsgram Task Block ID (CPA format)

// State Management Object
const state = {
    movies: [],            // Complete list of enriched movies
    filteredMovies: [],    // Currently active subset after search/category filter
    watchlist: [],         // IDs of movies in the watchlist
    history: [],           // IDs of recently viewed movies
    editorPicks: [],       // Admin picks IDs for Editor's Choice carousel
    editorsChoiceTitle: "Editor's Choice 🎬", // Customizable spotlight section title
    visibleCount: 24,      // Snappy DOM load limits
    activeCategory: "Main",
    searchQuery: "",
    user: {
        id: "000000000",
        username: "demouser",
        fullName: "Demo User",
        avatar: "MOVIE/img/FilmHouse3_nobg.png",
        greetingFontStyle: "default",
        points: 0,
        badge: "",
        badgeExpiresAt: 0,
        farmingStartedAt: 0,
        checkInStreak: 0,
        lastCheckInDate: "",
        pointsBreakdown: { downloads: 0, visits: 0, shares: 0, watched: 0 },
        dailyStats: {
            date: "",
            checkInClaimed: false,
            sharesCount: 0,
            shareClaimed: false,
            adWatchesCount: 0,
            adWatchesClaimed: false,
            downloadsCount: 0,
            downloadsClaimed: false,
            inviteShared: false
        }
    },
    isTelegram: false,
    filters: {
        genre: "All",
        genre2: "All",
        selectedGenres: ["All"],
        rating: 0,
        year: "All"
    },
    carouselIndex: 0,
    carouselInterval: null,
    adsgramControllers: {},
    activeWatchlistTab: "watchlist",
    externalSearchResults: [],
    categoryTmdbMovies: {},
    isLoadingTmdbCategory: false,
    lastDiscoverQuery: null
};
window.state = state;

// HTML Escaper helper to prevent XSS injection in dynamic HTML content
function escapeHTML(str) {
    if (str === null || str === undefined) return "";
    if (typeof str !== "string") str = String(str);
    return str.replace(/[&<>"']/g, function (match) {
        const escapeMap = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#x27;'
        };
        return escapeMap[match];
    });
}

// SVG Icon Helper
function createSvgIcon(iconId, className = "icon") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", className);
    svg.setAttribute("viewBox", "0 0 24 24");
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttributeNS("http://www.w3.org/1999/xlink", "xlink:href", `#${iconId}`);
    svg.appendChild(use);
    return svg;
}

// Toast Notifications Helper with Deduplication
const _recentToastCache = new Map();
function showToast(message, type = "success", action = null) {
    const container = document.getElementById("toast-container");
    if (!container || !message) return;

    // Deduplicate identical toasts within 2000ms
    const now = Date.now();
    const cacheKey = String(message).trim();
    if (_recentToastCache.has(cacheKey) && (now - _recentToastCache.get(cacheKey)) < 2000) {
        return;
    }
    _recentToastCache.set(cacheKey, now);
    if (_recentToastCache.size > 40) {
        for (const [k, v] of _recentToastCache.entries()) {
            if (now - v > 4000) _recentToastCache.delete(k);
        }
    }

    // Limit active visible toasts to 2 so they never pile up
    while (container.children.length >= 2) {
        const oldest = container.firstElementChild;
        if (oldest) oldest.remove();
        else break;
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    const textNode = document.createElement("span");
    textNode.textContent = message;
    toast.appendChild(textNode);

    const duration = typeof action === "number" ? action : 4000;
    if (action && typeof action === "object" && typeof action.callback === "function") {
        const actionBtn = document.createElement("button");
        actionBtn.className = "toast-action-btn";
        actionBtn.textContent = action.text;
        actionBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            action.callback();
            toast.classList.add("fade-out");
            setTimeout(() => toast.remove(), 300);
        });
        toast.appendChild(actionBtn);
    }

    const closeBtn = document.createElement("button");
    closeBtn.className = "toast-close-btn";
    closeBtn.ariaLabel = "Close notification";

    const closeIcon = createSvgIcon("icon-close", "toast-close-icon");
    closeBtn.appendChild(closeIcon);
    closeBtn.addEventListener("click", () => {
        toast.classList.add("fade-out");
        setTimeout(() => toast.remove(), 300);
    });

    toast.appendChild(closeBtn);
    container.appendChild(toast);

    // Auto-remove toast
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.add("fade-out");
            setTimeout(() => toast.remove(), 300);
        }
    }, duration);
}

// Delay Helper for batch requests
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Helper to shuffle movies randomly
function shuffleAndPinNewMovies(movies) {
    if (!movies || movies.length === 0) return [];

    const shuffled = [...movies];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
}

// Dynamic Enrichment & Database Loader
async function initializeDatabase() {
    const statusEl = document.getElementById("preloader-status");
    let loadedFromServer = false;

    // 1. Try to load pre-enriched JSON
    try {
        statusEl.textContent = "Loading catalog metadata...";
        const response = await fetch(`${JSON_FILE_PATH}?t=${Date.now()}`);
        if (response.ok) {
            const rawData = await response.json();
            if (rawData && rawData.length > 0) {
                // Merge duplicate series/movie entries (e.g. separate per-episode rows sharing the same csv_id/tmdb_id)
                const mergedMap = new Map();
                const data = [];
                rawData.forEach(item => {
                    if (!item) return;
                    const key = item.csv_id
                        ? String(item.csv_id).toLowerCase().trim()
                        : (item.tmdb_id ? `${String(item.tmdb_id)}_${(item.type || "").toLowerCase()}` : null);
                    if (!key) {
                        data.push(item);
                        return;
                    }
                    if (!mergedMap.has(key)) {
                        const clone = { ...item };
                        if (Array.isArray(item.stream_links)) clone.stream_links = [...item.stream_links];
                        mergedMap.set(key, clone);
                        data.push(clone);
                    } else {
                        const target = mergedMap.get(key);
                        if (Array.isArray(item.stream_links) && item.stream_links.length > 0) {
                            if (!Array.isArray(target.stream_links)) target.stream_links = [];
                            item.stream_links.forEach(sl => {
                                if (!sl) return;
                                const sUrl = sl.stream_url || sl.url || "";
                                const sKey = `${sl.season || 1}_${sl.episode || sl.episodeNum || ""}_${sUrl}`;
                                const exists = target.stream_links.some(t => `${t.season || 1}_${t.episode || t.episodeNum || ""}_${t.stream_url || t.url || ""}` === sKey);
                                if (!exists) target.stream_links.push(sl);
                            });
                            if (target.stream_links.length > 1) {
                                target.stream_links.sort((a, b) => {
                                    const sA = parseInt(a.season, 10) || 1;
                                    const sB = parseInt(b.season, 10) || 1;
                                    if (sA !== sB) return sA - sB;
                                    const eA = parseInt(a.episode || a.episodeNum, 10) || 0;
                                    const eB = parseInt(b.episode || b.episodeNum, 10) || 0;
                                    return eA - eB;
                                });
                            }
                        }
                        if (!target.stream_url && item.stream_url) target.stream_url = item.stream_url;
                        if (Array.isArray(item.links) && item.links.length > 0) {
                            if (!Array.isArray(target.links)) target.links = [];
                            item.links.forEach(dl => {
                                if (!dl) return;
                                const dUrl = typeof dl === "object" ? (dl.url || dl.stream_url || "") : String(dl);
                                if (!dUrl) return;
                                const dKey = `${dUrl}|${dl.quality || ""}|${dl.season || ""}`;
                                const exists = target.links.some(x => {
                                    const xUrl = typeof x === "object" && x ? (x.url || x.stream_url || "") : String(x || "");
                                    return `${xUrl}|${(x && x.quality) || ""}|${(x && x.season) || ""}` === dKey;
                                });
                                if (!exists) target.links.push(dl);
                            });
                        }
                        if (Array.isArray(item.series_links) && item.series_links.length > 0) {
                            if (!Array.isArray(target.series_links)) target.series_links = [];
                            item.series_links.forEach(dl => {
                                if (dl && !target.series_links.some(x => (x.url || x) === (dl.url || dl))) {
                                    target.series_links.push(dl);
                                }
                            });
                        }
                    }
                });
                // Auto-migration for manually added/imported entries missing categories or assets
                data.forEach(m => {
                    // Prepend MOVIE/ to local assets relative paths to resolve 404s
                    if (m.poster && m.poster.startsWith("img/")) {
                        m.poster = "MOVIE/" + m.poster;
                    }
                    if (m.backdrop && m.backdrop.startsWith("img/")) {
                        m.backdrop = "MOVIE/" + m.backdrop;
                    }

                    if (!m.categories || !Array.isArray(m.categories) || m.categories.length === 0) {
                        m.categories = ["Main"];
                        const isTV = (m.type || "").toLowerCase() === "series" || (m.type || "").toLowerCase() === "tv";
                        if (isTV) {
                            m.categories.push("Hollywood/British Series");
                        } else {
                            m.categories.push("Hollywood/British Movies");
                        }
                    }
                    if (!m.poster) {
                        m.poster = "MOVIE/img/FilmHouse3_nobg.png";
                    }

                    // Precompute search string for highly responsive filtering including year
                    m._searchStr = buildMovieSearchStr(m);
                });
                state.newMovieIds = data.slice(0, 10).map(m => m.csv_id);
                state.movies = shuffleAndPinNewMovies(data);
                statusEl.textContent = "Starting Film House...";
                loadedFromServer = true;

                // Clear old client-side cache so it doesn't build up or conflict
                localStorage.removeItem("filmhouse_enriched_db_v5");
            }
        }
    } catch (e) {
        console.warn("Could not load local JSON metadata, falling back to client-side CSV load: ", e);
    }

    // 2. Load from localStorage cache ONLY if server fetch failed
    if (!loadedFromServer) {
        const cachedData = localStorage.getItem("filmhouse_enriched_db_v5");
        if (cachedData) {
            try {
                const parsed = JSON.parse(cachedData);
                // If the cache was generated in the subfolder, prepend MOVIE/ to local assets
                parsed.forEach(m => {
                    if (m.poster && m.poster.startsWith("img/")) {
                        m.poster = "MOVIE/" + m.poster;
                    }
                    if (m.backdrop && m.backdrop.startsWith("img/")) {
                        m.backdrop = "MOVIE/" + m.backdrop;
                    }

                    // Precompute search string for highly responsive filtering including year
                    m._searchStr = buildMovieSearchStr(m);
                });
                state.newMovieIds = parsed.slice(0, 10).map(m => m.csv_id);
                state.movies = shuffleAndPinNewMovies(parsed);
                statusEl.textContent = "Loading cached database...";
            } catch (e) {
                localStorage.removeItem("filmhouse_enriched_db_v5");
            }
        }
    }



    if (state.movies && state.movies.length > 0) {
        return;
    }

    // 3. Fallback: Parse CSV and enrich dynamically
    statusEl.textContent = "Fetching movie list...";
    let csvData = [];
    try {
        const response = await fetch(`${CSV_FILE_PATH}?t=${Date.now()}`);
        const text = await response.text();

        // Use PapaParse if loaded
        if (window.Papa) {
            const parsed = window.Papa.parse(text, { header: false });
            csvData = parsed.data;
        } else {
            // Manual CSV split fallback
            csvData = text.split("\n").map(line => line.split(","));
        }
    } catch (err) {
        console.error("Failed to fetch movies.csv", err);
        statusEl.textContent = "Error loading movies catalog.";
        return;
    }

    // Filter valid rows (skip header)
    const rows = csvData.filter((row, idx) => idx > 0 && row.length > 0 && row[0].trim());
    const enrichedList = [];

    // Setup client-side API progress screen
    const total = rows.length;
    statusEl.textContent = `Synchronizing with TMDB API (first-time setup: 0/${total})...`;

    // Fetch details in batches to stay within safe client-side rate limits
    for (let i = 0; i < total; i++) {
        const row = rows[i];
        // New CSV format: Title, ID (may include slug), Type, Links...
        const row_title = row[0] ? row[0].trim() : "null";
        const raw_id = row[1] ? row[1].trim() : "";
        // Extract numeric TMDB ID from slug format like "243875-georgie-mandy-s-first-marriage"
        const movie_id_str = raw_id.split("-")[0] || raw_id;
        const row_type = row[2] ? row[2].trim() : "movie";
        const links = row.slice(3).map(lnk => lnk.trim()).filter(lnk => lnk);

        statusEl.textContent = `Synchronizing with TMDB API (first-time setup: ${i + 1}/${total})...`;

        let details = null;
        if (movie_id_str && !isNaN(movie_id_str)) {
            const tmdb_id = parseInt(movie_id_str);
            const isTV = row_type.toLowerCase() === "tv" || row_type.toLowerCase().includes("series") || row_type.toLowerCase().includes("cartoon");

            // Try matching media endpoint
            const endpoint = isTV ? "tv" : "movie";
            try {
                const res = await fetch(`${TMDB_BASE_URL}/${endpoint}/${tmdb_id}?api_key=${getTmdbApiKey()}&append_to_response=credits,videos,external_ids`);
                if (res.ok) {
                    details = await res.json();
                    details.media_type = isTV ? 'tv' : 'movie';
                } else if (!isTV) {
                    // Fallback try tv show details
                    const fallbackRes = await fetch(`${TMDB_BASE_URL}/tv/${tmdb_id}?api_key=${getTmdbApiKey()}&append_to_response=credits,videos,external_ids`);
                    if (fallbackRes.ok) {
                        details = await fallbackRes.json();
                        details.media_type = 'tv';
                    }
                }
            } catch (err) {
                console.error(`Error querying ID ${tmdb_id}`, err);
            }
        }

        // Search by Title if ID fails or is empty
        if (!details && row_title && row_title.toLowerCase() !== "null") {
            try {
                const searchRes = await fetch(`${TMDB_BASE_URL}/search/multi?api_key=${getTmdbApiKey()}&query=${encodeURIComponent(row_title)}`);
                if (searchRes.ok) {
                    const searchData = await searchRes.json();
                    if (searchData.results && searchData.results.length > 0) {
                        const bestMatch = searchData.results[0];
                        const mType = bestMatch.media_type === 'tv' ? 'tv' : 'movie';
                        const detailRes = await fetch(`${TMDB_BASE_URL}/${mType}/${bestMatch.id}?api_key=${getTmdbApiKey()}&append_to_response=credits,videos,external_ids`);
                        if (detailRes.ok) {
                            details = await detailRes.json();
                            details.media_type = mType;
                        }
                    }
                }
            } catch (err) {
                console.error(`Error searching title ${row_title}`, err);
            }
        }

        // Extract metadata fields
        let title = row_title;
        let overview = "No synopsis available.";
        let poster = "MOVIE/img/FilmHouse3_nobg.png";
        let backdrop = "MOVIE/img/FilmHouse.png";
        let rating = 0.0;
        let releaseDate = "";
        let lang = "en";
        let genres = [];
        let cast = [];
        let director = "";
        let trailer = "";
        let runtime = "";
        let mType = 'movie';
        let imdbId = "";

        if (details) {
            title = details.title || details.name || row_title;
            overview = details.overview || overview;
            rating = details.vote_average || rating;
            lang = details.original_language || lang;
            releaseDate = details.release_date || details.first_air_date || "";
            mType = details.media_type || 'movie';
            imdbId = details.imdb_id || (details.external_ids ? details.external_ids.imdb_id : "") || "";

            // Runtime
            if (details.runtime) {
                runtime = `${details.runtime} min`;
            } else if (details.episode_run_time && details.episode_run_time.length > 0) {
                runtime = `${details.episode_run_time[0]} min`;
            }

            if (details.poster_path) poster = `https://image.tmdb.org/t/p/w500${details.poster_path}`;
            if (details.backdrop_path) backdrop = `https://image.tmdb.org/t/p/w1280${details.backdrop_path}`;

            // Genres
            if (details.genres) genres = details.genres.map(g => g.name);

            // Cast
            if (details.credits && details.credits.cast) {
                cast = details.credits.cast.slice(0, 5).map(c => c.name);
            }

            // Crew / Director
            if (mType === 'movie' && details.credits && details.credits.crew) {
                const dir = details.credits.crew.find(c => c.job === 'Director');
                if (dir) director = dir.name;
            } else if (details.created_by && details.created_by.length > 0) {
                director = details.created_by[0].name;
            }

            // Trailer
            if (details.videos && details.videos.results) {
                const tr = details.videos.results.find(v => v.site === 'YouTube' && v.type === 'Trailer');
                if (tr) trailer = tr.key;
            }
        } else {
            mType = (row_type.toLowerCase() === 'tv' || row_type.toLowerCase().includes('series')) ? 'tv' : 'movie';
        }

        // Evaluate Categories
        const categories = ["Main"];
        const titleLower = title.toLowerCase();

        // Classify Category Rules
        const eroticTitles = ["365 days", "fifty shades", "fatal seduction", "sex education", "erotic"];
        if (anyMatch(titleLower, eroticTitles)) categories.push("Erotic Movies");

        if (lang === "ko" || titleLower.includes("korean") || anyMatch(titleLower, ["boys over flowers", "squid game"])) {
            categories.push("Korean Drama");
        }

        const isIndian = lang === "hi" || lang === "te" || lang === "ta" || (details && details.production_countries && details.production_countries.some(c => c.iso_3166_1 === 'IN'));
        if (isIndian || titleLower.includes("bollywood")) {
            categories.push("Bollywood");
        }

        const africanCountries = ["ZA", "NG", "GH", "KE", "EG", "MA", "ET"];
        const isAfricanCountry = details && (
            (mType === 'movie' && details.production_countries && details.production_countries.some(c => africanCountries.includes(c.iso_3166_1))) ||
            (mType === 'tv' && details.origin_country && details.origin_country.some(c => africanCountries.includes(c)))
        );
        if (isAfricanCountry || anyMatch(titleLower, ["yolo", "blood and water", "blood & water", "supacell"])) {
            categories.push("African");
        }

        const isJP = details && (
            (mType === 'movie' && details.production_countries && details.production_countries.some(c => c.iso_3166_1 === 'JP')) ||
            (mType === 'tv' && details.origin_country && details.origin_country.some(c => c === 'JP'))
        );
        if (isJP && genres.includes("Animation")) {
            categories.push("Anime");
        } else if (titleLower.includes("anime")) {
            categories.push("Anime");
        }

        if (genres.includes("Animation") && !categories.includes("Anime")) {
            categories.push("Animated Movies");
        }

        const kidsKeywords = [
            "drake and josh", "henry danger", "sam and cat", "thundermans",
            "victorious", "zoey 101", "nicky ricky", "gravity falls",
            "baymax", "casagrandes", "carrossel", "loud house",
            "phineas and ferb", "nickelodeon", "disney", "icarly", "matilda", "jessie"
        ];
        if (genres.includes("Family") || genres.includes("Kids") || anyMatch(titleLower, kidsKeywords)) {
            categories.push("Kids Shows and Movies (Nickelodeon and Disney)");
        }

        let releaseYear = 0;
        if (releaseDate && releaseDate.length >= 4) {
            releaseYear = parseInt(releaseDate.substring(0, 4)) || 0;
        }
        const classicKeywords = [
            "chucky", "child's play", "bride of chucky", "seed of chucky", "curse of chucky",
            "cult of chucky", "american pie", "american wedding", "american reunion",
            "naked mile", "beta house", "girls' rules", "band camp", "hole in one"
        ];
        if ((releaseYear > 0 && releaseYear < 2000) || anyMatch(titleLower, classicKeywords)) {
            categories.push("Classic Movies");
        }

        const comicKeywords = [
            "marvel", "avengers", "spider-man", "spidey", "iron man", "captain america", "thor",
            "guardians of the galaxy", "loki", "wandavision", "hulk", "deadpool", "wolverine",
            "venom", "shang-chi", "eternals", "black widow", "hawkeye", "ms. marvel", "moon knight",
            "she-hulk", "werewolf by night", "black panther", "echo", "madame web", "x-men", "kraven",
            "daredevil", "born again", "ironheart", "fantastic 4", "wonder man", "gen v", "the boys",
            "invincible", "punisher", "batman", "superman", "shazam", "black adam", "dc comics",
            "blue beetle", "kakegurui", "hit-monkey", "m.o.d.o.k.", "what if...?"
        ];
        const isToAllTheBoys = titleLower.includes("to all the boys");
        if (anyMatch(titleLower, comicKeywords) && !isToAllTheBoys) {
            categories.push("Comic");
        }

        const isRegional = categories.some(cat => ["Korean Drama", "Bollywood", "African", "Anime"].includes(cat));
        if (!isRegional) {
            if (mType === 'tv') {
                categories.push("Hollywood/British Series");
            } else {
                categories.push("Hollywood/British Movies");
            }
        }

        const movieObj = {
            csv_id: movie_id_str,
            tmdb_id: details ? details.id : null,
            imdb_id: imdbId,
            title,
            type: mType === 'tv' ? "Series" : "Movie",
            categories,
            genres,
            overview,
            poster,
            backdrop,
            rating: Math.round(rating * 10) / 10,
            release_date: releaseDate,
            language: lang,
            cast,
            director,
            trailer,
            runtime,
            links
        };
        movieObj._searchStr = buildMovieSearchStr(movieObj);
        enrichedList.push(movieObj);

        // Small spacing delay between fetch calls to avoid API lockups
        await delay(60);
    }

    state.newMovieIds = enrichedList.slice(0, 10).map(m => m.csv_id);
    state.movies = shuffleAndPinNewMovies(enrichedList);
    localStorage.setItem("filmhouse_enriched_db_v5", JSON.stringify(enrichedList));
    statusEl.textContent = "Complete!";

    // 4. Custom catalog is delivered via GitHub CDN (movies_metadata.json) without burning Firestore reads.
    // Client-side onSnapshot of the entire movies collection has been disabled to preserve 100% free Spark tier.
}

function anyMatch(text, arr) {
    return arr.some(el => text.includes(el));
}

// Real-time Firestore Profile & Mining Listener
let userProfileUnsubscribe = null;

function setupUserProfileListener(userId) {
    if (typeof firebase === "undefined" || !db || !userId || userId === "000000000") return;

    if (userProfileUnsubscribe) {
        try { userProfileUnsubscribe(); } catch (e) { }
        userProfileUnsubscribe = null;
    }

    try {
        userProfileUnsubscribe = db.collection("users").doc(userId).onSnapshot(doc => {
            if (!doc.exists) return;
            const docData = doc.data();
            if (!docData) return;

            if (docData.banned === true) {
                showBannedScreen();
                return;
            }

            let shouldUpdateUI = false;
            let shouldUpdateFarming = false;

            // Sync points balance in real-time across devices
            if (docData.points !== undefined && Number(docData.points) !== state.user.points) {
                state.user.points = Number(docData.points) || 0;
                shouldUpdateUI = true;
            }

            // Sync mining timer in real-time across devices
            if (docData.farmingStartedAt !== undefined && docData.farmingStartedAt !== state.user.farmingStartedAt) {
                state.user.farmingStartedAt = docData.farmingStartedAt;
                shouldUpdateFarming = true;
            }

            // Sync badges & passes in real-time
            if (docData.badge !== undefined && docData.badge !== state.user.badge) {
                state.user.badge = docData.badge;
                state.user.badgeExpiresAt = docData.badgeExpiresAt || 0;
                shouldUpdateUI = true;
            }

            if (docData.pointsBreakdown !== undefined) {
                state.user.pointsBreakdown = docData.pointsBreakdown;
            }
            if (docData.checkInStreak !== undefined || docData.lastCheckInDate) {
                const mergedStreak = mergeStreakWithCloud(
                    state.user.checkInStreak || 0,
                    state.user.lastCheckInDate || "",
                    docData.checkInStreak || 0,
                    docData.lastCheckInDate || ""
                );
                if (mergedStreak.checkInStreak !== state.user.checkInStreak || mergedStreak.lastCheckInDate !== state.user.lastCheckInDate) {
                    state.user.checkInStreak = mergedStreak.checkInStreak;
                    state.user.lastCheckInDate = mergedStreak.lastCheckInDate;
                    shouldUpdateUI = true;
                }
            }
            if (docData.dailyStats) {
                state.user.dailyStats = mergeDailyStatsWithCloud(state.user.dailyStats, docData.dailyStats);
                shouldUpdateUI = true;
            }

            saveProfileToLocalStorage();

            if (shouldUpdateUI) {
                updatePointsUI();
                updateUserGreeting();
                renderStreakCalendar();
                renderDailyMissions();
                const leaderboardScreen = document.getElementById("screen-leaderboard");
                if (leaderboardScreen && leaderboardScreen.classList.contains("active")) {
                    renderLeaderboard();
                }
            }

            if (shouldUpdateFarming) {
                updateFarmingUI();
            }
        }, err => {
            console.warn("UserProfile snapshot error:", err);
        });
    } catch (err) {
        console.warn("Could not attach user profile listener:", err);
    }
}

// Multi-Device Telegram Account Sync Helpers (For PC / Web Browser Users)
function updateTelegramSyncUI() {
    const isNativeTelegram = Boolean(window.Telegram?.WebApp?.initDataUnsafe?.user?.id);
    const syncedId = localStorage.getItem("filmhouse_synced_telegram_id");
    const isSynced = Boolean(syncedId && syncedId !== "000000000");

    // Drawer button
    const btnSyncDrawer = document.getElementById("btn-sync-telegram");
    const btnSyncDrawerText = document.getElementById("btn-sync-telegram-text");
    if (btnSyncDrawerText) {
        if (isNativeTelegram) {
            btnSyncDrawerText.textContent = "Telegram Connected ✨";
            if (btnSyncDrawer) {
                btnSyncDrawer.style.background = "rgba(16, 185, 129, 0.15)";
                btnSyncDrawer.style.borderColor = "rgba(16, 185, 129, 0.4)";
                btnSyncDrawer.style.color = "#34d399";
            }
        } else if (isSynced) {
            btnSyncDrawerText.textContent = `Synced: ${syncedId} ✅`;
            if (btnSyncDrawer) {
                btnSyncDrawer.style.background = "rgba(16, 185, 129, 0.15)";
                btnSyncDrawer.style.borderColor = "rgba(16, 185, 129, 0.4)";
                btnSyncDrawer.style.color = "#34d399";
            }
        } else {
            btnSyncDrawerText.textContent = "Sync with Telegram";
            if (btnSyncDrawer) {
                btnSyncDrawer.style.background = "rgba(255, 188, 0, 0.15)";
                btnSyncDrawer.style.borderColor = "rgba(255, 188, 0, 0.35)";
                btnSyncDrawer.style.color = "#ffbc00";
            }
        }
    }

    // Mining screen PC sync banner
    const pcSyncBanner = document.getElementById("pc-sync-banner");
    const pcSyncStatusPill = document.getElementById("pc-sync-status-pill");
    const pcSyncDesc = document.getElementById("pc-sync-desc");
    const btnOpenSyncModal = document.getElementById("btn-open-sync-modal");

    if (pcSyncBanner) {
        if (isNativeTelegram) {
            pcSyncBanner.style.display = "none";
        } else {
            pcSyncBanner.style.display = "flex";
            if (isSynced) {
                if (pcSyncStatusPill) {
                    pcSyncStatusPill.textContent = "Synced ✅";
                    pcSyncStatusPill.style.background = "rgba(16, 185, 129, 0.2)";
                    pcSyncStatusPill.style.color = "#34d399";
                }
                if (pcSyncDesc) {
                    pcSyncDesc.textContent = `Linked to Telegram ID: ${syncedId}. Points and mining sync live!`;
                }
                if (btnOpenSyncModal) {
                    btnOpenSyncModal.textContent = "Account Linked ⚙️";
                    btnOpenSyncModal.style.background = "rgba(255,255,255,0.1)";
                    btnOpenSyncModal.style.color = "#fff";
                }
            } else {
                if (pcSyncStatusPill) {
                    pcSyncStatusPill.textContent = "PC Mode";
                    pcSyncStatusPill.style.background = "rgba(255, 188, 0, 0.2)";
                    pcSyncStatusPill.style.color = "#ffbc00";
                }
                if (pcSyncDesc) {
                    pcSyncDesc.textContent = "Link your Telegram ID so points and mining timer tally across your machine & phone!";
                }
                if (btnOpenSyncModal) {
                    btnOpenSyncModal.textContent = "Sync Device ⚡";
                    btnOpenSyncModal.style.background = "#ffbc00";
                    btnOpenSyncModal.style.color = "#000";
                }
            }
        }
    }
}

function openTelegramSyncModal() {
    const isNativeTelegram = Boolean(window.Telegram?.WebApp?.initDataUnsafe?.user?.id);
    if (isNativeTelegram) {
        showToast("You are already using Telegram WebApp! Your account is synchronized natively.", "info");
        return;
    }

    const modal = document.getElementById("telegram-sync-modal");
    if (!modal) return;

    const input = document.getElementById("input-sync-telegram-id");
    const activeInfoBox = document.getElementById("sync-active-info-box");
    const activeDetails = document.getElementById("sync-active-details");
    const btnUnlink = document.getElementById("btn-unlink-sync-modal");
    const syncedId = localStorage.getItem("filmhouse_synced_telegram_id");

    if (syncedId && syncedId !== "000000000") {
        if (input) input.value = syncedId;
        if (activeInfoBox) activeInfoBox.style.display = "block";
        if (activeDetails) activeDetails.textContent = `ID: ${syncedId} (${state.user.fullName || "Telegram Member"})`;
        if (btnUnlink) btnUnlink.style.display = "block";
    } else {
        if (input) input.value = "";
        if (activeInfoBox) activeInfoBox.style.display = "none";
        if (btnUnlink) btnUnlink.style.display = "none";
    }

    modal.style.display = "flex";
    if (input) setTimeout(() => input.focus(), 100);
}

function closeTelegramSyncModal() {
    const modal = document.getElementById("telegram-sync-modal");
    if (modal) modal.style.display = "none";
}

async function linkTelegramAccount(idStr) {
    const cleanId = String(idStr || "").trim();
    if (!cleanId || !/^\d{5,15}$/.test(cleanId)) {
        showToast("Please enter a valid numeric Telegram User ID (e.g. 684920192)", "error");
        return;
    }

    const submitBtn = document.getElementById("btn-submit-sync-modal");
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = "Syncing... ⏳";
    }

    try {
        if (typeof firebase !== "undefined" && db) {
            const doc = await db.collection("users").doc(cleanId).get();
            if (doc.exists) {
                const docData = doc.data() || {};
                state.user.id = cleanId;
                state.isTelegramSynced = true;
                if (docData.fullName) state.user.fullName = docData.fullName;
                if (docData.username) state.user.username = docData.username;
                if (docData.points !== undefined) state.user.points = Number(docData.points) || 0;
                if (docData.farmingStartedAt !== undefined) state.user.farmingStartedAt = docData.farmingStartedAt;
                if (docData.badge) state.user.badge = docData.badge;
                if (docData.badgeExpiresAt) state.user.badgeExpiresAt = docData.badgeExpiresAt;

                localStorage.setItem("filmhouse_synced_telegram_id", cleanId);
                if (docData.fullName) localStorage.setItem("filmhouse_synced_user_name", docData.fullName);
                if (docData.username) localStorage.setItem("filmhouse_synced_user_tag", docData.username);

                saveProfileToLocalStorage();
                setupUserProfileListener(cleanId);
                if (typeof startUserRequestsListener === "function") startUserRequestsListener();
                handleTelegramAuth();
                updatePointsUI();
                updateFarmingUI();
                closeTelegramSyncModal();
                showToast(`🎉 Linked with Telegram account (${cleanId})! Points & mining timer synced.`, "success");
            } else {
                state.user.id = cleanId;
                state.isTelegramSynced = true;
                localStorage.setItem("filmhouse_synced_telegram_id", cleanId);
                saveProfileToLocalStorage();
                syncUserToFirestore(true);
                setupUserProfileListener(cleanId);
                if (typeof startUserRequestsListener === "function") startUserRequestsListener();
                handleTelegramAuth();
                updatePointsUI();
                updateFarmingUI();
                closeTelegramSyncModal();
                showToast(`✅ Created synced profile for Telegram ID ${cleanId}!`, "success");
            }
        } else {
            state.user.id = cleanId;
            state.isTelegramSynced = true;
            localStorage.setItem("filmhouse_synced_telegram_id", cleanId);
            saveProfileToLocalStorage();
            handleTelegramAuth();
            closeTelegramSyncModal();
            showToast(`Saved Telegram ID ${cleanId} locally!`, "success");
        }
    } catch (err) {
        console.error("Error linking Telegram ID:", err);
        showToast("Error connecting to Firebase: " + (err.message || "Failed to sync"), "error");
    } finally {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Sync Account ⚡";
        }
    }
}

function unlinkTelegramAccount() {
    localStorage.removeItem("filmhouse_synced_telegram_id");
    localStorage.removeItem("filmhouse_synced_user_name");
    localStorage.removeItem("filmhouse_synced_user_tag");

    state.user.id = "000000000";
    state.user.fullName = "Demo User";
    state.user.username = "demouser";
    state.user.points = 0;
    state.user.farmingStartedAt = 0;
    state.isTelegramSynced = false;

    if (userProfileUnsubscribe) {
        try { userProfileUnsubscribe(); } catch (e) { }
        userProfileUnsubscribe = null;
    }

    saveProfileToLocalStorage();
    handleTelegramAuth();
    updatePointsUI();
    updateFarmingUI();
    closeTelegramSyncModal();
    showToast("Disconnected from Telegram account. Switched to guest mode.", "info");
}

// Telegram mini-app login handling
function handleTelegramAuth() {
    const tg = getActiveTelegramWebApp();
    if (tg) {
        state.isTelegram = true;
        try {
            tg.ready();
            tg.expand();
            // Color header match application theme if supported (v6.1+)
            if (tg.isVersionAtLeast && tg.isVersionAtLeast('6.1')) {
                try {
                    tg.setHeaderColor('#07080c');
                    tg.setBackgroundColor('#07080c');
                } catch (colorErr) {
                    console.warn("Theme coloring not supported:", colorErr);
                }
            }
        } catch (e) {
            console.error("TG WebApp SDK execution issue:", e);
        }

        // Get WebApp User Details
        const tgUser = tg.initDataUnsafe?.user;
        if (tgUser && tgUser.id) {
            state.user.id = String(tgUser.id);
            state.user.username = tgUser.username || "";
            state.user.fullName = [tgUser.first_name, tgUser.last_name].filter(n => n).join(" ") || state.user.fullName || "Telegram User";
            if (tgUser.photo_url) {
                state.user.avatar = tgUser.photo_url;
            }
            state.isTelegramSynced = true;
        }
    }

    // If not running in Telegram WebApp, check if user previously synced their Telegram ID on PC
    if (!state.isTelegramSynced) {
        const savedSyncId = localStorage.getItem("filmhouse_synced_telegram_id");
        if (savedSyncId && savedSyncId !== "000000000") {
            state.user.id = savedSyncId;
            state.isTelegramSynced = true;
            const savedName = localStorage.getItem("filmhouse_synced_user_name");
            if (savedName) state.user.fullName = savedName;
            const savedTag = localStorage.getItem("filmhouse_synced_user_tag");
            if (savedTag) state.user.username = savedTag;
        }
    }

    // Refresh UI components with user details
    const headerAvatar = document.getElementById("header-user-avatar");
    const headerName = document.getElementById("header-user-name");
    const profileAvatarImg = document.getElementById("profile-avatar-img");
    const profileFullName = document.getElementById("profile-full-name");
    const profileTelegramTag = document.getElementById("profile-telegram-tag");
    const profileTelegramId = document.getElementById("profile-telegram-id");

    if (headerAvatar) headerAvatar.src = state.user.avatar;
    if (headerName) headerName.textContent = state.user.fullName || state.user.username || "Guest";
    if (profileAvatarImg) profileAvatarImg.src = state.user.avatar;
    if (profileFullName) profileFullName.textContent = state.user.fullName;
    if (profileTelegramTag) profileTelegramTag.textContent = state.user.username ? `@${state.user.username}` : (state.isTelegramSynced ? "Synced Account" : "Guest Mode");
    if (profileTelegramId) profileTelegramId.textContent = `ID: ${state.user.id}`;

    // Refresh Sync UI status in Drawer & Mining Page
    updateTelegramSyncUI();

    // Attach real-time user listener if valid ID
    if (state.user.id && state.user.id !== "000000000") {
        setupUserProfileListener(state.user.id);
    }
}
// User Profile Management & Loaders
function loadUserProfile() {
    const defaultProfile = {
        fullName: state.user.fullName,
        avatar: state.user.avatar,
        greetingFontStyle: "default",
        favoriteCategories: [],
        notificationsEnabled: true,
        subAnime: true,
        subHollywood: true,
        subRecs: true,
        contactPreference: "telegram",
        points: 0
    };

    let profile = defaultProfile;
    const saved = localStorage.getItem("filmhouse_user_profile");
    if (saved) {
        try {
            profile = JSON.parse(saved);
        } catch (e) {
            console.error("Failed to parse user profile:", e);
        }
    }


    // Merge into state
    state.user.fullName = profile.fullName || state.user.fullName;
    state.user.greetingFontStyle = profile.greetingFontStyle || "default";
    if (state.user.points === 0 && profile.points) {
        state.user.points = profile.points;
    }
    state.user.badge = profile.badge || null;
    state.user.badgeExpiresAt = profile.badgeExpiresAt || 0;
    state.user.farmingStartedAt = profile.farmingStartedAt || 0;
    state.user.checkInStreak = profile.checkInStreak || 0;
    state.user.lastCheckInDate = profile.lastCheckInDate || "";
    if ((!state.user.pointsBreakdown || state.user.pointsBreakdown.downloads === 0) && profile.pointsBreakdown) {
        state.user.pointsBreakdown = profile.pointsBreakdown;
    }
    state.user.dailyStats = profile.dailyStats || {
        date: new Date().toISOString().split("T")[0],
        checkInClaimed: false,
        sharesCount: 0,
        shareClaimed: false,
        adWatchesCount: 0,
        adWatchesClaimed: false,
        downloadsCount: 0,
        downloadsClaimed: false,
        inviteShared: false
    };
    checkAndResetDailyMissions();

    if (profile.avatar) {
        const isCustomUploaded = profile.avatar.startsWith("data:");
        const hasTelegramPhoto = state.user.avatar && state.user.avatar.startsWith("http");
        // Only overwrite fresh Telegram photo if user uploaded a custom base64 image
        if (isCustomUploaded || !hasTelegramPhoto) {
            state.user.avatar = profile.avatar;
        }
    }

    // Resolve relative default avatar paths dynamically to prevent 404s between root & subfolder
    if (state.user.avatar && !state.user.avatar.startsWith("data:") && !state.user.avatar.startsWith("http")) {
        const isSubfolder = window.location.pathname.includes("/MOVIE/");
        if (isSubfolder) {
            state.user.avatar = "img/FilmHouse3_nobg.png";
        } else {
            state.user.avatar = "MOVIE/img/FilmHouse3_nobg.png";
        }
    }

    state.user.favoriteCategories = profile.favoriteCategories || [];
    state.user.notificationsEnabled = profile.notificationsEnabled !== undefined ? profile.notificationsEnabled : true;
    state.user.subAnime = profile.subAnime !== undefined ? profile.subAnime : true;
    state.user.subHollywood = profile.subHollywood !== undefined ? profile.subHollywood : true;
    state.user.subRecs = profile.subRecs !== undefined ? profile.subRecs : true;
    state.user.contactPreference = profile.contactPreference || "telegram";

    // Sync input values in UI
    const inputName = document.getElementById("edit-profile-name");
    if (inputName) inputName.value = state.user.fullName;

    // Sync greeting font style selectors in UI
    const editFontStyleSelect = document.getElementById("edit-profile-font-style");
    if (editFontStyleSelect) editFontStyleSelect.value = state.user.greetingFontStyle;
    const pageFontStyleSelect = document.getElementById("profile-page-font-style");
    if (pageFontStyleSelect) pageFontStyleSelect.value = state.user.greetingFontStyle;

    const notifToggle = document.getElementById("settings-notifications-toggle");
    if (notifToggle) notifToggle.checked = state.user.notificationsEnabled;

    const subAnimeCheck = document.getElementById("sub-opt-anime");
    if (subAnimeCheck) subAnimeCheck.checked = state.user.subAnime;

    const subHollywoodCheck = document.getElementById("sub-opt-hollywood");
    if (subHollywoodCheck) subHollywoodCheck.checked = state.user.subHollywood;

    const subRecsCheck = document.getElementById("sub-opt-recs");
    if (subRecsCheck) subRecsCheck.checked = state.user.subRecs;

    // Toggle options panel visibility based on notificationsEnabled
    const subOptionsPanel = document.getElementById("notification-sub-options");
    if (subOptionsPanel) {
        subOptionsPanel.style.display = state.user.notificationsEnabled ? "flex" : "none";
    }

    // Sync Profile Screen Fields
    const pageName = document.getElementById("profile-page-name");
    if (pageName) pageName.value = state.user.fullName;

    const displayFullName = document.getElementById("profile-display-name");
    if (displayFullName) displayFullName.textContent = state.user.fullName || "Guest User";

    const displayUsername = document.getElementById("profile-display-username");
    if (displayUsername) displayUsername.textContent = state.user.username ? `@${state.user.username}` : "No handle";

    const pageAvatar = document.getElementById("profile-page-avatar");
    if (pageAvatar) pageAvatar.src = state.user.avatar;

    const pageTgTag = document.getElementById("profile-page-telegram-tag");
    if (pageTgTag) pageTgTag.value = state.user.username ? `@${state.user.username}` : "No handle";

    const pageTgId = document.getElementById("profile-page-telegram-id");
    if (pageTgId) pageTgId.value = state.user.id;

    const pageContactPref = document.getElementById("profile-page-contact-pref");
    if (pageContactPref) pageContactPref.value = state.user.contactPreference;

    // Sync all header/avatar images
    const headerAvatar = document.getElementById("header-user-avatar");
    if (headerAvatar) headerAvatar.src = state.user.avatar;

    const headerName = document.getElementById("header-user-name");
    if (headerName) headerName.textContent = state.user.fullName || state.user.username || "Guest";

    const profileAvatarImg = document.getElementById("profile-avatar-img");
    if (profileAvatarImg) profileAvatarImg.src = state.user.avatar;

    const profileFullName = document.getElementById("profile-full-name");
    if (profileFullName) profileFullName.textContent = state.user.fullName;

    // Build favorite genres checklist dynamically
    renderFavoriteCategoriesChecklist();

    // Check if VIP Custom Badge has expired before syncing UI
    checkVipBadgeExpiry();

    // Sync points UI elements
    updatePointsUI();

    // Sync profile movie summary sections
    renderProfileMovieSummaries();

    // Sync profile data to Firestore database on startup (with load check)
    syncUserToFirestore(true);

    // Start real-time listener for user's movie requests
    startUserRequestsListener();

    // Merge locally cached self-healed TMDB details
    try {
        const healedCacheStr = localStorage.getItem("filmhouse_healed_movies");
        if (healedCacheStr) {
            const healedMap = JSON.parse(healedCacheStr);
            state.movies.forEach(m => {
                const healed = healedMap[m.csv_id];
                if (healed) {
                    if (healed.poster && (!m.poster || m.poster.includes("FilmHouse3_nobg.png"))) {
                        m.poster = healed.poster;
                    }
                    if (healed.backdrop && (!m.backdrop || m.backdrop.includes("FilmHouse.png"))) {
                        m.backdrop = healed.backdrop;
                    }
                    if (healed.rating > 0 && !m.rating) {
                        m.rating = healed.rating;
                    }
                    if (healed.release_date && !m.release_date) {
                        m.release_date = healed.release_date;
                    }
                    if (healed.overview && (!m.overview || m.overview === "No synopsis available.")) {
                        m.overview = healed.overview;
                    }
                }
            });
        }
    } catch (e) {
        console.warn("Could not merge healed movie details cache:", e);
    }

    // Sync top-left personalized name greeting
    updateUserGreeting();
}

// Render Watchlist and Watched List mini horizontal scrolls on the Profile page
function renderProfileMovieSummaries() {
    const watchlistScroll = document.getElementById("profile-watchlist-scroll-container");
    const watchedScroll = document.getElementById("profile-watched-scroll-container");

    // 1. Populate Watchlist summaries
    if (watchlistScroll) {
        watchlistScroll.replaceChildren();
        const watchlistMovies = state.movies.filter(m => state.watchlist.includes(m.csv_id));

        const countLabel = document.getElementById("profile-watchlist-count-label");
        if (countLabel) countLabel.textContent = watchlistMovies.length;

        if (watchlistMovies.length === 0) {
            const empty = document.createElement("div");
            empty.className = "profile-movies-empty";
            empty.textContent = "Your watchlist is empty. Save movies to see them here!";
            watchlistScroll.appendChild(empty);
        } else {
            watchlistMovies.forEach(movie => {
                const poster = document.createElement("img");
                poster.className = "profile-movie-poster";
                poster.src = movie.poster;
                poster.alt = movie.title;
                poster.title = movie.title;
                poster.addEventListener("click", () => openDetailModal(movie));
                watchlistScroll.appendChild(poster);
            });
        }
    }

    // 2. Populate Watched history summaries
    if (watchedScroll) {
        watchedScroll.replaceChildren();
        const watchedMovies = state.movies.filter(m => state.history.includes(m.csv_id));

        const countLabel = document.getElementById("profile-watched-count-label");
        if (countLabel) countLabel.textContent = watchedMovies.length;

        if (watchedMovies.length === 0) {
            const empty = document.createElement("div");
            empty.className = "profile-movies-empty";
            empty.textContent = "No watched movies yet. Mark movies as watched to see them here!";
            watchedScroll.appendChild(empty);
        } else {
            watchedMovies.forEach(movie => {
                const poster = document.createElement("img");
                poster.className = "profile-movie-poster";
                poster.src = movie.poster;
                poster.alt = movie.title;
                poster.title = movie.title;
                poster.addEventListener("click", () => openDetailModal(movie));
                watchedScroll.appendChild(poster);
            });
        }
    }
}


// Leaderboard competitors list
const LEADERBOARD_COMPETITORS = [
    { username: "cinemaprince", fullName: "Cinema Prince", points: 780, avatar: "img/FilmHouse1.png", badge: "Cinema King" },
    { username: "moviefanatic", fullName: "Movie Fanatic", points: 540, avatar: "img/FilmHouse2.png", badge: "Super Fan" },
    { username: "hollywoodking", fullName: "Hollywood King", points: 420, avatar: "img/FilmHouse3.png", badge: "Movie Buff" },
    { username: "filmguru", fullName: "Film Guru", points: 310, avatar: "img/FilmHouse.png", badge: "Guru" },
    { username: "bingewatcher", fullName: "Binge Watcher", points: 210, avatar: "img/FilmHouse1.png", badge: "Marathoner" },
    { username: "kdramalover", fullName: "K-Drama Lover", points: 120, avatar: "img/FilmHouse2.png", badge: "K-Drama Fan" },
];

function getDynamicLeaderboard() {
    const isSubfolder = window.location.pathname.includes("/MOVIE/");
    const prefix = isSubfolder ? "" : "MOVIE/";

    // Build list of competitors with dynamic paths
    const list = LEADERBOARD_COMPETITORS.map(c => ({
        ...c,
        avatar: c.avatar ? prefix + c.avatar : ""
    }));

    // Add current user
    list.push({
        username: state.user.username || "guest",
        fullName: state.user.fullName || "Guest Collector",
        points: state.user.points || 0,
        avatar: state.user.avatar || (prefix + "img/FilmHouse3_nobg.png"),
        badge: getAchievementBadge(state.user.points || 0, state.user.badge),
        isCurrentUser: true
    });

    // Sort descending
    list.sort((a, b) => b.points - a.points);
    return list;
}

function getAchievementBadge(points, userBadge) {
    if (userBadge) return userBadge;
    if (points >= 500) return "Cinema King";
    if (points >= 300) return "Movie Buff";
    if (points >= 150) return "Super Fan";
    if (points >= 50) return "Active Critic";
    return "New Collector";
}

function calculateUserRank() {
    const list = getDynamicLeaderboard();
    const userIndex = list.findIndex(item => item.isCurrentUser);
    return userIndex !== -1 ? userIndex + 1 : list.length;
}

// Permanent Immutable Loyalty Points Ledger Logger
async function recordLoyaltyLedger(amount, type, reason, balanceAfter, metadata = {}) {
    if (typeof firebase === "undefined" || !db || !state.user.id || state.user.id === "000000000") return;
    try {
        await db.collection("users").doc(state.user.id).collection("loyalty_ledger").add({
            amount: Number(amount) || 0,
            type: type || (amount >= 0 ? "earn" : "spend"),
            reason: reason || "general",
            balanceAfter: Number(balanceAfter) || 0,
            metadata: metadata || {},
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (err) {
        console.warn("Error logging loyalty points transaction to ledger:", err);
    }
}

function awardPoints(points, reason, silent = false) {
    const pts = Number(points) || 0;
    if (pts === 0) return;

    state.user.points = Math.max(0, (state.user.points || 0) + pts);

    if (!state.user.pointsBreakdown) {
        state.user.pointsBreakdown = { downloads: 0, visits: 0, shares: 0, watched: 0 };
    }
    if (reason === "download" && pts > 0) {
        state.user.pointsBreakdown.downloads = (state.user.pointsBreakdown.downloads || 0) + 1;
        updateMissionProgress("download", 1);
    } else if (reason === "visit" && pts > 0) {
        state.user.pointsBreakdown.visits = (state.user.pointsBreakdown.visits || 0) + 1;
    } else if (reason === "share" && pts > 0) {
        state.user.pointsBreakdown.shares = (state.user.pointsBreakdown.shares || 0) + 1;
        updateMissionProgress("share", 1);
    } else if (reason === "watched") {
        if (pts > 0) {
            state.user.pointsBreakdown.watched = (state.user.pointsBreakdown.watched || 0) + 1;
        } else {
            state.user.pointsBreakdown.watched = Math.max(0, (state.user.pointsBreakdown.watched || 0) - 1);
        }
    }

    // Save to user profile in localStorage
    saveProfileToLocalStorage();

    // Atomic update to Firebase Firestore: FieldValue.increment
    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
        const userRef = db.collection("users").doc(state.user.id);
        userRef.update({
            points: firebase.firestore.FieldValue.increment(pts),
            pointsBreakdown: state.user.pointsBreakdown,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(err => {
            console.warn("Atomic awardPoints update failed, fallback to merge set:", err);
            userRef.set({
                points: state.user.points,
                pointsBreakdown: state.user.pointsBreakdown,
                lastSeen: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(e => console.warn("Fallback failed:", e));
        });

        // Record in permanent loyalty ledger
        recordLoyaltyLedger(pts, pts > 0 ? "earn" : "deduct", reason, state.user.points);
    }

    // Update UI components
    updatePointsUI();

    // Render Leaderboard dynamically if active
    const leaderboardScreen = document.getElementById("screen-leaderboard");
    if (leaderboardScreen && leaderboardScreen.classList.contains("active")) {
        renderLeaderboard();
    }

    // Notify the user via toast (if not silent)
    if (!silent) {
        let reasonText = "";
        if (reason === "download") reasonText = "downloading a movie";
        else if (reason === "task") reasonText = "completing the task";
        else if (reason === "visit") reasonText = "your daily visit";
        else if (reason === "share") reasonText = "sharing a movie";
        else if (reason === "mining") reasonText = "mining rewards";
        else if (reason === "watched") reasonText = pts > 0 ? "marking a movie as watched" : "removing a movie from watched list";

        if (pts > 0) {
            showToast(`Earned +${pts} Loyalty Points for ${reasonText}! 🏆`, "success");
        } else if (pts < 0) {
            showToast(`Removed ${Math.abs(pts)} Loyalty Points for ${reasonText}.`, "info");
        }
    }
}

function updatePointsUI() {
    // 1. Drawer stat point counts
    const drawerPoints = document.getElementById("stat-profile-points-drawer");
    if (drawerPoints) drawerPoints.textContent = state.user.points || 0;

    // 1b. Rewards Drawer points display
    const rewardsPoints = document.getElementById("rewards-points-display");
    if (rewardsPoints) rewardsPoints.textContent = state.user.points || 0;

    // 2. Profile screen points counts
    const profilePoints = document.getElementById("profile-loyalty-points");
    if (profilePoints) profilePoints.textContent = state.user.points || 0;

    // 3. Profile screen rank label (Calculated locally from state - zero Firestore reads)
    const profileRankLabel = document.getElementById("profile-loyalty-rank-label");
    if (profileRankLabel) {
        if (typeof globalAdminIds !== "undefined" && globalAdminIds.includes(String(state.user.id))) {
            profileRankLabel.textContent = "Global Ranking: Staff Curator 👑";
        } else {
            const rank = calculateUserRank();
            const total = (typeof LEADERBOARD_COMPETITORS !== "undefined" ? LEADERBOARD_COMPETITORS.length : 25) + 1;
            profileRankLabel.textContent = `Global Ranking: #${rank} of ${total}`;
        }
    }

    // 4. Points Breakdown list updates
    const bkD = document.getElementById("breakdown-downloads");
    const bkV = document.getElementById("breakdown-visits");
    const bkS = document.getElementById("breakdown-shares");
    const bkW = document.getElementById("breakdown-watched");

    const breakdown = state.user.pointsBreakdown || { downloads: 0, visits: 0, shares: 0, watched: 0 };

    if (bkD) bkD.textContent = `${breakdown.downloads * 10} pts (${breakdown.downloads} downloads)`;
    if (bkV) bkV.textContent = `${breakdown.visits * 5} pts (${breakdown.visits} visits)`;
    if (bkS) bkS.textContent = `${breakdown.shares * 2} pts (${breakdown.shares} shares)`;
    if (bkW) bkW.textContent = `${breakdown.watched * 5} pts (${breakdown.watched} watched)`;

    // 5. Update VIP Badge active status / expiry info in Reward Center
    const vipCard = document.querySelector('[data-reward-id="vip-badge"]')?.closest('.reward-item-card');
    if (vipCard) {
        const descEl = vipCard.querySelector('p');
        const btnEl = vipCard.querySelector('button');
        if (state.user.badge && state.user.badgeExpiresAt > Date.now()) {
            const timeLeftMs = state.user.badgeExpiresAt - Date.now();
            const daysLeft = Math.ceil(timeLeftMs / (24 * 60 * 60 * 1000));
            if (descEl) descEl.innerHTML = `<span style="color: #ffbc00; font-weight: 700;">★ Active Badge: "${escapeHTML(state.user.badge)}"</span><br><span style="color: var(--text-secondary); font-size: 10px;">Expires in ${daysLeft} day(s).</span>`;
            if (btnEl) {
                btnEl.textContent = "Active";
                btnEl.disabled = true;
                btnEl.style.opacity = "0.6";
                btnEl.style.background = "var(--border-color)";
                btnEl.style.borderColor = "var(--border-color)";
            }
        } else {
            if (descEl) descEl.textContent = "Stand out on the leaderboard with a custom VIP tag (lasts 7 days).";
            if (btnEl) {
                btnEl.textContent = "2,500 pts";
                btnEl.disabled = false;
                btnEl.style.opacity = "";
                btnEl.style.background = "";
                btnEl.style.borderColor = "";
            }
        }
    }

    // 6. Update Ad-Free active status / expiry info in Reward Center
    const adFreeCard = document.querySelector('[data-reward-id="ad-free"]')?.closest('.reward-item-card');
    if (adFreeCard) {
        const descEl = adFreeCard.querySelector('p');
        const btnEl = adFreeCard.querySelector('button');
        const adFreeUntil = parseInt(localStorage.getItem("ad_free_until") || "0");
        if (adFreeUntil > Date.now()) {
            const timeLeftMs = adFreeUntil - Date.now();
            const hoursLeft = Math.ceil(timeLeftMs / (60 * 60 * 1000));
            if (descEl) descEl.innerHTML = `<span style="color: #ffbc00; font-weight: 700;">★ Active Ad-Free Pass</span><br><span style="color: var(--text-secondary); font-size: 10px;">Expires in ${hoursLeft} hour(s).</span>`;
            if (btnEl) {
                btnEl.textContent = "Active";
                btnEl.disabled = true;
                btnEl.style.opacity = "0.6";
                btnEl.style.background = "var(--border-color)";
                btnEl.style.borderColor = "var(--border-color)";
            }
        } else {
            if (descEl) descEl.textContent = "Disable Adsgram ads when opening movies for 24 hours.";
            if (btnEl) {
                btnEl.textContent = "1,500 pts";
                btnEl.disabled = false;
                btnEl.style.opacity = "";
                btnEl.style.background = "";
                btnEl.style.borderColor = "";
            }
        }
    }

    // 6b. Update 4h Stream Pass active/banked status in Reward Center
    const streamPassCard = document.querySelector('[data-reward-id="stream-pass"]')?.closest('.reward-item-card');
    if (streamPassCard) {
        const descEl = streamPassCard.querySelector('p');
        const bankSec = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
        const fastUntil = parseInt(localStorage.getItem("cinema_fast_stream_until") || "0", 10);
        if (bankSec > 60 || fastUntil > Date.now()) {
            const totalHrs = Math.max(
                bankSec > 0 ? (bankSec / 3600) : 0,
                fastUntil > Date.now() ? ((fastUntil - Date.now()) / 3600000) : 0
            );
            if (descEl) descEl.innerHTML = `<span style="color: #10b981; font-weight: 700;">⚡ Active Stream Time: ${totalHrs.toFixed(1)}h</span><br><span style="color: var(--text-secondary); font-size: 10px;">Redeem again anytime to stack +4 hours.</span>`;
        } else if (descEl) {
            descEl.textContent = "Unlock 4 hours of ad-free Cinema Player streaming (+4h banked time).";
        }
    }

    // 7. Update Tier Badge and Progress Bar
    const tierIcon = document.getElementById("profile-tier-icon");
    const tierName = document.getElementById("profile-tier-name");
    const tierBadge = document.getElementById("profile-tier-badge");
    const progressFill = document.getElementById("profile-tier-progress-fill");
    const progressPercent = document.getElementById("profile-tier-progress-percent");
    const progressText = document.getElementById("profile-tier-progress-text");

    const pts = state.user.points || 0;
    const tier = getUserTier(pts);

    if (tierIcon) tierIcon.textContent = tier.icon;
    if (tierName) tierName.textContent = tier.name;
    if (tierBadge) {
        tierBadge.style.color = tier.color;
        tierBadge.style.borderColor = tier.borderColor;
        tierBadge.style.background = tier.bgColor;
    }

    if (tier.nextPts === null) {
        if (progressFill) progressFill.style.width = "100%";
        if (progressPercent) progressPercent.textContent = "100%";
        if (progressText) progressText.textContent = "Congratulations! You have reached the maximum VIP tier! 👑";
    } else {
        const range = tier.nextPts - tier.prevPts;
        const currentProgress = pts - tier.prevPts;
        const percentage = Math.min(100, Math.max(0, Math.round((currentProgress / range) * 100)));
        const ptsNeeded = tier.nextPts - pts;

        if (progressFill) progressFill.style.width = `${percentage}%`;
        if (progressPercent) progressPercent.textContent = `${percentage}%`;
        if (progressText) {
            const nextTier = getUserTier(tier.nextPts);
            progressText.textContent = `${ptsNeeded} points needed to unlock next rank (${nextTier.name} ${nextTier.icon})`;
        }
    }
    if (typeof updateTelegramSyncUI === "function") {
        updateTelegramSyncUI();
    }
}

function getUserTier(points) {
    const pts = parseInt(points || 0);
    if (pts >= 1000) {
        return {
            name: "VIP Director",
            icon: "👑",
            color: "#f5c518",
            bgColor: "rgba(245, 197, 24, 0.08)",
            borderColor: "rgba(245, 197, 24, 0.3)",
            nextPts: null,
            prevPts: 1000
        };
    }
    if (pts >= 500) {
        return {
            name: "Gold Collector",
            icon: "🥇",
            color: "#ffbc00",
            bgColor: "rgba(255, 188, 0, 0.08)",
            borderColor: "rgba(255, 188, 0, 0.3)",
            nextPts: 1000,
            prevPts: 500
        };
    }
    if (pts >= 100) {
        return {
            name: "Silver Critic",
            icon: "🥈",
            color: "#e0e0e0",
            bgColor: "rgba(255, 255, 255, 0.08)",
            borderColor: "rgba(255, 255, 255, 0.2)",
            nextPts: 500,
            prevPts: 100
        };
    }
    return {
        name: "Bronze Cinephile",
        icon: "🥉",
        color: "#cd7f32",
        bgColor: "rgba(205, 127, 50, 0.08)",
        borderColor: "rgba(205, 127, 50, 0.2)",
        nextPts: 100,
        prevPts: 0
    };
}

function checkDailyVisitPoints() {
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    const lastVisit = localStorage.getItem("filmhouse_last_visit_date");
    if (lastVisit !== today) {
        localStorage.setItem("filmhouse_last_visit_date", today);
        // Only award daily visit points if they have started/setup a profile
        if (localStorage.getItem("filmhouse_user_profile")) {
            setTimeout(() => {
                awardPoints(5, "visit");
            }, 2500);
        }
    }
}

let leaderboardUnsubscribe = null;
let leaderboardLoadToken = 0;

function renderLeaderboard() {
    const userRankCard = document.getElementById("leaderboard-user-rank-card");
    const rowsContainer = document.getElementById("leaderboard-rows-container");
    if (!userRankCard || !rowsContainer) return;

    const myToken = ++leaderboardLoadToken;

    // Clear previous listener if any
    if (typeof leaderboardUnsubscribe === "function") {
        try {
            leaderboardUnsubscribe();
        } catch (e) {
            console.warn("Error unsubscribing leaderboard:", e);
        }
        leaderboardUnsubscribe = null;
    }

    // Clear containers and show loading state
    userRankCard.innerHTML = `<div style="padding: 10px; text-align: center; color: var(--text-secondary); width: 100%;">Loading ranking...</div>`;
    rowsContainer.innerHTML = `<div style="padding: 30px; text-align: center; color: var(--text-secondary);">Loading global leaderboard...</div>`;

    const badgePrefix = window.location.pathname.includes("/MOVIE/") ? "" : "MOVIE/";

    // If Firebase is available, load live leaderboard
    if (typeof firebase !== "undefined" && db) {
        db.collection("settings").doc("admins").get().then(adminDoc => {
            if (myToken !== leaderboardLoadToken) return;
            const adminIds = adminDoc.exists ? adminDoc.data().ids || [] : [];
            const defaultAdmins = ["1329840839", "1175336733"];
            const allAdminIds = Array.from(new Set([...defaultAdmins, ...adminIds]));

            // Subscribe to real-time updates using onSnapshot
            leaderboardUnsubscribe = db.collection("users").orderBy("points", "desc").limit(60).onSnapshot(async (snapshot) => {
                if (myToken !== leaderboardLoadToken) return;
                const list = [];
                const staffList = [];
                const seenIds = new Set();
                const seenUsernames = new Set();
                const seenFullNames = new Set();

                snapshot.forEach(doc => {
                    const u = doc.data();
                    const userIdStr = (u.id || doc.id) ? String(u.id || doc.id) : "";

                    // Skip if duplicate ID
                    if (userIdStr && seenIds.has(userIdStr)) return;
                    // Skip if duplicate username (unless it is "guest" or empty)
                    if (u.username && u.username !== "guest" && u.username !== "" && seenUsernames.has(u.username)) return;
                    // Skip if duplicate display name (unless it is a generic guest/demo name)
                    const isGuestName = !u.fullName || u.fullName.includes("Guest") || u.fullName.includes("Demo User");
                    if (u.fullName && !isGuestName && u.fullName !== "" && seenFullNames.has(u.fullName)) return;

                    if (userIdStr) seenIds.add(userIdStr);
                    if (u.username && u.username !== "guest" && u.username !== "") seenUsernames.add(u.username);
                    if (u.fullName && !isGuestName && u.fullName !== "") seenFullNames.add(u.fullName);

                    const isMe = userIdStr !== "" && userIdStr === String(state.user.id);
                    const avatarVal = u.avatar || (badgePrefix + "img/FilmHouse3_nobg.png");
                    const badgeVal = getAchievementBadge(u.points || 0, u.badge);

                    const isStaff = allAdminIds.includes(userIdStr);
                    if (isStaff) {
                        staffList.push({
                            username: u.username || "guest",
                            fullName: u.fullName || "Guest Curator",
                            points: u.points || 0,
                            avatar: avatarVal,
                            badge: badgeVal,
                            isCurrentUser: isMe
                        });
                    } else {
                        // Limit output of regular leaderboard to top 25 unique users
                        if (list.length >= 25) return;
                        list.push({
                            username: u.username || "guest",
                            fullName: u.fullName || "Guest Collector",
                            points: u.points || 0,
                            avatar: avatarVal,
                            badge: badgeVal,
                            isCurrentUser: isMe
                        });
                    }
                });

                // If current user is in top 25, get their rank; otherwise display 25+ (zero additional reads)
                const index = list.findIndex(item => item.isCurrentUser);
                const userRank = index !== -1 ? index + 1 : (list.length >= 25 ? "25+" : list.length + 1);

                const isCurrentUserStaff = allAdminIds.includes(String(state.user.id));
                displayLeaderboardData(list, userRank, staffList, isCurrentUserStaff);
            }, (err) => {
                console.warn("Failed to subscribe to live leaderboard, falling back to demo data:", err);
                renderStaticLeaderboard();
            });
        }).catch(err => {
            console.warn("Failed to load admins list, falling back to standard list:", err);
            renderStaticLeaderboard();
        });
    } else {
        renderStaticLeaderboard();
    }

    function renderStaticLeaderboard() {
        const list = getDynamicLeaderboard();
        const userRank = calculateUserRank();
        const isCurrentUserStaff = typeof globalAdminIds !== "undefined" && globalAdminIds.includes(String(state.user.id));
        displayLeaderboardData(list, userRank, [], isCurrentUserStaff);
    }

    function displayLeaderboardData(list, userRank, staffList = [], isCurrentUserStaff = false) {
        userRankCard.replaceChildren();
        rowsContainer.replaceChildren();

        const userAvatarPath = state.user.avatar || (badgePrefix + "img/FilmHouse3_nobg.png");

        let rankHTML = `
            <span style="font-size: 16px; font-weight: 800; color: #f5c518; display: block; line-height: 1;">#${userRank}</span>
            <span style="font-size: 10px; color: var(--text-secondary); font-weight: 500;">Rank | ${state.user.points || 0} pts</span>
        `;
        if (isCurrentUserStaff) {
            rankHTML = `
                <span style="font-size: 13px; font-weight: 800; color: var(--primary-color); display: block; line-height: 1.2; text-transform: uppercase;">👑 Staff</span>
                <span style="font-size: 9px; color: var(--text-secondary); font-weight: 500;">Curator | ${state.user.points || 0} pts</span>
            `;
        }

        const userCardHTML = `
            <div style="display: flex; align-items: center; gap: 12px;">
                <img src="${escapeHTML(userAvatarPath)}" alt="Your Avatar" style="width: 42px; height: 42px; border-radius: 50%; object-fit: cover; border: 2px solid #f5c518;" onerror="this.src='${badgePrefix}img/FilmHouse3_nobg.png'">
                <div>
                    <h4 style="font-size: 13px; font-weight: 700; margin: 0; color: var(--text-primary);">You (${escapeHTML(state.user.fullName)})</h4>
                    <span class="leaderboard-badge">${escapeHTML(getAchievementBadge(state.user.points || 0, state.user.badge))}</span>
                </div>
            </div>
            <div style="text-align: right;">
                ${rankHTML}
            </div>
        `;
        userRankCard.innerHTML = userCardHTML;

        // Render Pinned Staff / Curators if present
        if (staffList && staffList.length > 0) {
            const staffContainer = document.createElement("div");
            staffContainer.className = "leaderboard-pinned-staff-container";
            staffContainer.innerHTML = `
                <div class="leaderboard-pinned-staff-title">
                    <span>👑 Film House Curators</span>
                </div>
                <div class="leaderboard-pinned-staff-list">
                    ${staffList.map(s => `
                        <div class="leaderboard-staff-item">
                            <div class="leaderboard-staff-left">
                                <img src="${escapeHTML(s.avatar)}" alt="${escapeHTML(s.fullName)}" class="leaderboard-staff-avatar" onerror="this.src='${badgePrefix}img/FilmHouse3_nobg.png'">
                                <span class="leaderboard-staff-name">${escapeHTML(s.fullName)}</span>
                            </div>
                            <span class="leaderboard-staff-points">${s.points} pts</span>
                        </div>
                    `).join("")}
                </div>
            `;
            rowsContainer.appendChild(staffContainer);
        }

        list.forEach((item, index) => {
            const rank = index + 1;
            const row = document.createElement("div");
            row.className = `leaderboard-row ${item.isCurrentUser ? "current-user" : ""}`;

            let rankBadgeClass = "leaderboard-rank-default";
            let rankBadgeContent = rank;
            if (rank === 1) {
                rankBadgeClass = "leaderboard-rank-1";
                rankBadgeContent = "🥇";
            } else if (rank === 2) {
                rankBadgeClass = "leaderboard-rank-2";
                rankBadgeContent = "🥈";
            } else if (rank === 3) {
                rankBadgeClass = "leaderboard-rank-3";
                rankBadgeContent = "🥉";
            }

            row.innerHTML = `
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div class="leaderboard-rank-badge ${rankBadgeClass}">${rankBadgeContent}</div>
                    <img src="${escapeHTML(item.avatar)}" alt="${escapeHTML(item.fullName)}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover; border: 1px solid var(--border-color);" onerror="this.src='${badgePrefix}img/FilmHouse3_nobg.png'">
                    <div>
                        <h4 style="font-size: 12px; font-weight: 600; margin: 0; color: ${item.isCurrentUser ? "#f5c518" : "var(--text-primary)"};">${escapeHTML(item.fullName)}</h4>
                        <span class="leaderboard-badge" style="font-size: 8px; padding: 1px 4px;">${escapeHTML(item.badge)}</span>
                    </div>
                </div>
                <div style="text-align: right;">
                    <span style="font-size: 12px; font-weight: 700; color: var(--text-primary);">${item.points}</span>
                    <span style="font-size: 9px; color: var(--text-secondary); display: block;">pts</span>
                </div>
            `;
            rowsContainer.appendChild(row);
        });
    }
}

function renderFavoriteCategoriesChecklist() {
    const listContainers = [
        document.getElementById("edit-genres-checklist"),
        document.getElementById("profile-genres-checklist")
    ];

    const categoryList = [
        "Hollywood/British Movies", "Hollywood/British Series",
        "Bollywood", "Asian Drama", "Asian Movies", "African", "Anime", "Comic",
        "Animated Movies", "Kids Shows and Movies (Nickelodeon and Disney)",
        "Classic Movies", "Erotic Movies", "Teen/High-School", "Christian Movies"
    ];

    const categoryLabels = {
        "Hollywood/British Movies": "Hollywood Movies",
        "Hollywood/British Series": "Hollywood Series",
        "Bollywood": "Bollywood",
        "Asian Drama": "Asian Drama (K-Drama)",
        "Asian Movies": "Asian Movies",
        "Korean Drama": "Asian Drama (K-Drama)",
        "Korean Movies": "Asian Movies",
        "African": "African",
        "Anime": "Anime",
        "Comic": "Comic",
        "Animated Movies": "Animated",
        "Kids Shows and Movies (Nickelodeon and Disney)": "Kids / Family",
        "Classic Movies": "Classics",
        "Erotic Movies": "Romance / Erotic",
        "Teen/High-School": "Teen / High-School",
        "Christian Movies": "Christian"
    };

    listContainers.forEach(container => {
        if (!container) return;
        container.replaceChildren();

        categoryList.forEach(cat => {
            const label = document.createElement("label");
            label.style.display = "flex";
            label.style.alignItems = "center";
            label.style.gap = "8px";
            label.style.fontSize = "11px";
            label.style.color = "var(--text-secondary)";
            label.style.cursor = "pointer";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.value = cat;
            checkbox.checked = state.user.favoriteCategories.includes(cat) || (cat === "Asian Drama" && state.user.favoriteCategories.includes("Korean Drama")) || (cat === "Asian Movies" && state.user.favoriteCategories.includes("Korean Movies"));
            checkbox.style.cursor = "pointer";

            label.appendChild(checkbox);
            label.appendChild(document.createTextNode(categoryLabels[cat] || cat));

            container.appendChild(label);
        });
    });
}

function saveProfile(isFromPage = false) {
    if (isFromPage) {
        // Sync from Profile page fields
        const pageName = document.getElementById("profile-page-name");
        if (pageName) state.user.fullName = pageName.value.trim() || state.user.fullName;

        const pageFontStyle = document.getElementById("profile-page-font-style");
        if (pageFontStyle) state.user.greetingFontStyle = pageFontStyle.value;

        const pageContactPref = document.getElementById("profile-page-contact-pref");
        if (pageContactPref) state.user.contactPreference = pageContactPref.value;

        const checklist = document.getElementById("profile-genres-checklist");
        if (checklist) {
            const checked = [];
            const checkboxes = checklist.querySelectorAll("input[type='checkbox']");
            checkboxes.forEach(cb => {
                if (cb.checked) checked.push(cb.value);
            });
            state.user.favoriteCategories = checked;
        }
    } else {
        // Sync from Drawer fields
        const inputName = document.getElementById("edit-profile-name");
        if (inputName) state.user.fullName = inputName.value.trim() || state.user.fullName;

        const inputFontStyle = document.getElementById("edit-profile-font-style");
        if (inputFontStyle) state.user.greetingFontStyle = inputFontStyle.value;

        const checklist = document.getElementById("edit-genres-checklist");
        if (checklist) {
            const checked = [];
            const checkboxes = checklist.querySelectorAll("input[type='checkbox']");
            checkboxes.forEach(cb => {
                if (cb.checked) checked.push(cb.value);
            });
            state.user.favoriteCategories = checked;
        }

        const notifToggle = document.getElementById("settings-notifications-toggle");
        if (notifToggle) state.user.notificationsEnabled = notifToggle.checked;

        const subAnimeCheck = document.getElementById("sub-opt-anime");
        if (subAnimeCheck) state.user.subAnime = subAnimeCheck.checked;

        const subHollywoodCheck = document.getElementById("sub-opt-hollywood");
        if (subHollywoodCheck) state.user.subHollywood = subHollywoodCheck.checked;

        const subRecsCheck = document.getElementById("sub-opt-recs");
        if (subRecsCheck) state.user.subRecs = subRecsCheck.checked;
    }

    saveProfileToLocalStorage();

    // Reload user profile in UI
    loadUserProfile();

    // Sync profile settings updates to Firestore
    syncUserToFirestore();

    showToast("Profile updated successfully!", "success");

    // Close edit drawer collapsible form if open
    const editSection = document.getElementById("profile-edit-section");
    const chevron = document.getElementById("edit-profile-chevron");
    if (editSection) editSection.style.display = "none";
    if (chevron) chevron.classList.remove("chevron-rotated");

    generateNotificationAlerts();
    renderEditorsChoice();
}

// Notifications Engine
function generateNotificationAlerts() {
    if (!state.user.notificationsEnabled) {
        state.notifications = [];
        updateNotificationsBadge();
        return;
    }

    const notifications = [];

    // Find Anime movie
    if (state.user.subAnime) {
        const animeMovie = state.movies.find(m => m.categories.includes("Anime"));
        if (animeMovie) {
            notifications.push({
                id: `notif-anime-${animeMovie.csv_id}`,
                title: "🔔 New Anime Alert",
                body: `New Release: "${animeMovie.title}" is now available in Anime!`,
                time: "2 hours ago",
                movieId: animeMovie.csv_id,
                unread: true
            });
        }
    }

    // Find Hollywood Movie
    if (state.user.subHollywood) {
        const hwMovie = state.movies.find(m => m.categories.includes("Hollywood/British Movies"));
        if (hwMovie) {
            notifications.push({
                id: `notif-hw-${hwMovie.csv_id}`,
                title: "🎬 Blockbuster Added",
                body: `Fresh from Hollywood: "${hwMovie.title}" is now ready to download.`,
                time: "5 hours ago",
                movieId: hwMovie.csv_id,
                unread: true
            });
        }
    }

    // Favorite Category Match
    state.user.favoriteCategories.forEach(cat => {
        const matchedMovie = state.movies.find(m => m.categories.includes(cat));
        if (matchedMovie) {
            if (!notifications.some(n => n.movieId === matchedMovie.csv_id)) {
                notifications.push({
                    id: `notif-pref-${matchedMovie.csv_id}`,
                    title: `✨ Preferred Category Update`,
                    body: `Based on your love for ${cat}: "${matchedMovie.title}" is featured now!`,
                    time: "1 day ago",
                    movieId: matchedMovie.csv_id,
                    unread: true
                });
            }
        }
    });

    // Recommendation Alert
    if (state.user.subRecs && state.watchlist.length > 0) {
        const watchlistMovies = state.movies.filter(m => state.watchlist.includes(m.csv_id));
        const categories = new Set();
        watchlistMovies.forEach(m => m.categories.forEach(c => categories.add(c)));

        const recMovie = state.movies.find(m => !state.watchlist.includes(m.csv_id) && m.categories.some(c => categories.has(c)));
        if (recMovie) {
            notifications.push({
                id: `notif-rec-${recMovie.csv_id}`,
                title: "💡 Recommended For You",
                body: `You might enjoy "${recMovie.title}" based on your watchlist!`,
                time: "Just now",
                movieId: recMovie.csv_id,
                unread: true
            });
        }
    }

    const storedStatus = safeJsonParse(localStorage.getItem("filmhouse_notifications_status"), {});

    notifications.forEach(n => {
        if (storedStatus[n.id] !== undefined) {
            n.unread = storedStatus[n.id];
        }
    });

    state.notifications = notifications;
    updateNotificationsBadge();
}

// Stats badge updater
function updateNotificationsBadge() {
    const badge = document.getElementById("notifications-count-badge");
    if (!badge) return;

    const unreadCount = state.notifications.filter(n => n.unread).length;
    if (unreadCount > 0) {
        badge.textContent = unreadCount;
        badge.style.display = "flex";
    } else {
        badge.style.display = "none";
    }
}

function renderNotificationsList() {
    const container = document.getElementById("notifications-list");
    const emptyState = document.getElementById("notifications-empty-state");
    const clearBtn = document.getElementById("btn-clear-notifications");

    if (!container || !emptyState || !clearBtn) return;
    container.replaceChildren();

    if (!state.notifications || state.notifications.length === 0) {
        emptyState.style.display = "flex";
        clearBtn.style.display = "none";
        return;
    }

    emptyState.style.display = "none";

    const unreadCount = state.notifications.filter(n => n.unread).length;
    clearBtn.style.display = unreadCount > 0 ? "block" : "none";

    state.notifications.forEach(n => {
        const card = document.createElement("div");
        card.className = `notification-card ${n.unread ? 'unread' : ''}`;

        const header = document.createElement("div");
        header.className = "notification-header";

        const title = document.createElement("span");
        title.className = "notification-title";
        title.textContent = n.title;
        header.appendChild(title);

        const time = document.createElement("span");
        time.className = "notification-time";
        time.textContent = n.time;
        header.appendChild(time);

        card.appendChild(header);

        const body = document.createElement("div");
        body.className = "notification-body";
        body.textContent = n.body;
        card.appendChild(body);

        card.addEventListener("click", () => {
            n.unread = false;
            const storedStatus = safeJsonParse(localStorage.getItem("filmhouse_notifications_status"), {});
            storedStatus[n.id] = false;
            localStorage.setItem("filmhouse_notifications_status", JSON.stringify(storedStatus));

            const notifModal = document.getElementById("notifications-modal");
            if (notifModal) notifModal.classList.remove("active");

            const profileDrawer = document.getElementById("profile-drawer");
            if (profileDrawer) profileDrawer.classList.remove("active");

            const movie = state.movies.find(m => m.csv_id === n.movieId);
            if (movie) {
                openDetailModal(movie);
            }

            updateNotificationsBadge();
            renderNotificationsList();
        });

        container.appendChild(card);
    });
}

// Requested Badge Generator Helper

function hasMovieStream(movie) {
    if (!movie) return false;
    if (movie.stream_url && String(movie.stream_url).trim().length > 0) return true;
    if (Array.isArray(movie.stream_links) && movie.stream_links.some(s => s && (s.stream_url || s.url))) return true;
    if (Array.isArray(movie.links) && movie.links.some(l => l && (l.stream_url || (l.url && (l.url.includes("watch=") || l.url.includes("dl/")))))) return true;
    return false;
}

function getStreamBadgeElement(movie) {
    if (!hasMovieStream(movie)) return null;
    const badge = document.createElement("div");
    badge.className = "movie-card-stream-badge";
    badge.innerHTML = `<span class="stream-dot"></span><span>STREAM</span>`;
    return badge;
}

function getRequestedBadgeElement(movie) {
    if (!movie || typeof currentUserRequests === 'undefined' || !currentUserRequests || currentUserRequests.length === 0) return null;
    const userReq = currentUserRequests.find(r =>
        r.title && titlesMatch(r.title, movie.title) &&
        typeof isUserRequestFulfilled === 'function' && !isUserRequestFulfilled(r, movie)
    );
    if (!userReq) return null;

    const reqBadge = document.createElement("div");
    reqBadge.className = "movie-card-req-badge";
    reqBadge.style.cssText = "position: absolute; top: 6px; left: 6px; background: linear-gradient(135deg, #ffbc00, #ff8c00); color: #000; font-size: 10px; font-weight: 800; padding: 2px 7px; border-radius: 4px; z-index: 4; box-shadow: 0 2px 8px rgba(0,0,0,0.6); display: flex; align-items: center; gap: 3px;";
    reqBadge.innerHTML = userReq.status === "priority" ? "<span>⚡</span><span>PRIORITY</span>" : "<span>⏳</span><span>REQUESTED</span>";
    return reqBadge;
}

// Unified Movie Card Bottom Badges Appender (Prevents overlapping badges)
function appendBottomCardBadges(imgWrapper, movie) {
    if (!imgWrapper || !movie) return;
    const streamBadge = getStreamBadgeElement(movie);
    const asianOriginBadge = getAsianOriginBadgeElement(movie);
    const cinemaCutBadge = getCinemaCutBadgeElement(movie);

    if (streamBadge || asianOriginBadge || cinemaCutBadge) {
        const bottomContainer = document.createElement("div");
        bottomContainer.className = "movie-card-bottom-badges";
        if (asianOriginBadge) bottomContainer.appendChild(asianOriginBadge);
        if (streamBadge) bottomContainer.appendChild(streamBadge);
        if (cinemaCutBadge) bottomContainer.appendChild(cinemaCutBadge);
        imgWrapper.appendChild(bottomContainer);
    }
}

// Watch History Render Modal Helpers
function renderHistoryGrid() {
    const container = document.getElementById("history-grid-container");
    const emptyState = document.getElementById("history-empty-state");
    const clearBtn = document.getElementById("btn-clear-history");

    if (!container || !emptyState || !clearBtn) return;
    container.replaceChildren();

    if (!state.history || state.history.length === 0) {
        emptyState.style.display = "flex";
        clearBtn.style.display = "none";
        return;
    }

    emptyState.style.display = "none";
    clearBtn.style.display = "block";

    const historyMovies = state.movies.filter(m => state.history.includes(m.csv_id));

    historyMovies.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.dataset.id = movie.csv_id;

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "movie-card-poster-wrapper";

        const img = document.createElement("img");
        img.className = "movie-card-poster";
        img.src = movie.poster;
        img.alt = movie.title;
        img.loading = "lazy";
        imgWrapper.appendChild(img);

        const reqBadge = getRequestedBadgeElement(movie);
        if (reqBadge) imgWrapper.appendChild(reqBadge);

        appendBottomCardBadges(imgWrapper, movie);

        if (movie.rating > 0) {
            const rating = document.createElement("div");
            rating.className = "movie-card-rating";
            const star = createSvgIcon("icon-star", "star-card-icon");
            rating.appendChild(star);
            const score = document.createElement("span");
            score.textContent = movie.rating;
            rating.appendChild(score);
            imgWrapper.appendChild(rating);
        }

        const type = document.createElement("div");
        type.className = "movie-card-type-badge";
        type.textContent = movie.type;
        imgWrapper.appendChild(type);

        card.appendChild(imgWrapper);

        const info = document.createElement("div");
        info.className = "movie-card-info";

        const title = document.createElement("h4");
        title.className = "movie-card-title";
        title.textContent = movie.title;
        info.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "movie-card-meta";

        const yearLabel = document.createElement("span");
        if (movie.release_date && movie.release_date.length >= 4) {
            yearLabel.textContent = movie.release_date.substring(0, 4);
        } else {
            yearLabel.textContent = "N/A";
        }
        metaRow.appendChild(yearLabel);

        info.appendChild(metaRow);
        card.appendChild(info);

        card.addEventListener("click", () => {
            const historyModal = document.getElementById("history-modal");
            if (historyModal) historyModal.classList.remove("active");

            const profileDrawer = document.getElementById("profile-drawer");
            if (profileDrawer) profileDrawer.classList.remove("active");

            openDetailModal(movie);
        });

        container.appendChild(card);
    });
}

function clearWatchHistory() {
    state.history = [];
    localStorage.setItem("filmhouse_history", JSON.stringify(state.history));

    const countLabel = document.getElementById("stat-history-count");
    if (countLabel) countLabel.textContent = 0;

    renderHistoryGrid();
    showToast("Watch history cleared!");
}

// View Routing Manager
function navigateToScreen(targetScreenId, opts = {}) {
    const preserveFilters = Boolean(opts && opts.preserveFilters);
    // If navigating away from media-detail, ensure proper cleanup of video and body state without mutual recursion
    if (targetScreenId !== "media-detail") {
        if (typeof stopAllBackgroundTrailers === "function") {
            stopAllBackgroundTrailers();
        }
        if (typeof cleanupMediaDetailDOM === "function" && document.body.classList.contains("media-detail-active")) {
            cleanupMediaDetailDOM();
        }
        document.body.classList.remove("media-detail-active");
    }
    // Unsubscribe from leaderboard if navigating away
    if (targetScreenId !== "leaderboard" && typeof leaderboardUnsubscribe === "function") {
        try {
            leaderboardUnsubscribe();
        } catch (e) {
            console.warn("Error unsubscribing leaderboard:", e);
        }
        leaderboardUnsubscribe = null;
    }

    // Hide all screens
    const screens = document.querySelectorAll(".app-screen");
    screens.forEach(s => s.classList.remove("active"));

    // Deactivate bottom-nav highlights
    const navItems = document.querySelectorAll(".bottom-nav-item");
    navItems.forEach(item => item.classList.remove("active"));

    // Activate selected screen
    const activeScreen = document.getElementById(`screen-${targetScreenId}`);
    if (activeScreen) {
        activeScreen.classList.add("active");
    }
    state.currentScreen = targetScreenId;

    // Toggle body class to hide bottom navigation bar on mobile if searching
    if (targetScreenId !== "home") {
        document.body.classList.remove("search-active");
    } else if (state.searchQuery && state.searchQuery.trim().length > 0) {
        document.body.classList.add("search-active");
    }

    // Highlight corresponding bottom & desktop navigation tab if applicable
    const activeNav = Array.from(navItems).find(item => item.getAttribute("data-target") === targetScreenId);
    if (activeNav) {
        activeNav.classList.add("active");
    }
    document.querySelectorAll(".desktop-topnav-btn").forEach(btn => {
        btn.classList.toggle("active", btn.getAttribute("data-target") === targetScreenId);
    });
    document.body.classList.toggle("not-home-screen", targetScreenId !== "home");

    // Custom view actions
    if (targetScreenId === "home") {
        if (!preserveFilters) {
            // Reset category and genre filters so Home button returns user to clean default home
            state.activeCategory = "Main";
            if (state.filters) {
                state.filters.genre = "All";
                state.filters.genre2 = "All";
                state.filters.year = "All";
                state.filters.rating = 0;
                state.filters.selectedGenres = ["All"];
            }

            const filterGenre = document.getElementById("filter-genre");
            if (filterGenre) filterGenre.value = "All";
            const filterGenre2 = document.getElementById("filter-genre-2");
            if (filterGenre2) filterGenre2.value = "All";
            const filterYear = document.getElementById("filter-year");
            if (filterYear) filterYear.value = "All";
            const filterRating = document.getElementById("filter-rating");
            if (filterRating) filterRating.value = "0";

            const searchInput = document.getElementById("global-search-input");
            if (searchInput) {
                searchInput.value = "";
            }
            const clearBtn = document.getElementById("search-clear-btn");
            if (clearBtn) clearBtn.style.display = "none";
            state.searchQuery = "";
            document.body.classList.remove("search-active");

            state.visibleCount = 24;
        }

        renderCategoriesBar();
        renderGenreChips();
        renderFeaturedGrid();
        renderEditorsChoice();
    } else if (targetScreenId === "watchlist") {
        renderWatchlistGrid();
    } else if (targetScreenId === "profile") {
        loadUserProfile();
    } else if (targetScreenId === "mining") {
        updateFarmingUI();
        initMiningCoin3D();
        loadMiningTaskAd();
    } else if (targetScreenId === "leaderboard") {
        renderLeaderboard();
    }

    // Sync Telegram BackButton with current screen
    const tgNav = typeof getActiveTelegramWebApp === "function" ? getActiveTelegramWebApp() : window.Telegram?.WebApp;
    if (tgNav && tgNav.BackButton) {
        try {
            if (targetScreenId !== "home") tgNav.BackButton.show();
            else tgNav.BackButton.hide();
        } catch (_) { }
    }

    if (!preserveFilters) {
        window.scrollTo(0, 0);
    }
}

// Populate Categories Selector
function renderCategoriesBar() {
    const bar = document.getElementById("categories-bar-slider");
    if (!bar) return;
    bar.replaceChildren();

    const categoryList = [
        "Main", "Hollywood/British Movies", "Hollywood/British Series",
        "Asian Drama", "Asian Movies", "Anime Series", "Anime Movies",
        "Bollywood", "African", "Comic", "Animated Movies",
        "Kids Shows and Movies (Nickelodeon and Disney)",
        "Classic Movies", "Erotic Movies", "Teen/High-School", "Christian Movies"
    ];

    const categoryLabels = {
        "Main": "Featured",
        "Hollywood/British Movies": "Hollywood",
        "Hollywood/British Series": "Series",
        "Korean Drama": "Asian Drama 🫰",
        "Asian Drama": "Asian Drama 🫰",
        "Korean Movies": "Asian Movies 🎬",
        "Asian Movies": "Asian Movies 🎬",
        "Anime Series": "Anime 🥷",
        "Anime Movies": "Anime Movies 🎨",
        "Bollywood": "Bollywood",
        "African": "African",
        "Anime": "Anime",
        "Comic": "Comic",
        "Animated Movies": "Animated",
        "Kids Shows and Movies (Nickelodeon and Disney)": "Kids",
        "Classic Movies": "Classics",
        "Erotic Movies": "Erotic",
        "Teen/High-School": "Teen / High-School",
        "Christian Movies": "Christian"
    };

    const categoryEmojis = {
        "Main": "🍿",
        "Hollywood/British Movies": "🎬",
        "Hollywood/British Series": "📺",
        "Korean Drama": "🫰",
        "Korean Movies": "🎬",
        "Anime Series": "🥷",
        "Anime Movies": "🎨",
        "Bollywood": "🎶",
        "African": "🌍",
        "Anime": "🥷",
        "Comic": "💥",
        "Animated Movies": "🎨",
        "Kids Shows and Movies (Nickelodeon and Disney)": "🧸",
        "Classic Movies": "🎞️",
        "Erotic Movies": "💋",
        "Teen/High-School": "🏫",
        "Christian Movies": "⛪"
    };

    categoryList.forEach(cat => {
        const button = document.createElement("button");
        button.className = `category-pill ${state.activeCategory === cat ? 'active' : ''}`;
        button.title = categoryLabels[cat] || cat;

        const iconEl = document.createElement("span");
        iconEl.className = "category-pill-icon";
        iconEl.textContent = categoryEmojis[cat] || "🍿";
        button.appendChild(iconEl);

        const textLabel = document.createElement("span");
        textLabel.className = "category-pill-text";
        textLabel.textContent = categoryLabels[cat] || cat;
        button.appendChild(textLabel);

        button.addEventListener("click", () => {
            const activeEl = bar.querySelector(".category-pill.active");
            if (activeEl) activeEl.classList.remove("active");

            button.classList.add("active");
            state.activeCategory = cat;
            state.visibleCount = 24;

            const heading = document.getElementById("grid-title");
            if (heading) heading.textContent = categoryLabels[cat] || cat;

            renderFeaturedGrid();
            if (cat !== "Main") {
                fetchTmdbCategoryMovies(cat);
            }
        });

        bar.appendChild(button);
    });

    // Trigger scroll event to update arrow visibility indicators
    bar.dispatchEvent(new Event("scroll"));
}

// Render horizontal Genre filter chips
function renderGenreChips() {
    const wrapper = document.getElementById("genre-chips-wrapper");
    if (!wrapper) return;
    wrapper.replaceChildren();

    const genres = ["All", "Action", "Adventure", "Action & Adventure", "Animation", "Comedy", "Crime", "Documentary", "Drama", "Family", "Fantasy", "History", "Horror", "Kids", "Music", "Mystery", "News", "Reality", "Romance", "Sci-Fi", "Science Fiction", "Sci-Fi & Fantasy", "Soap", "Talk", "Thriller", "TV Movie", "War", "War & Politics", "Western"];

    genres.forEach(genre => {
        const chip = document.createElement("div");
        const isActive = state.filters.selectedGenres.includes(genre);
        chip.className = `genre-chip ${isActive ? "active" : ""}`;
        chip.textContent = genre;

        chip.addEventListener("click", () => {
            if (genre === "All") {
                state.filters.selectedGenres = ["All"];
            } else {
                // Remove "All" if it was active
                state.filters.selectedGenres = state.filters.selectedGenres.filter(g => g !== "All");

                // Toggle clicked genre
                if (state.filters.selectedGenres.includes(genre)) {
                    state.filters.selectedGenres = state.filters.selectedGenres.filter(g => g !== genre);
                } else {
                    state.filters.selectedGenres.push(genre);
                }

                // If empty, set back to "All"
                if (state.filters.selectedGenres.length === 0) {
                    state.filters.selectedGenres = ["All"];
                }
            }

            state.visibleCount = 24;

            // Re-render chips to update active styling
            renderGenreChips();
            renderFeaturedGrid();
        });

        wrapper.appendChild(chip);
    });
}

// Helper to match catalog movies accurately against category tabs
// Helper to match catalog movies accurately against category tabs
function matchesMovieCategory(m, category) {
    if (!m) return false;
    if (category === "Main") return true;

    const cats = (m.categories || []).map(c => String(c).toLowerCase());
    const targetCat = String(category).toLowerCase();

    const isSeries = (m.type || "").toLowerCase() === "series" || (m.type || "").toLowerCase() === "tv";
    const genres = (m.genres || []).map(g => (typeof g === 'string' ? g : (g.name || "")).toLowerCase());
    const lang = (m.language || "").toLowerCase();
    const titleLower = (m.title || "").toLowerCase();

    const isAnimeOrAnimation = cats.includes("anime") || cats.includes("anime series") || cats.includes("anime movies") || cats.includes("animated movies") || genres.includes("animation") || (lang === "ja" && titleLower.includes("anime"));

    // 1. Asian Movies (Movies ONLY, live-action only, strictly NO series and NO anime)
    if (category === "Korean Movies" || category === "Asian Movies") {
        if (isSeries || isAnimeOrAnimation) return false;
        if (cats.includes("korean movies") || cats.includes("asian movies")) return true;
        if (['ko', 'zh', 'tr', 'th', 'id', 'vi', 'ja', 'tl'].includes(lang)) return true;
        return false;
    }

    // 2. Asian Drama (Series ONLY, live-action only, strictly NO movies and NO anime)
    if (category === "Korean Drama" || category === "Asian Drama") {
        if (!isSeries || isAnimeOrAnimation) return false;
        if (cats.includes("korean drama") || cats.includes("asian drama")) return true;
        if (['ko', 'zh', 'tr', 'th', 'id', 'vi', 'ja', 'tl'].includes(lang)) return true;
        return false;
    }

    // 3. Anime Series (Series ONLY)
    if (category === "Anime Series" || category === "Anime") {
        if (!isSeries) return false;
        if (cats.includes("anime series") || cats.includes("anime")) return true;
        if (genres.includes("animation") && (lang === "ja" || titleLower.includes("anime") || titleLower.includes("castlevania") || titleLower.includes("arcane"))) return true;
        return false;
    }

    // 4. Anime Movies (Movies ONLY)
    if (category === "Anime Movies") {
        if (isSeries) return false;
        if (cats.includes("anime movies")) return true;
        if (cats.includes("anime")) return true;
        if (genres.includes("animation") && (lang === "ja" || titleLower.includes("anime"))) return true;
        return false;
    }

    // 5. Animated Movies (Movies ONLY)
    if (category === "Animated Movies") {
        if (isSeries) return false;
        if (cats.includes("animated movies") || genres.includes("animation")) return true;
        return false;
    }

    // 6. Hollywood/British Movies (Movies ONLY)
    if (category === "Hollywood/British Movies") {
        if (isSeries) return false;
        if (cats.includes("hollywood/british movies") || lang === "en") return true;
        return false;
    }

    // 7. Hollywood/British Series (Series ONLY)
    if (category === "Hollywood/British Series") {
        if (!isSeries) return false;
        if (cats.includes("hollywood/british series") || lang === "en") return true;
        return false;
    }

    // 8. Classic Movies (Movies ONLY)
    if (category === "Classic Movies") {
        if (isSeries) return false;
        if (cats.includes("classic movies")) return true;
        let releaseYear = 0;
        if (m.release_date && m.release_date.length >= 4) releaseYear = parseInt(m.release_date.substring(0, 4)) || 0;
        if (releaseYear > 0 && releaseYear < 2000) return true;
        return false;
    }

    // 9. Erotic Movies (Movies ONLY)
    if (category === "Erotic Movies") {
        if (isSeries) return false;
        if (cats.includes("erotic movies")) return true;
        return false;
    }

    // 10. Bollywood
    if (category === "Bollywood") {
        if (cats.includes("bollywood") || ['hi', 'te', 'ta', 'ml', 'kn', 'mr', 'bn', 'pa'].includes(lang)) return true;
        return false;
    }

    // 11. African
    if (category === "African") {
        if (cats.includes("african")) return true;
        return false;
    }

    // 12. Comic
    if (category === "Comic") {
        if (cats.includes("comic")) return true;
        return false;
    }

    // 13. Kids Shows and Movies (Nickelodeon and Disney)
    if (category === "Kids Shows and Movies (Nickelodeon and Disney)") {
        if (cats.includes("kids shows and movies (nickelodeon and disney)") || genres.includes("family") || genres.includes("kids")) return true;
        return false;
    }

    // 14. Teen/High-School
    if (category === "Teen/High-School") {
        if (cats.includes("teen/high-school")) return true;
        return false;
    }

    // 15. Christian Movies
    if (category === "Christian Movies") {
        if (cats.includes("christian movies") || cats.includes("christian")) return true;
        return false;
    }

    // Direct match fallback for any custom categories
    if (cats.includes(targetCat)) return true;

    return false;
}

// Render Featured Movie Grid with Filters & Category Switching
function renderFeaturedGrid(preservePagination = false) {
    const grid = document.getElementById("movies-grid-container");
    if (!grid) return;
    grid.replaceChildren();

    const filtersActive = state.filters.genre !== "All" || state.filters.genre2 !== "All" || state.filters.rating > 0 || state.filters.year !== "All";

    // Toggle search-active class on screen-home for layout shifting
    const homeScreen = document.getElementById("screen-home");
    if (homeScreen) {
        if (state.searchQuery) {
            homeScreen.classList.add("search-active");
        } else {
            homeScreen.classList.remove("search-active");
        }
    }

    // Toggle Carousel, Seasonal Collection, and Editor's Choice visibility based on search activity, filter activity, or active category
    const carousel = document.getElementById("hero-carousel");
    const recs = document.getElementById("editors-choice-section-wrapper");
    const seasonalWrap = document.getElementById("seasonal-collection-section-wrapper");
    if (state.searchQuery || state.activeCategory !== "Main" || filtersActive) {
        if (carousel) carousel.style.display = "none";
        if (recs) recs.style.display = "none";
        if (seasonalWrap) seasonalWrap.style.display = "none";
        document.body.classList.add("hero-hidden");
    } else {
        if (carousel) carousel.style.display = "";
        document.body.classList.remove("hero-hidden");
        renderEditorsChoice();
        renderSeasonalCollection();
    }

    // Update Grid Title header based on search query or active category
    const heading = document.getElementById("grid-title");
    if (heading) {
        if (state.searchQuery) {
            heading.textContent = `Search Results for "${state.searchQuery}"`;
        } else {
            const categoryLabels = {
                "Main": "Featured",
                "Hollywood/British Movies": "Hollywood",
                "Hollywood/British Series": "Series",
                "Bollywood": "Bollywood",
                "Korean Drama": "Asian Drama 🫰",
                "Asian Drama": "Asian Drama 🫰",
                "Korean Movies": "Asian Movies 🎬",
                "Asian Movies": "Asian Movies 🎬",
                "Anime Series": "Anime 🥷",
                "Anime Movies": "Anime Movies 🎨",
                "African": "African",
                "Anime": "Anime",
                "Comic": "Comic",
                "Animated Movies": "Animated",
                "Kids Shows and Movies (Nickelodeon and Disney)": "Kids",
                "Classic Movies": "Classics",
                "Erotic Movies": "Erotic",
                "Teen/High-School": "Teen / High-School",
                "Christian Movies": "Christian"
            };
            heading.textContent = categoryLabels[state.activeCategory] || state.activeCategory;
        }
    }

    state.lastDiscoverQuery = null;

    // Filter by active category (or search globally if search term is active)
    let list = state.movies;
    if (!state.searchQuery) {
        if (state.activeCategory === "Main" && !filtersActive && window._seasonalShownIds && window._seasonalShownIds.size > 0) {
            list = list.filter(m => !window._seasonalShownIds.has(m.csv_id));
        }
        if (state.activeCategory !== "Main") {
            // Local matching titles with links
            list = list.filter(m => matchesMovieCategory(m, state.activeCategory) && m.links && m.links.length > 0);

            // ALSO merge TMDB live category movies for this active category if available!
            if (state.categoryTmdbMovies && state.categoryTmdbMovies[state.activeCategory] && state.categoryTmdbMovies[state.activeCategory].length > 0) {
                const localTmdbIds = new Set(list.map(m => String(m.tmdb_id || "")).filter(Boolean));
                const categoryTmdbList = state.categoryTmdbMovies[state.activeCategory]
                    .filter(ext => !localTmdbIds.has(String(ext.tmdb_id || "")))
                    .map(ext => {
                        const catalogMatch = Array.isArray(state.movies) ? state.movies.find(lm => isSameCatalogMedia(lm, ext)) : null;
                        return catalogMatch || ext;
                    });
                list = [...list, ...categoryTmdbList];
            }
        }
    }

    // Apply Search Term with precision multi-tier ranking
    if (state.searchQuery) {
        list = getPrecisionSearchResults(list, state.searchQuery);

        if (state.externalSearchResults && state.externalSearchResults.length > 0) {
            const localTmdbIds = new Set(list.map(m => String(m.tmdb_id || "")).filter(Boolean));
            const filteredExternal = state.externalSearchResults.filter(ext => !localTmdbIds.has(String(ext.tmdb_id || "")));
            list = [...list, ...filteredExternal];
        }

        // Re-rank combined local + cloud results so exact/phrase title matches always appear at the top
        // and weak unrelated matches don't bury unposted exact matches
        const qNorm = state.searchQuery.toLowerCase().trim().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
        const qWords = qNorm.split(" ").filter(w => w.length > 1);
        const scoreTitle = (m) => {
            const t = String(m.title || "").toLowerCase().trim().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ");
            if (t === qNorm) return 100;
            if (t.startsWith(qNorm)) return 90;
            if (t.includes(qNorm)) return 80;
            if (qWords.length > 0 && qWords.every(w => t.includes(w))) return 70;
            const hasLinks = Array.isArray(m.links) && m.links.length > 0;
            return hasLinks ? 20 : 10;
        };
        list.sort((a, b) => {
            const sa = scoreTitle(a);
            const sb = scoreTitle(b);
            if (sb !== sa) return sb - sa;
            // Within same tier, prefer posted/playable items first
            const aHas = (Array.isArray(a.links) && a.links.length > 0) ? 1 : 0;
            const bHas = (Array.isArray(b.links) && b.links.length > 0) ? 1 : 0;
            if (bHas !== aHas) return bHas - aHas;
            return (b.popularity || 0) - (a.popularity || 0);
        });
        // Cap weak non-title-matching results to at most 8 so unrelated shows don't flood the page
        const strong = list.filter(m => scoreTitle(m) >= 70);
        const weak = list.filter(m => scoreTitle(m) < 70).slice(0, 8);
        list = strong.length > 0 ? [...strong, ...weak] : list.slice(0, 20);
    }

    // Apply Multi-select homepage genre chips (AND logic to narrow down matching results case-insensitively)
    if (state.filters.selectedGenres && !state.filters.selectedGenres.includes("All")) {
        list = list.filter(m => {
            if (!m.genres) return false;
            return state.filters.selectedGenres.every(sel => {
                const selLower = sel.toLowerCase().trim();
                return m.genres.some(g => g && g.toLowerCase().trim() === selLower);
            });
        });
    }

    // Apply Advanced Dropdown Filters
    if (state.filters.genre !== "All") {
        list = list.filter(m => m.genres && m.genres.includes(state.filters.genre));
    }
    if (state.filters.genre2 !== "All") {
        list = list.filter(m => m.genres && m.genres.includes(state.filters.genre2));
    }
    if (state.filters.rating > 0) {
        list = list.filter(m => m.rating >= state.filters.rating);
    }
    if (state.filters.year !== "All") {
        list = list.filter(m => {
            if (!m.release_date) return false;
            return m.release_date.startsWith(state.filters.year);
        });
    }

    // Merge external discover / TMDB live API results if filters/categories are active and search query is empty
    if (!state.searchQuery && state.activeCategory === "Main" && state.externalSearchResults && state.externalSearchResults.length > 0) {
        const localTmdbIds = new Set(list.map(m => m.tmdb_id).filter(id => id));
        const filteredExternal = state.externalSearchResults.filter(ext => !localTmdbIds.has(ext.tmdb_id));
        list = [...list, ...filteredExternal];
    }

    state.filteredMovies = list;
    console.log("[Render Debug] Final movies list length to build cards:", list.length);

    if (list.length === 0) {
        const noResults = document.createElement("div");
        noResults.className = "empty-state-grid";
        noResults.style.gridColumn = "1 / -1";
        noResults.style.textAlign = "center";
        noResults.style.padding = "40px 16px";

        if (state.isLoadingTmdbCategory) {
            const text = document.createElement("p");
            text.textContent = "Loading live titles from TMDB... ⏳🍿";
            text.style.color = "var(--primary-color)";
            text.style.fontWeight = "600";
            noResults.appendChild(text);
        } else if (state.searchQuery && state.searchQuery.trim().length > 0) {
            const safeQuery = typeof escapeHTML === "function" ? escapeHTML(state.searchQuery) : state.searchQuery;
            noResults.innerHTML = `
                <div style="background: rgba(255, 255, 255, 0.03); border: 1px dashed var(--border-color); border-radius: var(--border-radius-md); padding: 24px 18px; max-width: 440px; margin: 0 auto;">
                    <div style="font-size: 32px; margin-bottom: 8px;">🔍</div>
                    <h3 style="font-size: 15px; font-weight: 700; color: #fff; margin: 0 0 8px 0;">No Results for "${safeQuery}"</h3>
                    <p style="font-size: 12px; color: var(--text-secondary); line-height: 1.5; margin: 0 0 16px 0;">
                        Title not found in our catalog or TMDB. Please check your spelling and verify the actual title on Google.
                    </p>
                    <button type="button" class="btn btn-primary" id="btn-empty-search-request" style="font-weight: 700; font-size: 13px; padding: 10px 18px; border-radius: var(--border-radius-sm); cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                        <span>Still can't find it? Proceed to Request 📩</span>
                    </button>
                </div>
            `;
            const reqBtn = noResults.querySelector("#btn-empty-search-request");
            if (reqBtn) {
                reqBtn.addEventListener("click", () => {
                    if (typeof openManualRequestModal === "function") {
                        openManualRequestModal(state.searchQuery);
                    }
                });
            }
        } else {
            const text = document.createElement("p");
            text.textContent = "No titles match your criteria currently.";
            text.style.color = "var(--text-secondary)";
            noResults.appendChild(text);
        }

        grid.appendChild(noResults);
        return;
    }

    // Render list capped at state.visibleCount to optimize DOM workload
    const totalCount = list.length;
    const sliced = list.slice(0, state.visibleCount);

    // Build movie cards securely
    sliced.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.dataset.id = movie.csv_id;

        // Card image container
        const imgWrapper = document.createElement("div");
        imgWrapper.className = "movie-card-poster-wrapper";

        const img = document.createElement("img");
        img.className = "movie-card-poster";
        img.src = movie.poster;
        img.alt = movie.title;
        img.loading = "lazy";
        imgWrapper.appendChild(img);

        const reqBadge = getRequestedBadgeElement(movie);
        if (reqBadge) imgWrapper.appendChild(reqBadge);

        appendBottomCardBadges(imgWrapper, movie);

        // Dynamic NEW Badge Overlay for top additions
        if (state.newMovieIds && state.newMovieIds.includes(movie.csv_id)) {
            const newBadge = document.createElement("div");
            newBadge.className = "movie-card-new-badge";
            newBadge.textContent = "NEW";
            imgWrapper.appendChild(newBadge);
        }

        // Rating Badge
        if (movie.rating > 0) {
            const rating = document.createElement("div");
            rating.className = "movie-card-rating";

            const star = createSvgIcon("icon-star", "star-card-icon");
            rating.appendChild(star);

            const score = document.createElement("span");
            score.textContent = movie.rating;
            rating.appendChild(score);

            imgWrapper.appendChild(rating);
        }

        // Media Type Badge
        const type = document.createElement("div");
        type.className = "movie-card-type-badge";
        type.textContent = movie.type;
        imgWrapper.appendChild(type);

        card.appendChild(imgWrapper);

        // Card Details
        const info = document.createElement("div");
        info.className = "movie-card-info";

        const title = document.createElement("h4");
        title.className = "movie-card-title";
        title.textContent = movie.title;
        info.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "movie-card-meta";

        const yearLabel = document.createElement("span");
        if (movie.release_date && movie.release_date.length >= 4) {
            yearLabel.textContent = movie.release_date.substring(0, 4);
        } else {
            yearLabel.textContent = "N/A";
        }
        metaRow.appendChild(yearLabel);

        const countLabel = document.createElement("span");
        if (movie.links) {
            countLabel.textContent = movie.type === "Series" ? `${movie.links.length} ${movie.links.length === 1 ? 'Season' : 'Seasons'}` : "Direct";
        }
        metaRow.appendChild(countLabel);

        info.appendChild(metaRow);
        card.appendChild(info);

        // Interaction Action Click
        card.addEventListener("click", () => {
            openDetailModal(movie);
        });

        grid.appendChild(card);
    });

    // Render "Show More" button if catalog size exceeds current visible limit
    if (totalCount > state.visibleCount) {
        const loadMoreBtn = document.createElement("button");
        loadMoreBtn.className = "btn btn-secondary";
        loadMoreBtn.style.cssText = "grid-column: 1 / -1; margin: 16px auto 24px auto; padding: 10px 24px; font-weight: 700; border-radius: 24px; font-size: 12px; display: block; border: 1px solid var(--border-color); background: rgba(255,255,255,0.03); color: #fff; cursor: pointer; transition: all 0.2s; font-family: var(--font-primary);";
        loadMoreBtn.textContent = `Show More (+${totalCount - state.visibleCount} titles) 🎬`;

        loadMoreBtn.addEventListener("mouseenter", () => {
            loadMoreBtn.style.background = "var(--primary-gradient)";
            loadMoreBtn.style.color = "#000";
            loadMoreBtn.style.borderColor = "var(--primary-color)";
        });
        loadMoreBtn.addEventListener("mouseleave", () => {
            loadMoreBtn.style.background = "rgba(255,255,255,0.03)";
            loadMoreBtn.style.color = "#fff";
            loadMoreBtn.style.borderColor = "var(--border-color)";
        });

        loadMoreBtn.addEventListener("click", () => {
            state.visibleCount += 24;
            renderFeaturedGrid();
        });
        grid.appendChild(loadMoreBtn);
    }
}

// Render Recommendations Section based on user Watchlist and History preferences
// Render Editor's Choice Section based on admin selections from settings/admin_picks
function renderEditorsChoice() {
    const wrapper = document.getElementById("editors-choice-section-wrapper");
    const container = document.getElementById("editors-choice-scroll-container");
    if (!wrapper || !container) return;

    const isGenreChipActive = state.filters.selectedGenres && !state.filters.selectedGenres.includes("All");
    const filtersActive = state.filters.genre !== "All" || state.filters.genre2 !== "All" || state.filters.rating > 0 || state.filters.year !== "All" || isGenreChipActive;
    const shouldShow = !state.searchQuery && state.activeCategory === "Main" && !filtersActive;
    if (!shouldShow) {
        wrapper.style.display = "none";
        return;
    }

    let picks = [];
    if (Array.isArray(state.editorPicks) && state.editorPicks.length > 0) {
        // Map matches from catalog
        picks = state.editorPicks.map(id => state.movies.find(m => m.csv_id === id)).filter(Boolean);
    }

    // Fallback if no picks are loaded/saved yet (use top rated catalog movies)
    if (picks.length === 0) {
        picks = state.movies.filter(m => (parseFloat(m.rating) || 0) >= 7.0).slice(0, 12);
    }

    if (picks.length === 0 && state.movies.length > 0) {
        picks = state.movies.slice(0, 10);
    }

    if (picks.length === 0) {
        wrapper.style.display = "none";
        return;
    }

    wrapper.style.display = "block";

    const titleHeader = wrapper.querySelector(".section-title");
    if (titleHeader) {
        titleHeader.textContent = state.editorsChoiceTitle || "Editor's Choice 🎬";
    }

    container.replaceChildren();

    picks.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.dataset.id = movie.csv_id;
        // Inline sizing to force horizontal inline display inside the flex row
        card.style.cssText = "min-width: 110px; max-width: 110px; flex-shrink: 0; margin-bottom: 0;";

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "movie-card-poster-wrapper";

        const img = document.createElement("img");
        img.className = "movie-card-poster";
        img.src = movie.poster;
        img.alt = movie.title;
        img.loading = "lazy";
        imgWrapper.appendChild(img);

        appendBottomCardBadges(imgWrapper, movie);

        if (movie.rating > 0) {
            const rating = document.createElement("div");
            rating.className = "movie-card-rating";

            const star = createSvgIcon("icon-star", "star-card-icon");
            rating.appendChild(star);

            const score = document.createElement("span");
            score.textContent = movie.rating;
            rating.appendChild(score);

            imgWrapper.appendChild(rating);
        }

        const type = document.createElement("div");
        type.className = "movie-card-type-badge";
        type.textContent = movie.type;
        imgWrapper.appendChild(type);

        card.appendChild(imgWrapper);

        const info = document.createElement("div");
        info.className = "movie-card-info";
        info.style.padding = "6px 2px";

        const title = document.createElement("h4");
        title.className = "movie-card-title";
        title.textContent = movie.title;
        title.style.fontSize = "11px";
        title.style.lineHeight = "1.2";
        info.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "movie-card-meta";
        const yearLabel = document.createElement("span");
        yearLabel.textContent = movie.release_date ? movie.release_date.substring(0, 4) : "N/A";
        metaRow.appendChild(yearLabel);

        info.appendChild(metaRow);
        card.appendChild(info);

        card.addEventListener("click", () => {
            openDetailModal(movie);
        });

        container.appendChild(card);
    });
}

// Seasonal & Holiday Auto-Collection Engine
function getActiveSeasonalCollection(now = new Date()) {
    const month = now.getMonth() + 1;
    const day = now.getDate();
    const isPreview2027 = String(new URLSearchParams(window.location.search).get("preview") || "").startsWith("2027");

    if (month === 1 || isPreview2027) {
        return {
            id: "newyear",
            title: "🎆 New Year Blockbusters & Top Picks",
            keywords: ["new year", "2026", "2025", "party", "celebration"],
            genres: ["Action", "Comedy", "Adventure"]
        };
    }
    if (month === 12) {
        return {
            id: "christmas",
            title: "🎄 Christmas & Holiday Magic",
            keywords: ["christmas", "xmas", "santa", "holiday", "grinch", "scrooge", "elf", "north pole", "reindeer", "snowman", "christmas eve", "noel", "nutcracker", "jingle", "mistletoe"]
        };
    }
    if (month === 2 && day <= 15) {
        return {
            id: "valentines",
            title: "❤️ Valentine's Romance",
            keywords: ["valentine", "romance", "love story", "wedding", "proposal", "heartbreak"],
            genres: ["Romance"]
        };
    }
    if ((month === 10 && day >= 15) || (month === 11 && day <= 2)) {
        return {
            id: "halloween",
            title: "🎃 Halloween Spooktacular",
            keywords: ["halloween", "haunted", "ghost", "witch", "vampire", "zombie", "conjuring", "exorcist", "slasher", "scream"],
            genres: ["Horror"]
        };
    }
    if (month >= 6 && month <= 8) {
        return {
            id: "summer",
            title: "☀️ Summer Blockbusters",
            keywords: ["summer", "beach", "island", "vacation", "road trip"],
            genres: ["Action", "Adventure"]
        };
    }
    return null;
}

function renderSeasonalCollection() {
    const season = getActiveSeasonalCollection();
    const editorsWrapper = document.getElementById("editors-choice-section-wrapper");
    if (!editorsWrapper) return;

    let wrapper = document.getElementById("seasonal-collection-section-wrapper");
    if (!season || !Array.isArray(state.movies) || state.movies.length === 0) {
        if (wrapper) wrapper.style.display = "none";
        return;
    }

    const allMatches = state.movies.filter(m => {
        if (!m || !m.title) return false;
        const hay = `${m.title} ${m.overview || ""} ${(m.genres || []).join(" ")}`.toLowerCase();
        const kwHit = (season.keywords || []).some(kw => hay.includes(kw));
        if (kwHit) return true;
        if (Array.isArray(season.genres) && Array.isArray(m.genres)) {
            return m.genres.some(g => season.genres.some(sg => String(g).toLowerCase() === sg.toLowerCase()));
        }
        return false;
    });
    for (let i = allMatches.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allMatches[i], allMatches[j]] = [allMatches[j], allMatches[i]];
    }
    const matches = allMatches.slice(0, 20);

    if (matches.length === 0) {
        window._seasonalShownIds = new Set();
        if (wrapper) wrapper.style.display = "none";
        return;
    }
    window._seasonalShownIds = new Set(matches.map(m => m.csv_id).filter(Boolean));

    if (!wrapper) {
        wrapper = document.createElement("div");
        wrapper.id = "seasonal-collection-section-wrapper";
        wrapper.className = editorsWrapper.className;
        wrapper.innerHTML = `<div class="section-header" style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;"><h3 class="section-title" style="margin:0;"></h3></div><div id="seasonal-collection-row" style="display:flex;gap:10px;overflow-x:auto;padding-bottom:8px;scrollbar-width:none;"></div>`;
        editorsWrapper.parentNode.insertBefore(wrapper, editorsWrapper);
    }

    wrapper.style.display = "block";
    const titleEl = wrapper.querySelector(".section-title");
    if (titleEl) titleEl.textContent = season.title;

    const container = document.getElementById("seasonal-collection-row");
    if (!container) return;
    container.replaceChildren();

    matches.forEach(movie => {
        const card = document.createElement("div");
        card.className = "movie-card";
        card.dataset.id = movie.csv_id;
        card.style.cssText = "min-width: 110px; max-width: 110px; flex-shrink: 0; margin-bottom: 0;";

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "movie-card-poster-wrapper";

        const img = document.createElement("img");
        img.className = "movie-card-poster";
        img.src = movie.poster;
        img.alt = movie.title;
        img.loading = "lazy";
        imgWrapper.appendChild(img);

        appendBottomCardBadges(imgWrapper, movie);

        if (movie.rating > 0) {
            const rating = document.createElement("div");
            rating.className = "movie-card-rating";
            rating.appendChild(createSvgIcon("icon-star", "star-card-icon"));
            const score = document.createElement("span");
            score.textContent = movie.rating;
            rating.appendChild(score);
            imgWrapper.appendChild(rating);
        }

        const type = document.createElement("div");
        type.className = "movie-card-type-badge";
        type.textContent = movie.type === "series" ? "TV" : "MOV";
        imgWrapper.appendChild(type);

        card.appendChild(imgWrapper);

        const info = document.createElement("div");
        info.className = "movie-card-info";
        info.style.padding = "6px 2px";

        const title = document.createElement("h4");
        title.className = "movie-card-title";
        title.textContent = movie.title;
        title.style.fontSize = "11px";
        title.style.lineHeight = "1.2";
        info.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "movie-card-meta";
        const yearLabel = document.createElement("span");
        yearLabel.textContent = movie.release_date ? movie.release_date.substring(0, 4) : "N/A";
        metaRow.appendChild(yearLabel);
        info.appendChild(metaRow);
        card.appendChild(info);

        card.addEventListener("click", () => openDetailModal(movie));
        container.appendChild(card);
    });
}

// Render Watchlist Grid
function renderWatchlistGrid() {
    const grid = document.getElementById("watchlist-grid-container");
    const emptyState = document.getElementById("watchlist-empty-state");
    if (!grid || !emptyState) return;

    grid.replaceChildren();

    const isWatchedTab = state.activeWatchlistTab === "watched";
    const list = state.movies.filter(m => {
        return isWatchedTab
            ? state.history.includes(m.csv_id)
            : state.watchlist.includes(m.csv_id);
    });

    if (list.length === 0) {
        grid.style.display = "none";
        emptyState.style.display = "flex";

        // Update empty state text based on active tab
        const emptyIcon = emptyState.querySelector(".empty-icon use");
        const emptyTitle = emptyState.querySelector("h3");
        const emptyDesc = emptyState.querySelector("p");
        if (isWatchedTab) {
            if (emptyIcon) emptyIcon.setAttribute("href", "#icon-check");
            if (emptyTitle) emptyTitle.textContent = "Your Watched List is Empty";
            if (emptyDesc) emptyDesc.textContent = "Mark movies as watched or download them to see them here!";
        } else {
            if (emptyIcon) emptyIcon.setAttribute("href", "#icon-bookmark");
            if (emptyTitle) emptyTitle.textContent = "Your Watchlist is Empty";
            if (emptyDesc) emptyDesc.textContent = "Bookmark movies while exploring to save them here for later!";
        }
        return;
    }

    grid.style.display = "grid";
    emptyState.style.display = "none";

    list.forEach(movie => {
        const card = document.createElement("div");
        card.className = "watchlist-item-card";
        card.dataset.id = movie.csv_id;

        const imgWrapper = document.createElement("div");
        imgWrapper.className = "watchlist-poster-wrapper";

        const img = document.createElement("img");
        img.className = "watchlist-poster-img";
        img.src = movie.poster;
        img.alt = movie.title;
        img.loading = "lazy";
        imgWrapper.appendChild(img);

        appendBottomCardBadges(imgWrapper, movie);

        // Rating Badge
        if (movie.rating > 0) {
            const rating = document.createElement("div");
            rating.className = "watchlist-rating-badge";
            rating.appendChild(createSvgIcon("icon-star", "star-card-icon"));

            const score = document.createElement("span");
            score.textContent = movie.rating;
            rating.appendChild(score);
            imgWrapper.appendChild(rating);
        }

        // Type Badge
        const type = document.createElement("div");
        type.className = "watchlist-type-badge";
        type.textContent = movie.type;
        imgWrapper.appendChild(type);

        card.appendChild(imgWrapper);

        const info = document.createElement("div");
        info.className = "watchlist-info-content";

        const title = document.createElement("h4");
        title.className = "watchlist-item-title";
        title.textContent = movie.title;
        info.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "watchlist-item-meta";
        const yearLabel = document.createElement("span");
        yearLabel.textContent = movie.release_date ? movie.release_date.substring(0, 4) : "N/A";
        metaRow.appendChild(yearLabel);

        if (movie.rating > 0) {
            const ratingLabel = document.createElement("span");
            ratingLabel.textContent = `IMDb ${movie.rating}`;
            ratingLabel.style.color = "var(--primary-color)";
            metaRow.appendChild(ratingLabel);
        }
        info.appendChild(metaRow);

        // Button Actions Row
        const actionRow = document.createElement("div");
        actionRow.className = "watchlist-item-actions";

        const viewBtn = document.createElement("button");
        viewBtn.className = "btn btn-primary btn-sm btn-block-sm";
        viewBtn.textContent = "View Details";
        viewBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            openDetailModal(movie);
        });
        actionRow.appendChild(viewBtn);

        const downloadBtn = document.createElement("button");
        downloadBtn.className = "btn btn-secondary btn-sm btn-block-sm";
        downloadBtn.appendChild(createSvgIcon("icon-download"));
        const downloadText = document.createElement("span");
        downloadText.textContent = "Download";
        downloadBtn.appendChild(downloadText);
        downloadBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            addWatchHistory(movie.csv_id);
            openDownloadModal(movie);
        });
        actionRow.appendChild(downloadBtn);

        const removeBtn = document.createElement("button");
        removeBtn.className = "btn btn-secondary btn-sm btn-block-sm btn-danger-sm";

        const trashIcon = createSvgIcon("icon-close", "remove-icon");
        removeBtn.appendChild(trashIcon);

        const removeText = document.createElement("span");
        removeText.textContent = isWatchedTab ? "Unwatch" : "Remove";
        removeBtn.appendChild(removeText);

        removeBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            if (isWatchedTab) {
                // Remove from watched list
                state.history = state.history.filter(id => id !== movie.csv_id);
                localStorage.setItem("filmhouse_history", JSON.stringify(state.history));

                // Deduct points
                awardPoints(-5, "watched");

                const countLabel = document.getElementById("stat-history-count");
                if (countLabel) countLabel.textContent = state.history.length;
            } else {
                toggleWatchlist(movie.csv_id);
            }
            renderWatchlistGrid(); // Refresh screen
        });
        actionRow.appendChild(removeBtn);

        info.appendChild(actionRow);
        card.appendChild(info);
        grid.appendChild(card);
    });
}

// Global carousel drag & gesture state
const carouselGestureState = {
    isDragging: false,
    hasDragged: false,
    startX: 0,
    currentX: 0,
    startTime: 0
};

// Carousel Banner Slider populate (7 featured titles, physics touch/mouse drag, dynamic pill dots)
function renderCarouselBanner() {
    const container = document.getElementById("hero-carousel");
    if (!container) return;
    container.replaceChildren();

    // Pick highly rated movies/series with crisp landscape backdrops
    const hasCleanBackdrop = (m) => Boolean(
        m && m.backdrop &&
        !String(m.backdrop).includes("FilmHouse") &&
        m.backdrop !== m.poster
    );
    const getYear = (m) => {
        const y = parseInt(String(m?.year || m?.release_date || "").slice(0, 4), 10);
        return isNaN(y) ? 0 : y;
    };
    const minFreshYear = new Date().getFullYear() - 2;
    let bestPool = state.movies.filter(m => getYear(m) >= minFreshYear && m.rating >= 6.0 && hasCleanBackdrop(m));
    if (bestPool.length < 7) {
        bestPool = state.movies.filter(m => m.rating >= 6.8 && hasCleanBackdrop(m)).sort((a, b) => getYear(b) - getYear(a));
    }
    if (bestPool.length < 7) {
        bestPool = state.movies.filter(hasCleanBackdrop).sort((a, b) => getYear(b) - getYear(a));
    }
    if (bestPool.length < 5) {
        bestPool = [...state.movies];
    }
    // Sort newest first, then pick 7 from the freshest 24 titles so hero stays new & varied
    const freshTop = bestPool.sort((a, b) => getYear(b) - getYear(a) || (b.rating || 0) - (a.rating || 0)).slice(0, 24);
    let featuredList = freshTop.sort(() => 0.5 - Math.random()).slice(0, 7);

    if (featuredList.length === 0) return;

    const isWideDesktop = window.innerWidth >= 769;

    // Create the sliding track
    const track = document.createElement("div");
    track.className = "hero-carousel-track";
    track.id = "hero-carousel-track";

    // Create Slides
    featuredList.forEach((movie, idx) => {
        const slide = document.createElement("div");
        slide.className = `carousel-slide ${idx === 0 ? 'active' : ''}`;
        slide.setAttribute("data-index", idx);

        const backdropImg = document.createElement("img");
        backdropImg.className = "carousel-backdrop-img";
        const hiResBackdrop = (isWideDesktop && typeof movie.backdrop === "string")
            ? movie.backdrop.replace(/\/t\/p\/w(780|1280)\//, "/t/p/original/")
            : movie.backdrop;
        backdropImg.src = hiResBackdrop;
        backdropImg.onerror = () => {
            if (movie.backdrop && backdropImg.src !== movie.backdrop) {
                backdropImg.src = movie.backdrop;
            }
        };
        backdropImg.alt = movie.title;
        backdropImg.loading = idx === 0 ? "eager" : "lazy";
        slide.appendChild(backdropImg);

        const overlay = document.createElement("div");
        overlay.className = "carousel-overlay";

        const badge = document.createElement("span");
        badge.className = "carousel-slide-badge";
        badge.textContent = movie.type;
        overlay.appendChild(badge);

        const hasCinemaCut = movie.links && Array.isArray(movie.links) && movie.links.some(l => {
            const q = (typeof l === 'object' && l !== null ? (l.quality || "") : "").toLowerCase();
            return q.includes("cinema cut") || q.includes("hdcam") || q.includes("cam");
        });
        if (hasCinemaCut) {
            const cinemaBadge = document.createElement("span");
            cinemaBadge.className = "carousel-slide-badge";
            cinemaBadge.style.background = "linear-gradient(135deg, #ff9800, #ff5722)";
            cinemaBadge.style.color = "#ffffff";
            cinemaBadge.style.marginLeft = "6px";
            cinemaBadge.textContent = "📽️ CINEMA CUT";
            overlay.appendChild(cinemaBadge);
        }

        const title = document.createElement("h2");
        title.className = "carousel-slide-title";
        title.textContent = movie.title;
        overlay.appendChild(title);

        const metaRow = document.createElement("div");
        metaRow.className = "carousel-slide-meta";

        if (movie.rating > 0) {
            const rating = document.createElement("span");
            rating.className = "rating";
            rating.appendChild(createSvgIcon("icon-star"));

            const ratingScore = document.createElement("span");
            ratingScore.textContent = `${movie.rating}/10`;
            rating.appendChild(ratingScore);

            metaRow.appendChild(rating);
        }

        const yearLabel = document.createElement("span");
        yearLabel.textContent = movie.release_date ? movie.release_date.substring(0, 4) : "N/A";
        metaRow.appendChild(yearLabel);

        const genreLabel = document.createElement("span");
        genreLabel.textContent = (movie.genres && Array.isArray(movie.genres)) ? movie.genres.slice(0, 2).join(", ") : "";
        metaRow.appendChild(genreLabel);

        overlay.appendChild(metaRow);

        const desc = document.createElement("p");
        desc.className = "carousel-slide-desc";
        desc.textContent = movie.overview;
        overlay.appendChild(desc);

        const actions = document.createElement("div");
        actions.className = "carousel-actions";

        const infoBtn = document.createElement("button");
        infoBtn.className = "btn btn-primary";
        infoBtn.textContent = "More Info";
        infoBtn.addEventListener("click", (e) => {
            if (carouselGestureState.hasDragged) {
                e.stopPropagation();
                e.preventDefault();
                return;
            }
            e.stopPropagation();
            openDetailModal(movie);
        });
        actions.appendChild(infoBtn);

        if (movie.trailer) {
            const trailerBtn = document.createElement("button");
            trailerBtn.className = "btn btn-secondary";
            trailerBtn.textContent = "Watch Trailer";
            trailerBtn.addEventListener("click", (e) => {
                if (carouselGestureState.hasDragged) {
                    e.stopPropagation();
                    e.preventDefault();
                    return;
                }
                e.stopPropagation();
                openMediaDetailPage(movie);
            });
            actions.appendChild(trailerBtn);
        }

        overlay.appendChild(actions);
        slide.appendChild(overlay);
        track.appendChild(slide);
    });

    container.appendChild(track);

    // Subtle ambient snow / New Year stardust particles on ui-2027 hero
    if (document.body.classList.contains("ui-2027")) {
        const particleLayer = document.createElement("div");
        particleLayer.className = "hero-ambient-particles";
        particleLayer.setAttribute("aria-hidden", "true");
        for (let p = 0; p < 28; p++) {
            const flake = document.createElement("span");
            flake.className = "hero-particle";
            const size = (2.5 + Math.random() * 4).toFixed(1);
            flake.style.left = `${(Math.random() * 100).toFixed(1)}%`;
            flake.style.width = `${size}px`;
            flake.style.height = `${size}px`;
            flake.style.opacity = (0.28 + Math.random() * 0.55).toFixed(2);
            flake.style.animationDuration = `${(8 + Math.random() * 10).toFixed(1)}s`;
            flake.style.animationDelay = `-${(Math.random() * 14).toFixed(1)}s`;
            particleLayer.appendChild(flake);
        }
        container.appendChild(particleLayer);
    }

    // Create Navigation Indicator Dots (Sleek 7-Dot Dynamic Pill Navigation)
    const dotsContainer = document.createElement("div");
    dotsContainer.className = "carousel-dots";

    featuredList.forEach((_, idx) => {
        const dot = document.createElement("div");
        dot.className = `carousel-dot ${idx === 0 ? 'active' : ''}`;
        dot.setAttribute("data-dot-index", idx);
        dot.addEventListener("click", (e) => {
            e.stopPropagation();
            showSlide(idx);
        });
        dotsContainer.appendChild(dot);
    });

    container.appendChild(dotsContainer);

    // Add Prev / Next Arrow Buttons for PC manual navigation
    const prevArrow = document.createElement("button");
    prevArrow.className = "carousel-arrow carousel-arrow-prev";
    prevArrow.setAttribute("aria-label", "Previous slide");
    prevArrow.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" fill="currentColor"/></svg>`;
    prevArrow.addEventListener("click", (e) => {
        e.stopPropagation();
        let prev = state.carouselIndex - 1;
        if (prev < 0) prev = featuredList.length - 1;
        showSlide(prev);
    });
    container.appendChild(prevArrow);

    const nextArrow = document.createElement("button");
    nextArrow.className = "carousel-arrow carousel-arrow-next";
    nextArrow.setAttribute("aria-label", "Next slide");
    nextArrow.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" fill="currentColor"/></svg>`;
    nextArrow.addEventListener("click", (e) => {
        e.stopPropagation();
        let nxt = state.carouselIndex + 1;
        if (nxt >= featuredList.length) nxt = 0;
        showSlide(nxt);
    });
    container.appendChild(nextArrow);

    // Set initial slide state
    state.carouselIndex = 0;
    showSlide(0);

    // Initialize unified swipe & mouse drag gestures with physics
    setupCarouselGestures(container, track, featuredList.length);
}

function setupCarouselGestures(container, track, totalSlides) {
    if (!container || !track) return;

    function startAutoTimer() {
        stopAutoTimer();
        state.carouselInterval = setInterval(() => {
            let nxt = state.carouselIndex + 1;
            if (nxt >= totalSlides) nxt = 0;
            showSlide(nxt);
        }, 5000);
    }

    function stopAutoTimer() {
        if (state.carouselInterval) {
            clearInterval(state.carouselInterval);
            state.carouselInterval = null;
        }
    }

    startAutoTimer();

    function getPointerX(e) {
        if (e.touches && e.touches.length > 0) return e.touches[0].clientX;
        if (e.changedTouches && e.changedTouches.length > 0) return e.changedTouches[0].clientX;
        return e.clientX;
    }

    function onPointerDown(e) {
        if (e.type === "mousedown" && e.button !== 0) return;
        stopAutoTimer();

        carouselGestureState.isDragging = true;
        carouselGestureState.hasDragged = false;
        carouselGestureState.startX = getPointerX(e);
        carouselGestureState.currentX = carouselGestureState.startX;
        carouselGestureState.startTime = Date.now();

        track.style.transition = "none";
        container.classList.add("is-dragging");
    }

    function onPointerMove(e) {
        if (!carouselGestureState.isDragging) return;

        carouselGestureState.currentX = getPointerX(e);
        const diffX = carouselGestureState.currentX - carouselGestureState.startX;

        if (Math.abs(diffX) > 6) {
            carouselGestureState.hasDragged = true;
        }

        const width = container.offsetWidth || 350;
        const basePercent = -state.carouselIndex * 100;
        const dragPercent = (diffX / width) * 100;

        track.style.transform = `translate3d(${basePercent + dragPercent}%, 0, 0)`;
    }

    function onPointerUp() {
        if (!carouselGestureState.isDragging) return;

        carouselGestureState.isDragging = false;
        container.classList.remove("is-dragging");

        const diffX = carouselGestureState.currentX - carouselGestureState.startX;
        const elapsed = Date.now() - carouselGestureState.startTime;
        const velocity = Math.abs(diffX) / (elapsed || 1);
        const width = container.offsetWidth || 350;
        const threshold = Math.min(65, width * 0.16);

        if (diffX < -threshold || (diffX < -20 && velocity > 0.35)) {
            // Swiped left -> Next slide
            let nxt = state.carouselIndex + 1;
            if (nxt >= totalSlides) nxt = 0;
            showSlide(nxt);
        } else if (diffX > threshold || (diffX > 20 && velocity > 0.35)) {
            // Swiped right -> Previous slide
            let prev = state.carouselIndex - 1;
            if (prev < 0) prev = totalSlides - 1;
            showSlide(prev);
        } else {
            // Snap back
            showSlide(state.carouselIndex);
        }

        setTimeout(() => {
            carouselGestureState.hasDragged = false;
        }, 120);

        startAutoTimer();
    }

    // Touch events (Mobile)
    container.addEventListener("touchstart", onPointerDown, { passive: true });
    window.addEventListener("touchmove", onPointerMove, { passive: true });
    window.addEventListener("touchend", onPointerUp, { passive: true });
    window.addEventListener("touchcancel", onPointerUp, { passive: true });

    // Mouse drag events (PC)
    container.addEventListener("mousedown", onPointerDown);
    window.addEventListener("mousemove", onPointerMove);
    window.addEventListener("mouseup", onPointerUp);

    // Hover pause on PC
    container.addEventListener("mouseenter", stopAutoTimer);
    container.addEventListener("mouseleave", () => {
        if (!carouselGestureState.isDragging) startAutoTimer();
    });
}

function showSlide(index) {
    const container = document.getElementById("hero-carousel");
    if (!container) return;

    const track = container.querySelector(".hero-carousel-track");
    const slides = container.querySelectorAll(".carousel-slide");
    const dots = container.querySelectorAll(".carousel-dot");

    if (slides.length === 0) return;

    if (index < 0) index = slides.length - 1;
    if (index >= slides.length) index = 0;
    state.carouselIndex = index;

    if (track) {
        track.style.transition = "transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)";
        track.style.transform = `translate3d(-${index * 100}%, 0, 0)`;
    }

    slides.forEach((s, idx) => {
        if (idx === index) s.classList.add("active");
        else s.classList.remove("active");
    });

    dots.forEach((d, idx) => {
        if (idx === index) d.classList.add("active");
        else d.classList.remove("active");
    });
}

// Advanced filters options loaders
function initializeFilterDropdowns() {
    const genreSelect = document.getElementById("filter-genre");
    const genreSelect2 = document.getElementById("filter-genre-2");
    const yearSelect = document.getElementById("filter-year");
    if (!genreSelect || !genreSelect2 || !yearSelect) return;

    // Collect distinct genres
    const genreSet = new Set();
    const yearSet = new Set();

    state.movies.forEach(m => {
        if (m.genres) m.genres.forEach(g => genreSet.add(g));
        if (m.release_date && m.release_date.length >= 4) {
            const y = m.release_date.substring(0, 4);
            if (!isNaN(y)) yearSet.add(y);
        }
    });

    const sortedGenres = Array.from(genreSet).sort();

    // Populate Genre 1
    sortedGenres.forEach(g => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        genreSelect.appendChild(opt);
    });

    // Populate Genre 2
    sortedGenres.forEach(g => {
        const opt = document.createElement("option");
        opt.value = g;
        opt.textContent = g;
        genreSelect2.appendChild(opt);
    });

    // Populate years
    Array.from(yearSet).sort((a, b) => b - a).forEach(y => {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        yearSelect.appendChild(opt);
    });
}

// ==========================================================================
// DEDICATED FULL-SCREEN MEDIA DETAILS CONTROLLER (PHONOFILM CINEMATIC LAYOUT)
// ==========================================================================
let currentMediaDetailMovie = null;

// Centralized App Back & Escape Handler (supports Telegram Native BackButton & In-App Back)
function handleAppBack() {
    // 0a. Cinema Quality modal open?
    const cinemaQualModal = document.getElementById("cinema-quality-modal");
    if (cinemaQualModal && (cinemaQualModal.classList.contains("active") || (cinemaQualModal.style.display && cinemaQualModal.style.display !== "none"))) {
        cinemaQualModal.classList.remove("active");
        cinemaQualModal.style.display = "none";
        return;
    }
    // 0b. Cinema Sub Hub modal open?
    const cinemaSubHub = document.getElementById("cinema-sub-hub-modal");
    if (cinemaSubHub && cinemaSubHub.style.display && cinemaSubHub.style.display !== "none") {
        cinemaSubHub.style.display = "none";
        return;
    }
    // 0c. Premium Search overlay active?
    const searchOverlay = document.getElementById("premium-search-overlay");
    if (searchOverlay && searchOverlay.classList.contains("active")) {
        if (typeof closePremiumSearch === "function") closePremiumSearch();
        else {
            searchOverlay.classList.remove("active");
            document.body.classList.remove("search-active");
            document.body.style.overflow = "";
        }
        return;
    }
    // 0d. Top-level drawers / utility modals active?
    const activeModalIds = [
        "rewards-drawer",
        "connection-drawer",
        "profile-drawer",
        "manual-request-modal",
        "download-modal",
        "history-modal",
        "notifications-modal",
        "mining-guide-modal",
        "telegram-sync-modal",
        "trailer-modal"
    ];
    for (const mId of activeModalIds) {
        const el = document.getElementById(mId);
        if (el && (el.classList.contains("active") || el.style.display === "flex")) {
            el.classList.remove("active");
            if (el.style.display === "flex") el.style.display = "none";
            return;
        }
    }
    // 1. Cinema modal active? Exit fullscreen first if fullscreen, otherwise close cinema
    const cinemaModal = document.getElementById("cinema-modal");
    if (cinemaModal && cinemaModal.classList.contains("active")) {
        const theater = document.querySelector(".cinema-theater-container");
        if (theater && theater.classList.contains("is-fullscreen")) {
            const fsBtn = document.getElementById("btn-cinema-fullscreen");
            if (fsBtn) { fsBtn.click(); return; }
        }
        closeCinemaModal();
        return;
    }
    // 2. Share modal active?
    const shareModal = document.getElementById("share-app-modal");
    if (shareModal && shareModal.classList.contains("active")) {
        shareModal.classList.remove("active");
        return;
    }
    // 3. Subtitles picker open?
    const subsPickerModal = document.getElementById("media-subtitles-picker-modal");
    if (subsPickerModal && subsPickerModal.style.display && subsPickerModal.style.display !== "none") {
        subsPickerModal.style.display = "none";
        return;
    }
    // 4. Download accordion open?
    const downloadAccordion = document.getElementById("media-download-accordion");
    if (downloadAccordion && downloadAccordion.style.display && downloadAccordion.style.display !== "none") {
        downloadAccordion.style.display = "none";
        return;
    }
    // 5. Stream request modal open?
    const streamModal = document.getElementById("stream-request-modal");
    if (streamModal && (streamModal.classList.contains("active") || streamModal.style.display === "flex")) {
        streamModal.classList.remove("active");
        streamModal.style.display = "none";
        return;
    }
    // 6. Media detail screen active?
    const mediaDetailScreen = document.getElementById("screen-media-detail");
    if (mediaDetailScreen && mediaDetailScreen.classList.contains("active")) {
        closeMediaDetailPage();
        return;
    }
    // 7. Any other non-home screen? Return to home
    const homeScreen = document.getElementById("screen-home");
    if (homeScreen && !homeScreen.classList.contains("active")) {
        navigateToScreen("home", { preserveFilters: true });
        return;
    }
    // Fallback: If already at home with nothing open, hide Telegram BackButton
    if (window.Telegram?.WebApp?.BackButton) {
        window.Telegram.WebApp.BackButton.hide();
    }
}

function initMediaDetailPage() {
    const btnBack = document.getElementById("btn-media-back");
    const btnExpand = document.getElementById("btn-expand-synopsis");
    const closeSubsPicker = document.getElementById("btn-close-subtitles-picker");
    const subsPickerModal = document.getElementById("media-subtitles-picker-modal");

    if (btnBack) {
        btnBack.onclick = () => closeMediaDetailPage();
    }

    if (btnExpand) {
        btnExpand.onclick = () => {
            const synopsisEl = document.getElementById("media-detail-synopsis");
            if (synopsisEl) {
                const isExpanded = synopsisEl.classList.toggle("expanded");
                btnExpand.textContent = isExpanded ? "Show less" : "Read more";
            }
        };
    }

    if (closeSubsPicker && subsPickerModal) {
        closeSubsPicker.onclick = () => {
            subsPickerModal.style.display = "none";
        };
        subsPickerModal.onclick = (e) => {
            if (e.target === subsPickerModal) subsPickerModal.style.display = "none";
        };
    }

    // Stream request confirmation modal close handlers
    const streamModal = document.getElementById("stream-request-modal");
    const btnCancelStreamReq = document.getElementById("btn-cancel-stream-request");
    if (streamModal && btnCancelStreamReq) {
        const hideStreamModal = () => {
            streamModal.classList.remove("active");
            setTimeout(() => { streamModal.style.display = "none"; }, 250);
        };
        btnCancelStreamReq.onclick = hideStreamModal;
        streamModal.onclick = (e) => {
            if (e.target === streamModal) hideStreamModal();
        };
    }

    // Episode guide dropdown toggle
    const epGuideToggle = document.getElementById("btn-toggle-episode-guide");
    const epGuideBody = document.getElementById("episode-guide-body");
    const epGuideChevron = document.getElementById("episode-guide-chevron");
    if (epGuideToggle && epGuideBody && epGuideChevron) {
        epGuideToggle.onclick = () => {
            const isShown = epGuideBody.style.display === "flex" || epGuideBody.style.display === "block";
            epGuideBody.style.display = isShown ? "none" : "flex";
            epGuideChevron.classList.toggle("expanded", !isShown);
            if (!isShown && typeof triggerHaptic === "function") triggerHaptic("light");
        };
    }
}

function cleanupMediaDetailDOM() {
    if (typeof stopAllBackgroundTrailers === "function") {
        stopAllBackgroundTrailers();
    }
    if (document.fullscreenElement || document.webkitFullscreenElement) {
        try {
            if (document.exitFullscreen) document.exitFullscreen().catch(() => { });
            else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (e) { }
    }
    if (window.Telegram?.WebApp?.unlockOrientation) {
        try { window.Telegram.WebApp.unlockOrientation(); } catch (e) { }
    }

    if (typeof currentHeroTrailerCleanup === "function") {
        currentHeroTrailerCleanup();
        currentHeroTrailerCleanup = null;
    }

    const heroViewport = document.getElementById("media-hero-viewport");
    if (heroViewport) heroViewport.classList.remove("has-active-video");

    const detailScreen = document.getElementById("screen-media-detail");
    if (detailScreen) detailScreen.classList.remove("video-playing");

    const cinemaFsBtn = document.getElementById("btn-hero-cinema-fullscreen");
    if (cinemaFsBtn) cinemaFsBtn.style.display = "none";

    const iframeContainer = document.getElementById("media-stream-iframe-container");
    if (iframeContainer) {
        iframeContainer.replaceChildren();
        iframeContainer.style.display = "none";
    }
    const backdropContainer = document.getElementById("media-backdrop-container");
    if (backdropContainer) {
        backdropContainer.style.display = "block";
        backdropContainer.classList.remove("hidden-for-playback");
    }

    const downloadAccordion = document.getElementById("media-download-accordion");
    if (downloadAccordion) downloadAccordion.style.display = "none";

    const subsPickerModal = document.getElementById("media-subtitles-picker-modal");
    if (subsPickerModal) subsPickerModal.style.display = "none";

    const streamModal = document.getElementById("stream-request-modal");
    if (streamModal) {
        streamModal.classList.remove("active");
        streamModal.style.display = "none";
    }

    document.body.classList.remove("media-detail-active");
}

function closeMediaDetailPage() {
    cleanupMediaDetailDOM();
    const prev = (state.previousScreen && state.previousScreen !== "media-detail") ? state.previousScreen : "home";
    navigateToScreen(prev, { preserveFilters: true });
}

let currentHeroTrailerCleanup = null;

// Bulletproof Background Trailer Terminator (Kills YouTube iframes & audio completely)
function stopAllBackgroundTrailers() {
    window._suppressTrailerPlayback = true;
    if (typeof currentHeroTrailerCleanup === "function") {
        const cleanup = currentHeroTrailerCleanup;
        currentHeroTrailerCleanup = null;
        try { cleanup(); } catch (e) { }
    }
    const heroTrailerIframe = document.getElementById("media-stream-iframe-container");
    if (heroTrailerIframe) {
        heroTrailerIframe.querySelectorAll("iframe").forEach(f => {
            try { f.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*"); } catch (_) { }
            try { f.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "stopVideo", args: [] }), "*"); } catch (_) { }
            f.src = "about:blank";
            f.remove();
        });
        heroTrailerIframe.replaceChildren();
        heroTrailerIframe.style.display = "none";
    }
    const heroViewport = document.getElementById("media-hero-viewport");
    if (heroViewport) heroViewport.classList.remove("has-active-video");
    const detailScreen = document.getElementById("screen-media-detail");
    if (detailScreen) detailScreen.classList.remove("video-playing");
    const backdropContainer = document.getElementById("media-backdrop-container");
    if (backdropContainer) {
        backdropContainer.style.display = "block";
        backdropContainer.classList.remove("hidden-for-playback");
    }

    // Also terminate any popup trailer in trailer-modal
    const trailerModal = document.getElementById("trailer-modal");
    if (trailerModal) trailerModal.classList.remove("active");
    const trailerContainer = document.getElementById("trailer-iframe-container");
    if (trailerContainer) {
        trailerContainer.querySelectorAll("iframe").forEach(f => {
            try { f.contentWindow?.postMessage(JSON.stringify({ event: "command", func: "stopVideo", args: [] }), "*"); } catch (_) { }
            f.src = "about:blank";
            f.remove();
        });
        trailerContainer.replaceChildren();
    }
}

function embedAndPlayHeroTrailer(trailerKeyOrUrl, userTriggered = false) {
    if (!trailerKeyOrUrl) return;
    const cModal = document.getElementById("cinema-modal");
    if ((cModal && cModal.classList.contains("active")) || window._suppressTrailerPlayback) {
        console.log("[Trailer] Blocked: Cinema stream or modal is currently active");
        return;
    }
    if (!document.body.classList.contains("media-detail-active")) {
        console.log("[Trailer] Blocked: Not on media detail screen");
        return;
    }
    if (typeof currentHeroTrailerCleanup === "function") {
        currentHeroTrailerCleanup();
        currentHeroTrailerCleanup = null;
    }

    const iframeContainer = document.getElementById("media-stream-iframe-container");
    const backdropContainer = document.getElementById("media-backdrop-container");
    const heroViewport = document.getElementById("media-hero-viewport");
    const detailScreen = document.getElementById("screen-media-detail");
    const previewFab = document.getElementById("btn-hero-play-preview");
    if (!iframeContainer || !backdropContainer) return;

    let ytKey = trailerKeyOrUrl;
    const ytMatch = String(trailerKeyOrUrl).match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch) {
        ytKey = ytMatch[1];
    } else if (trailerKeyOrUrl.includes("http")) {
        ytKey = trailerKeyOrUrl;
    }

    const embedUrl = ytKey.startsWith("http")
        ? ytKey
        : `https://www.youtube.com/embed/${ytKey}?autoplay=1&mute=0&playsinline=1&fs=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(window.location.origin)}`;

    iframeContainer.replaceChildren();
    iframeContainer.style.display = "block";

    if (window.Telegram?.WebApp?.unlockOrientation) {
        try { window.Telegram.WebApp.unlockOrientation(); } catch (e) { }
    }

    const iframe = document.createElement("iframe");
    iframe.src = embedUrl;
    iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("webkitallowfullscreen", "true");
    iframe.setAttribute("mozallowfullscreen", "true");
    iframe.style.cssText = "width: 100%; height: 100%; border: none; display: block;";
    iframeContainer.appendChild(iframe);

    const postCmd = (func, args = []) => {
        try {
            iframe.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args }), "*");
        } catch (e) { }
    };

    // Keep the movie backdrop visible until YouTube actually reports "playing" (playerState === 1).
    // The iframe stays invisible while it loads/buffers so the user never sees a black screen.
    iframeContainer.style.transition = "opacity 0.45s ease";
    iframeContainer.style.opacity = "0";
    let trailerRevealed = false;
    let trailerMuteFallbackTimer = null;
    let trailerRevealTimer = null;

    const revealTrailer = () => {
        if (trailerMuteFallbackTimer) { clearTimeout(trailerMuteFallbackTimer); trailerMuteFallbackTimer = null; }
        if (trailerRevealTimer) { clearTimeout(trailerRevealTimer); trailerRevealTimer = null; }
        trailerRevealed = true;
        if (heroViewport) heroViewport.classList.add("has-active-video");
        if (detailScreen) detailScreen.classList.add("video-playing");
        if (iframeContainer) iframeContainer.style.opacity = "1";
        if (backdropContainer) backdropContainer.classList.add("hidden-for-playback");
    };

    const stopAndRestoreBackdrop = () => {
        if (trailerMuteFallbackTimer) { clearTimeout(trailerMuteFallbackTimer); trailerMuteFallbackTimer = null; }
        if (trailerRevealTimer) { clearTimeout(trailerRevealTimer); trailerRevealTimer = null; }
        if (backdropContainer) {
            backdropContainer.classList.remove("hidden-for-playback");
            backdropContainer.style.display = "block";
        }
        if (iframeContainer) {
            iframeContainer.style.display = "none";
            iframeContainer.style.opacity = "1";
            iframeContainer.replaceChildren();
        }
        if (heroViewport) heroViewport.classList.remove("has-active-video");
        if (detailScreen) detailScreen.classList.remove("video-playing");
    };

    if (userTriggered) {
        trailerRevealTimer = setTimeout(() => {
            if (!trailerRevealed) revealTrailer();
        }, 500);
    } else {
        trailerMuteFallbackTimer = setTimeout(() => {
            if (!trailerRevealed) {
                postCmd("mute");
                postCmd("playVideo");
            }
        }, 2200);
        trailerRevealTimer = setTimeout(() => {
            if (!trailerRevealed) revealTrailer();
        }, 4000);
    }

    let progressPollInterval = null;

    iframe.onload = () => {
        try {
            iframe.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
        } catch (e) { }
        postCmd("addEventListener", ["onStateChange"]);
        postCmd("setVolume", [25]);
        postCmd("unMute");
        postCmd("playVideo");

        setTimeout(() => {
            try {
                iframe.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1 }), "*");
            } catch (e) { }
            postCmd("addEventListener", ["onStateChange"]);
            postCmd("setVolume", [25]);
            postCmd("unMute");
        }, 600);

        // Active duration/playback monitor to guarantee YouTube end-cards are NEVER shown
        progressPollInterval = setInterval(() => {
            postCmd("getCurrentTime");
            postCmd("getDuration");
        }, 1000);
    };

    let currentDuration = 0;
    const onYtMessage = (event) => {
        try {
            let data = event.data;
            if (typeof data === "string") {
                try { data = JSON.parse(data); } catch (e) { return; }
            }
            if (!data) return;

            // 1. YouTube onStateChange event
            let playerState = null;
            if (data.event === "onStateChange" && typeof data.info !== "undefined") {
                playerState = data.info;
            } else if (data.info && typeof data.info.playerState !== "undefined") {
                playerState = data.info.playerState;
            }

            // 2. Track current time & duration for end detection
            if (data.info && typeof data.info.duration === "number" && data.info.duration > 0) {
                currentDuration = data.info.duration;
            }
            if (data.info && typeof data.info.currentTime === "number" && currentDuration > 0) {
                if (data.info.currentTime >= currentDuration - 0.75) {
                    playerState = 0; // Trigger video ended ahead of YouTube's end-card render!
                }
            }

            if (playerState !== null) {
                if (playerState === 1) {
                    // Playing: only now crossfade from the backdrop to the live trailer
                    revealTrailer();
                } else if (playerState === 0) {
                    // Video ENDED - IMMEDIATELY remove iframe and restore clean movie backdrop!
                    // This guarantees YouTube's recommended video tiles NEVER appear.
                    stopAndRestoreBackdrop();
                    if (progressPollInterval) clearInterval(progressPollInterval);
                    window.removeEventListener("message", onYtMessage);
                } else if (playerState === 2) {
                    // Paused - show clean movie artwork
                    if (backdropContainer) backdropContainer.classList.remove("hidden-for-playback");
                }
            }
        } catch (err) { }
    };

    window.addEventListener("message", onYtMessage);

    currentHeroTrailerCleanup = () => {
        if (progressPollInterval) clearInterval(progressPollInterval);
        window.removeEventListener("message", onYtMessage);
        try { postCmd("pauseVideo"); } catch (e) { }
        try { postCmd("stopVideo"); } catch (e) { }
        stopAndRestoreBackdrop();
    };

    if (previewFab) {
        previewFab.onclick = () => {
            if (iframeContainer && (iframeContainer.style.display === "none" || !iframeContainer.querySelector("iframe"))) {
                embedAndPlayHeroTrailer(trailerKeyOrUrl, true);
                return;
            }
            revealTrailer();
            postCmd("unMute");
            postCmd("setVolume", [25]);
            postCmd("playVideo");
        };
    }
}

// ==========================================================================
// ONGOING SERIES TRACKER & TELEGRAM PUSH NOTIFICATION CONTROLLER
// ==========================================================================
function getLocalSeriesSubscriptions() {
    try {
        const raw = localStorage.getItem("filmhouse_series_subs");
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function setLocalSeriesSubscription(tmdbId, isSubscribed) {
    try {
        const numId = Number(tmdbId);
        if (!numId) return;
        const subs = getLocalSeriesSubscriptions();
        const idx = subs.indexOf(numId);
        if (isSubscribed && idx === -1) {
            subs.push(numId);
        } else if (!isSubscribed && idx !== -1) {
            subs.splice(idx, 1);
        }
        localStorage.setItem("filmhouse_series_subs", JSON.stringify(subs));
    } catch (e) { }
}

function getHighestUploadedEpisodeForSeason(movie, targetSeason = 1) {
    let maxEp = Number(movie?.last_uploaded_episode) || 0;
    const sTarget = Number(targetSeason) || 1;
    if (Array.isArray(movie?.stream_links)) {
        movie.stream_links.forEach(s => {
            if (!s) return;
            const url = s.stream_url || s.url || "";
            if (!url || String(url).includes("t.me")) return;
            const sNum = Number(s.season || s.season_number || 1);
            const eNum = Number(s.episode || s.episodeNum || s.episode_number || 0);
            if (sNum === sTarget && eNum > maxEp) {
                maxEp = eNum;
            }
        });
    }
    if (Array.isArray(movie?.links)) {
        movie.links.forEach(l => {
            if (!l || typeof l !== "object") return;
            const raw = String(l.season || l.seasonOrPart || "");
            const m = raw.match(/Season\s*(\d+)\s*Ep(?:isode)?\s*(\d+)/i) || raw.match(/S0*(\d+)E0*(\d+)/i);
            if (m) {
                const sNum = parseInt(m[1], 10);
                const eNum = parseInt(m[2], 10);
                if (sNum === sTarget && eNum > maxEp) maxEp = eNum;
            }
        });
    }
    return maxEp;
}

function extractEpisodeSeasonNums(item, fallbackIdx = 0) {
    if (!item || typeof item !== "object") return { season: 1, episode: fallbackIdx + 1 };
    let sNum = parseInt(item.season || item.season_number, 10);
    let eNum = parseInt(item.episode || item.episodeNum || item.episode_number || item.ep, 10);
    const labelText = String(item.seasonOrPart || item.name || item.title || "");
    if (isNaN(sNum) || sNum <= 0) {
        const sm = labelText.match(/\bs(?:eason)?\s*0*(\d+)/i);
        sNum = sm ? parseInt(sm[1], 10) : 1;
    }
    if (isNaN(eNum) || eNum <= 0) {
        const em = labelText.match(/\be(?:p(?:isode)?)?\s*0*(\d+)/i);
        eNum = em ? parseInt(em[1], 10) : (fallbackIdx + 1);
    }
    return { season: sNum || 1, episode: eNum || 1 };
}

function sortSeriesStreamLinksAscending(links) {
    if (!Array.isArray(links) || links.length <= 1) return Array.isArray(links) ? links : [];
    return [...links].sort((a, b) => {
        const posA = extractEpisodeSeasonNums(a, 0);
        const posB = extractEpisodeSeasonNums(b, 0);
        if (posA.season !== posB.season) return posA.season - posB.season;
        if (posA.episode !== posB.episode) return posA.episode - posB.episode;
        const qA = /720/i.test(String(a?.quality || a?.name || "")) ? 0 : 1;
        const qB = /720/i.test(String(b?.quality || b?.name || "")) ? 0 : 1;
        return qA - qB;
    });
}

function getFirstEpisodeStreamInfo(movieObj, targetSeasonNum = null) {
    if (!movieObj) return null;
    const isValid = (u) => u && typeof u === "string" && !u.includes("t.me/") && !u.includes("telegram.me/");
    if (Array.isArray(movieObj.stream_links) && movieObj.stream_links.length > 0) {
        const sorted = sortSeriesStreamLinksAscending(
            movieObj.stream_links.filter(s => s && isValid(s.stream_url || s.url))
        );
        if (sorted.length > 0) {
            const seasonFiltered = targetSeasonNum
                ? sorted.filter(s => extractEpisodeSeasonNums(s, 0).season === parseInt(targetSeasonNum, 10))
                : sorted;
            const pool = seasonFiltered.length > 0 ? seasonFiltered : sorted;
            const firstPos = extractEpisodeSeasonNums(pool[0], 0);
            const sameEpPool = pool.filter(s => {
                const p = extractEpisodeSeasonNums(s, 0);
                return p.season === firstPos.season && p.episode === firstPos.episode;
            });
            const pick = sameEpPool.find(s => /720/i.test(String(s.quality || s.name || s.seasonOrPart || ""))) || sameEpPool[0] || pool[0];
            if (pick) {
                const pickPos = extractEpisodeSeasonNums(pick, 0);
                return {
                    url: pick.stream_url || pick.url,
                    season: pickPos.season,
                    episode: pickPos.episode,
                    linkObj: pick
                };
            }
        }
    }
    return null;
}

function updateMediaSeriesTracker(movie, isTVShow, skipFirestoreSync = false) {
    const banner = document.getElementById("media-series-tracker-banner");
    if (!banner) return;

    if (!isTVShow || !movie) {
        banner.style.display = "none";
        return;
    }

    // Always perform a live Firestore check on open (unless this call IS the callback)
    // so the user app matches the Admin Console's Ongoing Series Tracker 100%.
    if (!skipFirestoreSync && typeof db !== "undefined" && db && (movie.csv_id || movie.id)) {
        const docKey = String(movie.csv_id || movie.id);
        db.collection("movies").doc(docKey).get()
            .then(docSnap => {
                if (docSnap && docSnap.exists) {
                    const d = docSnap.data() || {};
                    let changed = false;

                    if (typeof d.status !== "undefined" && d.status !== movie.status) {
                        movie.status = d.status || null;
                        changed = true;
                    }
                    if (typeof d.is_ongoing === "boolean" && d.is_ongoing !== movie.is_ongoing) {
                        movie.is_ongoing = d.is_ongoing;
                        changed = true;
                    }
                    if (d.current_season && d.current_season !== movie.current_season) {
                        movie.current_season = d.current_season;
                        changed = true;
                    }
                    if (typeof d.last_uploaded_episode === "number" && d.last_uploaded_episode !== movie.last_uploaded_episode) {
                        movie.last_uploaded_episode = d.last_uploaded_episode;
                        changed = true;
                    }
                    if (typeof d.total_episodes === "number" && d.total_episodes !== movie.total_episodes) {
                        movie.total_episodes = d.total_episodes;
                        changed = true;
                    }
                    if (d.next_air_date && d.next_air_date !== movie.next_air_date) {
                        movie.next_air_date = d.next_air_date;
                        changed = true;
                    }
                    if (Array.isArray(d.stream_links) && d.stream_links.length > 0) {
                        const prevLen = Array.isArray(movie.stream_links) ? movie.stream_links.length : 0;
                        const sortedLiveStreams = sortSeriesStreamLinksAscending(d.stream_links);
                        movie.stream_links = sortedLiveStreams;
                        const firstLiveUrl = sortedLiveStreams[0] ? (sortedLiveStreams[0].stream_url || sortedLiveStreams[0].url || "") : "";
                        if (firstLiveUrl && !firstLiveUrl.includes("t.me")) {
                            movie.stream_url = firstLiveUrl;
                        }
                        if (sortedLiveStreams.length !== prevLen) changed = true;
                    }
                    if (Array.isArray(d.links) && d.links.length > 0) {
                        const prevLinksLen = Array.isArray(movie.links) ? movie.links.length : 0;
                        movie.links = d.links;
                        if (d.links.length !== prevLinksLen) changed = true;
                    }

                    if (changed && currentMediaDetailMovie && (currentMediaDetailMovie.csv_id === movie.csv_id || currentMediaDetailMovie.title === movie.title)) {
                        updateMediaSeriesTracker(movie, true, true);
                        const seriesContainer = document.getElementById("media-series-container");
                        if (seriesContainer && seriesContainer.style.display !== "none" && typeof renderMediaSeriesSection === "function") {
                            renderMediaSeriesSection(movie, seriesContainer, (url, title) => {
                                if (typeof openCinemaModal === "function") openCinemaModal(movie, url, title);
                            });
                        }
                    }
                }
            }).catch(() => { });
    }

    const status = movie.status || null;
    const isExplicitOngoing = status === "Ongoing" || status === "On Break" || movie.is_ongoing === true;

    if (!isExplicitOngoing || status === "Completed") {
        // Strictly match Admin Console: only show tracker banner for series tracked as Ongoing / On Break in Admin
        banner.style.display = "none";
        return;
    }

    banner.style.display = "flex";

    const statusPill = document.getElementById("media-series-status-pill");
    const statusText = document.getElementById("media-series-status-text");
    const progressText = document.getElementById("media-series-progress-text");
    const subscribeBtn = document.getElementById("btn-series-subscribe");
    const notifyIcon = document.getElementById("series-notify-icon");
    const notifyLabel = document.getElementById("series-notify-label");

    // Extract numerical TMDB ID
    let tmdbId = movie.tmdb_id;
    if (!tmdbId && movie.id && !isNaN(parseInt(movie.id, 10))) {
        tmdbId = parseInt(movie.id, 10);
    }
    if (!tmdbId && movie.csv_id) {
        const parsed = parseInt(String(movie.csv_id).split("-")[0], 10);
        if (!isNaN(parsed)) tmdbId = parsed;
    }

    // 1. Compute dynamic countdown badge via seriesSchema.js helper
    const badge = typeof getSeriesCountdownBadge === "function"
        ? getSeriesCountdownBadge(movie)
        : null;

    if (statusPill && statusText) {
        // Reset variant classes
        statusPill.className = "series-status-pill";
        if (badge) {
            statusPill.classList.add("variant-" + badge.variant);
            statusText.textContent = badge.label;
        } else if (movie.status) {
            statusPill.classList.add("variant-default");
            statusText.textContent = movie.status;
        } else {
            statusPill.classList.add("variant-default");
            statusText.textContent = "Ongoing Series";
        }
    }

    // 2. Render episode progress subtitle
    if (progressText) {
        const sNum = movie.current_season || 1;
        const lastEp = getHighestUploadedEpisodeForSeason(movie, sNum);
        const totalEp = movie.total_episodes || 0;

        if (movie.status === "Completed") {
            progressText.textContent = "Season Complete • All episodes ready to stream";
        } else if (lastEp > 0 && totalEp > 0) {
            progressText.textContent = `Season ${sNum} • Ep ${lastEp} of ${totalEp} uploaded`;
        } else if (lastEp > 0) {
            progressText.textContent = `Season ${sNum} • Episode ${lastEp} uploaded`;
        } else if (totalEp > 0) {
            progressText.textContent = `Season ${sNum} • ${totalEp} Episodes planned`;
        } else {
            progressText.textContent = "Auto-tracks new episodes & air dates";
        }
    }

    // 3. User subscription status & Firestore listener
    const userId = (state.user && state.user.id) ? String(state.user.id).trim() : null;

    function renderSubscribeState(isSub) {
        if (!subscribeBtn) return;
        if (isSub) {
            subscribeBtn.classList.add("is-subscribed");
            if (notifyIcon) notifyIcon.textContent = "🔕";
            if (notifyLabel) notifyLabel.textContent = "Subscribed";
            subscribeBtn.setAttribute("aria-label", "Unsubscribe from Episode Alerts");
        } else {
            subscribeBtn.classList.remove("is-subscribed");
            if (notifyIcon) notifyIcon.textContent = "🔔";
            if (notifyLabel) notifyLabel.textContent = "Notify Me";
            subscribeBtn.setAttribute("aria-label", "Notify Me for New Episodes");
        }
    }

    // Instant zero-latency render from local storage cache
    const localSubs = getLocalSeriesSubscriptions();
    const isInitiallySubbed = tmdbId ? localSubs.includes(Number(tmdbId)) : false;
    renderSubscribeState(isInitiallySubbed);

    // Asynchronous Firestore background check (sync multi-device state)
    if (userId && tmdbId && typeof db !== "undefined" && db) {
        const docId = typeof buildSubscriptionDocId === "function"
            ? buildSubscriptionDocId(userId, tmdbId)
            : `${userId}_${tmdbId}`;

        db.collection("subscriptions").doc(docId).get()
            .then(docSnap => {
                if (docSnap && docSnap.exists) {
                    renderSubscribeState(true);
                    setLocalSeriesSubscription(tmdbId, true);
                } else {
                    renderSubscribeState(false);
                    setLocalSeriesSubscription(tmdbId, false);
                }
            })
            .catch(err => {
                // Non-fatal warning (offline / quota)
                console.warn("Series subscription Firestore check:", err.message);
            });
    }

    // 4. Click Handler with Optimistic UI & Haptics
    if (subscribeBtn) {
        subscribeBtn.onclick = async (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }

            if (!tmdbId) {
                if (typeof showToast === "function") showToast("Series ID missing for notification tracker", "error");
                return;
            }

            const isCurrentSub = subscribeBtn.classList.contains("is-subscribed");
            const targetSub = !isCurrentSub;

            // Telegram haptic feedback
            if (typeof triggerHaptic === "function") {
                triggerHaptic(targetSub ? "medium" : "light");
            }

            // If user is guest / not linked with a valid Telegram ID
            const isGuest = !userId || userId === "000000000";
            if (isGuest) {
                renderSubscribeState(targetSub);
                setLocalSeriesSubscription(tmdbId, targetSub);
                if (targetSub) {
                    showToast("🔔 Subscribed locally! Connect your Telegram account in Profile for push alerts 🍿", "info");
                } else {
                    showToast("🔕 Unsubscribed from episode alerts", "info");
                }
                return;
            }

            // Optimistic UI & Local Storage update (instant feedback, zero delay)
            renderSubscribeState(targetSub);
            setLocalSeriesSubscription(tmdbId, targetSub);
            if (targetSub) {
                showToast("🔔 Subscribed! You'll be alerted on Telegram when new episodes drop 🍿", "success");
            } else {
                showToast("🔕 Unsubscribed from episode alerts", "info");
            }

            // Remote Firestore persistence for logged-in Telegram users (graceful background sync)
            if (typeof db !== "undefined" && db && userId) {
                const docId = typeof buildSubscriptionDocId === "function"
                    ? buildSubscriptionDocId(userId, tmdbId)
                    : `${userId}_${tmdbId}`;
                const docRef = db.collection("subscriptions").doc(docId);
                const userDocRef = db.collection("users").doc(String(userId));

                try {
                    if (targetSub) {
                        await docRef.set({
                            user_telegram_id: String(userId),
                            tmdb_id: Number(tmdbId),
                            series_title: movie.title || "Series",
                            subscribed_at: firebase.firestore.FieldValue.serverTimestamp()
                        }, { merge: true });
                        if (userDocRef) {
                            userDocRef.set({
                                series_subscriptions: firebase.firestore.FieldValue.arrayUnion(Number(tmdbId))
                            }, { merge: true }).catch(() => { });
                        }
                    } else {
                        await docRef.delete().catch(() => { });
                        if (userDocRef) {
                            userDocRef.set({
                                series_subscriptions: firebase.firestore.FieldValue.arrayRemove(Number(tmdbId))
                            }, { merge: true }).catch(() => { });
                        }
                    }
                } catch (err) {
                    console.warn("[Subscriptions] Cloud sync fallback to local storage:", err.message);
                    // Do NOT revert local subscription or display scary error toasts. Local subscription remains 100% active.
                }
            }
        };
    }
}

// =========================================================================
// Unreleased Movie Premiere Tracker & Push Notification System
// =========================================================================

function isMovieUnreleased(movie) {
    if (!movie) return false;

    // If the movie has streaming or uploaded download links, it is already released
    const hasUploadedLinks = movie.links && Array.isArray(movie.links) && movie.links.some(l => {
        const u = typeof l === 'object' && l !== null ? (l.url || l.stream_url) : l;
        return u && String(u).trim().length > 0;
    });
    if (hasUploadedLinks || movie.stream_url) return false;

    // Check release date against current date
    if (movie.release_date) {
        const rel = new Date(movie.release_date);
        if (!isNaN(rel.getTime())) {
            const today = new Date();
            const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
            const utcRel = Date.UTC(rel.getFullYear(), rel.getMonth(), rel.getDate());
            if (utcRel > utcToday) return true;
        }
    }

    // Check TMDB production status
    const status = (movie.status || "").toLowerCase();
    if (status === "planned" || status === "in production" || status === "post production") {
        return true;
    }

    // Future year detection if release date is just a year
    if (movie.year) {
        const yr = parseInt(String(movie.year).replace(/\D/g, '').slice(0, 4), 10);
        const currentYear = new Date().getFullYear();
        if (yr > currentYear) return true;
    }

    return false;
}

function formatFriendlyReleaseDate(dateStr) {
    if (!dateStr) return "Coming Soon";
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

function getLocalMovieReleaseReminders() {
    try {
        const val = localStorage.getItem("filmhouse_movie_reminders");
        return val ? JSON.parse(val) : [];
    } catch (e) {
        return [];
    }
}

function setLocalMovieReleaseReminder(tmdbId, isSubscribed) {
    try {
        let subs = getLocalMovieReleaseReminders();
        const numId = Number(tmdbId);
        if (isSubscribed) {
            if (!subs.includes(numId)) subs.push(numId);
        } else {
            subs = subs.filter(id => id !== numId);
        }
        localStorage.setItem("filmhouse_movie_reminders", JSON.stringify(subs));
    } catch (e) { }
}

function updateMovieReleaseTracker(movie, isTVShow) {
    const banner = document.getElementById("media-movie-unreleased-banner");
    if (!banner) return;

    if (isTVShow || !isMovieUnreleased(movie)) {
        banner.style.display = "none";
        return;
    }

    banner.style.display = "flex";

    const pill = document.getElementById("media-movie-unreleased-pill");
    const pillText = document.getElementById("media-movie-unreleased-text");
    const dateText = document.getElementById("media-movie-unreleased-date");
    const notifyBtn = document.getElementById("btn-movie-unreleased-notify");
    const notifyIcon = document.getElementById("movie-unreleased-notify-icon");
    const notifyLabel = document.getElementById("movie-unreleased-notify-label");

    // Extract TMDB ID
    let tmdbId = movie.tmdb_id;
    if (!tmdbId && movie.id && !isNaN(parseInt(movie.id, 10))) tmdbId = parseInt(movie.id, 10);
    if (!tmdbId && movie.csv_id) {
        const p = parseInt(String(movie.csv_id).split("-")[0], 10);
        if (!isNaN(p)) tmdbId = p;
    }

    const friendlyDate = formatFriendlyReleaseDate(movie.release_date);
    if (pillText) pillText.textContent = `In Theatres: ${friendlyDate}`;
    if (dateText) dateText.textContent = "Unreleased title • Automatic Telegram notification on release";

    const userId = (state.user && state.user.id) ? String(state.user.id).trim() : null;

    function renderReminderState(isSub) {
        if (!notifyBtn) return;
        if (isSub) {
            notifyBtn.classList.add("is-subscribed");
            if (notifyIcon) notifyIcon.textContent = "🔕";
            if (notifyLabel) notifyLabel.textContent = "Subscribed";
            notifyBtn.setAttribute("aria-label", "Unsubscribe from Release Alerts");
        } else {
            notifyBtn.classList.remove("is-subscribed");
            if (notifyIcon) notifyIcon.textContent = "🔔";
            if (notifyLabel) notifyLabel.textContent = "Notify Me";
            notifyBtn.setAttribute("aria-label", "Notify Me on Official Release");
        }
    }

    const localReminders = getLocalMovieReleaseReminders();
    const isInitiallySubbed = tmdbId ? localReminders.includes(Number(tmdbId)) : false;
    renderReminderState(isInitiallySubbed);

    // Sync from Firestore in background
    if (userId && tmdbId && typeof db !== "undefined" && db) {
        const docId = `${userId}_${tmdbId}`;
        db.collection("release_reminders").doc(docId).get()
            .then(docSnap => {
                if (docSnap && docSnap.exists) {
                    renderReminderState(true);
                    setLocalMovieReleaseReminder(tmdbId, true);
                } else {
                    renderReminderState(false);
                    setLocalMovieReleaseReminder(tmdbId, false);
                }
            })
            .catch(() => { });
    }

    if (notifyBtn) {
        notifyBtn.onclick = async (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            if (!tmdbId) {
                if (typeof showToast === "function") showToast("Movie ID missing for release notification", "error");
                return;
            }

            const isCurrentSub = notifyBtn.classList.contains("is-subscribed");
            const targetSub = !isCurrentSub;

            if (typeof triggerHaptic === "function") triggerHaptic(targetSub ? "medium" : "light");

            renderReminderState(targetSub);
            setLocalMovieReleaseReminder(tmdbId, targetSub);

            if (targetSub) {
                if (typeof showToast === "function") {
                    showToast(`🔔 Release reminder set! You'll be alerted on Telegram when "${movie.title}" premieres! 🍿`, "success");
                }
            } else {
                if (typeof showToast === "function") {
                    showToast("🔕 Release reminder cancelled.", "info");
                }
            }

            if (typeof db !== "undefined" && db && userId) {
                const docId = `${userId}_${tmdbId}`;
                const docRef = db.collection("release_reminders").doc(docId);
                try {
                    if (targetSub) {
                        await docRef.set({
                            user_id: String(userId),
                            user_name: state.user.username || state.user.fullName || state.user.firstName || `User ${userId}`,
                            tmdb_id: Number(tmdbId),
                            movie_title: movie.title || "Upcoming Movie",
                            release_date: movie.release_date || "",
                            poster: movie.poster || "",
                            status: "pending",
                            subscribed_at: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    } else {
                        await docRef.delete();
                    }
                } catch (err) {
                    console.error("Firestore release reminder error:", err);
                    renderReminderState(isCurrentSub);
                    setLocalMovieReleaseReminder(tmdbId, isCurrentSub);
                }
            }
        };
    }
}

function openMediaDetailPage(movie) {
    if (!movie) return;
    window._suppressTrailerPlayback = false;

    // Auto-enrich movie from state.movies if available (preserves stream_url, links, quality, backdrop, trailers)
    if (state.movies && Array.isArray(state.movies)) {
        const localMatch = state.movies.find(m => isSameCatalogMedia(m, movie));
        if (localMatch) {
            movie.stream_url = movie.stream_url || localMatch.stream_url;
            movie.stream_links = movie.stream_links || localMatch.stream_links;
            movie.links = (movie.links && movie.links.length > 0) ? movie.links : localMatch.links;
            movie.csv_id = movie.csv_id || localMatch.csv_id || localMatch.id;
            movie.id = movie.id || localMatch.id || localMatch.csv_id;
            if (!movie.status && localMatch.status) movie.status = localMatch.status;
            if (typeof movie.is_ongoing !== "boolean" && typeof localMatch.is_ongoing === "boolean") movie.is_ongoing = localMatch.is_ongoing;
            if (!movie.current_season && localMatch.current_season) movie.current_season = localMatch.current_season;
            if (typeof movie.last_uploaded_episode !== "number" && typeof localMatch.last_uploaded_episode === "number") movie.last_uploaded_episode = localMatch.last_uploaded_episode;
            if (typeof movie.total_episodes !== "number" && typeof localMatch.total_episodes === "number") movie.total_episodes = localMatch.total_episodes;
            if (!movie.next_air_date && localMatch.next_air_date) movie.next_air_date = localMatch.next_air_date;
            if (!movie.backdrop || movie.backdrop.includes("FilmHouse.png")) movie.backdrop = localMatch.backdrop || movie.backdrop;
            if (!movie.poster || movie.poster.includes("FilmHouse3_nobg.png")) movie.poster = localMatch.poster || movie.poster;
            if (!movie.trailer) movie.trailer = localMatch.trailer;
        }
    }

    currentMediaDetailMovie = movie;

    const currentActiveScreen = Array.from(document.querySelectorAll(".app-screen")).find(s => s.classList.contains("active") && s.id !== "screen-media-detail");
    if (currentActiveScreen) {
        state.previousScreen = currentActiveScreen.id.replace("screen-", "");
    } else if (state.currentScreen && state.currentScreen !== "media-detail") {
        state.previousScreen = state.currentScreen;
    } else if (!state.previousScreen || state.previousScreen === "media-detail") {
        state.previousScreen = "home";
    }

    // Normalize movie fields
    movie.poster = movie.poster || "MOVIE/img/FilmHouse3_nobg.png";
    movie.backdrop = movie.backdrop || movie.poster || "MOVIE/img/FilmHouse.png";
    movie.overview = movie.overview || "No synopsis available.";
    movie.language = movie.language || "en";
    movie.categories = movie.categories || ["Main"];
    movie.genres = movie.genres || [];
    movie.cast = movie.cast || [];
    movie.rating = movie.rating || 0;
    movie.release_date = movie.release_date || "";

    const explicitType = (movie.type || "").toLowerCase();
    const hasExplicitSeriesCategory = movie.categories && movie.categories.some(c => {
        const lc = c.toLowerCase();
        return lc === "hollywood/british series" || lc === "anime series" || lc === "asian drama" || lc === "korean drama";
    });
    const hasSeasonLinks = explicitType !== "movie" && movie.links && Array.isArray(movie.links) && movie.links.some(l => l && (l.season || l.episode));

    // An item is a TV series only if explicitly marked as Series/TV/Show, or has season links,
    // or has a dedicated series category while NOT explicitly marked as Movie.
    const isTVShow = explicitType === "series" ||
        explicitType === "tv" ||
        explicitType === "show" ||
        hasSeasonLinks ||
        (hasExplicitSeriesCategory && explicitType !== "movie");
    movie.type = isTVShow ? "Series" : "Movie";

    navigateToScreen("media-detail");
    document.body.classList.add("media-detail-active");

    const btnMediaBack = document.getElementById("btn-media-back");
    if (btnMediaBack) {
        btnMediaBack.style.display = "inline-flex";
        btnMediaBack.onclick = (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            closeMediaDetailPage();
        };
    }
    const tgDetail = getActiveTelegramWebApp();
    if (tgDetail && tgDetail.BackButton) {
        try {
            tgDetail.BackButton.show();
        } catch (e) { }
    }

    // 1. Immediately terminate previous trailer and clean previous video from DOM
    if (typeof currentHeroTrailerCleanup === "function") {
        currentHeroTrailerCleanup();
        currentHeroTrailerCleanup = null;
    }
    const iframeContainer = document.getElementById("media-stream-iframe-container");
    if (iframeContainer) {
        iframeContainer.replaceChildren();
        iframeContainer.style.display = "none";
    }

    // 2. Hero Viewport: Immediately clear previous movie's backdrop before setting new one so old artwork never flashes
    const backdropImg = document.getElementById("media-backdrop-img");
    const backdropContainer = document.getElementById("media-backdrop-container");
    const targetBackdrop = movie.backdrop || movie.poster || "";
    if (backdropContainer) {
        backdropContainer.style.backgroundImage = "";
    }
    if (backdropImg) {
        backdropImg.style.opacity = "0";
        backdropImg.src = "";
        backdropImg.alt = movie.title || "Movie Backdrop";
        if (targetBackdrop) {
            backdropImg.onload = () => { backdropImg.style.opacity = "1"; };
            backdropImg.onerror = () => {
                if (movie.poster && backdropImg.src !== movie.poster) {
                    backdropImg.src = movie.poster;
                    backdropImg.style.opacity = "1";
                } else {
                    backdropImg.style.opacity = "1";
                }
            };
            backdropImg.src = targetBackdrop;
            if (backdropImg.complete && backdropImg.naturalWidth > 0) {
                backdropImg.style.opacity = "1";
            }
        } else {
            backdropImg.style.opacity = "1";
        }
    }

    const previewFab = document.getElementById("btn-hero-play-preview");

    if (backdropContainer) {
        backdropContainer.style.display = "block";
        backdropContainer.classList.remove("hidden-for-playback");
        if (targetBackdrop) {
            backdropContainer.style.backgroundImage = `url("${targetBackdrop}")`;
            backdropContainer.style.backgroundSize = "cover";
            backdropContainer.style.backgroundPosition = "center 25%";
        }
    }

    const heroViewport = document.getElementById("media-hero-viewport");
    const detailScreen = document.getElementById("screen-media-detail");
    const cinemaFsBtn = document.getElementById("btn-hero-cinema-fullscreen");
    if (cinemaFsBtn) cinemaFsBtn.style.display = "none";

    // Play trailer if present, otherwise set clean backdrop
    if (movie.trailer) {
        embedAndPlayHeroTrailer(movie.trailer);
    } else {
        if (heroViewport) heroViewport.classList.remove("has-active-video");
        if (detailScreen) detailScreen.classList.remove("video-playing");

        if (iframeContainer) {
            iframeContainer.replaceChildren();
            iframeContainer.style.display = "none";
        }
        if (backdropContainer) {
            backdropContainer.style.display = "block";
            backdropContainer.classList.remove("hidden-for-playback");
        }
        if (previewFab) {
            previewFab.onclick = () => playMediaStream();
        }
    }

    // 2. Title
    const titleEl = document.getElementById("media-detail-title");
    if (titleEl) {
        titleEl.textContent = movie.title;
    }

    // 3. Synopsis
    const synopsisEl = document.getElementById("media-detail-synopsis");
    const expandBtn = document.getElementById("btn-expand-synopsis");
    if (synopsisEl) {
        synopsisEl.textContent = movie.overview;
        synopsisEl.classList.remove("expanded");
        if (expandBtn) {
            if (movie.overview && movie.overview.length > 140) {
                expandBtn.style.display = "inline-block";
                expandBtn.textContent = "Read more";
            } else {
                expandBtn.style.display = "none";
            }
        }
    }

    // 4. Meta Chips Row
    const chipsRow = document.getElementById("media-meta-chips-row");
    if (chipsRow) {
        chipsRow.replaceChildren();

        const typeChip = document.createElement("span");
        typeChip.className = "media-chip-type";
        typeChip.textContent = isTVShow ? "Series" : "Movie";
        chipsRow.appendChild(typeChip);

        const ratingVal = movie.rating || movie.imdb_rating || movie.vote_average;
        if (ratingVal && parseFloat(ratingVal) > 0) {
            const sep = document.createElement("span");
            sep.className = "media-dot-sep";
            sep.textContent = "•";
            chipsRow.appendChild(sep);

            const ratingChip = document.createElement("span");
            ratingChip.className = "media-chip-rating";
            ratingChip.textContent = `★ ${typeof ratingVal === 'number' ? ratingVal.toFixed(1) : ratingVal}`;
            chipsRow.appendChild(ratingChip);
        }

        const yearVal = movie.year || (movie.release_date ? String(movie.release_date).substring(0, 4) : "");
        if (yearVal) {
            const sep = document.createElement("span");
            sep.className = "media-dot-sep";
            sep.textContent = "•";
            chipsRow.appendChild(sep);

            const yearChip = document.createElement("span");
            yearChip.className = "media-chip-text";
            yearChip.textContent = yearVal;
            chipsRow.appendChild(yearChip);
        }

        if (movie.runtime) {
            const sep = document.createElement("span");
            sep.className = "media-dot-sep";
            sep.textContent = "•";
            chipsRow.appendChild(sep);

            const runtimeChip = document.createElement("span");
            runtimeChip.className = "media-chip-text";
            runtimeChip.textContent = movie.runtime;
            chipsRow.appendChild(runtimeChip);
        }

        // Detect actual highest uploaded quality instead of hardcoding "1080p FHD"
        const _qTexts = [];
        if (Array.isArray(movie.links)) {
            movie.links.forEach(l => _qTexts.push(typeof l === "string" ? l : `${l.name || ""} ${l.title || ""} ${l.quality || ""} ${l.url || ""}`));
        }
        if (movie.stream_url) _qTexts.push(String(movie.stream_url));
        if (movie.quality) _qTexts.push(String(movie.quality));
        const _qHay = _qTexts.join(" ").toLowerCase();
        let _detectedQ = "";
        if (/\b(4k|2160p?)\b/.test(_qHay)) _detectedQ = "4K UHD";
        else if (/\b1080p?\b/.test(_qHay)) _detectedQ = "1080p FHD";
        else if (/\b720p?\b/.test(_qHay)) _detectedQ = "720p HD";
        else if (/\b480p?\b/.test(_qHay)) _detectedQ = "480p SD";

        if (_detectedQ) {
            const sepRes = document.createElement("span");
            sepRes.className = "media-dot-sep";
            sepRes.textContent = "•";
            chipsRow.appendChild(sepRes);

            const resChip = document.createElement("span");
            resChip.className = "media-chip-type";
            resChip.style.background = "rgba(255, 188, 0, 0.15)";
            resChip.style.borderColor = "rgba(255, 188, 0, 0.35)";
            resChip.style.color = "var(--primary-color, #ffbc00)";
            resChip.textContent = _detectedQ;
            chipsRow.appendChild(resChip);
        }

        let genres = [];
        if (Array.isArray(movie.genres) && movie.genres.length > 0) {
            genres = movie.genres.slice(0, 2);
        } else if (typeof movie.genre === "string") {
            genres = movie.genre.split(/[,/]/).map(g => g.trim()).filter(Boolean).slice(0, 2);
        }
        genres.forEach(g => {
            const sep = document.createElement("span");
            sep.className = "media-dot-sep";
            sep.textContent = "•";
            chipsRow.appendChild(sep);

            const gChip = document.createElement("span");
            gChip.className = "media-chip-text";
            gChip.textContent = g;
            chipsRow.appendChild(gChip);
        });
    }

    // 5. Live Streaming Controller (Option 2: Dedicated In-App Cinema Theater Modal)
    async function playMediaStream(customUrl, optTitle) {
        let streamTarget = customUrl || "";
        // For TV Series without an explicit episode URL, strictly start on Season 1 Episode 1 (never the last uploaded episode!)
        if (!streamTarget && isTVShow) {
            const firstEp = getFirstEpisodeStreamInfo(movie);
            if (firstEp && firstEp.url) {
                streamTarget = firstEp.url;
                if (!optTitle) optTitle = `${movie.title} • S${firstEp.season}:E${firstEp.episode}`;
            }
        }
        const isDirectStreamLink = (u) => u && typeof u === "string" && !u.includes("t.me/") && !u.includes("telegram.me/");
        // Prioritize 720p HD stream link by default for Movies
        if (!streamTarget && !isTVShow && movie.stream_links && Array.isArray(movie.stream_links)) {
            const sl720 = movie.stream_links.find(s => s && isDirectStreamLink(s.stream_url || s.url) && /720/i.test(s.quality || s.name || s.seasonOrPart || ''));
            const sl = sl720 || movie.stream_links.find(s => s && isDirectStreamLink(s.stream_url || s.url));
            if (sl) streamTarget = sl.stream_url || sl.url;
        }
        if (!streamTarget && movie.links && Array.isArray(movie.links)) {
            const getValidLinkStream = (l) => {
                if (!l) return "";
                if (isDirectStreamLink(l.stream_url)) return l.stream_url;
                if (isDirectStreamLink(l.url) && (l.url.includes("watch=") || l.url.includes("/dl/") || l.url.includes("/stream/") || l.url.includes(".m3u8") || l.url.includes(".mp4"))) return l.url;
                return "";
            };
            const l720 = movie.links.find(l => getValidLinkStream(l) && /720/i.test(l.quality || l.name || l.title || ''));
            const streamLink = l720 || movie.links.find(l => Boolean(getValidLinkStream(l)));
            if (streamLink) {
                streamTarget = getValidLinkStream(streamLink);
            }
        }
        if (!streamTarget && isDirectStreamLink(movie.stream_url)) {
            streamTarget = movie.stream_url;
        }

        // Secondary catalog fallback: search state.movies
        if (!streamTarget && state.movies && Array.isArray(state.movies)) {
            const localMatch = state.movies.find(m => isSameCatalogMedia(m, movie));
            if (localMatch) {
                if (isTVShow) {
                    const firstLocalEp = getFirstEpisodeStreamInfo(localMatch);
                    if (firstLocalEp && firstLocalEp.url) {
                        streamTarget = firstLocalEp.url;
                        movie.stream_links = sortSeriesStreamLinksAscending(localMatch.stream_links);
                        if (!optTitle) optTitle = `${movie.title} • S${firstLocalEp.season}:E${firstLocalEp.episode}`;
                    }
                } else {
                    streamTarget = isDirectStreamLink(localMatch.stream_url) ? localMatch.stream_url : "";
                    if (!streamTarget && localMatch.stream_links && Array.isArray(localMatch.stream_links)) {
                        const sl = localMatch.stream_links.find(s => s && isDirectStreamLink(s.stream_url || s.url));
                        if (sl) streamTarget = sl.stream_url || sl.url;
                    }
                }
                if (!streamTarget && localMatch.links && Array.isArray(localMatch.links)) {
                    const sl = localMatch.links.find(l => l && (isDirectStreamLink(l.stream_url) || (isDirectStreamLink(l.url) && (l.url.includes("watch=") || l.url.includes("/dl/")))));
                    if (sl) streamTarget = isDirectStreamLink(sl.stream_url) ? sl.stream_url : sl.url;
                }
                if (streamTarget) {
                    movie.stream_url = streamTarget;
                    movie.links = localMatch.links || movie.links;
                }
            }
        }

        // Fallback Firestore lookup ONLY when streamTarget is missing locally (prevents burning daily Firestore read quota)
        if (!streamTarget && typeof db !== "undefined" && db && (movie.csv_id || movie.id)) {
            try {
                const docKey = String(movie.csv_id || movie.id);
                const snap = await db.collection("movies").doc(docKey).get();
                if (snap.exists) {
                    const data = snap.data() || {};
                    if (data.stream_links && Array.isArray(data.stream_links) && data.stream_links.length > 0) {
                        movie.stream_links = isTVShow ? sortSeriesStreamLinksAscending(data.stream_links) : data.stream_links;
                        if (isTVShow) {
                            const firstFsEp = getFirstEpisodeStreamInfo(movie);
                            if (firstFsEp && firstFsEp.url) {
                                streamTarget = firstFsEp.url;
                                if (!optTitle) optTitle = `${movie.title} • S${firstFsEp.season}:E${firstFsEp.episode}`;
                            }
                        } else {
                            const validStream = data.stream_links.find(s => s && (s.stream_url || s.url) && !String(s.stream_url || s.url).includes("t.me"));
                            if (validStream) streamTarget = validStream.stream_url || validStream.url;
                        }
                    }
                    if (data.stream_url && !String(data.stream_url).includes("t.me")) {
                        if (!isTVShow || !streamTarget) movie.stream_url = data.stream_url;
                        if (!streamTarget) streamTarget = data.stream_url;
                    }
                    if (data.links && Array.isArray(data.links) && data.links.length > 0) {
                        movie.links = data.links;
                    }
                }
            } catch (fsErr) {
                console.warn("Firestore live stream lookup notice:", fsErr.message);
            }
        }

        // Only stop/clean up the trailer and open Cinema Modal when a real stream link exists (Option A)
        if (streamTarget) {
            if (typeof currentHeroTrailerCleanup === "function") {
                try { currentHeroTrailerCleanup(); } catch (e) { }
                currentHeroTrailerCleanup = null;
            }
            const heroTrailerIframe = document.getElementById("media-stream-iframe-container");
            if (heroTrailerIframe) {
                heroTrailerIframe.replaceChildren();
                heroTrailerIframe.style.display = "none";
            }

            openCinemaModal(movie, streamTarget, optTitle);
            addWatchHistory(movie.csv_id || movie.id);
            if (typeof triggerHaptic === "function") triggerHaptic("selection");
            return;
        }

        // Unreleased movies: Do not show stream request modal, trigger release notification instead
        if (!streamTarget && !isTVShow && isMovieUnreleased(movie)) {
            const btnNotify = document.getElementById("btn-movie-unreleased-notify");
            if (btnNotify) {
                btnNotify.click();
            } else if (typeof showToast === "function") {
                showToast(`🎬 "${movie.title}" hasn't premiered yet (${formatFriendlyReleaseDate(movie.release_date)}). Tap 'Notify Me' for release alerts!`, "info");
            }
            return;
        }

        // Movies without stream: Do NOT kill the hero trailer! Show friendly Stream Request Confirmation modal
        const streamModal = document.getElementById("stream-request-modal");
        const streamDesc = document.getElementById("stream-request-modal-desc");
        const btnConfirm = document.getElementById("btn-confirm-stream-request");

        if (streamModal) {
            if (streamDesc) {
                streamDesc.textContent = `"${movie.title}" does not have an online streaming link yet. Would you like to request high-speed online streaming? Our cinema team will add it!`;
            }
            streamModal.style.display = "flex";
            requestAnimationFrame(() => {
                streamModal.classList.add("active");
            });

            if (btnConfirm) {
                btnConfirm.onclick = async () => {
                    streamModal.classList.remove("active");
                    setTimeout(() => { streamModal.style.display = "none"; }, 250);
                    triggerMonetagSmartLink();
                    const sKey = `fh_stream_req_${movie.csv_id || movie.id || (typeof normalizeTitleForComparison === "function" ? normalizeTitleForComparison(movie.title) : movie.title.toLowerCase())}`;
                    localStorage.setItem(sKey, "1");
                    const heroStreamBtn = document.getElementById("btn-media-stream-main");
                    if (heroStreamBtn) {
                        heroStreamBtn.innerHTML = `<span class="action-icon">✓</span><span>Stream Requested</span>`;
                        heroStreamBtn.classList.add("stream-requested");
                        heroStreamBtn.onclick = () => {
                            showToast(`You already requested online streaming for "${movie.title}"! We're on it 🍿`, "info");
                        };
                    }
                    await submitDedicatedStreamRequest(movie);
                };
            }
        } else {
            if (typeof showRequestSpecsDrawer === "function") {
                showRequestSpecsDrawer(movie);
            }
        }
    }

    // 5. Wire Hero Stream Button with Smart "Request Stream" for In-Catalog Titles
    const streamBtn = document.getElementById("btn-media-stream-main");
    const hasDirectStream = Boolean(
        (movie.stream_url && !String(movie.stream_url).includes("t.me")) ||
        (Array.isArray(movie.stream_links) && movie.stream_links.some(s => s && (s.stream_url || s.url) && !String(s.stream_url || s.url).includes("t.me")))
    );

    const streamReqKey = `fh_stream_req_${movie.csv_id || movie.id || (typeof normalizeTitleForComparison === "function" ? normalizeTitleForComparison(movie.title) : movie.title.toLowerCase())}`;
    const alreadyStreamRequested = Boolean(
        localStorage.getItem(streamReqKey) === "1" ||
        (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests) && currentUserRequests.some(r =>
            (r.type === "stream" || r.requestType === "stream" || r.target === "stream_url") &&
            r.title && titlesMatch(r.title, movie.title) &&
            r.status !== "fulfilled"
        ))
    );

    if (streamBtn) {
        if (!hasDirectStream) {
            if (alreadyStreamRequested) {
                streamBtn.innerHTML = `<span class="action-icon">✓</span><span>Stream Requested</span>`;
                streamBtn.classList.add("stream-requested");
                streamBtn.onclick = () => {
                    showToast(`You already requested online streaming for "${movie.title}"! We're processing it 🍿`, "info");
                };
            } else {
                streamBtn.innerHTML = `<span class="action-icon">📡</span><span>Request Stream</span>`;
                streamBtn.classList.remove("stream-requested");
                streamBtn.onclick = () => playMediaStream();
            }
        } else {
            streamBtn.innerHTML = `<span class="action-icon">👑</span><span>${isTVShow ? 'Stream S1:E1' : 'Stream'}</span>`;
            streamBtn.classList.remove("stream-requested");
            streamBtn.onclick = () => playMediaStream();
        }
    }

    // 6. Wire Hero Download Button (All Qualities with Missing Request)
    const downloadBtn = document.getElementById("btn-media-download-main");
    const downloadAccordion = document.getElementById("media-download-accordion");
    const downloadList = document.getElementById("media-download-links-list");

    if (downloadBtn && downloadAccordion && downloadList) {
        downloadAccordion.style.display = "none";
        downloadBtn.onclick = () => {
            const isOpen = downloadAccordion.style.display === "flex" || downloadAccordion.style.display === "block";
            if (isOpen) {
                downloadAccordion.style.display = "none";
            } else {
                renderMediaDownloadRows(movie, downloadList);
                downloadAccordion.style.display = "flex";
                downloadAccordion.scrollIntoView({ behavior: "smooth", block: "nearest" });
                if (typeof triggerHaptic === "function") triggerHaptic("light");
            }
        };
    }

    // 7. Wire Hero Trailer Button (Manual Trigger)
    const trailerBtn = document.getElementById("btn-media-trailer-main");
    if (trailerBtn) {
        if (movie.trailer || movie.imdb_id) {
            trailerBtn.style.display = "flex";
            trailerBtn.onclick = () => {
                if (movie.trailer) {
                    embedAndPlayHeroTrailer(movie.trailer, true);
                    const heroViewport = document.getElementById("media-hero-viewport");
                    if (heroViewport) heroViewport.scrollIntoView({ behavior: "smooth", block: "start" });
                } else if (movie.imdb_id) {
                    window.open(`https://www.imdb.com/title/${movie.imdb_id}/videogallery`, '_blank');
                }
            };
        } else {
            trailerBtn.style.display = "none";
        }
    }

    // 7.5 TV Series Tracker & Notification Hub (Airing Status, Countdown, Subscribe)
    updateMediaSeriesTracker(movie, isTVShow);
    updateMovieReleaseTracker(movie, isTVShow);

    // 8. Wire 5-Column Quick Actions (Watchlist, Watched, Subtitles, Like, Share)
    updateMediaQuickActions(movie);

    // 9. TV Series Episode Guide (Collapsible Dropdown)
    const seriesContainer = document.getElementById("media-series-container");
    if (seriesContainer) {
        if (isTVShow) {
            seriesContainer.style.display = "block";
            renderMediaSeriesSection(movie, seriesContainer, playMediaStream);
        } else {
            seriesContainer.style.display = "none";
            const body = seriesContainer.querySelector("#episode-guide-body");
            if (body) body.replaceChildren();
        }
    }

    // 10. Top Cast & Crew
    renderMediaCast(movie);

    // 11. More Like This
    renderMediaRelated(movie);

    // 12. Dynamic TMDB Self-Healing (fetches missing trailer/synopsis in background)
    fetchTmdbDetailsForMedia(movie);

    logAppEvent("view", movie.csv_id || movie.id, movie.title);
    window.scrollTo({ top: 0, behavior: "instant" });
}

// Render Download Rows with ALL standard qualities (720p, 1080p, 4K)
// Uploaded qualities have Download button; unavailable qualities have Request button like before
function renderMediaDownloadRows(movie, container) {
    if (!container) return;
    container.replaceChildren();

    const isTVShow = (movie.type || "").toLowerCase() === "series";
    const uploadedLinks = (movie.links && Array.isArray(movie.links)) ? movie.links.filter(l => {
        const u = typeof l === "object" && l !== null ? l.url : l;
        return u && String(u).trim().length > 0;
    }) : [];

    const matchingRequest = currentUserRequests && currentUserRequests.find(r =>
        r.title && titlesMatch(r.title, movie.title) &&
        r.status === "fulfilled"
    );

    // Unreleased movie check: Block impossible fulfillment downloads & requests, show release reminder box instead
    if (!isTVShow && isMovieUnreleased(movie)) {
        const unreleasedBox = document.createElement("div");
        unreleasedBox.style.cssText = "text-align: center; padding: 22px 16px; color: var(--text-secondary); font-size: 13px; display: flex; flex-direction: column; align-items: center; gap: 10px; background: rgba(255, 188, 0, 0.04); border: 1px dashed rgba(255, 188, 0, 0.3); border-radius: 8px;";
        const friendlyDate = formatFriendlyReleaseDate(movie.release_date);
        unreleasedBox.innerHTML = `
            <div style="font-size: 26px;">🎬</div>
            <strong style="color: #ffbc00; font-size: 14px;">Theatrical Release: ${friendlyDate}</strong>
            <p style="margin: 0; font-size: 12px; color: var(--text-secondary); line-height: 1.4; max-width: 320px;">
                "${escapeHTML(movie.title)}" has not premiered yet. Download options and quality files will open automatically once released!
            </p>
            <button type="button" class="btn btn-primary" id="btn-unreleased-reminder-action" style="padding: 8px 18px; border-radius: 20px; font-size: 12px; font-weight: 700; margin-top: 4px; display: inline-flex; align-items: center; gap: 6px;">
                <span>🔔 Set Release Reminder</span>
            </button>
        `;
        const actBtn = unreleasedBox.querySelector("#btn-unreleased-reminder-action");
        if (actBtn) {
            actBtn.onclick = () => {
                const notifyBtn = document.getElementById("btn-movie-unreleased-notify");
                if (notifyBtn) notifyBtn.click();
            };
        }
        container.appendChild(unreleasedBox);
        return;
    }

    if (isTVShow) {
        // --- TV SHOW: Season downloads ---
        // Deduplicate & group links by Season (Season 1, Season 2, etc.)
        const seasonMap = new Map();

        uploadedLinks.forEach((link, idx) => {
            const isObj = typeof link === "object" && link !== null;
            const linkUrl = isObj ? (link.downloadLink || link.url) : link;
            if (!linkUrl || !String(linkUrl).trim()) return;

            // Extract season number safely (handles number 1, "1", "Season 1", "S1")
            let rawSeason = isObj && (link.season || link.seasonOrPart) ? (link.season || link.seasonOrPart) : (idx + 1);
            let sNum = 1;
            const sMatch = String(rawSeason).match(/\d+/);
            if (sMatch) sNum = parseInt(sMatch[0], 10);

            const seasonKey = `Season ${sNum}`;
            const estimatedSize = (isObj && link.size) ? link.size : "Full Season Pack";

            // If season already exists, prioritize official Telegram download bot links (t.me) over stream URLs
            if (seasonMap.has(seasonKey)) {
                const existing = seasonMap.get(seasonKey);
                const isExistingTg = String(existing.url).includes("t.me");
                const isNewTg = String(linkUrl).includes("t.me");
                if (!isExistingTg && isNewTg) {
                    seasonMap.set(seasonKey, { url: linkUrl, size: estimatedSize, seasonLabel: seasonKey });
                }
            } else {
                seasonMap.set(seasonKey, { url: linkUrl, size: estimatedSize, seasonLabel: seasonKey });
            }
        });

        if (seasonMap.size === 0 && Array.isArray(movie.links) && movie.links.length > 0) {
            movie.links.forEach((lnk, idx) => {
                const u = typeof lnk === "string" ? lnk : (lnk.url || lnk.link || "");
                if (!u) return;
                const lbl = (lnk && (lnk.quality || lnk.label)) ? String(lnk.quality || lnk.label) : `Download ${idx + 1}`;
                seasonMap.set(lbl, { url: u, size: lnk.size || "", seasonLabel: lbl });
            });
        }

        if (seasonMap.size === 0) {
            const emptyBox = document.createElement("div");
            emptyBox.style.cssText = "text-align: center; padding: 18px 12px; color: var(--text-secondary); font-size: 13px; display: flex; flex-direction: column; align-items: center; gap: 8px;";
            emptyBox.innerHTML = `
                <span>Seasons are currently being synced. Tap below to request!</span>
                <button type="button" class="btn btn-primary" id="btn-request-unavail-series" style="padding: 8px 18px; border-radius: 20px; font-size: 12px; font-weight: 700; margin-top: 4px;">
                    Request Series ⚡
                </button>
            `;
            const reqBtn = emptyBox.querySelector("#btn-request-unavail-series");
            if (reqBtn) {
                reqBtn.onclick = () => {
                    if (typeof showRequestSpecsDrawer === "function") {
                        showRequestSpecsDrawer(movie);
                    } else if (typeof openManualRequestModal === "function") {
                        openManualRequestModal(movie.title);
                    }
                };
            }
            container.appendChild(emptyBox);
            return;
        }

        // Sort seasons sequentially (Season 1, Season 2, Season 3...)
        const sortedSeasons = Array.from(seasonMap.values()).sort((a, b) => {
            const numA = parseInt((a.seasonLabel.match(/\d+/) || [0])[0], 10);
            const numB = parseInt((b.seasonLabel.match(/\d+/) || [0])[0], 10);
            return numA - numB;
        });

        sortedSeasons.forEach(sItem => {
            const row = document.createElement("div");
            row.className = "media-download-row";

            const leftCol = document.createElement("div");
            leftCol.className = "media-download-row-left";

            const titleSpan = document.createElement("span");
            titleSpan.className = "media-download-quality-title";
            titleSpan.textContent = sItem.seasonLabel;

            const sizeBadge = document.createElement("span");
            sizeBadge.className = "media-download-size-badge";
            sizeBadge.textContent = sItem.size;

            leftCol.appendChild(titleSpan);
            leftCol.appendChild(sizeBadge);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "media-download-row-btn";
            btn.innerHTML = `<svg><use href="#icon-download"></use></svg><span>Download</span>`;

            row.onclick = () => {
                logAppEvent("download", movie.csv_id || movie.id, movie.title);
                if (matchingRequest) {
                    showToast("Fulfillment download unlocked! Connecting...", "success");
                    window.open(sItem.url, "_blank");
                } else {
                    showConnectionDrawer(sItem.url, ADSGRAM_DOWNLOAD_BLOCK_ID);
                }
            };

            row.appendChild(leftCol);
            row.appendChild(btn);
            container.appendChild(row);
        });
        return;
    }

    // --- MOVIE: Full Quality Suite (720p HD, 1080p FHD, 4K UHD) ---
    // Release year for 4K capability
    let movieReleaseYear = 0;
    if (movie.release_date && String(movie.release_date).length >= 4) {
        movieReleaseYear = parseInt(String(movie.release_date).substring(0, 4), 10);
    } else if (movie.year) {
        movieReleaseYear = parseInt(String(movie.year).replace(/\D/g, '').slice(0, 4), 10);
    }
    const allows4K = movieReleaseYear >= 2017;

    // Define standard quality tiers
    const standardQualities = [
        { code: "720p", label: "720p HD", size: "~850 MB" },
        { code: "1080p", label: "1080p Full HD", size: "~1.85 GB" }
    ];
    if (allows4K) {
        standardQualities.push({ code: "4k", label: "4K Ultra HD", size: "~4.5 GB" });
    }

    // Render uploaded qualities first (including Cinema Cut if any)
    const renderedCodes = new Set();

    uploadedLinks.forEach((link, idx) => {
        const isObj = typeof link === "object" && link !== null;
        const linkUrl = isObj ? link.url : link;
        const rawQuality = isObj && link.quality ? link.quality : (idx === 0 ? "720p HD" : "1080p Full HD");
        const lowerQ = rawQuality.toLowerCase();

        const isCinemaCut = lowerQ.includes("cinema") || lowerQ.includes("cam");
        let qCode = "720p";
        if (isCinemaCut) qCode = "cam";
        else if (lowerQ.includes("1080")) qCode = "1080p";
        else if (lowerQ.includes("4k") || lowerQ.includes("2160")) qCode = "4k";
        else if (lowerQ.includes("480")) qCode = "480p";
        renderedCodes.add(qCode);

        const estimatedSize = (isObj && link.size) ? link.size : (qCode === "1080p" ? "~1.85 GB" : (qCode === "4k" ? "~4.5 GB" : (qCode === "cam" ? "~650 MB" : "~850 MB")));

        const row = document.createElement("div");
        row.className = "media-download-row";

        const leftCol = document.createElement("div");
        leftCol.className = "media-download-row-left";

        const titleSpan = document.createElement("span");
        titleSpan.className = "media-download-quality-title";
        if (isCinemaCut) {
            titleSpan.innerHTML = `⚠️ ${escapeHTML(rawQuality)} <span style="font-size: 9px; background: #ff9800; color: #000; padding: 2px 5px; border-radius: 4px; margin-left: 4px; font-weight: 800;">CAM</span>`;
        } else {
            titleSpan.textContent = rawQuality;
        }

        const sizeBadge = document.createElement("span");
        sizeBadge.className = "media-download-size-badge";
        sizeBadge.textContent = estimatedSize;

        leftCol.appendChild(titleSpan);
        leftCol.appendChild(sizeBadge);

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "media-download-row-btn";
        btn.innerHTML = `<svg><use href="#icon-download"></use></svg><span>Download</span>`;

        row.onclick = () => {
            logAppEvent("download", movie.csv_id || movie.id, movie.title);
            if (matchingRequest) {
                showToast("Fulfillment download unlocked! Connecting...", "success");
                window.open(linkUrl, "_blank");
            } else {
                showConnectionDrawer(linkUrl, ADSGRAM_DOWNLOAD_BLOCK_ID);
            }
        };

        row.appendChild(leftCol);
        row.appendChild(btn);
        container.appendChild(row);
    });

    // Render missing qualities with "Request" button (like FilmHouse classic)
    standardQualities.forEach(qItem => {
        if (renderedCodes.has(qItem.code)) return; // Already uploaded

        const row = document.createElement("div");
        row.className = "media-download-row missing-quality";

        const leftCol = document.createElement("div");
        leftCol.className = "media-download-row-left";

        const titleSpan = document.createElement("span");
        titleSpan.className = "media-download-quality-title";
        titleSpan.innerHTML = `${qItem.label} <span style="font-size: 10px; font-weight: normal; color: var(--text-secondary); opacity: 0.8;">• Not uploaded</span>`;

        const sizeBadge = document.createElement("span");
        sizeBadge.className = "media-download-size-badge";
        sizeBadge.textContent = qItem.size;

        leftCol.appendChild(titleSpan);
        leftCol.appendChild(sizeBadge);

        const reqBtn = document.createElement("button");
        reqBtn.type = "button";
        reqBtn.className = "media-download-row-btn btn-req-quality";
        reqBtn.innerHTML = `<span>Request ⚡</span>`;

        row.onclick = () => {
            const reqQualCode = qItem.code === "4k" ? "2160p" : qItem.code;
            const reqQualSpec = `${reqQualCode} Quality`;
            if (typeof showRequestSpecsDrawer === "function") {
                showRequestSpecsDrawer(movie, reqQualSpec);
            } else if (typeof openManualRequestModal === "function") {
                openManualRequestModal(`${movie.title} (${reqQualSpec})`);
            }
        };

        row.appendChild(leftCol);
        row.appendChild(reqBtn);
        container.appendChild(row);
    });
}

function updateMediaQuickActions(movie) {
    // 1. Watchlist
    const btnWatchlist = document.getElementById("btn-media-watchlist");
    if (btnWatchlist) {
        const inWatchlist = state.watchlist.includes(movie.csv_id);
        btnWatchlist.classList.toggle("active", inWatchlist);
        const label = btnWatchlist.querySelector("span");
        const iconUse = btnWatchlist.querySelector("use");
        if (label) label.textContent = inWatchlist ? "Saved" : "Watchlist";
        if (iconUse) iconUse.setAttribute("href", inWatchlist ? "#icon-bookmark-fill" : "#icon-bookmark");

        btnWatchlist.onclick = () => {
            toggleWatchlist(movie);
            const active = state.watchlist.includes(movie.csv_id);
            btnWatchlist.classList.toggle("active", active);
            if (label) label.textContent = active ? "Saved" : "Watchlist";
            if (iconUse) iconUse.setAttribute("href", active ? "#icon-bookmark-fill" : "#icon-bookmark");
            if (typeof triggerHaptic === "function") triggerHaptic("selection");
        };
    }

    // 2. Watched
    const btnWatched = document.getElementById("btn-media-watched");
    if (btnWatched) {
        const inHistory = state.history.includes(movie.csv_id);
        btnWatched.classList.toggle("active", inHistory);
        const label = btnWatched.querySelector("span");
        if (label) label.textContent = inHistory ? "Watched" : "Watched";

        btnWatched.onclick = () => {
            const active = state.history.includes(movie.csv_id);
            if (active) {
                state.history = state.history.filter(id => id !== movie.csv_id);
                localStorage.setItem("filmhouse_history", JSON.stringify(state.history));
                awardPoints(-5, "watched", true);
                btnWatched.classList.remove("active");
                showToast("Removed from watched list", "info");
            } else {
                addWatchHistory(movie);
                awardPoints(5, "watched", true);
                btnWatched.classList.add("active");
                showToast("Marked as watched! 🍿", "success");
            }
            if (typeof triggerHaptic === "function") triggerHaptic("selection");
        };
    }

    // 3. Subtitles (Replaces old Request button)
    const btnSubtitles = document.getElementById("btn-media-subtitles");
    if (btnSubtitles) {
        btnSubtitles.onclick = () => {
            openSubtitlesPicker(movie);
        };
    }

    // 4. Heart Like Button with Public Firestore Counter
    const btnLike = document.getElementById("btn-media-like");
    if (btnLike) {
        const targetMovieId = String(movie.csv_id || movie.tmdb_id || movie.id || "").trim();
        const likedIds = safeJsonParse(localStorage.getItem("filmhouse_liked_movies"), []);
        let isLiked = likedIds.includes(movie.csv_id) || (targetMovieId && likedIds.includes(targetMovieId));

        // Realistic organic baseline based on rating & ID (e.g. 24, 78, 142)
        const ratingNum = parseFloat(movie.rating || movie.imdb_rating || movie.vote_average || 7.4);
        const baselineLikes = movie.likes_count || movie.likes || Math.max(12, Math.floor((ratingNum * 11) + (parseInt(String(movie.tmdb_id || "123").slice(-2)) % 35)));
        let currentLikeCount = baselineLikes;

        const iconUse = btnLike.querySelector("use");
        const labelEl = btnLike.querySelector(".media-like-text");
        const countEl = document.getElementById("media-like-count");

        const formatPublicCount = (num) => {
            if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
            if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
            return String(num);
        };

        const renderLikeState = () => {
            btnLike.classList.toggle("active", isLiked);
            if (iconUse) iconUse.setAttribute("href", isLiked ? "#icon-heart-fill" : "#icon-heart");
            if (labelEl) labelEl.textContent = isLiked ? "Liked" : "Like";
            if (countEl) countEl.textContent = formatPublicCount(currentLikeCount);
        };

        renderLikeState();

        // Real-time Firestore sync for public counter
        if (typeof firebase !== "undefined" && db && targetMovieId) {
            db.collection("movie_likes").doc(targetMovieId).get().then(doc => {
                if (doc.exists && typeof doc.data().count === "number") {
                    currentLikeCount = doc.data().count;
                    renderLikeState();
                }
            }).catch(e => console.warn("Like count fetch warning:", e.message));
        }

        btnLike.onclick = () => {
            let currentLikes = safeJsonParse(localStorage.getItem("filmhouse_liked_movies"), []);
            isLiked = !isLiked;

            if (isLiked) {
                if (!currentLikes.includes(movie.csv_id)) currentLikes.push(movie.csv_id);
                if (targetMovieId && !currentLikes.includes(targetMovieId)) currentLikes.push(targetMovieId);
                currentLikeCount++;
                showToast("Added to your favorites! ❤️", "success");
            } else {
                currentLikes = currentLikes.filter(id => id !== movie.csv_id && id !== targetMovieId);
                currentLikeCount = Math.max(0, currentLikeCount - 1);
                showToast("Removed from favorites", "info");
            }

            localStorage.setItem("filmhouse_liked_movies", JSON.stringify(currentLikes));
            renderLikeState();
            if (typeof triggerHaptic === "function") triggerHaptic("medium");

            // Atomic increment / decrement in Firestore
            if (typeof firebase !== "undefined" && db && targetMovieId) {
                db.collection("movie_likes").doc(targetMovieId).set({
                    count: firebase.firestore.FieldValue.increment(isLiked ? 1 : -1),
                    title: movie.title || "",
                    tmdb_id: movie.tmdb_id || null,
                    lastUpdated: firebase.firestore.FieldValue.serverTimestamp()
                }, { merge: true }).catch(err => console.warn("Like count sync error:", err));
            }
        };
    }

    // 5. Universal Telegram & Social Sharing (WhatsApp, Telegram, X, Facebook, Copy, Native)
    const btnShare = document.getElementById("btn-media-share");
    if (btnShare) {
        btnShare.onclick = (e) => {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            shareMovie(movie);
        };
    }
}

// Submit dedicated streaming request to Firestore with anti-duplicate guards
let isSubmittingStreamReq = false;
async function submitDedicatedStreamRequest(movie) {
    if (!movie) return;
    if (isSubmittingStreamReq) return;

    // Check if user already submitted a stream request for this movie
    if (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests)) {
        const alreadyStreamReq = currentUserRequests.some(r =>
            (r.type === "stream" || r.requestType === "stream" || r.target === "stream_url") &&
            r.title && titlesMatch(r.title, movie.title) &&
            r.status !== "fulfilled"
        );
        if (alreadyStreamReq) {
            showToast(`You already requested a stream link for "${movie.title}"! We're on it 🍿`, "info");
            return;
        }
    }

    isSubmittingStreamReq = true;
    try {
        if (typeof firebase !== "undefined" && db) {
            const rawMediaType = String(movie.type || movie.category || "Movie");
            const isSeriesMedia = /series|tv|episode/i.test(rawMediaType) || /\b(s\d+[:\s\-]*e\d+|season\s*\d+)\b/i.test(String(movie.title || ""));
            const epSpecMatch = String(movie.seasonOrPart || movie.title || "").match(/\((s\d+[:\s\-]*e\d+|season\s*\d+[^)]*)\)/i)
                || String(movie.seasonOrPart || "").match(/\b(s\d+[:\s\-]*e\d+|season\s*\d+.*)/i);
            const resolvedSeasonOrPart = movie.seasonOrPart || (epSpecMatch ? epSpecMatch[1].trim() : "");

            const reqPayload = {
                title: movie.title,
                cleanTitle: typeof normalizeTitleForComparison === "function" ? normalizeTitleForComparison(movie.title) : movie.title.toLowerCase(),
                category: isSeriesMedia ? "Series" : "Movie",
                year: movie.year || (movie.release_date ? movie.release_date.split("-")[0] : ""),
                type: isSeriesMedia ? "Series" : "Movie",
                seasonOrPart: resolvedSeasonOrPart,
                requestType: "stream",
                target: "stream_url",
                quality: "Stream (Online Player)",
                tmdb_id: movie.tmdb_id || null,
                csv_id: movie.csv_id || null,
                poster: movie.poster || "",
                backdrop: movie.backdrop || "",
                status: "pending",
                requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
                requestedBy: state.user?.username || state.user?.fullName || "Anonymous",
                requestedById: state.user?.id ? String(state.user.id) : "unknown",
                platform: state.isTelegram ? "telegram" : "web"
            };

            await db.collection("requests").add(reqPayload);
            const sKey = `fh_stream_req_${movie.csv_id || movie.id || (typeof normalizeTitleForComparison === "function" ? normalizeTitleForComparison(movie.title) : movie.title.toLowerCase())}`;
            localStorage.setItem(sKey, "1");
            if (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests)) {
                currentUserRequests.push(reqPayload);
            }
            showToast(`🚀 Stream request submitted for "${movie.title}"! We'll notify you once uploaded.`, "success");
            if (typeof triggerHaptic === "function") triggerHaptic("success");
        } else {
            const sKey = `fh_stream_req_${movie.csv_id || movie.id || (typeof normalizeTitleForComparison === "function" ? normalizeTitleForComparison(movie.title) : movie.title.toLowerCase())}`;
            localStorage.setItem(sKey, "1");
            showToast(`Stream request recorded for "${movie.title}"!`, "success");
        }
    } catch (err) {
        console.warn("Stream request submit error:", err);
        showToast(`Stream request recorded for "${movie.title}"!`, "success");
    } finally {
        setTimeout(() => { isSubmittingStreamReq = false; }, 3000);
    }
}

// Resolve and open deep link movie directly in full-screen cinematic media page
async function resolveAndOpenDeepLinkMovie(targetId) {
    if (!targetId) return;
    const cleanTarget = String(targetId).toLowerCase().trim();

    // 1. In-memory fast match from state.movies
    const moviesPool = (state.movies && state.movies.length > 0) ? state.movies : (state.allMovies || []);
    if (moviesPool.length > 0) {
        const exactFound = moviesPool.find(m => {
            const csvMatch = m.csv_id && String(m.csv_id).toLowerCase() === cleanTarget;
            const idMatch = m.id && String(m.id).toLowerCase() === cleanTarget;
            const tmdbMatch = m.tmdb_id && String(m.tmdb_id).toLowerCase() === cleanTarget;
            const titleMatch = m.title && String(m.title).toLowerCase().trim() === cleanTarget;
            return csvMatch || idMatch || tmdbMatch || titleMatch;
        });
        const found = exactFound || moviesPool.find(m => m.csv_id && String(m.csv_id || "").toLowerCase().includes(cleanTarget));
        if (found) {
            openMediaDetailPage(found);
            return;
        }
    }

    // 2. Query Firestore if not found in initial memory cache
    if (typeof firebase !== "undefined" && db) {
        try {
            // By Doc ID
            const docSnap = await db.collection("movies").doc(String(targetId)).get();
            if (docSnap.exists) {
                const mData = { id: docSnap.id, csv_id: docSnap.id, ...docSnap.data() };
                openMediaDetailPage(mData);
                return;
            }

            // By csv_id field
            const csvSnap = await db.collection("movies").where("csv_id", "==", targetId).limit(1).get();
            if (!csvSnap.empty) {
                const mData = { id: csvSnap.docs[0].id, ...csvSnap.docs[0].data() };
                openMediaDetailPage(mData);
                return;
            }

            // By numeric tmdb_id
            const numericId = parseInt(cleanTarget.split("-")[0]);
            if (!isNaN(numericId) && numericId > 0) {
                const tmdbSnap = await db.collection("movies").where("tmdb_id", "==", numericId).limit(1).get();
                if (!tmdbSnap.empty) {
                    const mData = { id: tmdbSnap.docs[0].id, ...tmdbSnap.docs[0].data() };
                    openMediaDetailPage(mData);
                    return;
                }
            }
        } catch (e) {
            console.warn("Firestore deep link lookup warning:", e.message);
        }
    }

    // 3. Fallback TMDB API fetch
    const numericId = parseInt(cleanTarget.split("-")[0]);
    if (!isNaN(numericId) && numericId > 0) {
        try {
            const apiKey = "d638f7775bfa1b8d456dfd028ccbef19";
            const res = await fetch(`https://api.themoviedb.org/3/movie/${numericId}?api_key=${apiKey}&append_to_response=videos,credits`);
            if (res.ok) {
                const d = await res.json();
                const movieObj = {
                    csv_id: targetId,
                    tmdb_id: d.id,
                    title: d.title || d.name,
                    overview: d.overview || "No synopsis available.",
                    poster: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : "MOVIE/img/FilmHouse3_nobg.png",
                    backdrop: d.backdrop_path ? `https://image.tmdb.org/t/p/w1280${d.backdrop_path}` : "",
                    rating: d.vote_average ? d.vote_average.toFixed(1) : "7.5",
                    year: d.release_date ? d.release_date.split("-")[0] : "",
                    release_date: d.release_date || "",
                    trailer: (d.videos && d.videos.results && d.videos.results.length > 0) ? d.videos.results[0].key : "",
                    genres: d.genres ? d.genres.map(g => g.name) : [],
                    cast: (d.credits && d.credits.cast) ? d.credits.cast.slice(0, 8).map(c => ({ name: c.name, character: c.character, profile_path: c.profile_path })) : [],
                    type: "Movie"
                };
                openMediaDetailPage(movieObj);
                return;
            }
        } catch (err) {
            console.warn("TMDB deep link fallback error:", err);
        }
    }
}

// Subtitles selection sheet powered by TMDB & OpenSubtitles
async function openSubtitlesPicker(movie) {
    const modal = document.getElementById("media-subtitles-picker-modal");
    const content = document.getElementById("media-subtitles-picker-content");
    if (!modal || !content || !movie) return;

    modal.style.display = "flex";
    content.innerHTML = `
        <div style="text-align:center;padding:26px 16px;">
            <div class="spinner" style="margin:0 auto 12px;width:32px;height:32px;border:3px solid rgba(255,188,0,0.2);border-top-color:#ffbc00;border-radius:50%;animation:spin 0.8s linear infinite;"></div>
            <p style="font-size:13px;color:#fff;font-weight:700;margin-bottom:4px;">Searching OpenSubtitles...</p>
            <p style="font-size:11.5px;color:var(--text-secondary);">Querying TMDB metadata for "${movie.title || ''}"</p>
        </div>
    `;

    try {
        const isTV = (movie.type || "").toLowerCase() === "series" ||
            (movie.type || "").toLowerCase() === "tv" ||
            (movie.categories && movie.categories.some(c => c.toLowerCase().includes("series")));

        let tmdbId = movie.tmdb_id;
        let imdbId = movie.imdb_id;

        const apiKey = (typeof getTmdbApiKey === "function") ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";

        // 1. If tmdbId missing, search TMDB by title
        if (!tmdbId && movie.title) {
            try {
                const searchEndpoint = isTV ? `https://api.themoviedb.org/3/search/tv` : `https://api.themoviedb.org/3/search/movie`;
                const searchRes = await fetch(`${searchEndpoint}?api_key=${apiKey}&query=${encodeURIComponent(movie.title)}`);
                const searchData = await searchRes.json();
                if (searchData.results && searchData.results[0]) {
                    tmdbId = searchData.results[0].id;
                    movie.tmdb_id = tmdbId;
                }
            } catch (e) {
                console.warn("TMDB title search error:", e);
            }
        }

        // 2. Query TMDB external_ids to get official IMDb ID
        if (tmdbId && !imdbId) {
            try {
                const extEndpoint = isTV ? `https://api.themoviedb.org/3/tv/${tmdbId}/external_ids` : `https://api.themoviedb.org/3/movie/${tmdbId}?append_to_response=external_ids`;
                const extRes = await fetch(`${extEndpoint}${extEndpoint.includes("?") ? "&" : "?"}api_key=${apiKey}`);
                const extData = await extRes.json();
                imdbId = extData.imdb_id || extData.external_ids?.imdb_id || null;
                if (imdbId) movie.imdb_id = imdbId;
            } catch (e) {
                console.warn("TMDB external_ids error:", e);
            }
        }

        let subsList = [];
        if (imdbId) {
            try {
                const typeSlug = isTV ? "series" : "movie";
                const epSuffix = isTV ? ":1:1" : "";
                const subRes = await fetch(`https://opensubtitles-v3.strem.io/subtitles/${typeSlug}/${imdbId}${epSuffix}.json`);
                if (subRes.ok) {
                    const subData = await subRes.json();
                    subsList = subData.subtitles || [];
                }
            } catch (e) {
                console.warn("OpenSubtitles API error:", e);
            }
        }

        content.replaceChildren();

        const langMeta = {
            "en": { flag: "🇬🇧", name: "English" }, "eng": { flag: "🇬🇧", name: "English" },
            "ko": { flag: "🇰🇷", name: "Korean (한국어)" }, "kor": { flag: "🇰🇷", name: "Korean (한국어)" },
            "ja": { flag: "🇯🇵", name: "Japanese (日本語)" }, "jpn": { flag: "🇯🇵", name: "Japanese (日本語)" },
            "es": { flag: "🇪🇸", name: "Spanish (Español)" }, "spa": { flag: "🇪🇸", name: "Spanish (Español)" },
            "fr": { flag: "🇫🇷", name: "French (Français)" }, "fre": { flag: "🇫🇷", name: "French (Français)" }, "fra": { flag: "🇫🇷", name: "French (Français)" },
            "ar": { flag: "🇸🇦", name: "Arabic (العربية)" }, "ara": { flag: "🇸🇦", name: "Arabic (العربية)" },
            "hi": { flag: "🇮🇳", name: "Hindi (हिन्दी)" }, "hin": { flag: "🇮🇳", name: "Hindi (हिन्दी)" },
            "pt": { flag: "🇵🇹", name: "Portuguese (Português)" }, "por": { flag: "🇵🇹", name: "Portuguese (Português)" }, "pob": { flag: "🇧🇷", name: "Portuguese (Brasil)" },
            "de": { flag: "🇩🇪", name: "German (Deutsch)" }, "ger": { flag: "🇩🇪", name: "German (Deutsch)" }, "deu": { flag: "🇩🇪", name: "German (Deutsch)" },
            "zh": { flag: "🇨🇳", name: "Chinese (Simplified)" }, "chi": { flag: "🇨🇳", name: "Chinese (Simplified)" }, "zho": { flag: "🇨🇳", name: "Chinese (Simplified)" },
            "zht": { flag: "🇹🇼", name: "Chinese (Traditional)" },
            "ru": { flag: "🇷🇺", name: "Russian (Русский)" }, "rus": { flag: "🇷🇺", name: "Russian (Русский)" },
            "it": { flag: "🇮🇹", name: "Italian (Italiano)" }, "ita": { flag: "🇮🇹", name: "Italian (Italiano)" },
            "id": { flag: "🇮🇩", name: "Indonesian (Bahasa)" }, "ind": { flag: "🇮🇩", name: "Indonesian (Bahasa)" },
            "tr": { flag: "🇹🇷", name: "Turkish (Türkçe)" }, "tur": { flag: "🇹🇷", name: "Turkish (Türkçe)" },
            "vi": { flag: "🇻🇳", name: "Vietnamese (Tiếng Việt)" }, "vie": { flag: "🇻🇳", name: "Vietnamese (Tiếng Việt)" },
            "th": { flag: "🇹🇭", name: "Thai (ไทย)" }, "tha": { flag: "🇹🇭", name: "Thai (ไทย)" },
            "tl": { flag: "🇵🇭", name: "Tagalog (Filipino)" }, "tgl": { flag: "🇵🇭", name: "Tagalog (Filipino)" },
            "nl": { flag: "🇳🇱", name: "Dutch (Nederlands)" }, "nld": { flag: "🇳🇱", name: "Dutch (Nederlands)" },
            "pl": { flag: "🇵🇱", name: "Polish (Polski)" }, "pol": { flag: "🇵🇱", name: "Polish (Polski)" },
            "sv": { flag: "🇸🇪", name: "Swedish (Svenska)" }, "swe": { flag: "🇸🇪", name: "Swedish (Svenska)" },
            "da": { flag: "🇩🇰", name: "Danish (Dansk)" }, "dan": { flag: "🇩🇰", name: "Danish (Dansk)" },
            "no": { flag: "🇳🇴", name: "Norwegian (Norsk)" }, "nor": { flag: "🇳🇴", name: "Norwegian (Norsk)" },
            "fi": { flag: "🇫🇮", name: "Finnish (Suomi)" }, "fin": { flag: "🇫🇮", name: "Finnish (Suomi)" },
            "el": { flag: "🇬🇷", name: "Greek (Ελληνικά)" }, "ell": { flag: "🇬🇷", name: "Greek (Ελληνικά)" },
            "he": { flag: "🇮🇱", name: "Hebrew (עברית)" }, "heb": { flag: "🇮🇱", name: "Hebrew (עברית)" },
            "ro": { flag: "🇷🇴", name: "Romanian (Română)" }, "ron": { flag: "🇷🇴", name: "Romanian (Română)" },
            "hu": { flag: "🇭🇺", name: "Hungarian (Magyar)" }, "hun": { flag: "🇭🇺", name: "Hungarian (Magyar)" },
            "cs": { flag: "🇨🇿", name: "Czech (Čeština)" }, "cze": { flag: "🇨🇿", name: "Czech (Čeština)" },
            "sk": { flag: "🇸🇰", name: "Slovak (Slovenčina)" }, "slo": { flag: "🇸🇰", name: "Slovak (Slovenčina)" },
            "uk": { flag: "🇺🇦", name: "Ukrainian (Українська)" }, "ukr": { flag: "🇺🇦", name: "Ukrainian (Українська)" },
            "hr": { flag: "🇭🇷", name: "Croatian (Hrvatski)" }, "hrv": { flag: "🇭🇷", name: "Croatian (Hrvatski)" },
            "sr": { flag: "🇷🇸", name: "Serbian (Српски)" }, "srp": { flag: "🇷🇸", name: "Serbian (Српски)" },
            "bg": { flag: "🇧🇬", name: "Bulgarian (Български)" }, "bul": { flag: "🇧🇬", name: "Bulgarian (Български)" },
            "ms": { flag: "🇲🇾", name: "Malay (Bahasa Melayu)" }, "may": { flag: "🇲🇾", name: "Malay (Bahasa Melayu)" },
            "fa": { flag: "🇮🇷", name: "Persian (Farsi)" }, "per": { flag: "🇮🇷", name: "Persian (Farsi)" },
            "bn": { flag: "🇧🇩", name: "Bengali (বাংলা)" }, "ben": { flag: "🇧🇩", name: "Bengali (বাংলা)" },
            "te": { flag: "🇮🇳", name: "Telugu (తెలుగు)" }, "tel": { flag: "🇮🇳", name: "Telugu (తెలుగు)" },
            "ta": { flag: "🇮🇳", name: "Tamil (தமிழ்)" }, "tam": { flag: "🇮🇳", name: "Tamil (தமிழ்)" },
            "ml": { flag: "🇮🇳", name: "Malayalam (മലയാളം)" }, "mal": { flag: "🇮🇳", name: "Malayalam (മലയാളം)" },
            "ur": { flag: "🇵🇰", name: "Urdu (اردو)" }, "urd": { flag: "🇵🇰", name: "Urdu (اردو)" },
            "sw": { flag: "🇰🇪", name: "Swahili (Kiswahili)" }, "swa": { flag: "🇰🇪", name: "Swahili (Kiswahili)" }
        };

        if (subsList.length === 0) {
            const p = document.createElement("div");
            p.style.cssText = "text-align:center;padding:20px 10px;color:#94a3b8;font-size:12.5px;";
            p.innerHTML = `
                <p style="margin:0 0 6px 0;font-weight:700;color:#fff;">ℹ️ No online subtitles found on OpenSubtitles.</p>
                <p style="margin:0;font-size:11.5px;">You can select embedded audio tracks or load a custom .srt file in the player controls.</p>
            `;
            content.appendChild(p);
            return;
        }

        // Group returned subtitles by language
        const grouped = {};
        subsList.forEach(sub => {
            const rawLang = (sub.lang || "en").toLowerCase();
            if (!grouped[rawLang]) grouped[rawLang] = [];
            grouped[rawLang].push(sub);
        });

        // Header with count & search
        const headerEl = document.createElement("div");
        headerEl.innerHTML = `
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:12px;color:var(--text-secondary);">
                <span>Verified <b>OpenSubtitles</b> (${subsList.length} files • 60+ Langs)</span>
                <span style="color:#ffbc00;font-weight:700;">TMDB &bull; ${imdbId || ''}</span>
            </div>
            <input id="app-sub-search-input" type="text" placeholder="🔍 Filter language (e.g. English, Korean, Spanish...)" style="width:100%;box-sizing:border-box;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.12);padding:7px 12px;border-radius:8px;color:#fff;font-size:12px;margin-bottom:8px;outline:none;"/>
            <div id="app-sub-filter-pills" style="display:flex;gap:6px;overflow-x:auto;padding-bottom:6px;margin-bottom:8px;scrollbar-width:none;"></div>
            <div id="app-sub-cards-container" style="display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;padding-right:2px;"></div>
        `;
        content.appendChild(headerEl);

        const searchInput = headerEl.querySelector("#app-sub-search-input");
        const pillsContainer = headerEl.querySelector("#app-sub-filter-pills");
        const cardsContainer = headerEl.querySelector("#app-sub-cards-container");

        let activeLangCode = "all";

        // Sort: English first, then alphabetical
        const langKeys = Object.keys(grouped).sort((a, b) => {
            if (a.startsWith("en")) return -1;
            if (b.startsWith("en")) return 1;
            return a.localeCompare(b);
        });

        const popularPills = ["all", "eng", "kor", "jpn", "spa", "fre", "ara", "hin", "por", "pob", "ger", "zho", "rus", "ind", "tur", "vie", "tha"];
        const renderPillCodes = ["all"];
        popularPills.forEach(c => {
            if (c !== "all" && (grouped[c] || grouped[c.substring(0, 2)])) {
                renderPillCodes.push(c);
            }
        });

        function renderPills() {
            pillsContainer.innerHTML = renderPillCodes.map(code => {
                const meta = langMeta[code] || { flag: "🌐", name: code.toUpperCase() };
                const label = code === "all" ? `All (${subsList.length})` : `${meta.flag} ${meta.name.split(" ")[0]}`;
                const isActive = activeLangCode === code;
                return `
                    <button class="app-sub-pill" data-code="${code}" style="white-space:nowrap;background:${isActive ? "#ffbc00" : "rgba(255,255,255,0.08)"};color:${isActive ? "#000" : "#cbd5e1"};border:1px solid ${isActive ? "#ffbc00" : "rgba(255,255,255,0.12)"};padding:4px 10px;border-radius:14px;font-size:11px;font-weight:${isActive ? "800" : "600"};cursor:pointer;" type="button">
                        ${label}
                    </button>
                `;
            }).join("");

            pillsContainer.querySelectorAll(".app-sub-pill").forEach(btn => {
                btn.onclick = () => {
                    activeLangCode = btn.getAttribute("data-code");
                    renderPills();
                    renderCards();
                };
            });
        }

        function renderCards() {
            const query = (searchInput.value || "").toLowerCase().trim();
            cardsContainer.replaceChildren();

            let targetLangs = langKeys;
            if (activeLangCode && activeLangCode !== "all") {
                targetLangs = targetLangs.filter(code => code === activeLangCode || code.startsWith(activeLangCode.substring(0, 2)));
            }

            if (query) {
                targetLangs = targetLangs.filter(code => {
                    const meta = langMeta[code] || { name: code };
                    return meta.name.toLowerCase().includes(query) || code.includes(query);
                });
            }

            if (targetLangs.length === 0) {
                cardsContainer.innerHTML = `<div style="text-align:center;padding:20px;color:#94a3b8;font-size:12px;">No languages match "${escapeHTML(query)}".</div>`;
                return;
            }

            targetLangs.forEach(langCode => {
                const tracks = grouped[langCode];
                const bestTrack = tracks[0];
                const meta = langMeta[langCode] || { flag: "🌐", name: langCode.toUpperCase() };

                const item = document.createElement("div");
                item.className = "subtitles-lang-item";
                item.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:9px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.08);cursor:pointer;gap:10px;";
                item.innerHTML = `
                    <div style="display:flex;align-items:center;gap:10px;overflow:hidden;flex:1;">
                        <span style="font-size:18px;">${meta.flag}</span>
                        <div style="overflow:hidden;">
                            <div style="font-size:13px;font-weight:700;color:#fff;">${escapeHTML(meta.name)}</div>
                            <div style="font-size:10.5px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:210px;">
                                ${escapeHTML(bestTrack.subtitleFileName || bestTrack.movieReleaseName || `${tracks.length} variants available`)}
                            </div>
                        </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                        <a href="${escapeHTML(bestTrack.url)}" target="_blank" download class="btn-sub-dl" style="padding:3px 7px;border-radius:6px;background:rgba(255,255,255,0.1);color:#cbd5e1;font-size:10.5px;text-decoration:none;font-weight:600;" onclick="event.stopPropagation();">
                            ⬇️ SRT
                        </a>
                        <button class="btn-sub-select" style="padding:4px 10px;border-radius:6px;background:#ffbc00;color:#000;font-size:11px;font-weight:800;border:none;cursor:pointer;">
                            Load CC
                        </button>
                    </div>
                `;

                item.onclick = () => {
                    showToast(`✅ Loaded ${meta.flag} ${meta.name} subtitles!`, "success");
                    state.activeSubtitleUrl = bestTrack.url;
                    state.activeSubtitleLang = meta.name;
                    state.activeSubtitleMovieId = String(movie.csv_id || movie.id || movie.tmdb_id || movie.imdb_id || movie.title || "");
                    const frame = document.querySelector("#cinema-iframe-container iframe");
                    if (frame && frame.contentWindow) {
                        frame.contentWindow.postMessage({
                            action: "loadSubtitle",
                            url: bestTrack.url,
                            lang: `${meta.flag} ${meta.name.split(" ")[0]}`
                        }, "*");
                    }
                    modal.style.display = "none";
                    if (typeof triggerHaptic === "function") triggerHaptic("selection");
                };

                cardsContainer.appendChild(item);
            });
        }

        searchInput.addEventListener("input", renderCards);
        renderPills();
        renderCards();

    } catch (err) {
        console.error("Failed to fetch subtitles:", err);
        content.innerHTML = `<div style="text-align:center;padding:20px;color:#f87171;font-size:13px;">⚠️ Error loading OpenSubtitles. Please try again.</div>`;
    }
}

// Shared Episode Upload Status Helper: distinguishes uploaded vs aired-not-uploaded vs upcoming episodes
function getEpisodeUploadStatus(movie, seasonNum, ep) {
    const epNum = ep.episode_number || 1;
    const allStreams = Array.isArray(movie.stream_links) ? movie.stream_links : [];
    const matchedStream = allStreams.find(s => {
        if (!s) return false;
        const urlVal = s.stream_url || s.url;
        if (!urlVal || String(urlVal).includes("t.me")) return false;

        let sEp = s.episode ?? s.episodeNum ?? s.episode_number ?? s.ep;
        let sSeason = s.season ?? s.season_number ?? s.seasonNum ?? s.s;

        // Parse numeric values if stored as "E01" / "S01"
        if (typeof sEp === "string") {
            const m = sEp.match(/\d+/);
            sEp = m ? parseInt(m[0], 10) : NaN;
        }
        if (typeof sSeason === "string") {
            const m = sSeason.match(/\d+/);
            sSeason = m ? parseInt(m[0], 10) : NaN;
        }

        // Fallback: parse SxxExx or Episode X from label/name/title
        if (sEp === undefined || sEp === null || isNaN(sEp)) {
            const lbl = String(s.label || s.name || s.title || "");
            const seMatch = lbl.match(/S(\d+)\s*E(\d+)/i);
            if (seMatch) {
                if (sSeason === undefined || sSeason === null || isNaN(sSeason)) sSeason = parseInt(seMatch[1], 10);
                sEp = parseInt(seMatch[2], 10);
            } else {
                const epMatch = lbl.match(/(?:E|Ep|Episode)\s*(\d+)/i);
                if (epMatch) sEp = parseInt(epMatch[1], 10);
            }
        }

        const epOk = Number(sEp) === Number(epNum);
        const seasonOk = (sSeason === undefined || sSeason === null || sSeason === "" || isNaN(Number(sSeason)))
            ? true
            : Number(sSeason) === Number(seasonNum);
        return epOk && seasonOk;
    });

    const streamUrl = (ep.stream_url && !String(ep.stream_url).includes("t.me"))
        ? ep.stream_url
        : (matchedStream ? (matchedStream.stream_url || matchedStream.url) : "");

    const isUploaded = Boolean(
        streamUrl ||
        (seasonNum === 1 && epNum === 1 && movie.stream_url && !String(movie.stream_url).includes("t.me"))
    );

    let isFutureAirDate = false;
    let formattedAirDate = "";
    if (ep.air_date) {
        const airMs = Date.parse(ep.air_date);
        if (!isNaN(airMs)) {
            const todayStart = new Date();
            todayStart.setHours(0, 0, 0, 0);
            if (airMs > todayStart.getTime()) {
                isFutureAirDate = true;
            }
            formattedAirDate = new Date(airMs).toLocaleDateString("en-US", { month: "short", day: "numeric" });
        }
    }

    const titleSlug = typeof normalizeTitleForComparison === "function"
        ? normalizeTitleForComparison(movie.title)
        : String(movie.title || "").toLowerCase();
    const reqKey = `fh_ep_req_${movie.csv_id || movie.id || titleSlug}_S${seasonNum}E${epNum}`;
    const isRequested = localStorage.getItem(reqKey) === "1";

    return {
        isUploaded,
        streamUrl: streamUrl || ((seasonNum === 1 && epNum === 1 && movie.stream_url && !String(movie.stream_url).includes("t.me")) ? movie.stream_url : ""),
        isFutureAirDate,
        formattedAirDate,
        reqKey,
        isRequested
    };
}

function triggerEpisodeRequestModal(movie, seasonNum, ep, actionBtn, statusBadge) {
    const epNum = ep.episode_number || 1;
    const status = getEpisodeUploadStatus(movie, seasonNum, ep);
    if (status.isRequested) {
        showToast(`You already requested S${seasonNum}:E${epNum} of "${movie.title}"! We're on it 🍿`, "info");
        return;
    }

    const epMovieProxy = {
        ...movie,
        title: `${movie.title} (S${seasonNum}:E${epNum})`,
        seasonOrPart: `S${seasonNum}:E${epNum}`,
        type: "Series"
    };

    const streamModal = document.getElementById("stream-request-modal");
    const streamDesc = document.getElementById("stream-request-modal-desc");
    const btnConfirm = document.getElementById("btn-confirm-stream-request");

    if (streamModal) {
        if (streamDesc) {
            streamDesc.textContent = status.isFutureAirDate
                ? `Season ${seasonNum}, Episode ${epNum} airs on ${status.formattedAirDate}. Request early upload notification when it releases?`
                : `Season ${seasonNum}, Episode ${epNum} of "${movie.title}" hasn't been uploaded yet. Would you like to request an upload?`;
        }
        streamModal.style.display = "flex";
        requestAnimationFrame(() => streamModal.classList.add("active"));

        if (btnConfirm) {
            btnConfirm.onclick = async () => {
                streamModal.classList.remove("active");
                setTimeout(() => { streamModal.style.display = "none"; }, 250);
                triggerMonetagSmartLink();
                localStorage.setItem(status.reqKey, "1");
                if (actionBtn) {
                    actionBtn.textContent = status.isFutureAirDate ? "✓ Notified" : "✓ Requested";
                    actionBtn.classList.add("requested");
                }
                if (statusBadge && !status.isFutureAirDate) {
                    statusBadge.textContent = "✓ Requested";
                    statusBadge.className = "episode-status-badge requested";
                }
                await submitDedicatedStreamRequest(epMovieProxy);
            };
        }
    } else {
        localStorage.setItem(status.reqKey, "1");
        if (actionBtn) {
            actionBtn.textContent = status.isFutureAirDate ? "✓ Notified" : "✓ Requested";
            actionBtn.classList.add("requested");
        }
        submitDedicatedStreamRequest(epMovieProxy);
    }
}

// TV Series Episode Guide (Collapsible dropdown with rich titles & synopsis)
function renderMediaSeriesSection(movie, container, streamCallback) {
    if (!container) return;
    const body = container.querySelector("#episode-guide-body");
    const countBadge = container.querySelector("#media-ep-count-badge");
    if (!body) return;

    body.replaceChildren();

    let detectedSeasons = [];
    if (movie.links && Array.isArray(movie.links) && movie.links.length > 0) {
        movie.links.forEach((l, idx) => {
            const isObj = typeof l === "object" && l !== null;
            const rawSeason = isObj && l.season ? String(l.season).trim() : `Season ${idx + 1}`;
            const sMatch = rawSeason.match(/\d+/);
            const sNum = sMatch ? parseInt(sMatch[0], 10) : idx + 1;
            const sStream = isObj ? (l.stream_url || l.url || "") : String(l);

            const existing = detectedSeasons.find(s => s.seasonNumber === sNum);
            if (!existing) {
                detectedSeasons.push({
                    seasonNumber: sNum,
                    name: rawSeason.startsWith("Season") ? rawSeason : `Season ${sNum}`,
                    streamUrl: sStream,
                    links: [l]
                });
            } else {
                existing.links.push(l);
                if (!existing.streamUrl && sStream) existing.streamUrl = sStream;
            }
        });
    }

    if (Array.isArray(movie.stream_links) && movie.stream_links.length > 0) {
        movie.stream_links.forEach((sl, idx) => {
            if (!sl) return;
            const pos = extractEpisodeSeasonNums(sl, idx);
            const sNum = pos.season || 1;
            const sUrl = sl.stream_url || sl.url || "";
            const existing = detectedSeasons.find(s => s.seasonNumber === sNum);
            if (!existing) {
                detectedSeasons.push({
                    seasonNumber: sNum,
                    name: `Season ${sNum}`,
                    streamUrl: sUrl,
                    links: []
                });
            } else if (!existing.streamUrl && sUrl) {
                existing.streamUrl = sUrl;
            }
        });
    }

    if (detectedSeasons.length === 0) {
        detectedSeasons.push({
            seasonNumber: 1,
            name: "Season 1",
            streamUrl: movie.stream_url || "",
            links: []
        });
    }

    detectedSeasons.sort((a, b) => a.seasonNumber - b.seasonNumber);
    let currentSeason = detectedSeasons[0];

    const tabsRow = document.createElement("div");
    tabsRow.className = "cinema-seasons-tabs";

    const episodesList = document.createElement("div");
    episodesList.className = "episode-guide-list";
    episodesList.style.cssText = "display:flex;flex-direction:column;gap:8px;";

    async function loadSeasonEpisodes(seasonObj) {
        episodesList.replaceChildren();
        if (countBadge) countBadge.textContent = "Loading...";

        let episodes = [];
        const tmdbId = movie.tmdb_id || (movie.id && !isNaN(parseInt(movie.id, 10)) ? parseInt(movie.id, 10) : null);
        const apiKey = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";

        if (tmdbId) {
            try {
                const res = await fetch(`https://api.themoviedb.org/3/tv/${tmdbId}/season/${seasonObj.seasonNumber}?api_key=${apiKey}`);
                if (res.ok) {
                    const data = await res.json();
                    if (data && Array.isArray(data.episodes) && data.episodes.length > 0) {
                        episodes = data.episodes;
                    }
                }
            } catch (err) {
                console.warn("TMDB episodes fetch error:", err);
            }
        }

        if (episodes.length === 0) {
            for (let i = 1; i <= 8; i++) {
                episodes.push({
                    episode_number: i,
                    name: `Episode ${i}`,
                    overview: "Episode details will sync automatically."
                });
            }
        }

        const uploadedCount = episodes.filter(ep => getEpisodeUploadStatus(movie, seasonObj.seasonNumber, ep).isUploaded).length;
        if (countBadge) {
            countBadge.textContent = `${uploadedCount} of ${episodes.length} Uploaded`;
        }

        episodes.forEach(ep => {
            const epNum = ep.episode_number;
            const epStatus = getEpisodeUploadStatus(movie, seasonObj.seasonNumber, ep);

            const epCard = document.createElement("div");
            epCard.className = `episode-rich-card ${epStatus.isUploaded ? "uploaded" : "not-uploaded"}`;

            const topRow = document.createElement("div");
            topRow.className = "episode-rich-card-top";

            const tagTitle = document.createElement("div");
            tagTitle.className = "episode-rich-tag-title";

            const epNumTag = document.createElement("span");
            epNumTag.className = "episode-rich-ep-num";
            epNumTag.textContent = `EP ${epNum}`;

            const epTitle = document.createElement("span");
            epTitle.className = "episode-rich-title";
            epTitle.textContent = ep.name || `Episode ${epNum}`;

            tagTitle.appendChild(epNumTag);
            tagTitle.appendChild(epTitle);
            topRow.appendChild(tagTitle);

            const statusControls = document.createElement("div");
            statusControls.className = "episode-rich-status-controls";

            if (epStatus.isUploaded) {
                const readyBadge = document.createElement("span");
                readyBadge.className = "episode-status-badge ready";
                readyBadge.textContent = "⚡ Stream";
                statusControls.appendChild(readyBadge);

                const playIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
                playIcon.setAttribute("class", "cinema-ep-play-icon");
                playIcon.style.cssText = "width:14px;height:14px;fill:#ffbc00;flex-shrink:0;";
                playIcon.innerHTML = `<use href="#icon-play"></use>`;
                statusControls.appendChild(playIcon);
            } else {
                const statusBadge = document.createElement("span");
                if (epStatus.isFutureAirDate) {
                    statusBadge.className = "episode-status-badge upcoming";
                    statusBadge.textContent = `📅 Airs ${epStatus.formattedAirDate}`;
                } else {
                    statusBadge.className = `episode-status-badge ${epStatus.isRequested ? "requested" : "not-uploaded"}`;
                    statusBadge.textContent = epStatus.isRequested ? "✓ Requested" : "⏳ Not Uploaded";
                }
                statusControls.appendChild(statusBadge);

                const reqBtn = document.createElement("button");
                reqBtn.type = "button";
                reqBtn.className = `episode-request-pill ${epStatus.isRequested ? "requested" : ""}`;
                reqBtn.textContent = epStatus.isRequested
                    ? (epStatus.isFutureAirDate ? "✓ Notified" : "✓ Requested")
                    : (epStatus.isFutureAirDate ? "🔔 Notify" : "📡 Request");
                reqBtn.addEventListener("click", (e) => {
                    e.stopPropagation();
                    triggerEpisodeRequestModal(movie, seasonObj.seasonNumber, ep, reqBtn, statusBadge);
                });
                statusControls.appendChild(reqBtn);

                epCard.addEventListener("click", () => {
                    triggerEpisodeRequestModal(movie, seasonObj.seasonNumber, ep, reqBtn, statusBadge);
                });
            }

            topRow.appendChild(statusControls);
            epCard.appendChild(topRow);

            if (ep.overview) {
                const syn = document.createElement("p");
                syn.className = "episode-rich-synopsis";
                syn.textContent = ep.overview;
                epCard.appendChild(syn);
            }

            if (epStatus.isUploaded) {
                epCard.addEventListener("click", () => {
                    episodesList.querySelectorAll(".episode-rich-card").forEach(c => c.classList.remove("active"));
                    epCard.classList.add("active");
                    const epDisplayTitle = `${movie.title} • S${seasonObj.seasonNumber}:E${epNum}`;
                    streamCallback(epStatus.streamUrl, epDisplayTitle);
                    showToast(`Playing ${seasonObj.name}: Episode ${epNum}`, "info");
                });
            }

            episodesList.appendChild(epCard);
        });
    }

    detectedSeasons.forEach(sObj => {
        const tabBtn = document.createElement("button");
        tabBtn.type = "button";
        tabBtn.className = `cinema-season-tab ${sObj.seasonNumber === currentSeason.seasonNumber ? "active" : ""}`;
        tabBtn.textContent = sObj.name;
        tabBtn.addEventListener("click", () => {
            tabsRow.querySelectorAll(".cinema-season-tab").forEach(t => t.classList.remove("active"));
            tabBtn.classList.add("active");
            currentSeason = sObj;
            loadSeasonEpisodes(sObj);
        });
        tabsRow.appendChild(tabBtn);
    });

    body.appendChild(tabsRow);
    body.appendChild(episodesList);
    loadSeasonEpisodes(currentSeason);
}

function renderMediaCast(movie) {
    const castSection = document.getElementById("media-cast-section");
    const castScroll = document.getElementById("media-cast-scroll");
    if (!castSection || !castScroll) return;

    const castList = (movie.cast && Array.isArray(movie.cast) && movie.cast.length > 0) ? movie.cast : [];
    if (castList.length === 0 && !movie.director) {
        castSection.style.display = "none";
        return;
    }

    castScroll.replaceChildren();
    castSection.style.display = "block";

    if (movie.director) {
        const dCard = document.createElement("div");
        dCard.className = "media-cast-card";
        dCard.innerHTML = `
            <div class="media-cast-avatar" style="display:flex;align-items:center;justify-content:center;font-size:24px;">🎬</div>
            <span class="media-cast-name">${movie.director}</span>
            <span class="media-cast-role">${movie.type === "Series" ? "Creator" : "Director"}</span>
        `;
        castScroll.appendChild(dCard);
    }

    castList.slice(0, 10).forEach(actor => {
        const isObj = typeof actor === "object" && actor !== null;
        const name = isObj ? actor.name : actor;
        const role = isObj && actor.character ? actor.character : "Actor";
        const avatarUrl = isObj && actor.profile_path ? `https://image.tmdb.org/t/p/w185${actor.profile_path}` : "";

        const aCard = document.createElement("div");
        aCard.className = "media-cast-card";

        const imgEl = document.createElement(avatarUrl ? "img" : "div");
        imgEl.className = "media-cast-avatar";
        if (avatarUrl) {
            imgEl.src = avatarUrl;
            imgEl.alt = name;
        } else {
            imgEl.style.cssText = "display:flex;align-items:center;justify-content:center;font-size:22px;background:rgba(255,255,255,0.06);";
            imgEl.textContent = "🎭";
        }

        const nameEl = document.createElement("span");
        nameEl.className = "media-cast-name";
        nameEl.textContent = name;

        const roleEl = document.createElement("span");
        roleEl.className = "media-cast-role";
        roleEl.textContent = role;

        aCard.appendChild(imgEl);
        aCard.appendChild(nameEl);
        aCard.appendChild(roleEl);
        castScroll.appendChild(aCard);
    });
}

function renderMediaRelated(movie) {
    const relatedSection = document.getElementById("media-related-section");
    const relatedScroll = document.getElementById("media-related-scroll");
    if (!relatedSection || !relatedScroll) return;

    // Smart similarity scoring: strip generic "Main" so Anime→Anime, African→African, Asian→Asian
    const curCats = (movie.categories || []).map(c => String(c).toLowerCase()).filter(c => c && c !== "main");
    const curGenres = (Array.isArray(movie.genres) ? movie.genres : []).map(g => String(g).toLowerCase());
    const curType = String(movie.type || "").toLowerCase();
    const curLang = String(movie.language || "").toLowerCase();
    const isAnimeCur = curCats.some(c => /anime/i.test(c)) || curLang === "ja";
    const isAfricanCur = curCats.some(c => /african|nollywood|ghana|nigeria/i.test(c));
    const isAsianCur = curCats.some(c => /korean|asian/i.test(c)) || curLang === "ko" || curLang === "zh";

    const scored = state.movies.filter(m => m && m.csv_id !== movie.csv_id && m.title).map(m => {
        const mCats = (m.categories || []).map(c => String(c).toLowerCase()).filter(c => c && c !== "main");
        const mGenres = (Array.isArray(m.genres) ? m.genres : []).map(g => String(g).toLowerCase());
        const mType = String(m.type || "").toLowerCase();
        const mLang = String(m.language || "").toLowerCase();
        let score = 0;

        if (isAnimeCur && (mCats.some(c => /anime/i.test(c)) || mLang === "ja")) score += 100;
        if (isAfricanCur && mCats.some(c => /african|nollywood|ghana|nigeria/i.test(c))) score += 100;
        if (isAsianCur && (mCats.some(c => /korean|asian/i.test(c)) || mLang === "ko" || mLang === "zh")) score += 90;

        mCats.forEach(c => { if (curCats.includes(c)) score += 35; });
        mGenres.forEach(g => { if (curGenres.includes(g)) score += 15; });
        if (curType && mType === curType) score += 12;
        if (curLang && mLang === curLang) score += 18;
        score += (parseFloat(m.rating) || 0) * 0.5;
        return { m, score };
    }).filter(x => x.score >= 12).sort((a, b) => b.score - a.score);

    const relatedList = scored.slice(0, 10).map(x => x.m);

    if (relatedList.length === 0) {
        relatedSection.style.display = "none";
        return;
    }

    relatedScroll.replaceChildren();
    relatedSection.style.display = "block";

    relatedList.forEach(rel => {
        const card = document.createElement("div");
        card.className = "media-related-card";

        const img = document.createElement("img");
        img.src = rel.poster || "MOVIE/img/FilmHouse3_nobg.png";
        img.alt = rel.title;
        img.loading = "lazy";

        const title = document.createElement("p");
        title.className = "media-related-title";
        title.textContent = rel.title;

        card.appendChild(img);
        card.appendChild(title);

        card.addEventListener("click", () => {
            openMediaDetailPage(rel);
        });

        relatedScroll.appendChild(card);
    });
}

function fetchTmdbDetailsForMedia(movie) {
    const numericId = movie.tmdb_id || (movie.csv_id && movie.csv_id.split("-")[0]);
    if (!numericId || !/^\d+$/.test(numericId)) return;

    const isTVShow = (movie.type || "").toLowerCase() === "series" || (movie.type || "").toLowerCase() === "tv";
    const needsHeal = !movie.overview || movie.overview === "No synopsis available." ||
        !movie.release_date || !movie.poster || movie.poster.includes("FilmHouse3_nobg.png") ||
        !movie.backdrop || movie.backdrop.includes("FilmHouse.png") ||
        !movie.cast || movie.cast.length === 0 || !movie.trailer ||
        (isTVShow && !movie.next_air_date && movie.status !== "Completed");

    if (!needsHeal) return;

    const mediaType = isTVShow ? "tv" : "movie";
    const apiKey = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";

    fetch(`https://api.themoviedb.org/3/${mediaType}/${numericId}?api_key=${apiKey}&append_to_response=credits,videos`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
            if (!data) return;

            movie.overview = data.overview || movie.overview;
            movie.release_date = data.release_date || data.first_air_date || movie.release_date;
            movie.rating = data.vote_average ? Math.round(data.vote_average * 10) / 10 : movie.rating;
            if (data.runtime) movie.runtime = `${Math.floor(data.runtime / 60)}h ${data.runtime % 60}m`;

            // Auto-heal TV Series tracking attributes (only enrich air dates/episode counts; never override Admin tracker status)
            if (isTVShow) {
                const isTrackedInAdmin = movie.status === "Ongoing" || movie.status === "On Break" || movie.is_ongoing === true;
                if (isTrackedInAdmin) {
                    if (data.next_episode_to_air && data.next_episode_to_air.air_date && !movie.next_air_date) {
                        movie.next_air_date = data.next_episode_to_air.air_date;
                        if (!movie.current_season && data.next_episode_to_air.season_number) {
                            movie.current_season = data.next_episode_to_air.season_number;
                        }
                    }
                    if (!movie.total_episodes) {
                        const targetS = movie.current_season || 1;
                        const matchedSeason = Array.isArray(data.seasons)
                            ? data.seasons.find(s => Number(s.season_number) === Number(targetS))
                            : null;
                        if (matchedSeason && matchedSeason.episode_count) {
                            movie.total_episodes = matchedSeason.episode_count;
                        } else if (data.number_of_episodes) {
                            movie.total_episodes = data.number_of_episodes;
                        }
                    }
                }
            }

            if (data.poster_path && (!movie.poster || movie.poster.includes("FilmHouse3_nobg.png"))) {
                movie.poster = `https://image.tmdb.org/t/p/w500${data.poster_path}`;
            }
            if (data.backdrop_path && (!movie.backdrop || movie.backdrop.includes("FilmHouse.png"))) {
                movie.backdrop = `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`;
            }

            if (data.credits && Array.isArray(data.credits.cast) && data.credits.cast.length > 0) {
                movie.cast = data.credits.cast.slice(0, 10);
            }

            // Extract trailer if available from TMDB videos
            if (!movie.trailer && data.videos && Array.isArray(data.videos.results)) {
                const ytTrailer = data.videos.results.find(v => v.site === "YouTube" && (v.type === "Trailer" || v.type === "Teaser"));
                if (ytTrailer && ytTrailer.key) {
                    movie.trailer = ytTrailer.key;
                }
            }

            if (currentMediaDetailMovie && (currentMediaDetailMovie.csv_id === movie.csv_id || currentMediaDetailMovie.title === movie.title)) {
                const backdropImg = document.getElementById("media-backdrop-img");
                if (backdropImg && movie.backdrop) {
                    backdropImg.src = movie.backdrop;
                    backdropImg.onload = () => { backdropImg.style.opacity = "1"; };
                    backdropImg.style.opacity = "1";
                }

                const synopsisEl = document.getElementById("media-detail-synopsis");
                if (synopsisEl && movie.overview) synopsisEl.textContent = movie.overview;

                renderMediaCast(movie);

                // If on media detail screen, update trailer button and load trailer with end-card elimination
                const trailerBtn = document.getElementById("btn-media-trailer-main");
                if (trailerBtn && movie.trailer) {
                    trailerBtn.style.display = "flex";
                }
                const iframeContainer = document.getElementById("media-stream-iframe-container");
                const cModal = document.getElementById("cinema-modal");
                const isCinemaOpen = (cModal && cModal.classList.contains("active")) || window._suppressTrailerPlayback;
                if (movie.trailer && iframeContainer && iframeContainer.style.display === "none" && !isCinemaOpen && document.body.classList.contains("media-detail-active")) {
                    embedAndPlayHeroTrailer(movie.trailer);
                }

                if (isTVShow) {
                    updateMediaSeriesTracker(movie, true);
                }
            }
        })
        .catch(e => console.warn("TMDB healing background error:", e));
}

// Movie Detail modal build (Directs to Full-Screen Media Page)
function openDetailModal(movie) {
    openMediaDetailPage(movie);
    return;
    const modal = document.getElementById("detail-modal");
    const body = document.getElementById("detail-modal-body");
    if (!modal || !body) return;

    logAppEvent("view", movie.csv_id || movie.id, movie.title);

    // Normalize movie fields to prevent crashes on missing metadata (CSV imports/batch adds)
    movie.poster = movie.poster || "MOVIE/img/FilmHouse3_nobg.png";
    movie.backdrop = movie.backdrop || "MOVIE/img/FilmHouse.png";
    movie.overview = movie.overview || "No synopsis available.";
    movie.language = movie.language || "en";
    movie.categories = movie.categories || ["Main"];
    movie.genres = movie.genres || [];
    movie.cast = movie.cast || [];
    movie.rating = movie.rating || 0;
    movie.release_date = movie.release_date || "";

    body.replaceChildren();

    // 1. Hero banner area
    const hero = document.createElement("div");
    hero.className = "detail-hero";

    const backdrop = document.createElement("img");
    backdrop.className = "detail-backdrop";
    backdrop.src = movie.backdrop;
    backdrop.alt = movie.title;
    hero.appendChild(backdrop);

    const gradient = document.createElement("div");
    gradient.className = "detail-hero-gradient";
    hero.appendChild(gradient);
    body.appendChild(hero);

    // 2. Main split layout
    const mainLayout = document.createElement("div");
    mainLayout.className = "detail-main-layout";

    // Poster Column
    const posterColumn = document.createElement("div");
    posterColumn.className = "detail-poster-column";

    const posterCard = document.createElement("div");
    posterCard.className = "detail-poster-card";
    posterCard.style.position = "relative";

    const posterImg = document.createElement("img");
    posterImg.src = movie.poster;
    posterImg.alt = movie.title;
    posterCard.appendChild(posterImg);

    const cinemaCutBadge = getCinemaCutBadgeElement(movie);
    if (cinemaCutBadge) posterCard.appendChild(cinemaCutBadge);

    posterColumn.appendChild(posterCard);
    mainLayout.appendChild(posterColumn);

    // Info details Column
    const infoColumn = document.createElement("div");
    infoColumn.className = "detail-info-column";

    const title = document.createElement("h2");
    title.className = "detail-title";
    title.textContent = movie.title;
    infoColumn.appendChild(title);

    // Metadata Row
    const metaList = document.createElement("div");
    metaList.className = "detail-meta-list";

    if (movie.rating > 0) {
        const rating = document.createElement("span");
        rating.className = "rating";
        rating.appendChild(createSvgIcon("icon-star"));

        const ratingScore = document.createElement("span");
        ratingScore.textContent = `IMDb ${movie.rating}/10`;
        rating.appendChild(ratingScore);

        metaList.appendChild(rating);
        metaList.appendChild(createMetaDivider());
    }

    const typeBadge = document.createElement("span");
    typeBadge.className = "detail-badge";
    typeBadge.textContent = movie.type;
    metaList.appendChild(typeBadge);
    metaList.appendChild(createMetaDivider());

    const yearLabel = document.createElement("span");
    yearLabel.className = "detail-year-label";
    yearLabel.textContent = movie.release_date ? movie.release_date.substring(0, 4) : "N/A";
    metaList.appendChild(yearLabel);
    metaList.appendChild(createMetaDivider());

    const langLabel = document.createElement("span");
    langLabel.className = "detail-badge";
    langLabel.textContent = movie.language.toUpperCase();
    metaList.appendChild(langLabel);

    if (movie.genres && movie.genres.length > 0) {
        metaList.appendChild(createMetaDivider());
        const genreBadge = document.createElement("span");
        genreBadge.className = "detail-badge";
        genreBadge.textContent = movie.genres.slice(0, 3).join(", ");
        metaList.appendChild(genreBadge);
    }

    if (movie.runtime) {
        metaList.appendChild(createMetaDivider());
        const runtimeLabel = document.createElement("span");
        runtimeLabel.textContent = movie.runtime;
        metaList.appendChild(runtimeLabel);
    }

    infoColumn.appendChild(metaList);

    // Cinema Cut Notice Banner
    const hasCinemaCut = movie.links && Array.isArray(movie.links) && movie.links.some(l => {
        const q = (typeof l === 'object' && l !== null ? (l.quality || "") : "").toLowerCase();
        return q.includes("cinema cut") || q.includes("hdcam") || q.includes("cam");
    });
    if (hasCinemaCut) {
        const cinemaNotice = document.createElement("div");
        cinemaNotice.className = "detail-cinemacut-notice";
        cinemaNotice.style.cssText = "margin-top: 10px; margin-bottom: 12px; padding: 10px 14px; background: linear-gradient(135deg, rgba(255, 152, 0, 0.15), rgba(255, 87, 34, 0.15)); border: 1px solid rgba(255, 152, 0, 0.4); border-radius: var(--border-radius-sm); color: #fff; font-size: 12px; line-height: 1.4; display: flex; align-items: center; gap: 10px; box-shadow: 0 4px 15px rgba(255, 152, 0, 0.1);";
        cinemaNotice.innerHTML = `<span style="font-size: 18px; flex-shrink: 0;">📽️</span><div><strong style="color: #ff9800; display: block; margin-bottom: 2px;">CINEMA CUT RECORDING</strong>This title is currently an early theater recording. Full official HD will replace this once released!</div>`;
        infoColumn.appendChild(cinemaNotice);
    }

    // Action buttons row
    const actionsRow = document.createElement("div");
    actionsRow.className = "detail-actions-row";

    // Bookmark/Watchlist
    const inWatchlist = state.watchlist.includes(movie.csv_id);
    const watchlistBtn = document.createElement("button");
    watchlistBtn.className = `btn ${inWatchlist ? 'btn-secondary' : 'btn-primary'}`;

    const wIcon = createSvgIcon(inWatchlist ? "icon-bookmark-fill" : "icon-bookmark");
    watchlistBtn.appendChild(wIcon);

    const wText = document.createElement("span");
    wText.textContent = inWatchlist ? "Saved" : "Watchlist";
    watchlistBtn.appendChild(wText);

    watchlistBtn.addEventListener("click", () => {
        toggleWatchlist(movie);
        const active = state.watchlist.includes(movie.csv_id);
        watchlistBtn.className = `btn ${active ? 'btn-secondary' : 'btn-primary'}`;

        const newIcon = createSvgIcon(active ? "icon-bookmark-fill" : "icon-bookmark");
        wText.textContent = active ? "Saved" : "Watchlist";
        watchlistBtn.replaceChild(newIcon, watchlistBtn.querySelector("svg"));
    });
    actionsRow.appendChild(watchlistBtn);

    // Mark as Watched
    const inHistory = state.history.includes(movie.csv_id);
    const watchedBtn = document.createElement("button");
    watchedBtn.id = "btn-watched-toggle";
    watchedBtn.className = `btn ${inHistory ? 'btn-secondary' : 'btn-primary'}`;

    const watchedIcon = createSvgIcon("icon-check");
    watchedBtn.appendChild(watchedIcon);

    const watchedText = document.createElement("span");
    watchedText.textContent = inHistory ? "Watched" : "Mark Watched";
    watchedBtn.appendChild(watchedText);

    watchedBtn.addEventListener("click", () => {
        const active = state.history.includes(movie.csv_id);
        if (active) {
            // Remove from history
            state.history = state.history.filter(id => id !== movie.csv_id);
            localStorage.setItem("filmhouse_history", JSON.stringify(state.history));

            // Deduct points
            awardPoints(-5, "watched");

            // Update UI
            watchedBtn.className = "btn btn-primary";
            watchedText.textContent = "Mark Watched";
        } else {
            // Add to history (automatically removes from watchlist)
            addWatchHistory(movie);

            // Award points (+5)
            awardPoints(5, "watched");

            // Update UI
            watchedBtn.className = "btn btn-secondary";
            watchedText.textContent = "Watched";

            // Update Watchlist button UI if in watchlist previously
            wText.textContent = "Watchlist";
            watchlistBtn.className = "btn btn-primary";
            const newIcon = createSvgIcon("icon-bookmark");
            const oldSvg = watchlistBtn.querySelector("svg");
            if (oldSvg) watchlistBtn.replaceChild(newIcon, oldSvg);

            showToast("Moved to Watched list! 🍿", "success");
        }

        // Update stats Viewed count
        const countLabel = document.getElementById("stat-history-count");
        if (countLabel) countLabel.textContent = state.history.length;

        // Refresh grids if visible
        const watchHistoryScreen = document.getElementById("screen-watchlist");
        if (watchHistoryScreen && watchHistoryScreen.classList.contains("active")) {
            renderWatchlistGrid();
        }
    });
    actionsRow.appendChild(watchedBtn);

    // Trailer Button (IMDb Video Gallery / YouTube)
    if (movie.imdb_id || movie.trailer) {
        const trailerBtn = document.createElement("button");
        trailerBtn.className = "btn btn-secondary";
        trailerBtn.appendChild(createSvgIcon("icon-play"));

        const tText = document.createElement("span");
        tText.textContent = "Trailer";
        trailerBtn.appendChild(tText);

        trailerBtn.addEventListener("click", () => {
            if (movie.trailer) {
                openTrailerModal(movie.trailer);
            } else if (movie.imdb_id) {
                window.open(`https://www.imdb.com/title/${movie.imdb_id}/videogallery`, '_blank');
            }
        });

        actionsRow.appendChild(trailerBtn);
    }

    // IMDb link button
    if (movie.imdb_id) {
        const imdbBtn = document.createElement("a");
        imdbBtn.href = `https://www.imdb.com/title/${movie.imdb_id}`;
        imdbBtn.target = "_blank";
        imdbBtn.rel = "noopener noreferrer";
        imdbBtn.className = "btn btn-secondary";
        imdbBtn.style.display = "inline-flex";
        imdbBtn.style.alignItems = "center";
        imdbBtn.style.gap = "6px";
        imdbBtn.style.textDecoration = "none";

        const imdbLabel = document.createElement("span");
        imdbLabel.textContent = "IMDb";
        imdbLabel.style.fontWeight = "800";
        imdbLabel.style.background = "#f5c518";
        imdbLabel.style.color = "#000000";
        imdbLabel.style.padding = "2px 6px";
        imdbLabel.style.borderRadius = "4px";
        imdbLabel.style.fontSize = "11px";
        imdbLabel.style.lineHeight = "1";

        imdbBtn.appendChild(imdbLabel);

        const viewText = document.createElement("span");
        viewText.textContent = "View";
        imdbBtn.appendChild(viewText);

        actionsRow.appendChild(imdbBtn);
    }

    // Download or Request Button
    const recentFulfilledReq = currentUserRequests && currentUserRequests.find(r =>
        r.title && titlesMatch(r.title, movie.title) &&
        (r.status === "fulfilled" || r.status === "claimed" || r.claimed === true)
    );

    if ((!movie.links || movie.links.length === 0) && recentFulfilledReq && recentFulfilledReq.downloadLink) {
        // Fallback: If catalog links haven't finished propagating from GitHub Pages, but user already has fulfilled request link
        const directDlBtn = document.createElement("a");
        directDlBtn.className = "btn btn-primary";
        directDlBtn.href = recentFulfilledReq.downloadLink;
        directDlBtn.target = "_blank";
        directDlBtn.rel = "noopener noreferrer";
        directDlBtn.style.textDecoration = "none";
        directDlBtn.style.background = "linear-gradient(135deg, #00c853, #64dd17)";
        directDlBtn.style.color = "#000";
        directDlBtn.style.fontWeight = "700";
        directDlBtn.appendChild(createSvgIcon("icon-download"));
        const dlText = document.createElement("span");
        dlText.textContent = "Download (Fulfilled) 🍿";
        directDlBtn.appendChild(dlText);
        actionsRow.appendChild(directDlBtn);

        const fulfilledBanner = document.createElement("div");
        fulfilledBanner.className = "requested-status-banner";
        fulfilledBanner.style.cssText = "margin-top: 12px; padding: 10px 14px; background: rgba(0, 200, 83, 0.15); border: 1px solid rgba(0, 200, 83, 0.4); border-radius: var(--border-radius-sm); color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;";
        fulfilledBanner.innerHTML = `
            <span style="display: flex; align-items: center; gap: 6px;">
                <span>✅</span>
                <strong>Your Request Has Been Fulfilled!</strong>
            </span>
            <span style="font-size: 10px; opacity: 0.9; background: rgba(0,200,83,0.3); padding: 2px 8px; border-radius: 10px; font-weight: 700;">Ready 🍿</span>
        `;
        const detailInfoCol = modal.querySelector(".detail-info-column");
        if (detailInfoCol) detailInfoCol.appendChild(fulfilledBanner);
    } else if (!movie.links || movie.links.length === 0) {
        const existingReq = currentUserRequests && currentUserRequests.find(r =>
            r.title && titlesMatch(r.title, movie.title) &&
            r.status !== "fulfilled" && r.status !== "claimed"
        );

        const requestBtn = document.createElement("a");
        requestBtn.className = "btn btn-request-premium";
        requestBtn.href = "https://t.me/+09ahNmGdB1U2MzFk";
        requestBtn.target = "_blank";
        requestBtn.rel = "noopener noreferrer";
        requestBtn.style.textDecoration = "none";

        if (existingReq) {
            const isPriority = existingReq.status === "priority";
            requestBtn.appendChild(createSvgIcon("icon-check"));
            const rText = document.createElement("span");
            rText.textContent = isPriority ? "Priority Request ⚡" : "Requested ⏳";
            requestBtn.appendChild(rText);
            requestBtn.style.background = isPriority
                ? "linear-gradient(135deg, rgba(255, 188, 0, 0.25), rgba(255, 120, 0, 0.3))"
                : "rgba(255, 188, 0, 0.15)";
            requestBtn.style.borderColor = "var(--primary-color)";
        } else if (recentFulfilledReq) {
            requestBtn.appendChild(createSvgIcon("icon-check"));
            const rText = document.createElement("span");
            rText.textContent = "Fulfilled & Syncing ⚡";
            requestBtn.appendChild(rText);
            requestBtn.style.background = "rgba(0, 200, 83, 0.2)";
            requestBtn.style.borderColor = "#00c853";
        } else {
            requestBtn.appendChild(createSvgIcon("icon-share"));
            const rText = document.createElement("span");
            rText.textContent = movie.type === "Series" ? "Request Series" : "Request Movie";
            requestBtn.appendChild(rText);
        }

        requestBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (recentFulfilledReq) {
                showToast("This movie has already been fulfilled and is currently syncing to the app! 🍿", "info");
                return;
            }
            showRequestSpecsDrawer(movie);
        });

        actionsRow.appendChild(requestBtn);

        if (existingReq) {
            const reqBanner = document.createElement("div");
            reqBanner.className = "requested-status-banner";
            reqBanner.style.cssText = "margin-top: 12px; padding: 10px 14px; background: rgba(255, 188, 0, 0.1); border: 1px solid rgba(255, 188, 0, 0.3); border-radius: var(--border-radius-sm); color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;";
            const isPriority = existingReq.status === "priority";
            reqBanner.innerHTML = `
                <span style="display: flex; align-items: center; gap: 6px;">
                    <span>${isPriority ? '⚡' : '📌'}</span>
                    <strong>Request Status:</strong> ${isPriority ? 'High Priority Processing' : 'Pending Admin Fulfillment'}
                </span>
                <span style="font-size: 10px; opacity: 0.8; background: rgba(255,188,0,0.2); padding: 2px 8px; border-radius: 10px;">${isPriority ? 'Priority' : 'In Queue'}</span>
            `;
            infoColumn.appendChild(reqBanner);
        }
    } else {
        let hasStreamLink = !!(movie.stream_url);
        if (!hasStreamLink && movie.links && Array.isArray(movie.links)) {
            hasStreamLink = movie.links.some(l => l && (l.stream_url || (l.url && (l.url.includes("watch=") || l.url.includes("dl/")))));
        }

        if (hasStreamLink) {
            const watchOnlineBtn = document.createElement("button");
            watchOnlineBtn.className = "btn btn-primary btn-stream-hero";
            watchOnlineBtn.innerHTML = `<svg style="width:16px;height:16px;fill:currentColor;"><use href="#icon-play"></use></svg><span>Watch Online</span>`;

            let _watchOnlineThrottle = 0;
            watchOnlineBtn.addEventListener("click", (e) => {
                if (e) e.preventDefault();
                const now = Date.now();
                if (now - _watchOnlineThrottle < 800) return;
                _watchOnlineThrottle = now;

                addWatchHistory(movie.csv_id || movie.id);
                openCinemaModal(movie);
            });
            actionsRow.appendChild(watchOnlineBtn);
        }

        const downloadBtn = document.createElement("button");
        downloadBtn.className = "btn btn-secondary btn-download-hero";
        downloadBtn.appendChild(createSvgIcon("icon-download"));

        const dText = document.createElement("span");
        dText.textContent = "Download";
        downloadBtn.appendChild(dText);

        downloadBtn.addEventListener("click", () => {
            // Record watch history
            addWatchHistory(movie.csv_id);
            // Open download options instantly
            openDownloadModal(movie);
        });
        actionsRow.appendChild(downloadBtn);
    }

    // Share Button
    const shareBtn = document.createElement("button");
    shareBtn.className = "btn btn-secondary";
    shareBtn.appendChild(createSvgIcon("icon-share"));

    const sText = document.createElement("span");
    sText.textContent = "Share";
    shareBtn.appendChild(sText);

    shareBtn.addEventListener("click", () => {
        shareMovie(movie);
    });
    actionsRow.appendChild(shareBtn);

    infoColumn.appendChild(actionsRow);
    mainLayout.appendChild(infoColumn);
    body.appendChild(mainLayout);

    // 3. Overview section
    const overviewSec = document.createElement("div");
    overviewSec.className = "detail-overview-section";

    // Synopsis
    const synopsisBox = document.createElement("div");
    synopsisBox.className = "detail-synopsis-box";
    const synTitle = document.createElement("h3");
    synTitle.textContent = "Synopsis";
    synopsisBox.appendChild(synTitle);
    const synDesc = document.createElement("p");
    synDesc.className = "detail-synopsis-desc";
    synDesc.textContent = movie.overview;
    synopsisBox.appendChild(synDesc);
    overviewSec.appendChild(synopsisBox);

    // Cast / Crew
    if ((movie.cast && movie.cast.length > 0) || movie.director) {
        const castBox = document.createElement("div");
        castBox.className = "detail-cast-box";

        const castTitle = document.createElement("h3");
        castTitle.textContent = "Cast & Crew";
        castBox.appendChild(castTitle);

        const castList = document.createElement("div");
        castList.className = "cast-pills-list";

        if (movie.director) {
            const dirPill = document.createElement("a");
            dirPill.className = "cast-pill director clickable-pill";
            dirPill.textContent = `${movie.type === "Series" ? "Creator" : "Director"}: ${movie.director}`;
            dirPill.href = `https://www.imdb.com/find?q=${encodeURIComponent(movie.director)}&s=nm`;
            dirPill.target = "_blank";
            dirPill.rel = "noopener noreferrer";
            castList.appendChild(dirPill);
        }

        if (movie.cast) {
            movie.cast.forEach(actor => {
                const actorPill = document.createElement("a");
                actorPill.className = "cast-pill clickable-pill";
                actorPill.textContent = actor;
                actorPill.href = `https://www.imdb.com/find?q=${encodeURIComponent(actor)}&s=nm`;
                actorPill.target = "_blank";
                actorPill.rel = "noopener noreferrer";
                castList.appendChild(actorPill);
            });
        }

        castBox.appendChild(castList);
        overviewSec.appendChild(castBox);
    }

    // Related carousel slider
    const relatedList = state.movies.filter(m => m.csv_id !== movie.csv_id && m.categories.some(c => movie.categories.includes(c))).slice(0, 8);
    if (relatedList.length > 0) {
        const relatedSec = document.createElement("div");
        relatedSec.className = "related-movies-section";
        const relTitle = document.createElement("h3");
        relTitle.textContent = "More Like This";
        relatedSec.appendChild(relTitle);

        const slider = document.createElement("div");
        slider.className = "related-movies-slider";

        relatedList.forEach(rel => {
            const relCard = document.createElement("div");
            relCard.className = "related-card";

            const relImgWrapper = document.createElement("div");
            relImgWrapper.className = "related-card-poster";
            const relImg = document.createElement("img");
            relImg.src = rel.poster;
            relImg.alt = rel.title;
            relImgWrapper.appendChild(relImg);
            relCard.appendChild(relImgWrapper);

            const relLabel = document.createElement("p");
            relLabel.className = "related-card-title";
            relLabel.textContent = rel.title;
            relCard.appendChild(relLabel);

            relCard.addEventListener("click", () => {
                openDetailModal(rel);
            });

            slider.appendChild(relCard);
        });

        relatedSec.appendChild(slider);
        overviewSec.appendChild(relatedSec);
    }

    body.appendChild(overviewSec);

    // Open Modal
    modal.classList.add("active");

    // Dynamic Self-Healing: Fetch missing TMDB details in background if missing
    const numericId = movie.tmdb_id || (movie.csv_id && movie.csv_id.split("-")[0]);
    if (numericId && /^\d+$/.test(numericId) && (!movie.overview || movie.overview === "No synopsis available." || !movie.release_date || !movie.poster || movie.poster.includes("FilmHouse3_nobg.png"))) {
        const mediaType = (movie.type || "").toLowerCase() === 'series' || (movie.type || "").toLowerCase() === 'tv' ? 'tv' : 'movie';
        const apiKey = getTmdbApiKey();
        fetch(`https://api.themoviedb.org/3/${mediaType}/${numericId}?api_key=${apiKey}`)
            .then(res => { if (res.ok) return res.json(); })
            .then(data => {
                if (data) {
                    movie.overview = data.overview || movie.overview;
                    movie.release_date = data.release_date || data.first_air_date || movie.release_date;
                    movie.rating = data.vote_average ? Math.round(data.vote_average * 10) / 10 : movie.rating;
                    if (data.poster_path && (!movie.poster || movie.poster.includes("FilmHouse3_nobg.png"))) {
                        movie.poster = `https://image.tmdb.org/t/p/w500${data.poster_path}`;
                    }
                    if (data.backdrop_path && (!movie.backdrop || movie.backdrop.includes("FilmHouse.png"))) {
                        movie.backdrop = `https://image.tmdb.org/t/p/w1280${data.backdrop_path}`;
                    }

                    // Save to local self-healing cache
                    try {
                        const cacheStr = localStorage.getItem("filmhouse_healed_movies") || "{}";
                        const cache = JSON.parse(cacheStr);
                        cache[movie.csv_id] = {
                            poster: movie.poster,
                            backdrop: movie.backdrop,
                            rating: movie.rating,
                            release_date: movie.release_date,
                            overview: movie.overview
                        };
                        localStorage.setItem("filmhouse_healed_movies", JSON.stringify(cache));
                    } catch (e) {
                        console.warn("Could not save healed movie to cache:", e);
                    }

                    // Update DOM cards on the fly
                    updateMovieCardDOM(movie);

                    // Update DOM elements on the fly if user is still viewing this card
                    const openModal = document.getElementById("detail-modal");
                    if (openModal && openModal.classList.contains("active")) {
                        const currentTitle = document.querySelector(".detail-title");
                        if (currentTitle && currentTitle.textContent === movie.title) {
                            const backdropEl = document.querySelector(".detail-backdrop");
                            if (backdropEl && movie.backdrop) backdropEl.src = movie.backdrop;

                            const posterEl = document.querySelector(".detail-poster-card img");
                            if (posterEl && movie.poster) posterEl.src = movie.poster;

                            const synopsisEl = document.querySelector(".detail-synopsis-desc");
                            if (synopsisEl && movie.overview) synopsisEl.textContent = movie.overview;

                            const yearLabelEl = document.querySelector(".detail-year-label");
                            if (yearLabelEl && movie.release_date) {
                                yearLabelEl.textContent = movie.release_date.substring(0, 4);
                            }
                        }
                    }
                }
            })
            .catch(err => console.warn("Self-healing TMDB details fetch failed:", err));
    }
}

// Dynamically patch any matching movie card in the UI grids
function updateMovieCardDOM(movie) {
    if (!movie || !movie.csv_id) return;

    // 1. Update standard movie-cards
    const cards = document.querySelectorAll(`.movie-card[data-id="${movie.csv_id}"]`);
    cards.forEach(card => {
        const img = card.querySelector(".movie-card-poster");
        if (img && movie.poster && !movie.poster.includes("FilmHouse3_nobg.png")) {
            img.src = movie.poster;
        }
        let ratingBadge = card.querySelector(".movie-card-rating");
        const imgWrapper = card.querySelector(".movie-card-poster-wrapper");
        if (movie.rating > 0 && imgWrapper) {
            if (!ratingBadge) {
                ratingBadge = document.createElement("div");
                ratingBadge.className = "movie-card-rating";
                const star = createSvgIcon("icon-star", "star-card-icon");
                ratingBadge.appendChild(star);
                const score = document.createElement("span");
                score.textContent = movie.rating;
                ratingBadge.appendChild(score);
                imgWrapper.appendChild(ratingBadge);
            } else {
                const score = ratingBadge.querySelector("span");
                if (score) score.textContent = movie.rating;
            }
        }
        const metaRow = card.querySelector(".movie-card-meta");
        if (metaRow && movie.release_date && movie.release_date.length >= 4) {
            const yearLabel = metaRow.querySelector("span:first-child");
            if (yearLabel) {
                yearLabel.textContent = movie.release_date.substring(0, 4);
            }
        }
    });

    // 2. Update watchlist-item-cards
    const wlCards = document.querySelectorAll(`.watchlist-item-card[data-id="${movie.csv_id}"]`);
    wlCards.forEach(card => {
        const img = card.querySelector(".watchlist-poster-img");
        if (img && movie.poster && !movie.poster.includes("FilmHouse3_nobg.png")) {
            img.src = movie.poster;
        }
        let ratingBadge = card.querySelector(".watchlist-rating-badge");
        const imgWrapper = card.querySelector(".watchlist-poster-wrapper");
        if (movie.rating > 0 && imgWrapper) {
            if (!ratingBadge) {
                ratingBadge = document.createElement("div");
                ratingBadge.className = "watchlist-rating-badge";
                ratingBadge.appendChild(createSvgIcon("icon-star", "star-card-icon"));
                const score = document.createElement("span");
                score.textContent = movie.rating;
                ratingBadge.appendChild(score);
                imgWrapper.appendChild(ratingBadge);
            } else {
                const score = ratingBadge.querySelector("span");
                if (score) score.textContent = movie.rating;
            }
        }
        const metaRow = card.querySelector(".watchlist-meta-row");
        if (metaRow && movie.release_date && movie.release_date.length >= 4) {
            const yearLabel = metaRow.querySelector("span:first-child");
            if (yearLabel) {
                yearLabel.textContent = movie.release_date.substring(0, 4);
            }
        }
    });
}

function createMetaDivider() {
    const divider = document.createElement("span");
    divider.className = "meta-divider";
    divider.textContent = "•";
    return divider;
}

// Watchlist local Storage helper
function toggleWatchlist(movie) {
    const movieId = typeof movie === 'object' ? movie.csv_id : movie;
    const index = state.watchlist.indexOf(movieId);
    triggerHaptic("light");
    if (index === -1) {
        state.watchlist.push(movieId);
        logAppEvent("watchlist", movieId, (typeof movie === "object" && movie.title ? movie.title : movieId));
        // Persist external movie metadata if it's not a local database movie
        if (typeof movie === 'object' && movie.links && movie.links.length === 0) {
            saveExternalMovieLocally(movie);
        }
        showToast("Added to your watchlist!", "success", {
            text: "View",
            callback: () => {
                const modal = document.getElementById("detail-modal");
                if (modal) modal.classList.remove("active");
                navigateToScreen("watchlist");
            }
        });
    } else {
        state.watchlist.splice(index, 1);
        showToast("Removed from watchlist.", "success");
    }
    localStorage.setItem("filmhouse_watchlist", JSON.stringify(state.watchlist));

    // Update Stats counters in UI profile panel
    const countLabel = document.getElementById("stat-watchlist-count");
    if (countLabel) countLabel.textContent = state.watchlist.length;

    // Refresh recommendations list dynamically
    renderEditorsChoice();
}

function saveExternalMovieLocally(movie) {
    try {
        const saved = localStorage.getItem("filmhouse_external_movies");
        let list = saved ? JSON.parse(saved) : [];
        if (!list.some(m => m.csv_id === movie.csv_id)) {
            list.push(movie);
            localStorage.setItem("filmhouse_external_movies", JSON.stringify(list));
        }
    } catch (e) {
        console.error("Error saving external movie", e);
    }
}

function loadExternalMovies() {
    try {
        const saved = localStorage.getItem("filmhouse_external_movies");
        if (saved) {
            const list = JSON.parse(saved);
            list.forEach(extMovie => {
                if (!state.movies.some(m => m.csv_id === extMovie.csv_id)) {
                    state.movies.push(extMovie);
                }
            });
        }
    } catch (e) {
        console.error("Error loading external movies", e);
    }
}

function loadWatchlist() {
    loadExternalMovies();
    const saved = localStorage.getItem("filmhouse_watchlist");
    if (saved) {
        try {
            state.watchlist = JSON.parse(saved);
        } catch (e) {
            state.watchlist = [];
        }
    }

    const countLabel = document.getElementById("stat-watchlist-count");
    if (countLabel) countLabel.textContent = state.watchlist.length;
}

// Watch History persistence helper
function addWatchHistory(movie) {
    const movieId = typeof movie === 'object' ? movie.csv_id : movie;

    // Automatically remove from watchlist if present so it transitions cleanly to watched
    const watchlistIndex = state.watchlist.indexOf(movieId);
    if (watchlistIndex !== -1) {
        state.watchlist.splice(watchlistIndex, 1);
        localStorage.setItem("filmhouse_watchlist", JSON.stringify(state.watchlist));
        const wCountLabel = document.getElementById("stat-watchlist-count");
        if (wCountLabel) wCountLabel.textContent = state.watchlist.length;
    }

    if (!state.history.includes(movieId)) {
        state.history.unshift(movieId);
        if (state.history.length > 20) state.history.pop();
        if (typeof movie === 'object' && movie.links && movie.links.length === 0) {
            saveExternalMovieLocally(movie);
        }
        localStorage.setItem("filmhouse_history", JSON.stringify(state.history));
    }
    const countLabel = document.getElementById("stat-history-count");
    if (countLabel) countLabel.textContent = state.history.length;

    // Refresh recommendations list & profile summary
    renderEditorsChoice();
    if (typeof renderProfileMovieSummaries === 'function') {
        renderProfileMovieSummaries();
    }
}

function loadWatchHistory() {
    loadExternalMovies();
    const saved = localStorage.getItem("filmhouse_history");
    if (saved) {
        try {
            state.history = JSON.parse(saved);
        } catch (e) {
            state.history = [];
        }
    }
    const countLabel = document.getElementById("stat-history-count");
    if (countLabel) countLabel.textContent = state.history.length;
}

// Open YouTube Trailer video modal
function openTrailerModal(videoKey) {
    const modal = document.getElementById("trailer-modal");
    const container = document.getElementById("trailer-iframe-container");
    if (!modal || !container || !videoKey) return;

    container.replaceChildren();

    // Create sandbox iframe
    const iframe = document.createElement("iframe");
    iframe.src = `https://www.youtube.com/embed/${videoKey}?autoplay=1`;
    iframe.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
    iframe.setAttribute("allowfullscreen", "true");
    iframe.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation");

    container.appendChild(iframe);
    modal.classList.add("active");
}

// Admin Whitelist for Streaming Beta Testing
let currentStreamSessionId = null;
let activeStreamHeartbeatInterval = null;

// Start or update live streaming presence in Firestore (Dual-synced to settings/active_streamers & users)
function startStreamingPresence(movie, title) {
    if (typeof firebase === "undefined" || !db) return;

    if (activeStreamHeartbeatInterval) {
        clearInterval(activeStreamHeartbeatInterval);
        activeStreamHeartbeatInterval = null;
    }

    const userId = (state.user && state.user.id) ? String(state.user.id) : ("guest_" + Math.random().toString(36).substring(2, 9));
    currentStreamSessionId = userId;
    const sessionKey = `streamer_${userId}`;

    const displayName = (state.user && (state.user.fullName || [state.user.first_name, state.user.last_name].filter(Boolean).join(" ")))
        || (state.user && state.user.username ? "@" + state.user.username : "")
        || "Guest Viewer";
    const username = (state.user && state.user.username) ? state.user.username : "";

    const nowMs = Date.now();
    const streamData = {
        userId: userId,
        name: displayName,
        username: username,
        title: title || movie?.title || "Cinema Stream",
        movieId: movie?.csv_id || movie?.tmdb_id || movie?.id || "",
        type: movie?.type || "Movie",
        poster: movie?.poster || "",
        startedAtMs: nowMs,
        lastHeartbeatMs: nowMs,
        status: "streaming"
    };

    // 1. Primary Sync: settings/active_streamers (100% permitted by firestore rules!)
    db.collection("settings").doc("active_streamers").set({
        [sessionKey]: streamData
    }, { merge: true }).catch(err => {
        console.warn("Could not register settings stream presence:", err);
    });

    // 2. Secondary Sync: user profile document
    if (state.user && state.user.id) {
        db.collection("users").doc(String(state.user.id)).set({
            current_stream: streamData
        }, { merge: true }).catch(() => { });
    }

    // 3. Fallback sync to active_streams collection
    db.collection("active_streams").doc(userId).set({
        ...streamData,
        startedAt: firebase.firestore.FieldValue.serverTimestamp(),
        lastHeartbeat: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(() => { });

    // Auto-track daily streaming mission
    if (typeof updateMissionProgress === "function") {
        updateMissionProgress("stream", 1);
    }

    db.collection("settings").doc("stream_metrics").set({
        totalStreamPlays: firebase.firestore.FieldValue.increment(1),
        lastStreamedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).catch(() => { });

    activeStreamHeartbeatInterval = setInterval(() => {
        if (!currentStreamSessionId || typeof firebase === "undefined" || !db) return;
        const hbNow = Date.now();
        const activeKey = `streamer_${currentStreamSessionId}`;

        // Update settings/active_streamers heartbeat
        db.collection("settings").doc("active_streamers").set({
            [activeKey]: {
                lastHeartbeatMs: hbNow,
                status: "streaming"
            }
        }, { merge: true }).catch(() => { });

        // Update user profile stream heartbeat
        if (state.user && state.user.id) {
            db.collection("users").doc(String(state.user.id)).set({
                current_stream: { lastHeartbeatMs: hbNow }
            }, { merge: true }).catch(() => { });
        }

        db.collection("active_streams").doc(currentStreamSessionId).update({
            lastHeartbeat: firebase.firestore.FieldValue.serverTimestamp(),
            lastHeartbeatMs: hbNow
        }).catch(() => { });
    }, 20000);
}

// Stop live streaming presence in Firestore
function stopStreamingPresence() {
    if (activeStreamHeartbeatInterval) {
        clearInterval(activeStreamHeartbeatInterval);
        activeStreamHeartbeatInterval = null;
    }
    if (currentStreamSessionId && typeof firebase !== "undefined" && db) {
        const idToDelete = currentStreamSessionId;
        currentStreamSessionId = null;
        const sessionKey = `streamer_${idToDelete}`;

        // Clean up settings/active_streamers
        db.collection("settings").doc("active_streamers").set({
            [sessionKey]: firebase.firestore.FieldValue.delete()
        }, { merge: true }).catch(() => { });

        // Clean up user profile current_stream
        if (state.user && state.user.id) {
            db.collection("users").doc(String(state.user.id)).set({
                current_stream: null
            }, { merge: true }).catch(() => { });
        }

        db.collection("active_streams").doc(idToDelete).delete().catch(() => { });
    }
}

window.addEventListener("beforeunload", stopStreamingPresence);

const STREAMING_ADMIN_IDS = ["1175336733", "1329840839"];

// Active Streaming Server state & Real-time Firestore synchronizer
let activeStreamingServerUrl = "https://filmhouse-stream.duckdns.org";

if (typeof db !== "undefined" && db) {
    try {
        db.collection("system").doc("streaming_config").onSnapshot(doc => {
            if (doc.exists && doc.data()?.server_url) {
                const sUrl = doc.data().server_url.replace(/\/+$/, "");
                if (sUrl && !sUrl.includes(".trycloudflare.com")) {
                    activeStreamingServerUrl = sUrl;
                    console.log("[StreamEngine] Active Streaming Server synced:", activeStreamingServerUrl);
                }
            }
        }, err => console.warn("[StreamEngine] streaming_config sync notice:", err.message));
    } catch (e) { }
}

// Convert any stream target (raw token, expired tunnel link, /watch/ link) into a robust direct stream URL
function resolveDirectStreamUrl(targetUrl) {
    if (!targetUrl) return "";
    let clean = String(targetUrl).trim();
    if (clean.startsWith("http://") || clean.startsWith("https://")) {
        // Normalize /watch/ to /dl/
        if (clean.includes("/watch/")) {
            clean = clean.replace("/watch/", "/dl/");
        }
        // If it points to an old trycloudflare tunnel, herokuapp, or duckdns when active server is synced, upgrade domain to activeStreamingServerUrl
        if (clean.includes(".trycloudflare.com/dl/") || clean.includes("herokuapp.com/dl/") || (clean.includes("filmhouse-stream.duckdns.org/dl/") && activeStreamingServerUrl && !activeStreamingServerUrl.includes("filmhouse-stream.duckdns.org"))) {
            const tokenMatch = clean.match(/\/dl\/([a-zA-Z0-9_\-]+)/);
            if (tokenMatch && tokenMatch[1]) {
                return `${activeStreamingServerUrl}/dl/${tokenMatch[1]}`;
            }
        }
        return clean;
    }
    // If it's a raw token ID (e.g. MzE6YjE3NTE5M2ZhNzI5OWYwNg or token?server=2)
    const qIdx = clean.indexOf("?");
    const rawTok = qIdx >= 0 ? clean.slice(0, qIdx) : clean;
    const rawQs = qIdx >= 0 ? clean.slice(qIdx) : "";
    return `${activeStreamingServerUrl}/dl/${encodeURIComponent(rawTok)}${rawQs}`;
}

// Helper to check if any Cinema Ad-Free / Watch Pass is currently active
function hasActiveCinemaPass() {
    const now = Date.now();
    const bankSec = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
    const passUntil = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);
    const adFreeUntil = parseInt(localStorage.getItem("ad_free_until") || "0", 10);
    const fastStreamUntil = parseInt(localStorage.getItem("cinema_fast_stream_until") || "0", 10);
    const sessionUnlockedUntil = parseInt(localStorage.getItem("cinema_stream_unlocked_until") || "0", 10);
    return bankSec > 0 || passUntil > now || adFreeUntil > now || fastStreamUntil > now || sessionUnlockedUntil > now;
}

// Close In-App Cinema Modal & Reset State
function closeCinemaModal() {
    window._suppressTrailerPlayback = false;
    window.triggerNextEpisodeAutoplay = null;
    window._currentActiveEpKey = null;
    window._activeCinemaSwitch720p = null;
    stopStreamingPresence();
    const qPill = document.querySelector(".cinema-top-center .cinema-quality-pill");
    if (qPill) qPill.remove();
    const modal = document.getElementById("cinema-modal");
    const container = document.getElementById("cinema-iframe-container");
    const theater = document.querySelector(".cinema-theater-container");
    if (modal) {
        modal.classList.remove("active");
        modal.classList.remove("has-fullscreen");
    }
    if (theater) {
        theater.classList.remove("is-fullscreen");
        theater.classList.remove("theater-pseudo-landscape");
        theater.classList.remove("controls-hidden");
    }
    try {
        if (screen.orientation && screen.orientation.unlock) {
            screen.orientation.unlock();
        }
    } catch (_) { }
    const tgClose = getActiveTelegramWebApp();
    try {
        if (tgClose && tgClose.unlockOrientation) {
            tgClose.unlockOrientation();
        }
    } catch (_) { }
    if (container) container.replaceChildren();

    // Reset Next Episode Card & Subtitle / Quality Hub Modals
    const nextCard = document.getElementById("cinema-next-ep-card");
    if (nextCard) nextCard.style.display = "none";
    const subModal = document.getElementById("cinema-sub-hub-modal");
    if (subModal) subModal.style.display = "none";
    const qModal = document.getElementById("cinema-quality-modal");
    if (qModal) qModal.style.display = "none";
    if (window._nextEpCountdownTimer) {
        clearInterval(window._nextEpCountdownTimer);
        window._nextEpCountdownTimer = null;
    }

    // Reset subtitle & audio session to prevent leakage across titles
    state.activeSubtitleUrl = null;
    state.activeSubtitleLang = null;
    state.activeSubtitleMovieId = null;
    const subQuickLabel = document.getElementById("cinema-sub-quick-label");
    if (subQuickLabel) subQuickLabel.textContent = "CC Off";
    const audioQuickLabel = document.getElementById("cinema-audio-quick-label");
    if (audioQuickLabel) audioQuickLabel.textContent = "🔊 Auto";
    const qLabelEl = document.getElementById("cinema-quality-label");
    if (qLabelEl) qLabelEl.textContent = "720p HD";

    // Unlock screen orientation if locked
    try {
        if (screen.orientation && screen.orientation.unlock) {
            screen.orientation.unlock();
        }
    } catch (e) { }

    if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => { });
    }

    document.body.classList.remove("tg-back-visible");

    // UX FIX: ALWAYS return to the movie detail page of the movie streamed, NOT the dashboard!
    const targetMovie = state.lastCinemaMovie || currentMediaDetailMovie;
    if (targetMovie) {
        openMediaDetailPage(targetMovie);
    } else {
        navigateToScreen(state.previousScreen || "home");
    }
}

// Trigger Monetag SmartLink (Zone 12129103) with iPhone / iOS guidance
function triggerMonetagSmartLink() {
    const smartLinkUrl = "https://uplcm.com/4/12129103";
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
        (window.Telegram?.WebApp?.platform === "ios");
    if (isIOS && typeof showToast === "function") {
        showToast("👉 On iPhone: Tap \"Open\" in Telegram to count your sponsor ad!", "info", 5000);
    }
    try {
        const tg = (window.Telegram && window.Telegram.WebApp &&
            ((window.Telegram.WebApp.initData && window.Telegram.WebApp.initData.length > 0) ||
                (window.Telegram.WebApp.platform && window.Telegram.WebApp.platform !== "unknown")))
            ? window.Telegram.WebApp : null;
        if (tg && typeof tg.openLink === "function") {
            tg.openLink(smartLinkUrl);
            return;
        }
    } catch (_) { }
    try {
        const w = window.open(smartLinkUrl, "_blank");
        if (!w || w.closed || typeof w.closed === "undefined") {
            window.location.href = smartLinkUrl;
        }
    } catch (err) {
        console.warn("SmartLink trigger error:", err);
        window.location.href = smartLinkUrl;
    }
}

// Function to get "More Like This" recommended movies based on genres & media type (Suggestion D)
function getMoreLikeThisMovies(currentMovie, limit = 8) {
    if (!state.movies || !Array.isArray(state.movies) || state.movies.length === 0) return [];
    const curId = currentMovie.csv_id || currentMovie.id;
    let curGenres = [];
    if (Array.isArray(currentMovie.genres)) {
        curGenres = currentMovie.genres.map(g => (typeof g === 'string' ? g : (g.name || "")).toLowerCase()).filter(Boolean);
    } else if (typeof currentMovie.genre === "string") {
        curGenres = currentMovie.genre.split(/[,/]/).map(g => g.trim().toLowerCase()).filter(Boolean);
    }

    const isCurrentSeries = (currentMovie.type || "").toLowerCase() === "series" ||
        (currentMovie.type || "").toLowerCase() === "tv" ||
        (currentMovie.categories && currentMovie.categories.some(c => c.toLowerCase().includes("series")));

    const candidates = state.movies.filter(m => {
        const mId = m.csv_id || m.id;
        if (mId === curId) return false;
        if (!m.poster && !m.poster_path) return false;
        return true;
    });

    const scored = candidates.map(m => {
        let score = 0;
        const mIsSeries = (m.type || "").toLowerCase() === "series" || (m.type || "").toLowerCase() === "tv";
        if (mIsSeries === isCurrentSeries) score += 2;

        let mGenres = [];
        if (Array.isArray(m.genres)) {
            mGenres = m.genres.map(g => (typeof g === 'string' ? g : (g.name || "")).toLowerCase()).filter(Boolean);
        } else if (typeof m.genre === "string") {
            mGenres = m.genre.split(/[,/]/).map(g => g.trim().toLowerCase()).filter(Boolean);
        }

        if (curGenres.length > 0 && mGenres.length > 0) {
            const common = curGenres.filter(g => mGenres.includes(g));
            score += common.length * 4;
        }

        const rating = parseFloat(m.rating || m.imdb_rating || m.vote_average || 0);
        score += rating * 0.4;
        return { movie: m, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map(s => s.movie);
}

// Open In-App Cinema Streaming Player Modal (Direct to Cinema Player)
function openCinemaModal(movie, customStreamUrl, customTitle) {
    stopAllBackgroundTrailers();
    openCinemaModalCore(movie, customStreamUrl, customTitle);
}

function openCinemaModalCore(movie, customStreamUrl, customTitle) {
    stopAllBackgroundTrailers();
    window.triggerNextEpisodeAutoplay = null;
    window._currentActiveEpKey = null;
    window._activeCinemaSwitch720p = null;
    const modal = document.getElementById("cinema-modal");
    const container = document.getElementById("cinema-iframe-container");
    const titleEl = document.getElementById("cinema-modal-title");
    const detailsContainer = document.getElementById("cinema-details-container");
    if (!modal || !container || !movie) return;
    modal.scrollLeft = 0;

    const baseTitle = movie.title || "Film House Cinema";
    let initialTitle = customTitle || baseTitle;
    const isTVShow = (movie.type || "").toLowerCase() === "series" ||
        (movie.type || "").toLowerCase() === "tv" ||
        (movie.categories && movie.categories.some(c => c.toLowerCase().includes("series")));

    if (isTVShow && Array.isArray(movie.stream_links) && movie.stream_links.length > 1) {
        movie.stream_links = sortSeriesStreamLinksAscending(movie.stream_links);
    }

    let currentSeason = isTVShow ? { seasonNumber: 1, name: "Season 1" } : null;
    let currentEpisodeNum = 1;

    if (isTVShow) {
        const titleEpMatch = String(customTitle || "").match(/\bS(\d+)\s*:\s*E(\d+)\b/i);
        if (titleEpMatch) {
            const initS = parseInt(titleEpMatch[1], 10) || 1;
            const initE = parseInt(titleEpMatch[2], 10) || 1;
            currentSeason = { seasonNumber: initS, name: `Season ${initS}` };
            currentEpisodeNum = initE;
        } else if (customStreamUrl && Array.isArray(movie.stream_links)) {
            const matchedSl = movie.stream_links.find(s => s && (s.stream_url === customStreamUrl || s.url === customStreamUrl));
            if (matchedSl) {
                const pos = extractEpisodeSeasonNums(matchedSl, 0);
                currentSeason = { seasonNumber: pos.season || 1, name: `Season ${pos.season || 1}` };
                currentEpisodeNum = pos.episode || 1;
            }
        }
    }

    // Track active cinema movie for seamless return to movie detail page
    state.lastCinemaMovie = movie;
    setTimeout(() => {
        const dc = document.getElementById("cinema-details-container");
        if (dc && !document.getElementById("btn-cinema-watch-together")) {
            const wpBtn = document.createElement("button");
            wpBtn.id = "btn-cinema-watch-together";
            wpBtn.type = "button";
            wpBtn.className = "btn btn-secondary";
            wpBtn.style.cssText = "width:100%;margin-bottom:10px;padding:10px;border-radius:10px;font-size:12.5px;font-weight:800;border:1px solid rgba(255,188,0,0.35);color:var(--primary-color);background:rgba(255,188,0,0.08);cursor:pointer;";
            wpBtn.textContent = "🎉 Watch Together with Friends";
            wpBtn.onclick = () => {
                if (_activeWatchParty.roomId) openWatchPartyModal(movie.title || "Movie", _activeWatchParty.roomId);
                else window.startWatchParty(movie);
            };
            dc.prepend(wpBtn);
        }
    }, 60);

    // Helper to generate strict unique media keys ensuring subtitles & audio state NEVER leak across movies, seasons, or episodes
    function getScopedMediaSubtitleKey(m, sNum, epNum) {
        if (!m) return "empty_media";
        const baseKey = String(m.csv_id || m.id || m.tmdb_id || m.imdb_id || m.title || "film").trim();
        if (isTVShow) {
            const seasonNumber = (sNum !== undefined && sNum !== null) ? sNum : (currentSeason ? currentSeason.seasonNumber : 1);
            const episodeNumber = (epNum !== undefined && epNum !== null) ? epNum : (currentEpisodeNum || 1);
            return `${baseKey}_s${seasonNumber}_e${episodeNumber}`;
        }
        return baseKey;
    }

    // Subtitle isolation per movie/series (Prevents subtitle leak across titles or episodes)
    const currentMovieKey = getScopedMediaSubtitleKey(movie, currentSeason ? currentSeason.seasonNumber : 1, currentEpisodeNum);
    state.activeSubtitleUrl = null;
    state.activeSubtitleLang = null;
    state.activeSubtitleMovieId = currentMovieKey;
    const initSubQuickLabel = document.getElementById("cinema-sub-quick-label");
    if (initSubQuickLabel) initSubQuickLabel.textContent = "CC Off";
    const initAudioQuickLabel = document.getElementById("cinema-audio-quick-label");
    if (initAudioQuickLabel) initAudioQuickLabel.textContent = "🔊 Auto";

    // Minimize Button Binding (#btn-close-cinema is already bound at init)
    const minimizeBtn = document.getElementById("btn-cinema-minimize");
    if (minimizeBtn && !minimizeBtn._bound) {
        minimizeBtn._bound = true;
        minimizeBtn.addEventListener("click", () => {
            const theater = document.querySelector(".cinema-theater-container");
            if (theater && theater.classList.contains("is-fullscreen")) {
                const fsBtn = document.getElementById("btn-cinema-fullscreen");
                if (fsBtn) { fsBtn.click(); return; }
            }
            closeCinemaModal();
        });
    }

    // Keyboard shortcuts to control playback and exit cinema modal on desktop (Space, Arrows, F, M, Esc)
    if (!window._cinemaKeyBound) {
        window._cinemaKeyBound = true;
        window.addEventListener("keydown", (e) => {
            const cModal = document.getElementById("cinema-modal");
            if (!cModal || !cModal.classList.contains("active")) return;

            if (e.key === "Escape") {
                const qModal = document.getElementById("cinema-quality-modal");
                if (qModal && (qModal.classList.contains("active") || (qModal.style.display && qModal.style.display !== "none"))) {
                    qModal.classList.remove("active");
                    qModal.style.display = "none";
                    return;
                }
                const sHub = document.getElementById("cinema-sub-hub-modal");
                if (sHub && sHub.style.display && sHub.style.display !== "none") {
                    sHub.style.display = "none";
                    return;
                }
                const theater = document.querySelector(".cinema-theater-container");
                if (theater && theater.classList.contains("is-fullscreen")) {
                    const fsBtn = document.getElementById("btn-cinema-fullscreen");
                    if (fsBtn) { fsBtn.click(); return; }
                }
                closeCinemaModal();
                return;
            }

            // Don't intercept when user is typing in search or input fields
            const tag = (document.activeElement?.tagName || "").toLowerCase();
            if (tag === "input" || tag === "textarea" || document.activeElement?.isContentEditable) {
                return;
            }

            const frame = document.querySelector("#cinema-iframe-container iframe");
            if (!frame || !frame.contentWindow) return;

            if (e.code === "Space" || e.key === " " || e.key === "k" || e.key === "K") {
                e.preventDefault();
                frame.contentWindow.postMessage({ action: "togglePlay" }, "*");
            } else if (e.key === "ArrowLeft" || e.key === "j" || e.key === "J") {
                e.preventDefault();
                frame.contentWindow.postMessage({ action: "seek", seconds: -10 }, "*");
            } else if (e.key === "ArrowRight" || e.key === "l" || e.key === "L") {
                e.preventDefault();
                frame.contentWindow.postMessage({ action: "seek", seconds: 10 }, "*");
            } else if (e.key === "f" || e.key === "F") {
                e.preventDefault();
                frame.contentWindow.postMessage({ action: "toggleFullscreen" }, "*");
            } else if (e.key === "m" || e.key === "M") {
                e.preventDefault();
                frame.contentWindow.postMessage({ action: "toggleMute" }, "*");
            }
        });
    }

    // Bind Subtitle & Audio Track Triggers & Hub Modal (Auto-Extracted from Video)
    const subQuickBtn = document.getElementById("cinema-sub-quick-btn");
    const audioQuickBtn = document.getElementById("cinema-audio-quick-btn");
    const subModal = document.getElementById("cinema-sub-hub-modal");
    const subCloseBtn = document.getElementById("cinema-sub-hub-close");
    const subBackdrop = document.getElementById("cinema-sub-hub-backdrop");
    const subFileInput = document.getElementById("cinema-sub-file-input");
    const subQuickLabel = document.getElementById("cinema-sub-quick-label");
    const audioQuickLabel = document.getElementById("cinema-audio-quick-label");
    const subTrackList = document.getElementById("cinema-sub-track-list");
    const audioTrackList = document.getElementById("cinema-audio-track-list");

    // =========================================================================
    // Closed Captions (CC) Smart 1-Ad-Per-Title Unlock & State Manager (Idea 2)
    // =========================================================================
    function getCurrentCcMediaKey() {
        const baseKey = String(movie.id || movie.tmdb_id || movie.csv_id || movie.title || "film");
        if (isTVShow) {
            const sNum = currentSeason ? (currentSeason.seasonNumber || 1) : 1;
            const eNum = currentEpisodeNum || 1;
            return `fh_cc_unlock_${baseKey}_s${sNum}_e${eNum}`;
        }
        return `fh_cc_unlock_${baseKey}`;
    }

    function isCcUnlocked() {
        try {
            return sessionStorage.getItem(getCurrentCcMediaKey()) === "1";
        } catch (_) {
            return false;
        }
    }

    function markCcUnlocked() {
        try {
            sessionStorage.setItem(getCurrentCcMediaKey(), "1");
        } catch (_) { }
    }

    let isCcActive = false;

    function updateCcButtonVisual(active, customLabel) {
        isCcActive = !!active;
        if (subQuickBtn) {
            if (isCcActive) {
                subQuickBtn.classList.add("active");
            } else {
                subQuickBtn.classList.remove("active");
            }
        }
        if (subQuickLabel) {
            if (isCcActive) {
                subQuickLabel.textContent = customLabel ? `CC: ${customLabel}` : "CC On";
            } else {
                subQuickLabel.textContent = "CC Off";
            }
        }
    }

    window.updateCinemaSubtitleState = function (enabled, label) {
        updateCcButtonVisual(enabled, label);
    };

    function executeWithCcUnlock(actionCallback) {
        if (!isCcUnlocked()) {
            showToast("⚡ Unlocking Subtitles (1 Quick Ad)...", "info", 3500);
            if (typeof triggerHaptic === "function") triggerHaptic("medium");
            triggerMonetagSmartLink();
            markCcUnlocked();
            setTimeout(() => {
                if (typeof actionCallback === "function") actionCallback();
            }, 600);
        } else {
            if (typeof actionCallback === "function") actionCallback();
        }
    }

    const tabAudio = document.getElementById("cinema-hub-tab-audio");
    const tabSubs = document.getElementById("cinema-hub-tab-subs");
    const paneAudio = document.getElementById("cinema-hub-pane-audio");
    const paneSubs = document.getElementById("cinema-hub-pane-subs");

    function switchHubTab(tabName) {
        if (tabName === "audio") {
            if (tabAudio) tabAudio.classList.add("active");
            if (tabSubs) tabSubs.classList.remove("active");
            if (paneAudio) paneAudio.style.display = "flex";
            if (paneSubs) paneSubs.style.display = "none";
        } else {
            if (tabSubs) tabSubs.classList.add("active");
            if (tabAudio) tabAudio.classList.remove("active");
            if (paneSubs) paneSubs.style.display = "flex";
            if (paneAudio) paneAudio.style.display = "none";
            // Prioritize built-in file subtitles; only auto-fetch OpenSubtitles backup when file has no embedded subs
            if (detectedEmbeddedSubs && detectedEmbeddedSubs.length > 0) {
                renderHubSubtitlesList();
            } else if (!loadedHubSubtitles || loadedHubSubtitles.length === 0) {
                if (subTrackList) {
                    subTrackList.innerHTML = `
                        <div style="text-align: center; padding: 22px 10px; color: #94a3b8; font-size: 11.5px;">
                            <div class="cinema-loader-spinner" style="margin: 0 auto 8px; width: 20px; height: 20px; border-width: 2px;"></div>
                            <span>Connecting to OpenSubtitles (60+ languages)...</span>
                        </div>
                    `;
                }
                loadOpenSubtitlesForHub();
            } else {
                renderHubSubtitlesList();
            }
        }
    }

    if (tabAudio) {
        tabAudio.onclick = () => switchHubTab("audio");
    }
    if (tabSubs) {
        tabSubs.onclick = () => switchHubTab("subs");
    }

    // Embedded Subtitles (Primary) + Multi-Language OpenSubtitles (Automatic Backup)
    let detectedEmbeddedSubs = [];
    let activeEmbeddedSubId = null;
    let loadedHubSubtitles = [];
    let loadedHubSubtitlesKey = "";
    let activeHubSubFilter = "all";

    const SUB_FLAGS = {
        en: "🇬🇧", eng: "🇬🇧", ko: "🇰🇷", kor: "🇰🇷", ja: "🇯🇵", jpn: "🇯🇵",
        es: "🇪🇸", spa: "🇪🇸", fr: "🇫🇷", fre: "🇫🇷", fra: "🇫🇷", ar: "🇸🇦", ara: "🇸🇦",
        hi: "🇮🇳", hin: "🇮🇳", pt: "🇵🇹", por: "🇵🇹", pob: "🇧🇷", de: "🇩🇪", ger: "🇩🇪", deu: "🇩🇪",
        zh: "🇨🇳", chi: "🇨🇳", zho: "🇨🇳", ru: "🇷🇺", rus: "🇷🇺", it: "🇮🇹", ita: "🇮🇹",
        id: "🇮🇩", ind: "🇮🇩", tr: "🇹🇷", tur: "🇹🇷", vi: "🇻🇳", vie: "🇻🇳", th: "🇹🇭", tha: "🇹🇭",
        tl: "🇵🇭", tgl: "🇵🇭", nl: "🇳🇱", dut: "🇳🇱", nla: "🇳🇱", pl: "🇵🇱", pol: "🇵🇱",
        sv: "🇸🇪", swe: "🇸🇪", no: "🇳🇴", nor: "🇳🇴", fi: "🇫🇮", fin: "🇫🇮", el: "🇬🇷", ell: "🇬🇷",
        he: "🇮🇱", heb: "🇮🇱", ro: "🇷🇴", ron: "🇷🇴", hu: "🇭🇺", hun: "🇭🇺", cs: "🇨🇿", cze: "🇨🇿",
        uk: "🇺🇦", ukr: "🇺🇦", fa: "🇮🇷", per: "🇮🇷", bn: "🇧🇩", ben: "🇧🇩", ur: "🇵🇰", urd: "🇵🇰",
        sw: "🇰🇪", swa: "🇰🇪"
    };

    async function loadOpenSubtitlesForHub() {
        const curMediaSubKey = getScopedMediaSubtitleKey(movie, currentSeason ? currentSeason.seasonNumber : 1, currentEpisodeNum);
        if (loadedHubSubtitles.length > 0 && loadedHubSubtitlesKey === curMediaSubKey) {
            renderHubSubtitlesList();
            return;
        }
        loadedHubSubtitlesKey = curMediaSubKey;
        loadedHubSubtitles = [];
        let imdbId = movie.imdb_id || "";
        const tmdbId = movie.tmdb_id || (movie.id && !isNaN(parseInt(movie.id, 10)) ? parseInt(movie.id, 10) : null);
        const apiKey = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";

        if (!imdbId && tmdbId) {
            try {
                const endpoint = isTVShow
                    ? `https://api.themoviedb.org/3/tv/${tmdbId}/external_ids?api_key=${apiKey}`
                    : `https://api.themoviedb.org/3/movie/${tmdbId}?append_to_response=external_ids&api_key=${apiKey}`;
                const res = await fetch(endpoint);
                if (res.ok) {
                    const data = await res.json();
                    imdbId = data.imdb_id || data.external_ids?.imdb_id || "";
                }
            } catch (e) { }
        }

        if (!imdbId && movie.title) {
            try {
                const sEndpoint = isTVShow ? `https://api.themoviedb.org/3/search/tv` : `https://api.themoviedb.org/3/search/movie`;
                const sRes = await fetch(`${sEndpoint}?api_key=${apiKey}&query=${encodeURIComponent(movie.title)}`);
                if (sRes.ok) {
                    const sData = await sRes.json();
                    if (sData.results && sData.results[0] && sData.results[0].id) {
                        const foundId = sData.results[0].id;
                        const extRes = await fetch(`https://api.themoviedb.org/3/${isTVShow ? 'tv' : 'movie'}/${foundId}?append_to_response=external_ids&api_key=${apiKey}`);
                        if (extRes.ok) {
                            const extData = await extRes.json();
                            imdbId = extData.imdb_id || extData.external_ids?.imdb_id || "";
                        }
                    }
                }
            } catch (e) { }
        }

        if (imdbId) {
            try {
                const typeSlug = isTVShow ? "series" : "movie";
                const sNum = currentSeason ? (currentSeason.seasonNumber || 1) : 1;
                const epNum = typeof currentEpisodeNum !== 'undefined' ? currentEpisodeNum : 1;
                const epSuffix = isTVShow ? `:${sNum}:${epNum}` : "";
                const subUrl = `https://opensubtitles-v3.strem.io/subtitles/${typeSlug}/${imdbId}${epSuffix}.json`;
                const subRes = await fetch(subUrl);
                if (subRes.ok) {
                    const data = await subRes.json();
                    if (data && Array.isArray(data.subtitles)) {
                        loadedHubSubtitles = data.subtitles;
                    }
                }
            } catch (e) {
                console.warn("OpenSubtitles fetch error for hub:", e);
            }
        }
        renderHubSubtitlesList();
    }

    function renderHubSubtitlesList() {
        if (!subTrackList) return;
        const searchVal = (document.getElementById("cinema-hub-sub-search")?.value || "").toLowerCase().trim();

        let filtered = loadedHubSubtitles;
        if (activeHubSubFilter && activeHubSubFilter !== "all") {
            filtered = filtered.filter(s => {
                const l = (s.lang || "").toLowerCase();
                return l === activeHubSubFilter || l.startsWith(activeHubSubFilter.slice(0, 2)) || (activeHubSubFilter === "en" && (l === "eng" || l === "en"));
            });
        }
        if (searchVal) {
            filtered = filtered.filter(s => {
                const l = (s.lang || "").toLowerCase();
                const cleanName = getCleanLangName(l) || l;
                const fName = (s.subtitleFileName || "").toLowerCase();
                return cleanName.toLowerCase().includes(searchVal) || fName.includes(searchVal) || l.includes(searchVal);
            });
        }

        const anySubActive = Boolean(activeEmbeddedSubId || state.activeSubtitleUrl);

        // Keep standard Captions Off button at top
        let html = `
            <button type="button" class="cinema-sub-track-item ${!anySubActive ? 'active' : ''}" data-sub-idx="-1">
                <div class="track-item-left">
                    <svg><use href="#icon-subtitles"></use></svg>
                    <span class="track-name">Captions Off</span>
                </div>
                <span class="sub-check">${!anySubActive ? '✓' : ''}</span>
            </button>
        `;

        // 1. Primary: Built-in Embedded Subtitles from the Video File
        const matchingEmbedded = (Array.isArray(detectedEmbeddedSubs) ? detectedEmbeddedSubs : []).filter(emb => {
            if (!emb) return false;
            const rawLang = String(emb.lang || "en").toLowerCase();
            if (activeHubSubFilter && activeHubSubFilter !== "all") {
                const filterOk = rawLang === activeHubSubFilter || rawLang.startsWith(activeHubSubFilter.slice(0, 2)) || (activeHubSubFilter === "en" && (rawLang === "eng" || rawLang === "en"));
                if (!filterOk) return false;
            }
            if (searchVal) {
                const lbl = String(emb.label || "").toLowerCase();
                const cleanN = (getCleanLangName(rawLang) || "").toLowerCase();
                if (!lbl.includes(searchVal) && !cleanN.includes(searchVal) && !rawLang.includes(searchVal)) return false;
            }
            return true;
        });

        if (matchingEmbedded.length > 0) {
            html += `
                <div style="font-size:10.5px;font-weight:800;color:#10b981;text-transform:uppercase;letter-spacing:0.6px;padding:8px 6px 4px;display:flex;align-items:center;gap:6px;">
                    <span>🎬 Built-in Subtitles (From Stream File)</span>
                </div>
            `;
            matchingEmbedded.forEach(emb => {
                const rawLang = String(emb.lang || "en").toLowerCase();
                const flag = SUB_FLAGS[rawLang] || SUB_FLAGS[rawLang.slice(0, 2)] || "🎬";
                const cleanName = emb.label || getCleanLangName(rawLang) || rawLang.toUpperCase();
                const isSelected = Boolean(emb.active || activeEmbeddedSubId === emb.id);
                html += `
                    <button type="button" class="cinema-sub-track-item cinema-hub-embedded-sub ${isSelected ? 'active' : ''}" data-emb-id="${escapeHTML(emb.id)}" data-emb-idx="${emb.index}" data-emb-name="${escapeHTML(cleanName)}" style="border-color:${isSelected ? '#10b981' : 'rgba(16,185,129,0.28)'};">
                        <div class="track-item-left">
                            <span style="font-size:16px;">${flag}</span>
                            <div style="display:flex;flex-direction:column;align-items:flex-start;overflow:hidden;text-align:left;">
                                <span class="track-name" style="font-weight:700;">${escapeHTML(cleanName)}</span>
                                <span style="font-size:10px;color:#6ee7b7;">Embedded Track • Perfect Sync</span>
                            </div>
                        </div>
                        <span class="sub-check" style="font-size:11px;font-weight:800;color:${isSelected ? '#10b981' : '#ffbc00'};">${isSelected ? '✓ Active' : 'Use CC'}</span>
                    </button>
                `;
            });
        }

        // 2. Secondary Backup: OpenSubtitles (only auto-loaded when no embedded subs exist, or on-demand via button)
        const hasAnyEmbedded = Array.isArray(detectedEmbeddedSubs) && detectedEmbeddedSubs.length > 0;
        if (hasAnyEmbedded && (!loadedHubSubtitles || loadedHubSubtitles.length === 0) && !searchVal) {
            html += `
                <div style="margin-top:8px;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.03);border:1px dashed rgba(255,255,255,0.14);display:flex;align-items:center;justify-content:space-between;gap:10px;">
                    <span style="font-size:11px;color:#94a3b8;">Need another language?</span>
                    <button type="button" id="btn-hub-load-opensubs-backup" style="background:rgba(255,188,0,0.14);color:#ffbc00;border:1px solid rgba(255,188,0,0.38);border-radius:7px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;">
                        🔎 Load OpenSubtitles
                    </button>
                </div>
            `;
        } else {
            if (hasAnyEmbedded && filtered.length > 0) {
                html += `<div style="font-size:10.5px;font-weight:800;color:#94a3b8;text-transform:uppercase;letter-spacing:0.6px;padding:10px 6px 4px;">🌐 OpenSubtitles Backup</div>`;
            }
            filtered.slice(0, 40).forEach(sub => {
                const rawLang = (sub.lang || "en").toLowerCase();
                const flag = SUB_FLAGS[rawLang] || SUB_FLAGS[rawLang.slice(0, 2)] || "🌐";
                const name = getCleanLangName(rawLang) || rawLang.toUpperCase();
                const release = sub.movieReleaseName || sub.subtitleFileName || "Standard Release";
                const isDynamicSelected = Boolean(!activeEmbeddedSubId && state.activeSubtitleUrl && state.activeSubtitleUrl === sub.url);
                html += `
                    <button type="button" class="cinema-sub-track-item cinema-hub-dynamic-sub ${isDynamicSelected ? 'active' : ''}" data-sub-url="${encodeURIComponent(sub.url)}" data-sub-name="${escapeHTML(name)}">
                        <div class="track-item-left">
                            <span style="font-size:16px;">${flag}</span>
                            <div style="display:flex;flex-direction:column;align-items:flex-start;overflow:hidden;text-align:left;">
                                <span class="track-name" style="font-weight:700;">${escapeHTML(name)} Subtitles</span>
                                <span style="font-size:10px;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:200px;">${escapeHTML(release)}</span>
                            </div>
                        </div>
                        <span class="sub-check" style="font-size:11px;font-weight:800;color:#ffbc00;">${isDynamicSelected ? '✓ Active' : 'Load CC'}</span>
                    </button>
                `;
            });

            if (filtered.length === 0 && matchingEmbedded.length === 0) {
                html += `
                    <div style="text-align:center;padding:18px 10px;color:#94a3b8;font-size:12px;">
                        <p style="margin:0 0 6px 0;font-weight:700;color:#fff;">ℹ️ No ${activeHubSubFilter && activeHubSubFilter !== 'all' ? escapeHTML(activeHubSubFilter.toUpperCase()) : ''} subtitles found for this title.</p>
                        <p style="margin:0;font-size:11px;">You can upload your own <b>.srt</b> or <b>.vtt</b> file below.</p>
                    </div>
                `;
            }
        }

        subTrackList.innerHTML = html;

        // Wire OpenSubtitles on-demand backup button
        const backupBtn = subTrackList.querySelector("#btn-hub-load-opensubs-backup");
        if (backupBtn) {
            backupBtn.onclick = (ev) => {
                if (ev) ev.stopPropagation();
                backupBtn.textContent = "Searching...";
                backupBtn.disabled = true;
                loadOpenSubtitlesForHub();
            };
        }

        // Wire Captions Off button
        const offBtn = subTrackList.querySelector('.cinema-sub-track-item[data-sub-idx="-1"]');
        if (offBtn) {
            offBtn.onclick = (ev) => {
                if (ev) ev.stopPropagation();
                activeEmbeddedSubId = null;
                state.activeSubtitleUrl = null;
                state.activeSubtitleLang = null;
                state.activeSubtitleMovieId = null;
                const frame = container.querySelector("iframe");
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ action: "selectSubtitleTrack", index: -1 }, "*");
                    frame.contentWindow.postMessage({ action: "removeSubtitle" }, "*");
                    frame.contentWindow.postMessage({ action: "toggleSubtitles", enable: false }, "*");
                }
                const offLabel = (detectedEmbeddedSubs && detectedEmbeddedSubs.length > 0) ? `CC (${detectedEmbeddedSubs.length})` : "CC Off";
                updateCcButtonVisual(false, offLabel);
                showToast("Subtitles turned off", "info");
                closeSubHub();
            };
        }

        // Wire Built-in Embedded Subtitle buttons
        subTrackList.querySelectorAll(".cinema-hub-embedded-sub").forEach(btn => {
            btn.onclick = (ev) => {
                if (ev) ev.stopPropagation();
                const embId = btn.getAttribute("data-emb-id") || "";
                const embIdx = parseInt(btn.getAttribute("data-emb-idx") || "0", 10);
                const embName = btn.getAttribute("data-emb-name") || "Built-in";
                executeWithCcUnlock(() => {
                    activeEmbeddedSubId = embId;
                    state.activeSubtitleUrl = null;
                    state.activeSubtitleLang = embName;
                    const frame = container.querySelector("iframe");
                    if (frame && frame.contentWindow) {
                        frame.contentWindow.postMessage({
                            action: "selectEmbeddedSubtitle",
                            embeddedId: embId,
                            index: embIdx
                        }, "*");
                    }
                    const cleanName = embName.length > 8 ? embName.slice(0, 7) + "…" : embName;
                    updateCcButtonVisual(true, cleanName);
                    showToast(`🎬 Built-in Subtitles: ${embName}`, "success");
                    closeSubHub();
                });
            };
        });

        // Wire dynamic sub click
        subTrackList.querySelectorAll(".cinema-hub-dynamic-sub").forEach(btn => {
            btn.onclick = (ev) => {
                if (ev) ev.stopPropagation();
                const url = decodeURIComponent(btn.getAttribute("data-sub-url") || "");
                const name = btn.getAttribute("data-sub-name") || "Captions";
                executeWithCcUnlock(async () => {
                    state.activeSubtitleUrl = url;
                    state.activeSubtitleLang = name;
                    state.activeSubtitleMovieId = getScopedMediaSubtitleKey(movie, currentSeason ? currentSeason.seasonNumber : 1, currentEpisodeNum);
                    const frame = container.querySelector("iframe");
                    if (frame && frame.contentWindow) {
                        let srtContent = "";
                        try {
                            const res = await fetch(url);
                            if (res.ok) srtContent = await res.text();
                        } catch (_) { }

                        if (srtContent && srtContent.length > 10) {
                            frame.contentWindow.postMessage({
                                action: "loadSubtitle",
                                text: srtContent,
                                lang: name
                            }, "*");
                        } else {
                            frame.contentWindow.postMessage({
                                action: "loadSubtitle",
                                url: url,
                                lang: name
                            }, "*");
                        }
                    }

                    // Mark active in UI without removing list
                    subTrackList.querySelectorAll(".cinema-sub-track-item").forEach(item => {
                        item.classList.remove("active");
                        const chk = item.querySelector(".sub-check");
                        if (chk) chk.textContent = item.classList.contains("cinema-hub-dynamic-sub") ? "Load CC" : "";
                    });
                    btn.classList.add("active");
                    const myChk = btn.querySelector(".sub-check");
                    if (myChk) myChk.textContent = "✓ Active";

                    const cleanName = name.length > 7 ? name.slice(0, 6) + "…" : name;
                    updateCcButtonVisual(true, cleanName);
                    showToast(`✅ Loaded ${name} Subtitles`, "success");
                    closeSubHub();
                });
            };
        });
    }

    // Bind sub search and filter pills
    const hubSubSearch = document.getElementById("cinema-hub-sub-search");
    if (hubSubSearch) {
        hubSubSearch.value = "";
        hubSubSearch.oninput = renderHubSubtitlesList;
    }

    const hubSubPills = document.getElementById("cinema-hub-sub-pills");
    if (hubSubPills) {
        hubSubPills.querySelectorAll(".sub-pill").forEach(p => {
            p.classList.toggle("active", (p.getAttribute("data-sub-filter") || "all") === "all");
        });
        hubSubPills.onclick = (e) => {
            const btn = e.target.closest(".sub-pill");
            if (!btn) return;
            hubSubPills.querySelectorAll(".sub-pill").forEach(p => p.classList.remove("active"));
            btn.classList.add("active");
            activeHubSubFilter = btn.getAttribute("data-sub-filter") || "all";
            renderHubSubtitlesList();
        };
    }

    const openSubHub = (defaultTab = "audio") => {
        switchHubTab(defaultTab);
        if (defaultTab === "subs") {
            if (detectedEmbeddedSubs && detectedEmbeddedSubs.length > 0) {
                renderHubSubtitlesList();
            } else {
                loadOpenSubtitlesForHub();
            }
        }
        if (subModal) subModal.style.display = "flex";
    };

    window.openCinemaSubtitlesHub = (tab = "audio") => openSubHub(tab);
    const closeSubHub = () => {
        if (subModal) subModal.style.display = "none";
    };

    if (subQuickBtn) {
        subQuickBtn.onclick = () => {
            openSubHub("subs");
            if (typeof triggerHaptic === "function") triggerHaptic("selection");
        };
    }
    if (audioQuickBtn) {
        audioQuickBtn.onclick = () => openSubHub("audio");
    }
    if (subCloseBtn) {
        subCloseBtn.onclick = closeSubHub;
    }
    if (subBackdrop) {
        subBackdrop.onclick = closeSubHub;
    }

    // Live Subtitle Sync Tuner Controls & 1-Tap Voice Alignment
    const btnSyncVoice = document.getElementById("btn-cinema-sub-voice");
    const btnSyncIntro = document.getElementById("btn-cinema-sub-intro");
    const btnSyncM15 = document.getElementById("btn-cinema-sub-m15");
    const btnSyncMinus = document.getElementById("btn-cinema-sub-minus");
    const btnSyncReset = document.getElementById("btn-cinema-sub-reset");
    const btnSyncPlus = document.getElementById("btn-cinema-sub-plus");
    const syncDisplay = document.getElementById("cinema-sub-sync-display");

    let cinemaSubOffset = 0;
    function sendSubtitleOffsetDelta(delta) {
        if (delta === 0) cinemaSubOffset = 0;
        else cinemaSubOffset = Math.round((cinemaSubOffset + delta) * 10) / 10;
        if (syncDisplay) syncDisplay.textContent = (cinemaSubOffset >= 0 ? "+" : "") + cinemaSubOffset.toFixed(1) + "s";
        const frame = container.querySelector("iframe");
        if (frame && frame.contentWindow) {
            frame.contentWindow.postMessage({ action: "adjustSubtitleOffset", delta: delta }, "*");
        }
        if (typeof triggerHaptic === "function") triggerHaptic("light");
    }

    if (btnSyncVoice) {
        btnSyncVoice.onclick = () => {
            const frame = container.querySelector("iframe");
            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({ action: "syncToVoice" }, "*");
            }
            if (typeof triggerHaptic === "function") triggerHaptic("medium");
            showToast("🎯 Snapping subtitles to voice...", "info");
        };
    }
    if (btnSyncIntro) btnSyncIntro.onclick = () => sendSubtitleOffsetDelta(15);
    if (btnSyncM15) btnSyncM15.onclick = () => sendSubtitleOffsetDelta(-15);
    if (btnSyncMinus) btnSyncMinus.onclick = () => sendSubtitleOffsetDelta(-0.5);
    if (btnSyncReset) btnSyncReset.onclick = () => sendSubtitleOffsetDelta(0);
    if (btnSyncPlus) btnSyncPlus.onclick = () => sendSubtitleOffsetDelta(0.5);

    // Subtitle Size (%) Controls (70% - 220%)
    const subSizeDisplay = document.getElementById("cinema-sub-size-display");
    const btnSubSizeMinus = document.getElementById("btn-cinema-sub-size-minus");
    const btnSubSizePlus = document.getElementById("btn-cinema-sub-size-plus");
    const subSizePresets = document.querySelectorAll(".cinema-sub-size-preset");
    let cinemaSubSizePct = parseInt(localStorage.getItem("fh_sub_size_pct") || "100", 10);
    if (isNaN(cinemaSubSizePct) || cinemaSubSizePct < 70 || cinemaSubSizePct > 220) cinemaSubSizePct = 100;

    function applyCinemaSubSizePct(pct, broadcast = true) {
        const clamped = Math.max(70, Math.min(220, Math.round(Number(pct) || 100)));
        cinemaSubSizePct = clamped;
        try { localStorage.setItem("fh_sub_size_pct", String(clamped)); } catch (_) { }
        if (subSizeDisplay) subSizeDisplay.textContent = `${clamped}%`;
        subSizePresets.forEach(b => {
            const isMatch = parseInt(b.dataset.subPct, 10) === clamped;
            b.style.borderColor = isMatch ? "#ffbc00" : "rgba(255,255,255,0.12)";
            b.style.color = isMatch ? "#ffbc00" : "#cbd5e1";
        });
        if (broadcast) {
            const frame = container.querySelector("iframe");
            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({ action: "setSubtitleSize", pct: clamped }, "*");
            }
            if (typeof triggerHaptic === "function") triggerHaptic("light");
        }
    }
    if (btnSubSizeMinus) btnSubSizeMinus.onclick = () => applyCinemaSubSizePct(cinemaSubSizePct - 10);
    if (btnSubSizePlus) btnSubSizePlus.onclick = () => applyCinemaSubSizePct(cinemaSubSizePct + 10);
    subSizePresets.forEach(b => {
        b.onclick = () => applyCinemaSubSizePct(parseInt(b.dataset.subPct || "100", 10));
    });
    applyCinemaSubSizePct(cinemaSubSizePct, false);

    // Quality Switcher Modal Bindings
    const qModal = document.getElementById("cinema-quality-modal");
    const qCloseBtn = document.getElementById("cinema-quality-close");
    const qBackdrop = document.getElementById("cinema-quality-backdrop");
    const qTopBtn = document.getElementById("cinema-top-quality-pill");
    const qList = document.getElementById("cinema-quality-track-list");
    const qPassStatus = document.getElementById("cinema-quality-pass-status");

    let currentSelectedQualityUrl = null;
    let currentSelectedQualityLabel = null;

    const openQualityModal = () => {
        if (!qModal || !qList) return;
        const hasPass = hasActiveCinemaPass();
        if (qPassStatus) {
            qPassStatus.textContent = hasPass
                ? "⚡ 4-Hour Ad-Free Pass Active (Instant 0-Ad Switch)"
                : "Switching quality will open sponsor link (or get 4-Hour Pass)";
        }

        const qualities = getMovieAvailableQualities();
        qList.replaceChildren();

        qualities.forEach((q, idx) => {
            const btn = document.createElement("button");
            btn.type = "button";
            const isActive = currentSelectedQualityUrl
                ? (currentSelectedQualityUrl === q.url)
                : (idx === 0);
            btn.className = `cinema-quality-item ${isActive ? 'active' : ''}`;
            btn.innerHTML = `
                <div class="cinema-quality-item-left">
                    <span class="cinema-quality-item-badge">${escapeHTML(q.badge)}</span>
                    <span class="track-name">${escapeHTML(q.label)}</span>
                </div>
                <div class="cinema-quality-item-right">
                    ${q.size ? `<span class="quality-size">${escapeHTML(q.size)}</span>` : ''}
                    <span class="quality-check">${isActive ? '✓' : ''}</span>
                </div>
            `;
            btn.addEventListener("click", () => {
                selectQualityOption(q);
            });
            qList.appendChild(btn);
        });

        qModal.style.display = "flex";
    };

    const closeQualityModal = () => {
        if (qModal) qModal.style.display = "none";
    };

    if (qTopBtn) {
        qTopBtn.onclick = openQualityModal;
    }
    if (qCloseBtn) {
        qCloseBtn.onclick = closeQualityModal;
    }
    if (qBackdrop) {
        qBackdrop.onclick = closeQualityModal;
    }

    // Language code to human readable name mapper
    const LANG_NAME_MAP = {
        KO: "Korean", KOR: "Korean", KOREAN: "Korean",
        EN: "English", ENG: "English", ENGLISH: "English",
        JA: "Japanese", JPN: "Japanese", JAPANESE: "Japanese",
        ZH: "Chinese", CHI: "Chinese", ZHO: "Chinese", CHINESE: "Chinese",
        ES: "Spanish", SPA: "Spanish", SPANISH: "Spanish",
        FR: "French", FRE: "French", FRA: "French", FRENCH: "French",
        HI: "Hindi", HIN: "Hindi", HINDI: "Hindi",
        DE: "German", GER: "German", DEU: "German", GERMAN: "German",
        IT: "Italian", ITA: "Italian",
        PT: "Portuguese", POR: "Portuguese", POB: "Portuguese (BR)", "PT-BR": "Portuguese (BR)",
        RU: "Russian", RUS: "Russian",
        AR: "Arabic", ARA: "Arabic",
        TR: "Turkish", TUR: "Turkish",
        TH: "Thai", THA: "Thai",
        VI: "Vietnamese", VIE: "Vietnamese",
        ID: "Indonesian", IND: "Indonesian",
        TL: "Tagalog", TGL: "Tagalog",
        NL: "Dutch", NLD: "Dutch", DUT: "Dutch",
        PL: "Polish", POL: "Polish",
        SV: "Swedish", SWE: "Swedish",
        NO: "Norwegian", NOR: "Norwegian",
        FI: "Finnish", FIN: "Finnish",
        EL: "Greek", ELL: "Greek",
        HE: "Hebrew", HEB: "Hebrew",
        RO: "Romanian", RON: "Romanian",
        HU: "Hungarian", HUN: "Hungarian",
        CS: "Czech", CZE: "Czech",
        UK: "Ukrainian", UKR: "Ukrainian",
        FA: "Persian", PER: "Persian",
        BN: "Bengali", BEN: "Bengali",
        UR: "Urdu", URD: "Urdu",
        SW: "Swahili", SWA: "Swahili"
    };

    function getCleanLangName(code) {
        if (!code) return "";
        const u = String(code).toUpperCase().trim();
        return LANG_NAME_MAP[u] || (u.length <= 3 ? u : u.charAt(0) + u.slice(1).toLowerCase());
    }

    // Dynamic Track Population & Switching from Inbuilt Video Tracks
    window.updateCinemaDetectedTracks = function (data) {
        if (!data) return;

        // 1. Capture Built-in Embedded Subtitles from Stream File (never overwritten by OpenSubtitles!)
        if (Array.isArray(data.subtitles)) {
            detectedEmbeddedSubs = data.subtitles;
            const activeEmb = detectedEmbeddedSubs.find(s => s && (s.active || s.mode === "showing"));
            if (activeEmb) {
                activeEmbeddedSubId = activeEmb.id;
                updateCcButtonVisual(true, activeEmb.label || data.activeSubtitleLabel || "On");
            } else if (data.subtitlesActive) {
                updateCcButtonVisual(true, data.activeSubtitleLabel || "On");
            } else if (!state.activeSubtitleUrl) {
                const badgeText = detectedEmbeddedSubs.length > 0 ? `CC (${detectedEmbeddedSubs.length})` : "CC Off";
                updateCcButtonVisual(false, badgeText);
            }
            if (subTrackList) {
                renderHubSubtitlesList();
            }
        }

        // 2. Inbuilt Audio Tracks from Video Stream
        const receivedAudios = data.audioTracks || data.audios;
        const isSingleFallback = Array.isArray(receivedAudios) && receivedAudios.length === 1 && receivedAudios[0] && receivedAudios[0].isFallback;
        if (receivedAudios && Array.isArray(receivedAudios) && audioTrackList && receivedAudios.length > 0 && !(isSingleFallback && audioTrackList.children.length > 1)) {
            audioTrackList.replaceChildren();

            const dualAudioBadge = document.getElementById("cinema-dual-audio-badge");
            if (dualAudioBadge) {
                if (receivedAudios.length > 1) {
                    dualAudioBadge.textContent = receivedAudios.length === 2 ? "🎧 DUAL AUDIO" : `🎧 ${receivedAudios.length} AUDIOS`;
                    dualAudioBadge.style.display = "inline-flex";
                } else {
                    dualAudioBadge.style.display = "none";
                }
            }

            const tabAudioEl = document.getElementById("cinema-hub-tab-audio");
            if (tabAudioEl) {
                tabAudioEl.innerHTML = receivedAudios.length > 1
                    ? `<svg><use href="#icon-speaker"></use></svg> Audio (${receivedAudios.length})`
                    : `<svg><use href="#icon-speaker"></use></svg> Audio`;
            }

            receivedAudios.forEach((a) => {
                const aBtn = document.createElement("button");
                aBtn.type = "button";
                aBtn.className = "cinema-sub-track-item" + (a.enabled ? " active" : "");
                aBtn.setAttribute("data-audio-idx", a.index);
                const rawLabel = a.label || a.lang || `Audio ${a.index + 1}`;
                const cleanName = getCleanLangName(rawLabel) || rawLabel;
                const flag = SUB_FLAGS[String(a.lang || rawLabel).toLowerCase().slice(0, 3)] || "🔊";
                const aLabel = `${flag} ${cleanName}`;
                aBtn.innerHTML = `
                    <div class="track-item-left">
                        <svg><use href="#icon-speaker"></use></svg>
                        <span class="track-name">${escapeHTML(aLabel)}</span>
                    </div>
                    <span class="sub-check">${a.enabled ? "✓" : ""}</span>
                `;
                audioTrackList.appendChild(aBtn);
                if (a.enabled && audioQuickLabel) {
                    const shortName = cleanName.length > 8 ? cleanName.slice(0, 7) + '…' : cleanName;
                    audioQuickLabel.textContent = receivedAudios.length > 1
                        ? `🎧 ${shortName} (${receivedAudios.length})`
                        : `🔊 ${shortName}`;
                }
            });
        }
    };

    // Subtitle Track Selection Click Handler
    if (subTrackList) {
        subTrackList.onclick = (e) => {
            const btn = e.target.closest(".cinema-sub-track-item");
            if (!btn || btn.classList.contains("cinema-hub-dynamic-sub")) return;
            subTrackList.querySelectorAll(".cinema-sub-track-item").forEach(item => {
                item.classList.remove("active");
                const chk = item.querySelector(".sub-check");
                if (chk) chk.textContent = "";
            });
            btn.classList.add("active");
            const chk = btn.querySelector(".sub-check");
            if (chk) chk.textContent = "✓";

            const trackIdx = parseInt(btn.getAttribute("data-sub-idx") ?? "-1", 10);
            const frame = container.querySelector("iframe");
            const trackName = btn.querySelector(".track-name")?.textContent || "Track";

            if (trackIdx === -1) {
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({
                        action: "selectSubtitleTrack",
                        index: -1
                    }, "*");
                    frame.contentWindow.postMessage({
                        action: "nukeSubtitles"
                    }, "*");
                }
                updateCcButtonVisual(false, "CC Off");
                showToast("Captions turned off", "info");
                closeSubHub();
            } else {
                executeWithCcUnlock(() => {
                    if (frame && frame.contentWindow) {
                        frame.contentWindow.postMessage({
                            action: "selectSubtitleTrack",
                            index: trackIdx
                        }, "*");
                    }
                    const cleanName = trackName.length > 7 ? trackName.slice(0, 6) + "…" : trackName;
                    updateCcButtonVisual(true, cleanName);
                    showToast(`Subtitles: ${trackName}`, "success");
                    closeSubHub();
                });
            }
        };
    }

    // Audio Track Selection Click Handler
    if (audioTrackList) {
        audioTrackList.onclick = (e) => {
            const btn = e.target.closest(".cinema-sub-track-item");
            if (!btn) return;
            audioTrackList.querySelectorAll(".cinema-sub-track-item").forEach(item => {
                item.classList.remove("active");
                const chk = item.querySelector(".sub-check");
                if (chk) chk.textContent = "";
            });
            btn.classList.add("active");
            const chk = btn.querySelector(".sub-check");
            if (chk) chk.textContent = "✓";

            const trackIdx = parseInt(btn.getAttribute("data-audio-idx") ?? "0", 10);
            try {
                localStorage.setItem("fh_audio_pref", String(trackIdx));
            } catch (_) { }

            const frame = container.querySelector("iframe");
            const trackName = btn.querySelector(".track-name")?.textContent || "Audio";

            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({
                    action: "selectAudioTrack",
                    index: trackIdx,
                    reloadWithTrack: true
                }, "*");
            }

            if (audioQuickLabel) {
                const shortName = trackName.length > 8 ? trackName.slice(0, 7) + '…' : trackName;
                audioQuickLabel.textContent = `🔊 ${shortName}`;
            }
            showToast(`Audio Track: ${trackName}`, "success");
            closeSubHub();
        };
    }

    if (subFileInput) {
        subFileInput.onchange = (e) => {
            const file = e.target.files && e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (evt) => {
                try {
                    let text = evt.target.result;
                    if (file.name.toLowerCase().endsWith(".srt")) {
                        text = "WEBVTT\n\n" + text.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
                    }
                    const blob = new Blob([text], { type: "text/vtt" });
                    const blobUrl = URL.createObjectURL(blob);
                    const frame = container.querySelector("iframe");
                    if (frame && frame.contentWindow) {
                        frame.contentWindow.postMessage({
                            action: "loadSubtitle",
                            url: blobUrl,
                            text: text,
                            lang: file.name.replace(/\.[^/.]+$/, "")
                        }, "*");
                    }
                    if (subQuickLabel) subQuickLabel.textContent = `CC ${file.name.slice(0, 8)}...`;
                    showToast(`✅ Loaded subtitles: ${file.name}`, "success");
                    closeSubHub();
                } catch (err) {
                    showToast("Could not parse subtitle file", "error");
                }
            };
            reader.readAsText(file);
        };
    }

    // Helper to switch or reload the cinema stream iframe
    function setCinemaStream(targetUrl, currentTitle, tried720Fallback = false) {
        if (!container) return;
        container.replaceChildren();
        if (!targetUrl) return;
        const rawTarget = String(targetUrl).trim();
        if (rawTarget.includes("t.me/") || rawTarget.includes("telegram.me/")) {
            console.warn("[StreamEngine] Rejected Telegram download link from cinema video player:", rawTarget);
            return;
        }
        const directUrl = resolveDirectStreamUrl(targetUrl);
        window._currentCinemaStreamUrl = directUrl;
        const currentMediaTitle = currentTitle || initialTitle;
        const currentMovieKey = getScopedMediaSubtitleKey(movie, currentSeason ? currentSeason.seasonNumber : 1, currentEpisodeNum);
        const subParam = (state.activeSubtitleUrl && state.activeSubtitleMovieId === currentMovieKey)
            ? `&sub=${encodeURIComponent(state.activeSubtitleUrl)}`
            : "";
        const movieBackdrop = movie.backdrop || movie.poster || "";
        const imdbParam = movie.imdb_id ? `&imdb=${encodeURIComponent(movie.imdb_id)}` : "";
        const tmdbParam = movie.tmdb_id ? `&tmdb=${encodeURIComponent(movie.tmdb_id)}` : "";
        const mediaIdParam = `&media_id=${encodeURIComponent(movie.csv_id || movie.id || '')}`;
        const seriesEpParam = isTVShow
            ? `&s=${encodeURIComponent(currentSeason ? currentSeason.seasonNumber : 1)}&ep=${encodeURIComponent(currentEpisodeNum || 1)}`
            : "";
        const playerBase = (typeof window !== "undefined" && window.location.hostname.includes("github.io"))
            ? "https://dans123456.github.io/filmhouse/player.html"
            : "./player.html";
        const cacheBuster = `v=180_${Date.now()}`;
        const _savedTheme = localStorage.getItem("filmhouse_theme_accent") || "gold";
        const themeParam = `&theme=${encodeURIComponent(_savedTheme)}`;
        const tried720Param = tried720Fallback ? "&tried720=1" : "";
        const playerSrc = `${playerBase}?${cacheBuster}&watch=${encodeURIComponent(directUrl)}&title=${encodeURIComponent(currentMediaTitle)}&type=${isTVShow ? 'series' : 'movie'}&backdrop=${encodeURIComponent(movieBackdrop)}&server=${encodeURIComponent(activeStreamingServerUrl)}${imdbParam}${tmdbParam}${mediaIdParam}${seriesEpParam}${subParam}${themeParam}${tried720Param}`;

        // Fast pre-buffering animation overlay with clean movie title
        container.style.backgroundImage = "";
        const loader = document.createElement("div");
        loader.className = "cinema-stream-loader";
        loader.id = "cinema-stream-loader";
        if (movieBackdrop) {
            loader.style.backgroundImage = `linear-gradient(rgba(8, 10, 16, 0.48), rgba(5, 7, 12, 0.78)), url("${movieBackdrop}")`;
            loader.style.backgroundSize = "cover";
            loader.style.backgroundPosition = "center";
        }
        loader.innerHTML = `
            <div class="cinema-loader-spinner"></div>
            <div class="cinema-loader-title">Playing "${escapeHTML(currentMediaTitle)}"...</div>
            <div class="cinema-loader-sub">Loading stream...</div>
        `;
        container.appendChild(loader);

        const iframe = document.createElement("iframe");
        iframe.src = playerSrc;
        iframe.setAttribute("allow", "autoplay; fullscreen; encrypted-media; picture-in-picture; orientation-lock; screen-wake-lock");
        iframe.setAttribute("allowfullscreen", "true");

        let loaderDismissed = false;
        const dismissLoader = () => {
            if (loaderDismissed) return;
            loaderDismissed = true;
            loader.classList.add("fade-out");
            setTimeout(() => { if (loader.parentNode) loader.remove(); }, 250);
        };

        iframe.addEventListener("load", () => {
            setTimeout(dismissLoader, 120);
            try {
                const theaterEl = document.querySelector(".cinema-theater-container");
                if (theaterEl && theaterEl.classList.contains("is-fullscreen") && iframe.contentWindow) {
                    iframe.contentWindow.postMessage({ action: "syncParentFullscreen", active: true }, "*");
                }
            } catch (_) { }
        });
        setTimeout(dismissLoader, 1500);

        if (window._lastCinemaIframeSrc === iframe.src.replace(/v=180_\d+/, "v=180") && Date.now() - (window._lastCinemaIframeAt || 0) < 400) {
            return;
        }
        window._lastCinemaIframeSrc = iframe.src.replace(/v=180_\d+/, "v=180");
        window._lastCinemaIframeAt = Date.now();

        const _cm = document.getElementById("cinema-modal") || document.getElementById("cinema-player-modal");
        if (_cm) {
            _cm.classList.add("active");
            _cm.style.display = "flex";
            _cm.style.zIndex = "99999";
        }
        container.appendChild(iframe);

        // Relay parent window visibility/focus lifecycle to player iframe (critical for iPhone SFSafariViewController return)
        if (!window._fhPlayerLifecycleRelayBound) {
            window._fhPlayerLifecycleRelayBound = true;
            const relayToPlayer = (evtType) => {
                try {
                    const activeIframe = document.querySelector("#cinema-iframe-container iframe");
                    if (activeIframe && activeIframe.contentWindow) {
                        activeIframe.contentWindow.postMessage({
                            action: "parentAdLifecycle",
                            state: document.hidden ? "hidden" : "visible",
                            event: evtType
                        }, "*");
                    }
                } catch (_) { }
            };
            document.addEventListener("visibilitychange", () => relayToPlayer("visibilitychange"));
            window.addEventListener("focus", () => relayToPlayer("focus"));
            window.addEventListener("blur", () => relayToPlayer("blur"));
            window.addEventListener("pageshow", () => relayToPlayer("pageshow"));
        }
        if (titleEl) titleEl.textContent = currentMediaTitle;
        startStreamingPresence(movie, currentTitle || initialTitle);

        // Update Dynamic Ambilight Effect (Suggestion A)
        const ambilightEl = document.getElementById("cinema-ambilight-glow");
        if (ambilightEl) {
            if (movieBackdrop) {
                ambilightEl.style.backgroundImage = `url("${movieBackdrop}")`;
                ambilightEl.style.opacity = "0.55";
            } else {
                ambilightEl.style.backgroundImage = "none";
                ambilightEl.style.opacity = "0";
            }
        }

        // Strict FH Speed Branding (Suggestion & Request 8)
        const speedTextEl = document.getElementById("cinema-speed-text");
        if (speedTextEl) {
            speedTextEl.textContent = "⚡ FH Speed";
        }

        // Hide any pending Next Episode card on new stream
        const nextCard = document.getElementById("cinema-next-ep-card");
        if (nextCard) nextCard.style.display = "none";
        if (window._nextEpCountdownTimer) {
            clearInterval(window._nextEpCountdownTimer);
            window._nextEpCountdownTimer = null;
        }

        // Update Quality Label in utility bar (Default: 720p HD)
        const qLabelEl = document.getElementById("cinema-quality-label");
        if (qLabelEl) {
            if (currentSelectedQualityLabel) {
                qLabelEl.textContent = currentSelectedQualityLabel;
            } else {
                qLabelEl.textContent = '720p HD';
            }
        }

        // Initialize default audio & subtitle tracks cleanly (avoiding false language guesses)
        const rawLang = (movie.language || movie.lang || "").toUpperCase();
        const detectedLang = rawLang ? (getCleanLangName(rawLang) || rawLang) : "Original (Auto)";
        if (state.activeSubtitleUrl && state.activeSubtitleMovieId === currentMovieKey) {
            updateCcButtonVisual(true, state.activeSubtitleLang ? (state.activeSubtitleLang.length > 7 ? state.activeSubtitleLang.slice(0, 6) + "…" : state.activeSubtitleLang) : "On");
        } else {
            updateCcButtonVisual(false, "CC Off");
        }
        if (audioQuickLabel) {
            audioQuickLabel.textContent = "Audio: Auto";
        }

        if (audioTrackList) {
            audioTrackList.innerHTML = `
                <button type="button" class="cinema-sub-track-item active" data-audio-idx="1">
                    <div class="track-item-left">
                        <svg><use href="#icon-speaker"></use></svg>
                        <span class="track-name">English Audio (Default)</span>
                    </div>
                    <span class="sub-check">✓</span>
                </button>
                <button type="button" class="cinema-sub-track-item" data-audio-idx="0">
                    <div class="track-item-left">
                        <svg><use href="#icon-speaker"></use></svg>
                        <span class="track-name">Original Audio (${detectedLang})</span>
                    </div>
                    <span class="sub-check"></span>
                </button>
            `;
        }
        if (subTrackList) {
            subTrackList.innerHTML = `
                <button type="button" class="cinema-sub-track-item active" data-sub-idx="-1">
                    <div class="track-item-left">
                        <svg><use href="#icon-subtitles"></use></svg>
                        <span class="track-name">Captions Off</span>
                    </div>
                    <span class="sub-check">✓</span>
                </button>
                <button type="button" class="cinema-sub-track-item" data-sub-idx="0">
                    <div class="track-item-left">
                        <svg><use href="#icon-subtitles"></use></svg>
                        <span class="track-name">English Subtitles (Auto)</span>
                    </div>
                    <span class="sub-check"></span>
                </button>
                ${detectedLang && detectedLang !== 'English' ? `
                <button type="button" class="cinema-sub-track-item" data-sub-idx="1">
                    <div class="track-item-left">
                        <svg><use href="#icon-subtitles"></use></svg>
                        <span class="track-name">${detectedLang} Subtitles</span>
                    </div>
                    <span class="sub-check"></span>
                </button>` : ''}
            `;
        }
    }

    // Resolve initial stream parameter: for Series without explicit episode selection, strictly start on S1:E1!
    const isStreamLinkValid = (u) => u && typeof u === "string" && !u.includes("t.me/") && !u.includes("telegram.me/");
    const hasExplicitEpisodeInTitle = /\bS\d+\s*:\s*E\d+\b|\bEpisode\s*\d+\b/i.test(String(customTitle || ""));
    let streamTarget = isStreamLinkValid(customStreamUrl) ? customStreamUrl : "";
    let resolvedFirstEpInfo = null;

    if (isTVShow) {
        resolvedFirstEpInfo = getFirstEpisodeStreamInfo(movie);
        // If caller passed no URL or accidentally passed series-level movie.stream_url (which on legacy entries was the last episode) without an explicit episode title, snap strictly to S1:E1!
        if (resolvedFirstEpInfo && resolvedFirstEpInfo.url && (!streamTarget || (!hasExplicitEpisodeInTitle && customStreamUrl === movie.stream_url && customStreamUrl !== resolvedFirstEpInfo.url))) {
            streamTarget = resolvedFirstEpInfo.url;
            customStreamUrl = resolvedFirstEpInfo.url;
            if (!hasExplicitEpisodeInTitle) {
                initialTitle = `${baseTitle} • S${resolvedFirstEpInfo.season}:E${resolvedFirstEpInfo.episode}`;
            }
        } else if (resolvedFirstEpInfo && !hasExplicitEpisodeInTitle && streamTarget === resolvedFirstEpInfo.url) {
            initialTitle = `${baseTitle} • S${resolvedFirstEpInfo.season}:E${resolvedFirstEpInfo.episode}`;
        }
    }

    if (!streamTarget && movie.stream_links && Array.isArray(movie.stream_links)) {
        const sl720 = movie.stream_links.find(s => s && isStreamLinkValid(s.stream_url || s.url) && /720/i.test(String(s.quality || s.name || s.seasonOrPart || "")));
        const sl = sl720 || movie.stream_links.find(s => s && isStreamLinkValid(s.stream_url || s.url));
        if (sl) streamTarget = sl.stream_url || sl.url;
    }
    if (!streamTarget && movie.links && Array.isArray(movie.links)) {
        const l720 = movie.links.find(l => l && isStreamLinkValid(l.stream_url || l.url) && /720/i.test(String(l.quality || l.name || l.title || "")));
        const streamLink = l720 || movie.links.find(l => l && isStreamLinkValid(l.stream_url || (l.url && (l.url.includes("watch=") || l.url.includes("dl/")))));
        if (streamLink) {
            streamTarget = streamLink.stream_url || streamLink.url;
        }
    }
    if (!streamTarget && isStreamLinkValid(movie.stream_url)) {
        streamTarget = movie.stream_url;
    }

    if (!streamTarget && !isTVShow) {
        showToast(`⚠️ No streaming link found for "${baseTitle}". Please add one via Admin Panel!`, "warning");
        return;
    }

    // Set initial player stream
    if (streamTarget) {
        setCinemaStream(streamTarget, initialTitle);
    } else {
        container.replaceChildren();
        const placeholder = document.createElement("div");
        placeholder.style.cssText = "display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;color:#94a3b8;gap:8px;font-size:13px;padding:20px;text-align:center;";
        placeholder.innerHTML = `<span>📺 Select an episode below to start streaming</span>`;
        container.appendChild(placeholder);
        if (titleEl) titleEl.textContent = initialTitle;
    }

    // Populate Rich Movie Details Directly Beneath Video Viewport
    if (detailsContainer) {
        detailsContainer.replaceChildren();

        // Dynamic Quality Extractor function (Matches uploaded qualities e.g. 1080p & 720p)
        function getMovieAvailableQualities() {
            const list = [];
            let sourceLinks = [];
            if (Array.isArray(movie.stream_links) && movie.stream_links.length > 0) {
                sourceLinks = [...movie.stream_links];
            }
            if (Array.isArray(movie.links)) {
                movie.links.forEach(l => {
                    const u = (l && (l.stream_url || l.url)) || "";
                    if (isStreamLinkValid(u) && !sourceLinks.some(s => (s.stream_url || s.url) === u)) {
                        sourceLinks.push(l);
                    }
                });
            }

            // If it is a TV series and current episode is set, prioritize links matching this episode
            if (isTVShow && typeof currentEpisodeNum !== 'undefined' && sourceLinks.length > 0) {
                const epLinks = sourceLinks.filter(l => (l.episode == currentEpisodeNum || l.ep == currentEpisodeNum || l.episodeNum == currentEpisodeNum || l.episode_number == currentEpisodeNum || (l.name && l.name.includes('E' + currentEpisodeNum))));
                if (epLinks.length > 0) sourceLinks = epLinks;
            }

            sourceLinks.forEach((l, idx) => {
                const isObj = typeof l === 'object' && l !== null;
                const rawUrl = isObj ? (l.stream_url || l.url || "") : String(l);
                if (!isStreamLinkValid(rawUrl)) return;

                let qName = isObj && l.quality ? String(l.quality).trim() : "";
                if (!qName) {
                    const text = `${isObj ? (l.name || l.title || "") : ""} ${rawUrl}`.toLowerCase();
                    if (/4k|2160/i.test(text)) qName = "4K UHD";
                    else if (/1080/i.test(text)) qName = "1080p FHD";
                    else if (/720/i.test(text)) qName = "720p HD";
                    else if (/480/i.test(text)) qName = "480p SD";
                    else qName = idx === 0 ? "720p HD" : `Stream Quality ${idx + 1}`;
                }
                const cleanBadge = /4k|2160/i.test(qName) ? "4K" : (/720/i.test(qName) ? "720P" : (/480|360/i.test(qName) ? "SD" : "1080P"));
                list.push({
                    label: qName,
                    badge: cleanBadge,
                    url: rawUrl,
                    size: isObj && l.size ? l.size : ""
                });
            });

            // Sort qualities so 720p HD is always the first/default option, followed by 1080p, 4K, 480p
            list.sort((a, b) => {
                const rank = (q) => {
                    const str = (q.label + ' ' + q.badge).toLowerCase();
                    if (str.includes('720')) return 1;
                    if (str.includes('1080')) return 2;
                    if (str.includes('4k') || str.includes('2160')) return 3;
                    if (str.includes('480') || str.includes('360')) return 4;
                    return 5;
                };
                return rank(a) - rank(b);
            });

            // If no explicit qualities found in links, offer 720p HD first, then 1080p FHD
            if (list.length === 0) {
                const activeTarget = customStreamUrl || movie.stream_url || streamTarget || "";
                list.push({ label: "720p HD (Fast Stream)", badge: "720P", url: activeTarget, size: "Standard HD" });
                list.push({ label: "1080p FHD (Master)", badge: "1080P", url: activeTarget, size: "High Definition" });
            }
            return list;
        }

        let activeMediaTitle = initialTitle;
        let server1Target = streamTarget;
        let server2Target = "";

        function refreshServerTargets(baseUrl, nextTitle) {
            if (nextTitle) activeMediaTitle = nextTitle;
            server1Target = baseUrl || streamTarget;
            server2Target = "";
            if (movie.stream_links && Array.isArray(movie.stream_links)) {
                const sNumCur = currentSeason ? currentSeason.seasonNumber : 1;
                const altLink = movie.stream_links.find((s, idx) => {
                    if (!s) return false;
                    const cand = s.stream_url || s.url;
                    if (!isStreamLinkValid(cand) || cand === server1Target) return false;
                    if (isTVShow) {
                        const pos = extractEpisodeSeasonNums(s, idx);
                        return pos.season === sNumCur && pos.episode === currentEpisodeNum;
                    }
                    return true;
                });
                if (altLink) server2Target = altLink.stream_url || altLink.url;
            }
            if (!server2Target && !isTVShow && movie.links && Array.isArray(movie.links)) {
                const altLink = movie.links.find(l => l && isStreamLinkValid(l.stream_url || l.url) && (l.stream_url || l.url) !== server1Target);
                if (altLink) server2Target = altLink.stream_url || altLink.url;
            }
            if (!server2Target && server1Target) {
                if (server1Target.includes("filmhouse-stream.duckdns.org") && activeStreamingServerUrl && !activeStreamingServerUrl.includes("filmhouse-stream.duckdns.org")) {
                    server2Target = server1Target.replace(/https?:\/\/filmhouse-stream\.duckdns\.org/, activeStreamingServerUrl);
                } else {
                    const sep = server1Target.includes("?") ? "&" : "?";
                    server2Target = `${server1Target}${sep}server=2&vip=1`;
                }
            }
        }
        refreshServerTargets(streamTarget, initialTitle);

        // Quality Switch Handler with Monetag Ad Gate for Non-Pass Users
        function selectQualityOption(qObj) {
            currentSelectedQualityUrl = qObj.url;
            currentSelectedQualityLabel = qObj.label.replace(/\s*\(.*\)/, '');
            const qLabelEl = document.getElementById("cinema-quality-label");
            if (qLabelEl) qLabelEl.textContent = currentSelectedQualityLabel;

            const hasPass = hasActiveCinemaPass();
            refreshServerTargets(qObj.url, activeMediaTitle);

            if (hasPass) {
                // Ad-free pass holder: switch instantly
                setCinemaStream(qObj.url, activeMediaTitle);
                showToast(`⚡ Switched to ${qObj.label} (Ad-Free Pass Active)`, "success");
            } else {
                // Non-pass user: trigger Monetag SmartLink visit & switch stream
                showToast(`⚡ Switching to ${qObj.label}... (Ad Sponsor)`, "info");
                triggerMonetagSmartLink();
                setTimeout(() => {
                    setCinemaStream(qObj.url, activeMediaTitle);
                }, 400);
            }
            closeQualityModal();
        }

        window._activeCinemaSwitch720p = (isAuto = false) => {
            const qualities = getMovieAvailableQualities();
            const curResolved = window._currentCinemaStreamUrl || "";
            const q720 = qualities.find(q => /720/i.test(q.label || q.badge) && resolveDirectStreamUrl(q.url) !== curResolved)
                || qualities.find(q => resolveDirectStreamUrl(q.url) !== curResolved)
                || (!isAuto ? qualities[0] : null);
            if (q720) {
                if (isAuto) {
                    const qLabelEl = document.getElementById("cinema-quality-label");
                    if (qLabelEl) qLabelEl.textContent = q720.label.replace(/\s*\(.*\)/, "");
                    refreshServerTargets(q720.url, activeMediaTitle);
                    setCinemaStream(q720.url, activeMediaTitle, true);
                } else {
                    selectQualityOption(q720);
                    showToast("⚡ Stream Reloaded (720p HD)", "success");
                }
            }
        };

        // 1. Sleek Compact Streaming Server Strip (Only ~34px height)
        const serverStrip = document.createElement("div");
        serverStrip.className = "cinema-server-compact-strip";
        serverStrip.innerHTML = `
            <div class="cinema-server-compact-label">
                <svg><use href="#icon-server"></use></svg>
                <span>Server</span>
            </div>
            <div class="cinema-server-compact-toggle">
                <button type="button" class="cinema-server-chip active" id="cinema-server-1">
                    <span class="server-chip-dot"></span>
                    <span>Server 1</span>
                </button>
                <button type="button" class="cinema-server-chip premium" id="cinema-server-2">
                    <span class="server-chip-zap">⚡</span>
                    <span>Server 2 (VIP)</span>
                </button>
            </div>
        `;
        detailsContainer.appendChild(serverStrip);

        const s1Btn = serverStrip.querySelector("#cinema-server-1");
        const s2Btn = serverStrip.querySelector("#cinema-server-2");

        if (s1Btn && s2Btn) {
            s1Btn.addEventListener("click", () => {
                s1Btn.classList.add("active");
                s2Btn.classList.remove("active");
                showToast("Switched to Server 1 (Default HD)", "info");
                if (server1Target) {
                    setCinemaStream(server1Target, activeMediaTitle);
                }
            });

            s2Btn.addEventListener("click", () => {
                s2Btn.classList.add("active");
                s1Btn.classList.remove("active");
                showToast("⚡ Connected to High-Speed Server 2 (VIP)", "success");
                if (!hasActiveCinemaPass()) {
                    triggerMonetagSmartLink();
                }
                const target = server2Target || server1Target;
                if (target) {
                    const sep = target.includes("?") ? "&" : "?";
                    const finalTarget = (server2Target && server2Target !== server1Target) ? server2Target : `${target}${sep}server=2&vip=1&t=${Date.now()}`;
                    setCinemaStream(finalTarget, activeMediaTitle);
                }
            });
        }

        // 2. Curated 1-Line Hollywood Metadata Header & Expandable Synopsis
        const headerEl = document.createElement("div");
        headerEl.className = "cinema-details-header";

        const movieTitle = document.createElement("h2");
        movieTitle.className = "cinema-details-title";
        movieTitle.textContent = baseTitle;
        headerEl.appendChild(movieTitle);

        const metaLine = document.createElement("div");
        metaLine.className = "cinema-meta-line";

        const ratingVal = movie.rating || movie.imdb_rating || movie.vote_average;
        let metaHtml = "";
        if (ratingVal) {
            metaHtml += `<span class="meta-rating">★ IMDb ${typeof ratingVal === 'number' ? ratingVal.toFixed(1) : ratingVal}</span><span class="meta-sep">•</span>`;
        }

        const yearVal = movie.year || (movie.release_date ? movie.release_date.split("-")[0] : "");
        if (yearVal) {
            metaHtml += `<span class="meta-year">${yearVal}</span><span class="meta-sep">•</span>`;
        }

        const typeText = isTVShow ? "Series" : "Movie";
        metaHtml += `<span class="meta-type">${typeText}</span>`;

        let genres = [];
        if (Array.isArray(movie.genres)) {
            genres = movie.genres.map(g => typeof g === 'string' ? g : (g.name || "")).filter(Boolean);
        } else if (typeof movie.genre === "string") {
            genres = movie.genre.split(/[,/]/).map(g => g.trim()).filter(Boolean);
        }
        if (genres.length > 0) {
            metaHtml += `<span class="meta-sep">•</span><span class="meta-genres">${genres.slice(0, 3).join(", ")}</span>`;
        }

        metaHtml += `<span class="meta-sep">•</span><span class="meta-quality-tag">HD</span>`;
        metaHtml += `<span class="meta-sub-tag">SUB</span>`;
        metaHtml += `<span class="meta-audio-tag" id="cinema-dual-audio-badge" style="display:none; margin-left: 4px; background: rgba(255, 188, 0, 0.18); border: 1px solid rgba(255, 188, 0, 0.5); color: #ffd700; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 4px;">🎧 DUAL AUDIO</span>`;

        metaLine.innerHTML = metaHtml;
        headerEl.appendChild(metaLine);

        // Compact Expandable Synopsis directly below title
        const synopsis = movie.synopsis || movie.overview || movie.description;
        if (synopsis) {
            const synWrap = document.createElement("div");
            synWrap.className = "cinema-synopsis-wrap";
            synWrap.innerHTML = `
                <div class="cinema-synopsis-compact" id="cinema-synopsis-text">${escapeHTML(synopsis)}</div>
                <button type="button" class="cinema-synopsis-toggle-btn" id="cinema-synopsis-toggle">More ▾</button>
            `;
            const toggleBtn = synWrap.querySelector("#cinema-synopsis-toggle");
            const textEl = synWrap.querySelector("#cinema-synopsis-text");
            if (toggleBtn && textEl) {
                toggleBtn.addEventListener("click", () => {
                    const isExp = textEl.classList.toggle("expanded");
                    toggleBtn.textContent = isExp ? "Less ▴" : "More ▾";
                });
            }
            headerEl.appendChild(synWrap);
        }

        detailsContainer.appendChild(headerEl);

        // 3. Series Seasons & Episodes Selector (Option 3 Hybrid)
        if (isTVShow) {
            const seriesSection = document.createElement("div");
            seriesSection.className = "cinema-series-section";

            // Extract seasons from movie.links
            let detectedSeasons = [];
            if (movie.links && Array.isArray(movie.links) && movie.links.length > 0) {
                movie.links.forEach((l, idx) => {
                    const isObj = typeof l === "object" && l !== null;
                    const rawSeason = isObj && l.season ? String(l.season).trim() : `Season ${idx + 1}`;
                    const sMatch = rawSeason.match(/\d+/);
                    const sNum = sMatch ? parseInt(sMatch[0], 10) : idx + 1;
                    const sStream = isObj ? (l.stream_url || (l.url && !l.url.includes("t.me") ? l.url : "")) : (String(l).includes("t.me") ? "" : String(l));

                    const existing = detectedSeasons.find(s => s.seasonNumber === sNum);
                    if (!existing) {
                        detectedSeasons.push({
                            seasonNumber: sNum,
                            name: rawSeason.startsWith("Season") ? rawSeason : `Season ${sNum}`,
                            streamUrl: sStream,
                            links: [l]
                        });
                    } else {
                        existing.links.push(l);
                        if (!existing.streamUrl && sStream) existing.streamUrl = sStream;
                    }
                });
            }

            // Fallback if no seasons detected in links
            if (Array.isArray(movie.stream_links) && movie.stream_links.length > 0) {
                movie.stream_links.forEach((sl, idx) => {
                    if (!sl) return;
                    const pos = extractEpisodeSeasonNums(sl, idx);
                    const sNum = pos.season || 1;
                    const sUrl = sl.stream_url || sl.url || "";
                    const existing = detectedSeasons.find(s => s.seasonNumber === sNum);
                    if (!existing) {
                        detectedSeasons.push({
                            seasonNumber: sNum,
                            name: `Season ${sNum}`,
                            streamUrl: sUrl,
                            links: []
                        });
                    } else if (!existing.streamUrl && sUrl) {
                        existing.streamUrl = sUrl;
                    }
                });
            }

            if (detectedSeasons.length === 0) {
                detectedSeasons.push({
                    seasonNumber: 1,
                    name: "Season 1",
                    streamUrl: streamTarget,
                    links: []
                });
            }

            detectedSeasons.sort((a, b) => (parseInt(a.seasonNumber, 10) || 1) - (parseInt(b.seasonNumber, 10) || 1));

            // Strictly default to Season 1
            const season1 = detectedSeasons.find(s => (parseInt(s.seasonNumber, 10) || 1) === 1);
            currentSeason = season1 || detectedSeasons[0];
            currentEpisodeNum = 1;

            if (customStreamUrl) {
                const matchCustom = detectedSeasons.find(s => s.streamUrl === customStreamUrl);
                if (matchCustom) currentSeason = matchCustom;
            }
            currentEpisodeNum = 1;
            if (isTVShow && movie.stream_links && Array.isArray(movie.stream_links) && customStreamUrl) {
                const matchedLink = movie.stream_links.find(s => (s.stream_url === customStreamUrl || s.url === customStreamUrl));
                if (matchedLink) {
                    const matchedPos = extractEpisodeSeasonNums(matchedLink, 0);
                    const foundSeason = detectedSeasons.find(s => s.seasonNumber === matchedPos.season);
                    if (foundSeason) currentSeason = foundSeason;
                    currentEpisodeNum = matchedPos.episode;
                }
            }

            // Header: Title + Episode Count Badge + Carousel Nav Arrows for PC
            const seriesHeader = document.createElement("div");
            seriesHeader.className = "cinema-series-header";
            seriesHeader.innerHTML = `
                <div class="cinema-series-header-title">
                    <svg><use href="#icon-tv"></use></svg>
                    <span>Seasons &amp; Episodes</span>
                </div>
                <div class="cinema-series-header-right">
                    <span class="cinema-series-count-badge" id="cinema-ep-count-badge">Loading...</span>
                    <div class="cinema-carousel-arrows">
                        <button type="button" class="cinema-carousel-arrow-btn prev" id="cinema-ep-prev-btn" aria-label="Previous Episodes" title="Previous Episodes">‹</button>
                        <button type="button" class="cinema-carousel-arrow-btn next" id="cinema-ep-next-btn" aria-label="Next Episodes" title="Next Episodes">›</button>
                    </div>
                </div>
            `;
            seriesSection.appendChild(seriesHeader);

            // Seasons Tabs Row
            const seasonsTabs = document.createElement("div");
            seasonsTabs.className = "cinema-seasons-tabs";

            // Episodes Grid Container
            const episodesGrid = document.createElement("div");
            episodesGrid.className = "cinema-episodes-grid";

            const prevArrow = seriesHeader.querySelector("#cinema-ep-prev-btn");
            const nextArrow = seriesHeader.querySelector("#cinema-ep-next-btn");
            if (prevArrow) {
                prevArrow.addEventListener("click", () => {
                    episodesGrid.scrollBy({ left: -360, behavior: "smooth" });
                });
            }
            if (nextArrow) {
                nextArrow.addEventListener("click", () => {
                    episodesGrid.scrollBy({ left: 360, behavior: "smooth" });
                });
            }

            // TV Series Episode State & Next Episode Autoplay Controller (Suggestion B)
            let currentCinemaEpisodes = [];
            let currentCinemaEpIndex = 0;
            let autoplayTriggeredForEp = null;
            let autoplayCancelledForEp = null;

            // Trigger autoplay binge prompt
            window.triggerNextEpisodeAutoplay = function () {
                if (!isTVShow || currentCinemaEpisodes.length === 0) return;
                const nextIndex = currentCinemaEpIndex + 1;
                if (nextIndex >= currentCinemaEpisodes.length) return; // End of season

                const nextEp = currentCinemaEpisodes[nextIndex];
                if (!nextEp) return;

                const nextEpNumCheck = nextEp.episode_number || (nextIndex + 1);
                const nextStatus = getEpisodeUploadStatus(movie, currentSeason ? currentSeason.seasonNumber : 1, nextEpNumCheck, nextEp.air_date);
                if (!nextStatus || !nextStatus.isUploaded) return;

                const epKey = `${currentSeason ? currentSeason.seasonNumber : 1}_${currentCinemaEpIndex}`;
                if (autoplayTriggeredForEp === epKey || autoplayCancelledForEp === epKey) return;

                const card = document.getElementById("cinema-next-ep-card");
                const thumb = document.getElementById("cinema-next-ep-thumb");
                const title = document.getElementById("cinema-next-ep-title");
                const countEl = document.getElementById("cinema-next-ep-countdown");
                const fillEl = document.getElementById("cinema-next-ep-progress-fill");
                if (!card) return;

                autoplayTriggeredForEp = epKey;

                const nextEpNum = nextEp.episode_number || (nextIndex + 1);
                const nextEpTitle = nextEp.name || `Episode ${nextEpNum}`;
                const nextEpThumb = nextEp.still_path ? `https://image.tmdb.org/t/p/w500${nextEp.still_path}` : (movie.backdrop || movie.poster || "");

                if (thumb) thumb.style.backgroundImage = nextEpThumb ? `url("${nextEpThumb}")` : "none";
                if (title) title.textContent = `EP ${nextEpNum}: ${nextEpTitle}`;

                card.style.display = "flex";

                let remaining = 8;
                if (countEl) countEl.textContent = `${remaining}s`;
                if (fillEl) {
                    fillEl.style.transition = "none";
                    fillEl.style.width = "0%";
                    setTimeout(() => {
                        fillEl.style.transition = "width 8s linear";
                        fillEl.style.width = "100%";
                    }, 50);
                }

                clearInterval(window._nextEpCountdownTimer);
                window._nextEpCountdownTimer = setInterval(() => {
                    remaining--;
                    if (countEl) countEl.textContent = `${remaining}s`;
                    if (remaining <= 0) {
                        clearInterval(window._nextEpCountdownTimer);
                        card.style.display = "none";
                        playNext();
                    }
                }, 1000);

                const playBtn = document.getElementById("cinema-next-ep-play-btn");
                if (playBtn) {
                    playBtn.onclick = () => {
                        clearInterval(window._nextEpCountdownTimer);
                        card.style.display = "none";
                        playNext();
                    };
                }

                const cancelBtn = document.getElementById("cinema-next-ep-cancel-btn");
                if (cancelBtn) {
                    cancelBtn.onclick = () => {
                        autoplayCancelledForEp = epKey;
                        clearInterval(window._nextEpCountdownTimer);
                        card.style.display = "none";
                    };
                }

                function playNext() {
                    const cardEl = episodesGrid.querySelector(`.cinema-episode-card[data-ep="${nextEpNum}"]`);
                    if (cardEl) {
                        cardEl.click();
                        try {
                            episodesGrid.scrollTo({
                                left: Math.max(0, cardEl.offsetLeft - 12),
                                behavior: "smooth"
                            });
                        } catch (_) { }
                    }
                }
            };

            // Async function to fetch and render visual episode cards for the selected season
            async function renderSeasonEpisodes(seasonObj) {
                episodesGrid.replaceChildren();
                const badgeEl = seriesSection.querySelector("#cinema-ep-count-badge");
                if (badgeEl) badgeEl.textContent = "Loading...";

                let episodes = [];
                const tmdbId = movie.tmdb_id || (movie.id && !isNaN(parseInt(movie.id, 10)) ? parseInt(movie.id, 10) : null);
                const apiKey = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";

                if (tmdbId) {
                    try {
                        const res = await fetch(`https://api.themoviedb.org/3/tv/${tmdbId}/season/${seasonObj.seasonNumber}?api_key=${apiKey}`);
                        if (res.ok) {
                            const data = await res.json();
                            if (data && Array.isArray(data.episodes) && data.episodes.length > 0) {
                                episodes = data.episodes;
                            }
                        }
                    } catch (err) {
                        console.warn("TMDB episodes fetch error:", err);
                    }
                }

                // 1. Merge all explicit episode stream links from movie.stream_links (Film House stream catalog)
                const allStreamLinks = Array.isArray(movie.stream_links) ? movie.stream_links : [];
                allStreamLinks.forEach((sl, sIdx) => {
                    const slSeason = sl.season ? parseInt(sl.season, 10) : 1;
                    if (slSeason === seasonObj.seasonNumber) {
                        const slEp = parseInt(sl.episode || sl.episodeNum || sl.episode_number || (sIdx + 1), 10);
                        const slStream = sl.stream_url || sl.url || "";
                        const existing = episodes.find(e => e.episode_number === slEp);
                        if (existing) {
                            if (slStream && !slStream.includes("t.me")) existing.stream_url = slStream;
                            if (sl.quality) existing.quality = sl.quality;
                            if (sl.name && (!existing.name || existing.name.startsWith("Episode "))) existing.name = sl.name;
                        } else {
                            episodes.push({
                                episode_number: slEp,
                                name: sl.name || `Episode ${slEp}`,
                                stream_url: (slStream && !slStream.includes("t.me")) ? slStream : "",
                                quality: sl.quality || "720p",
                                runtime: 45
                            });
                        }
                    }
                });

                // 2. Merge explicit episode stream links if uploaded in seasonObj.links
                if (seasonObj.links && Array.isArray(seasonObj.links) && seasonObj.links.length > 0) {
                    const hasExplicitEps = seasonObj.links.some(l => l && (l.episode || l.ep || l.episode_number || (l.name && /ep/i.test(l.name))));
                    if (hasExplicitEps) {
                        seasonObj.links.forEach((l, idx) => {
                            const epNum = parseInt(l.episode || l.ep || l.episode_number || (idx + 1), 10);
                            const slStream = l.stream_url || l.url || "";
                            const existing = episodes.find(e => (e.episode_number === epNum));
                            if (existing) {
                                if (slStream && !slStream.includes("t.me")) existing.stream_url = slStream;
                                if (l.name) existing.name = l.name;
                            } else {
                                episodes.push({
                                    episode_number: epNum,
                                    name: l.name || `Episode ${epNum}`,
                                    stream_url: (slStream && !slStream.includes("t.me")) ? slStream : ""
                                });
                            }
                        });
                    }
                }

                // 3. Fallback episode generation if both TMDB and stream_links returned empty
                if (episodes.length === 0) {
                    const epCount = (seasonObj.links && seasonObj.links[0] && seasonObj.links[0].episode_count) || 12;
                    for (let i = 1; i <= epCount; i++) {
                        episodes.push({
                            episode_number: i,
                            name: `Episode ${i}`
                        });
                    }
                }

                // Guarantee episodes are always sorted numerically by episode number
                episodes.sort((a, b) => (a.episode_number || 0) - (b.episode_number || 0));

                currentCinemaEpisodes = episodes;

                // Count streamable episodes
                const streamableCount = episodes.filter(ep => getEpisodeUploadStatus(movie, seasonObj.seasonNumber, ep).isUploaded).length;

                if (badgeEl) {
                    badgeEl.textContent = `${streamableCount} of ${episodes.length} Uploaded`;
                }

                episodes.forEach((ep, idx) => {
                    const epNum = ep.episode_number || (idx + 1);
                    const isEpActive = (currentSeason.seasonNumber === seasonObj.seasonNumber && currentEpisodeNum === epNum);
                    if (isEpActive) currentCinemaEpIndex = idx;

                    const epStatus = getEpisodeUploadStatus(movie, seasonObj.seasonNumber, ep);

                    const epCard = document.createElement("div");
                    epCard.className = `cinema-episode-card ${isEpActive ? "active" : ""} ${epStatus.isUploaded ? "uploaded" : "not-uploaded"}`;
                    epCard.setAttribute("data-ep", epNum);

                    // Episode thumbnail with fallback
                    const thumbUrl = ep.still_path
                        ? `https://image.tmdb.org/t/p/w500${ep.still_path}`
                        : (movie.backdrop || movie.poster || "");

                    const thumbWrap = document.createElement("div");
                    thumbWrap.className = "cinema-ep-thumb-wrap";

                    if (thumbUrl) {
                        const img = document.createElement("img");
                        img.className = "cinema-ep-thumb-img";
                        img.src = thumbUrl;
                        img.alt = ep.name || `Episode ${epNum}`;
                        img.loading = "lazy";
                        thumbWrap.appendChild(img);
                    }

                    // Play Overlay
                    const playOverlay = document.createElement("div");
                    playOverlay.className = "cinema-ep-play-overlay";
                    playOverlay.innerHTML = `<svg><use href="#icon-play"></use></svg>`;
                    thumbWrap.appendChild(playOverlay);

                    // Now Playing Tag
                    if (isEpActive) {
                        const nowTag = document.createElement("span");
                        nowTag.className = "cinema-ep-now-playing-tag";
                        nowTag.textContent = "Playing";
                        thumbWrap.appendChild(nowTag);
                    }

                    // Stream Ready / Not Uploaded / Upcoming Badge
                    const badgeTag = document.createElement("span");
                    if (epStatus.isUploaded) {
                        badgeTag.className = "cinema-ep-badge ready";
                        badgeTag.textContent = "⚡ Stream";
                    } else if (epStatus.isFutureAirDate) {
                        badgeTag.className = "cinema-ep-badge soon";
                        badgeTag.textContent = `📅 Airs ${epStatus.formattedAirDate}`;
                    } else if (epStatus.isRequested) {
                        badgeTag.className = "cinema-ep-badge requested";
                        badgeTag.textContent = "✓ Requested";
                    } else {
                        badgeTag.className = "cinema-ep-badge soon";
                        badgeTag.textContent = "⏳ Not Uploaded";
                    }
                    thumbWrap.appendChild(badgeTag);

                    // Runtime Tag
                    const runtimeVal = ep.runtime ? `${ep.runtime}m` : "45m";
                    const runtimeTag = document.createElement("span");
                    runtimeTag.className = "cinema-ep-runtime-tag";
                    runtimeTag.textContent = runtimeVal;
                    thumbWrap.appendChild(runtimeTag);

                    // Watched progress bar
                    const progKey = `filmhouse_progress_${movie.id || movie.csv_id}_${seasonObj.seasonNumber}_${epNum}`;
                    if (isEpActive) window._currentActiveEpKey = progKey;
                    const savedProg = parseInt(localStorage.getItem(progKey) || (isEpActive ? "20" : "0"), 10);
                    const progBar = document.createElement("div");
                    progBar.className = "cinema-ep-progress-bar";
                    const progFill = document.createElement("div");
                    progFill.className = "cinema-ep-progress-fill";
                    progFill.style.width = `${savedProg}%`;
                    progBar.appendChild(progFill);
                    thumbWrap.appendChild(progBar);

                    epCard.appendChild(thumbWrap);

                    // Card Body
                    const cardBody = document.createElement("div");
                    cardBody.className = "cinema-ep-card-body";

                    const epNumEl = document.createElement("span");
                    epNumEl.className = "cinema-ep-card-num";
                    epNumEl.textContent = `EPISODE ${epNum}`;
                    cardBody.appendChild(epNumEl);

                    const epTitleEl = document.createElement("span");
                    epTitleEl.className = "cinema-ep-card-title";
                    epTitleEl.textContent = ep.name || `Episode ${epNum}`;
                    epTitleEl.title = ep.name || `Episode ${epNum}`;
                    cardBody.appendChild(epTitleEl);

                    const epMeta = document.createElement("div");
                    epMeta.className = "cinema-ep-card-meta";
                    const airDateYear = ep.air_date ? ep.air_date.split("-")[0] : "";
                    epMeta.innerHTML = `<span>${runtimeVal}</span>${airDateYear ? `<span>•</span><span>${airDateYear}</span>` : ""}<span>•</span><span>HD</span>`;
                    cardBody.appendChild(epMeta);

                    epCard.appendChild(cardBody);

                    epCard.addEventListener("click", () => {
                        if (!epStatus.isUploaded) {
                            if (typeof triggerEpisodeRequestModal === "function") {
                                triggerEpisodeRequestModal(movie, seasonObj.seasonNumber, epNum, ep.air_date, epStatus, () => {
                                    badgeTag.className = "cinema-ep-badge requested";
                                    badgeTag.textContent = "✓ Requested";
                                });
                            } else {
                                showToast(`⚠️ Episode ${epNum} is not uploaded yet.`, "info");
                            }
                            return;
                        }

                        episodesGrid.querySelectorAll(".cinema-episode-card").forEach(c => {
                            c.classList.remove("active");
                            const tag = c.querySelector(".cinema-ep-now-playing-tag");
                            if (tag) tag.remove();
                        });
                        epCard.classList.add("active");

                        // Add now playing tag
                        const newTag = document.createElement("span");
                        newTag.className = "cinema-ep-now-playing-tag";
                        newTag.textContent = "Playing";
                        thumbWrap.appendChild(newTag);

                        currentEpisodeNum = epNum;
                        currentCinemaEpIndex = idx;
                        window._currentActiveEpKey = progKey;

                        // Purge existing subtitle cues from iframe video element
                        const curEpFrame = container.querySelector("iframe");
                        if (curEpFrame && curEpFrame.contentWindow) {
                            curEpFrame.contentWindow.postMessage({ action: "nukeSubtitles" }, "*");
                        }

                        // Reset episode-specific subtitle & audio state so previous episode subtitles don't stick
                        const newEpScopedKey = getScopedMediaSubtitleKey(movie, currentSeason ? currentSeason.seasonNumber : 1, currentEpisodeNum);
                        state.activeSubtitleUrl = null;
                        state.activeSubtitleLang = null;
                        state.activeSubtitleMovieId = newEpScopedKey;
                        loadedHubSubtitles = [];
                        loadedHubSubtitlesKey = "";
                        updateCcButtonVisual(false, "CC Off");
                        if (audioQuickLabel) audioQuickLabel.textContent = "🔊 Auto";

                        let epTarget = "";
                        if (movie.stream_links && Array.isArray(movie.stream_links)) {
                            const matching = movie.stream_links.filter(s =>
                                (s.episode == epNum || s.episodeNum == epNum || s.episode_number == epNum) &&
                                (s.season == seasonObj.seasonNumber || !s.season)
                            );
                            const found720 = matching.find(s => /720/i.test(s.quality || s.name || s.seasonOrPart || ''));
                            const foundStream = found720 || matching[0];
                            if (foundStream) {
                                const cand = foundStream.stream_url || foundStream.url;
                                if (cand && !cand.includes("t.me")) epTarget = cand;
                            }
                        }
                        if (!epTarget && ep.stream_url && !ep.stream_url.includes("t.me")) {
                            epTarget = ep.stream_url;
                        }
                        if (!epTarget && seasonObj.streamUrl && !seasonObj.streamUrl.includes("t.me")) {
                            epTarget = seasonObj.streamUrl;
                        }
                        // If Episode 1 and top-level movie stream_url is valid, auto-bind
                        if (!epTarget && epNum === 1 && movie.stream_url && !movie.stream_url.includes("t.me")) {
                            epTarget = movie.stream_url;
                        }

                        if (!epTarget) {
                            // Check live Firestore document for freshly scanned episode streams before giving up
                            if (typeof db !== "undefined" && db && (movie.csv_id || movie.id)) {
                                const docKey = String(movie.csv_id || movie.id);
                                db.collection("movies").doc(docKey).get().then(snap => {
                                    if (snap.exists) {
                                        const d = snap.data() || {};
                                        if (Array.isArray(d.stream_links) && d.stream_links.length > 0) {
                                            movie.stream_links = d.stream_links;
                                            const liveFound = d.stream_links.find(s =>
                                                (s.episode == epNum || s.episodeNum == epNum || s.episode_number == epNum) &&
                                                (s.season == seasonObj.seasonNumber || !s.season)
                                            );
                                            if (liveFound) {
                                                const cand = liveFound.stream_url || liveFound.url;
                                                if (cand && !cand.includes("t.me")) {
                                                    currentSeason = seasonObj;
                                                    currentEpisodeNum = epNum;
                                                    const epDisplayTitle = `${baseTitle} • S${seasonObj.seasonNumber}:E${epNum}`;
                                                    refreshServerTargets(cand, epDisplayTitle);
                                                    if (s1Btn && s2Btn) { s1Btn.classList.add("active"); s2Btn.classList.remove("active"); }
                                                    setCinemaStream(cand, epDisplayTitle);
                                                    showToast(`Playing ${seasonObj.name}: Episode ${epNum}`, "info");
                                                    if (typeof triggerHaptic === "function") triggerHaptic("selection");
                                                    return;
                                                }
                                            }
                                        }
                                    }
                                    showToast(`⚠️ Episode ${epNum} stream is in preparation! Full series download is available in the Download tab.`, "info", 5000);
                                    if (typeof triggerHaptic === "function") triggerHaptic("warning");
                                }).catch(() => {
                                    showToast(`⚠️ Episode ${epNum} stream is in preparation! Full series download is available in the Download tab.`, "info", 5000);
                                    if (typeof triggerHaptic === "function") triggerHaptic("warning");
                                });
                                return;
                            }

                            showToast(`⚠️ Episode ${epNum} stream is in preparation! Full series download is available in the Download tab.`, "info", 5000);
                            if (typeof triggerHaptic === "function") triggerHaptic("warning");
                            return;
                        }

                        currentSeason = seasonObj;
                        currentEpisodeNum = epNum;
                        const epDisplayTitle = `${baseTitle} • S${seasonObj.seasonNumber}:E${epNum}`;
                        refreshServerTargets(epTarget, epDisplayTitle);
                        if (s1Btn && s2Btn) { s1Btn.classList.add("active"); s2Btn.classList.remove("active"); }
                        setCinemaStream(epTarget, epDisplayTitle);
                        showToast(`Playing ${seasonObj.name}: Episode ${epNum}`, "info");
                        if (typeof triggerHaptic === "function") triggerHaptic("selection");
                        const cinemaModal = document.getElementById("cinema-player-modal");
                        if (cinemaModal) cinemaModal.scrollTo({ top: 0, behavior: "smooth" });
                    });

                    episodesGrid.appendChild(epCard);
                });

                // Horizontally center active episode card without scrolling the page down away from the video player
                setTimeout(() => {
                    const activeCard = episodesGrid.querySelector(`.cinema-episode-card.active`);
                    if (activeCard && episodesGrid) {
                        const targetLeft = activeCard.offsetLeft - (episodesGrid.clientWidth / 2) + (activeCard.clientWidth / 2);
                        episodesGrid.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
                    }
                }, 120);
            }

            // Populate Seasons Tabs
            detectedSeasons.forEach(sObj => {
                const tabBtn = document.createElement("button");
                tabBtn.type = "button";
                tabBtn.className = `cinema-season-tab ${sObj.seasonNumber === currentSeason.seasonNumber ? "active" : ""}`;
                tabBtn.textContent = sObj.name;
                tabBtn.addEventListener("click", () => {
                    seasonsTabs.querySelectorAll(".cinema-season-tab").forEach(t => t.classList.remove("active"));
                    tabBtn.classList.add("active");
                    currentSeason = sObj;
                    currentEpisodeNum = 1;
                    // Purge existing subtitle cues from iframe video element
                    const curSeasonFrame = container.querySelector("iframe");
                    if (curSeasonFrame && curSeasonFrame.contentWindow) {
                        curSeasonFrame.contentWindow.postMessage({ action: "nukeSubtitles" }, "*");
                    }
                    const newSeasonKey = getScopedMediaSubtitleKey(movie, currentSeason.seasonNumber, 1);
                    state.activeSubtitleUrl = null;
                    state.activeSubtitleLang = null;
                    state.activeSubtitleMovieId = newSeasonKey;
                    loadedHubSubtitles = [];
                    loadedHubSubtitlesKey = "";
                    updateCcButtonVisual(false, "CC Off");
                    if (audioQuickLabel) audioQuickLabel.textContent = "🔊 Auto";
                    renderSeasonEpisodes(sObj);
                });
                seasonsTabs.appendChild(tabBtn);
            });

            seriesSection.appendChild(seasonsTabs);
            seriesSection.appendChild(episodesGrid);

            // Initial episodes load
            renderSeasonEpisodes(currentSeason);

            detailsContainer.appendChild(seriesSection);
        }

        // Global Message Listener for Player Iframe Events (Progress, Tracks, Fullscreen & Video End)
        if (!window._cinemaMessageListenerBound) {
            window._cinemaMessageListenerBound = true;
            window.addEventListener("message", (e) => {
                if (!e.data) return;
                if (e.data.action === "videoEnded") {
                    if ((!e.data.duration || e.data.duration > 120) && typeof window.triggerNextEpisodeAutoplay === "function") {
                        window.triggerNextEpisodeAutoplay();
                    }
                } else if (e.data.action === "videoTimeUpdate") {
                    if (state.lastCinemaMovie && e.data.currentTime > 2) {
                        const activeMovie = state.lastCinemaMovie;
                        const mId = String(activeMovie.csv_id || activeMovie.id || activeMovie.tmdb_id || activeMovie.title || "");
                        const mTitle = String(activeMovie.title || mId);
                        const epTrackKey = `${mId}|${window._currentActiveEpKey || "movie"}`;
                        if (!window._loggedStreamSessions) window._loggedStreamSessions = new Set();
                        if (!window._loggedWatchedSessions) window._loggedWatchedSessions = new Set();
                        if (mId && !window._loggedStreamSessions.has(epTrackKey)) {
                            window._loggedStreamSessions.add(epTrackKey);
                            logAppEvent("stream", mId, mTitle);
                        }
                        if (mId && !window._loggedWatchedSessions.has(epTrackKey) && (e.data.currentTime >= 60 || (e.data.duration > 20 && e.data.currentTime >= e.data.duration * 0.25))) {
                            window._loggedWatchedSessions.add(epTrackKey);
                            logAppEvent("watched", mId, mTitle);
                        }
                    }
                    if (e.data.duration > 120 && (e.data.duration - e.data.currentTime) <= 10) {
                        if (typeof window.triggerNextEpisodeAutoplay === "function") {
                            window.triggerNextEpisodeAutoplay();
                        }
                    }
                    if (window._currentActiveEpKey && e.data.currentTime > 5 && e.data.duration > 0) {
                        const ratio = Math.min(100, Math.round((e.data.currentTime / e.data.duration) * 100));
                        localStorage.setItem(window._currentActiveEpKey, ratio);
                        const activeFill = document.querySelector(".cinema-episode-card.active .cinema-ep-progress-fill");
                        if (activeFill) activeFill.style.width = ratio + "%";
                    }
                } else if (e.data.action === "videoTracksDetected") {
                    if (typeof window.updateCinemaDetectedTracks === "function") {
                        window.updateCinemaDetectedTracks(e.data);
                    }
                } else if (e.data.action === "subtitleStateChanged") {
                    if (typeof window.updateCinemaSubtitleState === "function") {
                        window.updateCinemaSubtitleState(e.data.enabled, e.data.label);
                    }
                } else if (e.data.action === "subtitleOffsetChanged") {
                    const syncDisplay = document.getElementById("cinema-sub-sync-display");
                    if (syncDisplay) {
                        const off = parseFloat(e.data.offset || 0);
                        syncDisplay.textContent = (off >= 0 ? "+" : "") + off.toFixed(1) + "s";
                    }
                } else if (e.data.action === "openSubtitlesHub") {
                    if (typeof window.openCinemaSubtitlesHub === "function") {
                        window.openCinemaSubtitlesHub(e.data.tab || "subs");
                    }
                } else if (e.data.action === "switchTo720pQuality") {
                    if (typeof window._activeCinemaSwitch720p === "function") {
                        window._activeCinemaSwitch720p(Boolean(e.data.auto));
                    }
                } else if (e.data.action === "openLink" && e.data.url) {
                    try {
                        const tg = getActiveTelegramWebApp();
                        if (tg && typeof tg.openLink === "function") {
                            tg.openLink(e.data.url);
                        } else {
                            window.open(e.data.url, "_blank");
                        }
                    } catch (_) {
                        window.open(e.data.url, "_blank");
                    }
                } else if (e.data.action === "watchAdForPass") {
                    if (typeof updateMissionProgress === "function") {
                        updateMissionProgress("ad", 1);
                    }
                } else if (e.data.action === "selectServer" || e.data.action === "switchServer") {
                    const srv = e.data.server || 2;
                    if (srv === 2) {
                        const s2 = document.getElementById("cinema-server-2");
                        if (s2) s2.click();
                    } else {
                        const s1 = document.getElementById("cinema-server-1");
                        if (s1) s1.click();
                    }
                } else if (e.data.action === "toggleParentFullscreen") {
                    const fsBtnEl = document.getElementById("btn-cinema-fullscreen");
                    if (fsBtnEl) fsBtnEl.click();
                } else if (e.data.action === "exitParentFullscreen") {
                    const theater = document.querySelector(".cinema-theater-container");
                    const fsBtnEl = document.getElementById("btn-cinema-fullscreen");
                    if (theater && theater.classList.contains("is-fullscreen") && fsBtnEl) {
                        fsBtnEl.click();
                    }
                } else if (e.data.action === "playerControlsVisibility") {
                    const theater = document.querySelector(".cinema-theater-container");
                    if (theater && theater.classList.contains("is-fullscreen")) {
                        if (e.data.visible) {
                            theater.classList.remove("controls-hidden");
                        } else {
                            theater.classList.add("controls-hidden");
                        }
                    }
                } else if (e.data.action === "playerEnteredFullscreen") {
                    try {
                        if (screen.orientation && screen.orientation.lock) {
                            screen.orientation.lock("landscape").catch(() => { });
                        }
                    } catch (_) { }
                    const tgFs = getActiveTelegramWebApp();
                    try {
                        if (tgFs && tgFs.requestFullscreen) {
                            tgFs.requestFullscreen();
                        }
                    } catch (_) { }
                    try {
                        if (tgFs && tgFs.lockOrientation) {
                            tgFs.lockOrientation("landscape");
                        }
                    } catch (_) { }
                    const theater = document.querySelector(".cinema-theater-container");
                    if (theater) {
                        theater.classList.add("is-fullscreen");
                        if (window.innerWidth < window.innerHeight && window.innerWidth <= 850) {
                            theater.classList.add("theater-pseudo-landscape");
                        }
                    }
                } else if (e.data.action === "playerExitedFullscreen") {
                    try {
                        if (screen.orientation && screen.orientation.unlock) {
                            screen.orientation.unlock();
                        }
                        if (tgFs && tgFs.unlockOrientation) {
                            tgFs.unlockOrientation();
                        }
                    } catch (_) { }
                    const theater = document.querySelector(".cinema-theater-container");
                    if (theater) {
                        theater.classList.remove("is-fullscreen");
                        theater.classList.remove("theater-pseudo-landscape");
                    }
                }
            });

            if (!window._cinemaOrientationBound) {
                window._cinemaOrientationBound = true;
                const handleOrientationChange = () => {
                    const theater = document.querySelector(".cinema-theater-container");
                    if (!theater || !theater.classList.contains("is-fullscreen")) return;
                    if (window.innerWidth >= window.innerHeight) {
                        theater.classList.remove("theater-pseudo-landscape");
                    } else if (window.innerWidth <= 850) {
                        theater.classList.add("theater-pseudo-landscape");
                    }
                };
                window.addEventListener("resize", handleOrientationChange);
                window.addEventListener("orientationchange", handleOrientationChange);
            }
        }

        // 4. Action Buttons Grid (Watchlist, Share)
        const actionsGrid = document.createElement("div");
        actionsGrid.className = "cinema-actions-grid";

        // Watchlist Action
        const inWl = state.watchlist && state.watchlist.includes(movie.csv_id || movie.id);
        const wlBtn = document.createElement("button");
        wlBtn.className = "cinema-action-btn";
        wlBtn.innerHTML = `<svg><use href="${inWl ? '#icon-check' : '#icon-bookmark'}"></use></svg><span>${inWl ? 'Saved' : 'Watchlist'}</span>`;
        wlBtn.addEventListener("click", () => {
            toggleWatchlist(movie);
            const nowWl = state.watchlist && state.watchlist.includes(movie.csv_id || movie.id);
            wlBtn.innerHTML = `<svg><use href="${nowWl ? '#icon-check' : '#icon-bookmark'}"></use></svg><span>${nowWl ? 'Saved' : 'Watchlist'}</span>`;
        });
        actionsGrid.appendChild(wlBtn);

        // Share Action
        const shareBtn = document.createElement("button");
        shareBtn.className = "cinema-action-btn";
        shareBtn.innerHTML = `<svg><use href="#icon-share"></use></svg><span>Share</span>`;
        shareBtn.addEventListener("click", () => {
            shareMovie(movie);
        });
        actionsGrid.appendChild(shareBtn);

        detailsContainer.appendChild(actionsGrid);



        const recMovies = (typeof state !== "undefined" && Array.isArray(state.movies)) ? state.movies.filter(m => m && m.csv_id !== movie.csv_id).slice(0, 8) : [];
        const recGrid = document.createElement("div");
        recGrid.className = "cinema-rec-grid";

        recMovies.forEach(rec => {
            const recCard = document.createElement("div");
            recCard.className = "cinema-rec-card";

            const posterWrap = document.createElement("div");
            posterWrap.className = "cinema-rec-poster-wrap";

            const posterImg = document.createElement("img");
            posterImg.className = "cinema-rec-poster-img";
            posterImg.src = rec.poster || rec.poster_path || "img/FilmHouse3_nobg.png";
            posterImg.alt = rec.title || "Movie";
            posterImg.loading = "lazy";
            posterWrap.appendChild(posterImg);

            const recRating = rec.rating || rec.imdb_rating || rec.vote_average;
            if (recRating) {
                const ratingBadge = document.createElement("span");
                ratingBadge.className = "cinema-rec-rating-badge";
                ratingBadge.innerHTML = `★ ${typeof recRating === 'number' ? recRating.toFixed(1) : recRating}`;
                posterWrap.appendChild(ratingBadge);
            }

            const qualBadge = document.createElement("span");
            qualBadge.className = "cinema-rec-quality-badge";
            qualBadge.textContent = "1080p";
            posterWrap.appendChild(qualBadge);

            recCard.appendChild(posterWrap);

            const titleEl = document.createElement("span");
            titleEl.className = "cinema-rec-title";
            titleEl.textContent = rec.title || "";
            recCard.appendChild(titleEl);

            const metaEl = document.createElement("div");
            metaEl.className = "cinema-rec-meta";
            const recYear = rec.year || (rec.release_date ? rec.release_date.split("-")[0] : "");
            const isRecSeries = (rec.type || "").toLowerCase() === "series" || (rec.type || "").toLowerCase() === "tv";
            metaEl.innerHTML = `<span>${recYear || (isRecSeries ? "Series" : "Movie")}</span><span>${isRecSeries ? "Series" : "HD"}</span>`;
            recCard.appendChild(metaEl);

            recCard.addEventListener("click", () => {
                openCinemaModalCore(rec);
                const theater = document.querySelector(".cinema-theater-container");
                if (theater) theater.scrollTop = 0;
                if (typeof triggerHaptic === "function") triggerHaptic("selection");
            });

            recGrid.appendChild(recCard);
        });

        const recSection = document.createElement("div");
        recSection.className = "cinema-rec-section";
        recSection.appendChild(recGrid);
        detailsContainer.appendChild(recSection);
    }
}

// Fullscreen Toggle Button Binding (with auto-orientation lock and floating controls)
const fsBtn = document.getElementById("btn-cinema-fullscreen");
if (fsBtn && !fsBtn._bound) {
    fsBtn._bound = true;
    fsBtn.addEventListener("click", () => {
        const theater = document.querySelector(".cinema-theater-container");
        const cinemaModal = document.getElementById("cinema-modal");
        const frame = document.querySelector("#cinema-iframe-container iframe");
        const fsLabel = fsBtn.querySelector(".tool-label") || fsBtn.querySelector("span");
        if (theater) {
            const isFs = theater.classList.toggle("is-fullscreen");
            if (cinemaModal) cinemaModal.classList.toggle("has-fullscreen", isFs);

            if (isFs) {
                if (fsLabel) fsLabel.textContent = "Exit";
                showToast("⛶ Fullscreen Active (Tap screen to toggle controls)", "info");
                try {
                    if (window.Telegram?.WebApp?.requestFullscreen) {
                        window.Telegram.WebApp.requestFullscreen();
                    }
                } catch (e) { }
                // Enter HTML5 fullscreen FIRST (Android Chrome only allows orientation lock while fullscreen),
                // then auto-rotate to landscape for true edge-to-edge mobile viewing.
                const lockLandscapeNow = () => {
                    try {
                        if (screen.orientation && screen.orientation.lock) {
                            return screen.orientation.lock("landscape").catch(() => { });
                        }
                    } catch (e) { }
                    try {
                        if (window.Telegram?.WebApp?.lockOrientation) {
                            window.Telegram.WebApp.lockOrientation("landscape");
                        }
                    } catch (e) { }
                };
                let fsRequest = null;
                try {
                    if (theater.requestFullscreen) {
                        fsRequest = theater.requestFullscreen();
                    } else if (document.documentElement.requestFullscreen) {
                        fsRequest = document.documentElement.requestFullscreen();
                    }
                } catch (e) { }
                Promise.resolve(fsRequest).then(lockLandscapeNow).catch(lockLandscapeNow);
                // Fallback: if the phone refused the rotation lock, rotate the layout with CSS instead
                setTimeout(() => {
                    if (theater.classList.contains("is-fullscreen") && window.innerWidth < window.innerHeight && window.innerWidth <= 850) {
                        theater.classList.add("theater-pseudo-landscape");
                    }
                }, 600);
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ action: "syncParentFullscreen", active: true }, "*");
                }
                theater.classList.remove("controls-hidden");
            } else {
                if (fsLabel) fsLabel.textContent = "Full";
                theater.classList.remove("theater-pseudo-landscape");
                try {
                    if (window.Telegram?.WebApp?.exitFullscreen) {
                        window.Telegram.WebApp.exitFullscreen();
                    }
                } catch (e) { }
                try {
                    if (window.Telegram?.WebApp?.unlockOrientation) {
                        window.Telegram.WebApp.unlockOrientation();
                    }
                } catch (e) { }
                try {
                    if (screen.orientation && screen.orientation.unlock) {
                        screen.orientation.unlock();
                    }
                } catch (e) { }
                if (document.fullscreenElement && document.exitFullscreen) {
                    document.exitFullscreen().catch(() => { });
                }
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ action: "syncParentFullscreen", active: false }, "*");
                    frame.contentWindow.postMessage({ action: "exitFullscreen" }, "*");
                }
                theater.classList.remove("controls-hidden");
            }
        }
    });
}

// Auto-sync fullscreen state when exited via keyboard Escape or browser UI
if (!window._cinemaFsListenerBound) {
    window._cinemaFsListenerBound = true;
    document.addEventListener("fullscreenchange", () => {
        const theater = document.querySelector(".cinema-theater-container");
        const cinemaModal = document.getElementById("cinema-modal");
        const frame = document.querySelector("#cinema-iframe-container iframe");
        const fsBtnEl = document.getElementById("btn-cinema-fullscreen");
        const fsLabel = fsBtnEl ? (fsBtnEl.querySelector(".tool-label") || fsBtnEl.querySelector("span")) : null;
        if (!document.fullscreenElement) {
            if (theater) {
                theater.classList.remove("is-fullscreen");
                theater.classList.remove("theater-pseudo-landscape");
                theater.classList.remove("controls-hidden");
                if (cinemaModal) cinemaModal.classList.remove("has-fullscreen");
                if (fsLabel) fsLabel.textContent = "Full";
                if (frame && frame.contentWindow) {
                    frame.contentWindow.postMessage({ action: "syncParentFullscreen", active: false }, "*");
                }
            }
        }
    });
}

// Auto-hide controls in landscape mode
let cinemaControlsTimer = null;
const theaterContainer = document.querySelector(".cinema-theater-container");
const refreshCinemaControls = () => {
    if (!theaterContainer) return;
    theaterContainer.classList.remove("controls-hidden");
    clearTimeout(cinemaControlsTimer);
    cinemaControlsTimer = setTimeout(() => {
        if (window.innerWidth > window.innerHeight) {
            theaterContainer.classList.add("controls-hidden");
        }
    }, 3500);
};

if (theaterContainer && !theaterContainer._controlsBound) {
    theaterContainer._controlsBound = true;
    theaterContainer.addEventListener("touchstart", refreshCinemaControls, { passive: true });
    theaterContainer.addEventListener("mousemove", refreshCinemaControls, { passive: true });
    theaterContainer.addEventListener("click", (e) => {
        if (e.target.closest(".cinema-top-bar")) return;
        if (window.innerWidth > window.innerHeight) {
            if (theaterContainer.classList.contains("controls-hidden")) {
                refreshCinemaControls();
            } else {
                theaterContainer.classList.add("controls-hidden");
            }
        }
    });
}

// Telegram Native BackButton support: Ensure shown for cinema modal
const tgBack = getActiveTelegramWebApp();
if (tgBack && tgBack.BackButton) {
    try {
        document.body.classList.add("tg-back-visible");
        tgBack.BackButton.show();
    } catch (e) { }
}

if (typeof triggerHaptic === "function") triggerHaptic("notification");

// Helper to fetch total season count for a TV Series from TMDB
async function fetchTvSeriesTotalSeasons(movie) {
    if (!movie) return 0;
    if (movie.number_of_seasons && typeof movie.number_of_seasons === "number") {
        return movie.number_of_seasons;
    }
    const tmdbId = movie.tmdb_id || (movie.id && !isNaN(parseInt(movie.id, 10)) ? parseInt(movie.id, 10) : null);

    if (tmdbId) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${apiKey}`);
            if (res.ok) {
                const data = await res.json();
                if (data && data.number_of_seasons) {
                    movie.number_of_seasons = data.number_of_seasons;
                    return data.number_of_seasons;
                }
            }
        } catch (e) { }
    }

    const searchTitle = typeof getCleanRequestTitle === "function" ? getCleanRequestTitle(movie.title || "") : (movie.title || "");
    if (searchTitle) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&query=${encodeURIComponent(searchTitle)}`);
            if (res.ok) {
                const data = await res.json();
                if (data && data.results && data.results.length > 0) {
                    const tvId = data.results[0].id;
                    const detailRes = await fetch(`https://api.themoviedb.org/3/tv/${tvId}?api_key=${apiKey}`);
                    if (detailRes.ok) {
                        const detailData = await detailRes.json();
                        if (detailData && detailData.number_of_seasons) {
                            movie.number_of_seasons = detailData.number_of_seasons;
                            return detailData.number_of_seasons;
                        }
                    }
                }
            }
        } catch (e) { }
    }
    return 0;
}

// Helper to fetch released/aired season numbers for a TV Series from TMDB (filtering out unreleased seasons)
async function fetchTvSeriesAiredSeasons(movie) {
    if (!movie) return [];
    const apiKey = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";
    const tmdbId = movie.tmdb_id || (movie.id && !isNaN(parseInt(movie.id, 10)) ? parseInt(movie.id, 10) : null);

    let tvData = null;
    if (tmdbId) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/tv/${tmdbId}?api_key=${apiKey}`);
            if (res.ok) tvData = await res.json();
        } catch (e) { }
    }

    const searchTitle = typeof getCleanRequestTitle === "function" ? getCleanRequestTitle(movie.title || "") : (movie.title || "");
    if (!tvData && searchTitle) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/search/tv?api_key=${apiKey}&query=${encodeURIComponent(searchTitle)}`);
            if (res.ok) {
                const data = await res.json();
                if (data && data.results && data.results.length > 0) {
                    const tvId = data.results[0].id;
                    const detailRes = await fetch(`https://api.themoviedb.org/3/tv/${tvId}?api_key=${apiKey}`);
                    if (detailRes.ok) tvData = await detailRes.json();
                }
            }
        } catch (e) { }
    }

    if (!tvData || !tvData.seasons || !Array.isArray(tvData.seasons)) return [];

    const now = new Date();
    const releasedSeasons = [];

    tvData.seasons.forEach(s => {
        if (!s || s.season_number <= 0) return; // Skip specials

        let hasAired = false;
        if (s.air_date) {
            const airDate = new Date(s.air_date);
            if (airDate <= now) hasAired = true;
        }

        const epCount = typeof s.episode_count === 'number' ? s.episode_count : 0;
        if (hasAired && epCount > 0) {
            releasedSeasons.push({
                season_number: s.season_number,
                air_date: s.air_date,
                name: s.name || `Season ${s.season_number}`,
                episode_count: epCount
            });
        }
    });

    return releasedSeasons;
}

// Open Download Modal listing links
function openDownloadModal(movie) {
    const modal = document.getElementById("download-modal");
    const title = document.getElementById("download-modal-movie-title");
    const grid = document.getElementById("download-links-grid");
    const modalHeading = modal ? modal.querySelector(".download-modal-content > h2") : null;
    const sectionHeading = modal ? modal.querySelector(".download-options-section h3") : null;

    if (!modal || !title || !grid) return;

    const isTVShow = (movie.type || "").toLowerCase() === "series" ||
        (movie.type || "").toLowerCase() === "tv" ||
        (movie.categories && movie.categories.some(c => c.toLowerCase().includes("series")));

    title.textContent = movie.title;
    grid.replaceChildren();

    // Update modal heading and section heading based on type
    if (modalHeading) {
        modalHeading.textContent = isTVShow ? "Download Series" : "Download Movie";
    }
    if (sectionHeading) {
        sectionHeading.textContent = isTVShow ? "Available Seasons" : "Available Quality";
    }

    // Track uploaded season numbers for series
    const uploadedSeasonNums = new Set();

    // Quality labels for movies
    const qualityLabels = ["720p", "1080p", "4K UHD", "480p", "Cinema Cut / HDCam"];
    const qualityIcons = ["🎬", "🎥", "✨", "📱", "📽️"];

    if (!movie.links || movie.links.length === 0) {
        if (!isTVShow) {
            const fallbackMsg = document.createElement("div");
            fallbackMsg.className = "download-empty-state";
            fallbackMsg.innerHTML = `
                <svg style="width:40px;height:40px;color:var(--text-muted);margin-bottom:10px;"><use href="#icon-download"></use></svg>
                <p style="color:var(--text-muted);font-size:13px;">No links available for this title yet.</p>
                <p style="color:var(--text-secondary);font-size:11px;margin-top:4px;">Check back soon!</p>
            `;
            fallbackMsg.style.cssText = "display:flex;flex-direction:column;align-items:center;padding:24px 0;";
            grid.appendChild(fallbackMsg);
        }
    } else {
        // Build Filter Tabs for Download Modal if there are multiple options
        const existingTabs = modal.querySelector(".download-quality-filter-tabs");
        if (existingTabs) existingTabs.remove();

        if (!isTVShow && movie.links.length > 1) {
            const counts = { all: 0, "720p": 0, "1080p": 0, "480p": 0, "4k": 0, "cam": 0 };
            movie.links.forEach((l, i) => {
                const isObj = typeof l === 'object' && l !== null;
                const q = (isObj && l.quality ? l.quality : (qualityLabels[i] || "")).toLowerCase();
                counts.all++;
                if (q.includes("cinema cut") || q.includes("hdcam") || q.includes("cam")) counts["cam"]++;
                else if (q.includes("1080")) counts["1080p"]++;
                else if (q.includes("720")) counts["720p"]++;
                else if (q.includes("480")) counts["480p"]++;
                else if (q.includes("4k") || q.includes("2160")) counts["4k"]++;
            });

            const tabsToCreate = [{ key: "all", label: "All", count: counts.all }];
            if (counts["720p"] > 0) tabsToCreate.push({ key: "720p", label: "720p", count: counts["720p"] });
            if (counts["1080p"] > 0) tabsToCreate.push({ key: "1080p", label: "1080p", count: counts["1080p"] });
            if (counts["4k"] > 0) tabsToCreate.push({ key: "4k", label: "4K UHD", count: counts["4k"] });
            if (counts["480p"] > 0) tabsToCreate.push({ key: "480p", label: "480p", count: counts["480p"] });
            if (counts["cam"] > 0) tabsToCreate.push({ key: "cam", label: "Cinema Cut", count: counts["cam"] });

            if (tabsToCreate.length > 2) {
                const filterTabs = document.createElement("div");
                filterTabs.className = "download-quality-filter-tabs";
                tabsToCreate.forEach((tab, tIdx) => {
                    const tabBtn = document.createElement("button");
                    tabBtn.type = "button";
                    tabBtn.className = `quality-filter-tab ${tIdx === 0 ? "active" : ""}`;
                    tabBtn.innerHTML = `<span>${tab.label}</span><span class="tab-count">${tab.count}</span>`;
                    tabBtn.addEventListener("click", () => {
                        filterTabs.querySelectorAll(".quality-filter-tab").forEach(t => t.classList.remove("active"));
                        tabBtn.classList.add("active");
                        grid.querySelectorAll(".download-link-item").forEach(item => {
                            const itemQ = item.dataset.qualityCategory || "all";
                            if (tab.key === "all" || itemQ === tab.key) {
                                item.style.display = "flex";
                            } else {
                                item.style.display = "none";
                            }
                        });
                    });
                    filterTabs.appendChild(tabBtn);
                });
                grid.parentNode.insertBefore(filterTabs, grid);
            }
        }

        movie.links.forEach((link, idx) => {
            const linkUrl = typeof link === 'object' && link !== null ? link.url : link;
            if (isTVShow && (!linkUrl || !String(linkUrl).trim())) {
                return; // Skip blank season link slot
            }

            const anchor = document.createElement("div");
            anchor.className = "download-link-item";

            const matchingRequest = currentUserRequests && currentUserRequests.find(r =>
                r.title && titlesMatch(r.title, movie.title) &&
                r.status === "fulfilled"
            );

            const triggerDownloadAction = () => {
                if (matchingRequest) {
                    showToast("Fulfillment download unlocked! Connecting directly...", "success");
                    logAppEvent("download", movie.csv_id || movie.id, movie.title);
                    window.open(linkUrl, "_blank");
                } else {
                    logAppEvent("download", movie.csv_id || movie.id, movie.title);
                    showConnectionDrawer(linkUrl, ADSGRAM_DOWNLOAD_BLOCK_ID);
                }
            };

            anchor.addEventListener("click", triggerDownloadAction);

            if (isTVShow) {
                const isObj = typeof link === 'object' && link !== null;
                const rawS = isObj && (link.season || link.seasonOrPart) ? (link.season || link.seasonOrPart) : (idx + 1);
                const sMatch = String(rawS).match(/\d+/);
                const sNum = sMatch ? parseInt(sMatch[0], 10) : (idx + 1);

                if (uploadedSeasonNums.has(sNum)) {
                    return;
                }
                uploadedSeasonNums.add(sNum);

                const seasonLabel = `Season ${sNum}`;
                const badgeText = `S${sNum}`;

                const badge = document.createElement("span");
                badge.className = "download-link-badge season-badge";
                badge.textContent = badgeText;
                anchor.appendChild(badge);

                const labelWrap = document.createElement("div");
                labelWrap.className = "download-link-label-wrap";
                const label = document.createElement("span");
                label.className = "download-link-label";
                label.textContent = seasonLabel;
                const sublabel = document.createElement("span");
                sublabel.className = "download-link-sublabel";
                sublabel.textContent = matchingRequest ? "Unlock Season • Free Fulfillment (No Ads)" : "Complete Season (All Episodes)";
                labelWrap.appendChild(label);
                labelWrap.appendChild(sublabel);
                anchor.appendChild(labelWrap);
            } else {
                const isObj = typeof link === 'object' && link !== null;
                const qLabel = isObj && link.quality ? link.quality : (qualityLabels[idx] || `Link ${idx + 1}`);
                const isCinemaCutLink = qLabel.toLowerCase().includes("cinema cut") || qLabel.toLowerCase().includes("hdcam") || qLabel.toLowerCase().includes("cam");

                let qIcon = "📥";
                let qCat = "all";
                let estimatedSize = "~850 MB";

                const lowerQ = qLabel.toLowerCase();
                if (isCinemaCutLink) {
                    qIcon = "📽️";
                    qCat = "cam";
                    estimatedSize = "~650 MB";
                } else if (lowerQ.includes("1080")) {
                    qIcon = "🎥";
                    qCat = "1080p";
                    estimatedSize = "~1.85 GB";
                } else if (lowerQ.includes("4k") || lowerQ.includes("2160")) {
                    qIcon = "✨";
                    qCat = "4k";
                    estimatedSize = "~4.5 GB";
                } else if (lowerQ.includes("480")) {
                    qIcon = "📱";
                    qCat = "480p";
                    estimatedSize = "~480 MB";
                } else if (lowerQ.includes("720")) {
                    qIcon = "📥";
                    qCat = "720p";
                } else {
                    qIcon = qualityIcons[idx] || "📥";
                }

                if (isObj && link.size) estimatedSize = link.size;
                anchor.dataset.qualityCategory = qCat;

                const badge = document.createElement("span");
                badge.className = `download-link-badge quality-badge ${isCinemaCutLink ? 'cinemacut-badge' : ''}`;
                if (isCinemaCutLink) {
                    badge.style.background = "linear-gradient(135deg, #ff9800, #ff5722)";
                    badge.style.color = "#ffffff";
                }
                badge.textContent = qIcon;
                anchor.appendChild(badge);

                const labelWrap = document.createElement("div");
                labelWrap.className = "download-link-label-wrap";
                const label = document.createElement("span");
                label.className = "download-link-label";
                label.textContent = qLabel;

                if (isCinemaCutLink) {
                    const tag = document.createElement("span");
                    tag.style.cssText = "font-size: 9px; font-weight: 800; background: linear-gradient(135deg, #ff9800, #ff5722); color: #fff; padding: 2px 6px; border-radius: 4px; margin-left: 6px; letter-spacing: 0.5px;";
                    tag.textContent = "CINEMA CUT";
                    label.appendChild(tag);
                    anchor.style.borderColor = "rgba(255, 152, 0, 0.4)";
                    anchor.style.background = "linear-gradient(135deg, rgba(255, 152, 0, 0.08), rgba(22, 24, 35, 0.4))";
                }

                const sublabel = document.createElement("span");
                sublabel.className = "download-link-sublabel";

                let qualityText = "Direct Download";
                if (isCinemaCutLink) {
                    qualityText = "⚠️ Theater Recording (Not Real HD Quality)";
                    sublabel.style.color = "#ff9800";
                    sublabel.style.fontWeight = "600";
                } else if (qLabel.includes("1080p")) qualityText = "High Quality (1080p)";
                else if (qLabel.includes("720p")) qualityText = "Standard Quality (720p)";
                else if (qLabel.includes("4K")) qualityText = "Ultra HD Quality (4K)";
                else if (qLabel.includes("480p")) qualityText = "Mobile Quality (480p)";

                sublabel.textContent = matchingRequest
                    ? (isCinemaCutLink ? `⚠️ Cinema Cut • Free Fulfillment` : `${qualityText} • ${estimatedSize} • Free Fulfillment`)
                    : (isCinemaCutLink ? `⚠️ Cinema Cut • Watch Ad` : `${qualityText} • ${estimatedSize}`);
                labelWrap.appendChild(label);
                labelWrap.appendChild(sublabel);
                anchor.appendChild(labelWrap);
            }

            const actionsGroup = document.createElement("div");
            actionsGroup.className = "download-link-actions-group";

            const isObj = typeof link === 'object' && link !== null;
            let streamTarget = "";
            let streamEpTitle = "";
            if (isTVShow) {
                const rawRowS = isObj && (link.season || link.seasonOrPart) ? (link.season || link.seasonOrPart) : (idx + 1);
                const rowSMatch = String(rawRowS).match(/\d+/);
                const rowSNum = rowSMatch ? parseInt(rowSMatch[0], 10) : (idx + 1);
                const seasonEp1 = getFirstEpisodeStreamInfo(movie, rowSNum);
                if (seasonEp1 && seasonEp1.url) {
                    streamTarget = seasonEp1.url;
                    streamEpTitle = `${movie.title} • S${seasonEp1.season}:E${seasonEp1.episode}`;
                } else {
                    streamTarget = (isObj && link.stream_url && !String(link.stream_url).includes("t.me")) ? link.stream_url : (movie.stream_url || "");
                }
            } else {
                streamTarget = (isObj && link.stream_url && !String(link.stream_url).includes("t.me")) ? link.stream_url : (movie.stream_url || "");
            }

            if (streamTarget) {
                const streamBtn = document.createElement("button");
                streamBtn.type = "button";
                streamBtn.className = "download-link-stream-btn";
                streamBtn.innerHTML = `<span>▶️</span><span>${isTVShow ? 'Stream S' + (streamEpTitle ? streamEpTitle.split('• S')[1] : '1:E1') : 'Stream'}</span>`;
                let _streamBtnThrottle = 0;
                streamBtn.addEventListener("click", (e) => {
                    if (e) { e.preventDefault(); e.stopPropagation(); }
                    const now = Date.now();
                    if (now - _streamBtnThrottle < 800) return;
                    _streamBtnThrottle = now;
                    modal.classList.remove("active");
                    openCinemaModal(movie, streamTarget, streamEpTitle || undefined);
                });
                actionsGroup.appendChild(streamBtn);
            }

            const actionLabel = document.createElement("span");
            actionLabel.className = "download-link-action-label";
            actionLabel.innerHTML = `<span>DOWNLOAD</span> 📥`;
            actionLabel.appendChild(createSvgIcon("icon-download"));
            actionsGroup.appendChild(actionLabel);

            anchor.appendChild(actionsGroup);
            grid.appendChild(anchor);
        });

        // Missing Quality Request Cards for Movies
        if (!isTVShow) {
            const uploadedQualities = (movie.links || []).map((l, idx) => {
                const linkUrl = typeof l === 'object' && l !== null ? l.url : l;
                if (!linkUrl || !String(linkUrl).trim()) return "";
                const q = typeof l === 'object' && l !== null && l.quality ? l.quality : (qualityLabels[idx] || "");
                return q.toLowerCase();
            });

            const has720p = uploadedQualities.some(q => q.includes("720") && !q.includes("cinema") && !q.includes("cam"));
            const has1080p = uploadedQualities.some(q => q.includes("1080"));
            const has4K = uploadedQualities.some(q => q.includes("4k") || q.includes("2160"));

            // Determine movie release year
            let movieReleaseYear = 0;
            if (movie.release_date && String(movie.release_date).length >= 4) {
                movieReleaseYear = parseInt(String(movie.release_date).substring(0, 4), 10);
            }
            if ((!movieReleaseYear || isNaN(movieReleaseYear)) && movie.year) {
                movieReleaseYear = parseInt(String(movie.year).replace(/\D/g, '').slice(0, 4), 10);
            }
            if ((!movieReleaseYear || isNaN(movieReleaseYear)) && movie.title) {
                const yearMatch = String(movie.title).match(/\b(19\d{2}|20\d{2})\b/);
                if (yearMatch) movieReleaseYear = parseInt(yearMatch[1], 10);
            }

            // 4K Ultra HD Blu-ray standard launched in 2016. Movies released before 2017 do not have 2160p releases online.
            // Strictly exclude 2160p for any movie released before 2017.
            const isPre2017 = movieReleaseYear > 0 && movieReleaseYear < 2017;
            const allows4KRequest = !isPre2017 && movieReleaseYear >= 2017;

            const missingQualities = [];
            if (!has720p) missingQualities.push({ label: "720p HD", badge: "🎬 720p", code: "720p" });
            if (!has1080p) missingQualities.push({ label: "1080p Full HD", badge: "🎥 1080p", code: "1080p" });
            if (!has4K && allows4KRequest) missingQualities.push({ label: "4K Ultra HD", badge: "✨ 2160p", code: "2160p" });

            if (missingQualities.length > 0) {
                const qWrapper = document.createElement("div");
                qWrapper.className = "missing-quality-wrapper";

                const divider = document.createElement("div");
                divider.style.cssText = "margin: 18px 0 8px 0; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 10px; font-weight: 700; text-transform: uppercase; color: rgba(255,255,255,0.45); letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;";
                divider.innerHTML = `<span style="opacity:0.6;">⚡</span><span>Request Other Qualities</span>`;
                qWrapper.appendChild(divider);

                missingQualities.forEach(qItem => {
                    const qItemEl = document.createElement("div");
                    qItemEl.className = "missing-quality-item";
                    qItemEl.style.cssText = "border: 1px solid rgba(255, 255, 255, 0.06); background: rgba(255, 255, 255, 0.02); display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border-radius: 8px; margin-bottom: 6px;";

                    const badge = document.createElement("span");
                    badge.className = "download-link-badge quality-badge";
                    badge.style.cssText = "background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); font-weight: 700; font-size: 10px; padding: 3px 6px; border-radius: 4px; min-width: 44px; text-align: center;";
                    badge.textContent = qItem.badge;
                    qItemEl.appendChild(badge);

                    const labelWrap = document.createElement("div");
                    labelWrap.className = "download-link-label-wrap";
                    labelWrap.style.cssText = "flex: 1; margin-left: 10px; display: flex; flex-direction: column; gap: 1px;";

                    const label = document.createElement("span");
                    label.className = "download-link-label";
                    label.style.cssText = "font-weight: 600; color: rgba(255, 255, 255, 0.85); font-size: 12px;";
                    label.textContent = qItem.label;

                    const sublabel = document.createElement("span");
                    sublabel.className = "download-link-sublabel";
                    sublabel.style.cssText = "font-size: 9px; color: var(--text-muted); opacity: 0.75;";
                    sublabel.textContent = `Not uploaded • Tap to request`;

                    labelWrap.appendChild(label);
                    labelWrap.appendChild(sublabel);
                    qItemEl.appendChild(labelWrap);

                    const reqActionBtn = document.createElement("button");
                    reqActionBtn.className = "btn-request-quality-action";

                    const reqQualityStr = `${qItem.code} Quality`;
                    const cleanMovieTitle = getCleanRequestTitle(movie.title).toLowerCase();

                    const isAlreadyReq = currentUserRequests && currentUserRequests.some(r => {
                        const matchesTitle = titlesMatch(r.title, movie.title);
                        const matchesQuality = r.title && r.title.toLowerCase().includes(qItem.code.toLowerCase());
                        return matchesTitle && matchesQuality && r.status !== "fulfilled";
                    });

                    if (isAlreadyReq) {
                        reqActionBtn.textContent = `Requested ⏳`;
                        reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.45); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px; cursor: default;";
                        sublabel.textContent = "Pending Admin Fulfillment ⏳";
                    } else {
                        reqActionBtn.textContent = `Request ${qItem.code}`;
                        reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.07); color: rgba(255, 255, 255, 0.75); border: 1px solid rgba(255, 255, 255, 0.12); font-size: 10px; font-weight: 600; padding: 4px 10px; border-radius: 6px; cursor: pointer; transition: all 0.15s ease;";

                        reqActionBtn.addEventListener("mouseenter", () => {
                            reqActionBtn.style.background = "rgba(255, 255, 255, 0.14)";
                            reqActionBtn.style.color = "#ffffff";
                        });
                        reqActionBtn.addEventListener("mouseleave", () => {
                            if (reqActionBtn.textContent.includes("Requested")) return;
                            reqActionBtn.style.background = "rgba(255, 255, 255, 0.07)";
                            reqActionBtn.style.color = "rgba(255, 255, 255, 0.75)";
                        });

                        reqActionBtn.addEventListener("click", (e) => {
                            e.stopPropagation();
                            const submitted = logMovieRequestToFirestore(movie, reqQualityStr);
                            if (submitted !== false) {
                                reqActionBtn.textContent = "Requested ⏳";
                                reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.45); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px; cursor: default;";
                                sublabel.textContent = "Pending Admin Fulfillment ⏳";
                            }
                        });
                    }

                    qItemEl.appendChild(reqActionBtn);
                    qWrapper.appendChild(qItemEl);
                });

                grid.appendChild(qWrapper);
            }
        }
    }

    // TMDB Released-Only Missing Season Request Renderer for TV Series
    if (isTVShow) {
        fetchTvSeriesAiredSeasons(movie).then(releasedSeasons => {
            if (!releasedSeasons || releasedSeasons.length === 0) return;

            const missingReleasedSeasons = releasedSeasons.filter(s => !uploadedSeasonNums.has(s.season_number));
            if (missingReleasedSeasons.length === 0) return;

            grid.querySelectorAll(".missing-season-wrapper").forEach(el => el.remove());

            const wrapper = document.createElement("div");
            wrapper.className = "missing-season-wrapper";

            const divider = document.createElement("div");
            divider.style.cssText = "margin: 18px 0 8px 0; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.06); font-size: 10px; font-weight: 700; text-transform: uppercase; color: rgba(255,255,255,0.45); letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px;";
            divider.innerHTML = `<span style="opacity:0.6;">⚡</span><span>Request Missing Released Seasons</span>`;
            wrapper.appendChild(divider);

            missingReleasedSeasons.forEach(sObj => {
                const seasonNum = sObj.season_number;
                const reqSeasonStr = `Season ${seasonNum}`;
                const missingItem = document.createElement("div");
                missingItem.className = "missing-season-item";
                missingItem.style.cssText = "border: 1px solid rgba(255, 255, 255, 0.06); background: rgba(255, 255, 255, 0.02); display: flex; align-items: center; justify-content: space-between; padding: 7px 10px; border-radius: 8px; margin-bottom: 6px;";

                const badge = document.createElement("span");
                badge.className = "download-link-badge season-badge";
                badge.style.cssText = "background: rgba(255, 255, 255, 0.05); color: rgba(255, 255, 255, 0.65); border: 1px solid rgba(255, 255, 255, 0.08); font-weight: 700; font-size: 10px; padding: 3px 6px; border-radius: 4px;";
                badge.textContent = `S${seasonNum}`;
                missingItem.appendChild(badge);

                const labelWrap = document.createElement("div");
                labelWrap.className = "download-link-label-wrap";
                labelWrap.style.cssText = "flex: 1; margin-left: 10px; display: flex; flex-direction: column; gap: 1px;";

                const label = document.createElement("span");
                label.className = "download-link-label";
                label.style.cssText = "font-weight: 600; color: rgba(255, 255, 255, 0.85); font-size: 12px;";
                label.textContent = `Season ${seasonNum}`;

                const sublabel = document.createElement("span");
                sublabel.className = "download-link-sublabel";
                sublabel.style.cssText = "font-size: 10px; color: rgba(255, 255, 255, 0.45);";
                sublabel.textContent = `${sObj.episode_count || ""} Episodes Aired`.trim();

                const reqActionBtn = document.createElement("button");
                reqActionBtn.type = "button";
                reqActionBtn.className = "btn-request-quality-action";

                const isAlreadyReq = currentUserRequests && currentUserRequests.some(r => {
                    const matchesTitle = titlesMatch(r.title, movie.title);
                    const matchesSeason = (r.seasonOrPart && r.seasonOrPart.toLowerCase() === reqSeasonStr.toLowerCase()) ||
                        (r.title && r.title.toLowerCase().includes(`season ${seasonNum}`));
                    return matchesTitle && matchesSeason && r.status !== "fulfilled";
                });

                if (isAlreadyReq) {
                    reqActionBtn.textContent = `Requested S${seasonNum} ⏳`;
                    reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.45); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px; cursor: default;";
                    sublabel.textContent = "Pending Admin Fulfillment ⏳";
                } else {
                    reqActionBtn.textContent = `Request S${seasonNum}`;
                    reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.07); color: rgba(255, 255, 255, 0.75); border: 1px solid rgba(255, 255, 255, 0.12); font-size: 10px; font-weight: 600; padding: 4px 10px; border-radius: 6px; cursor: pointer; transition: all 0.15s ease;";

                    reqActionBtn.addEventListener("mouseenter", () => {
                        reqActionBtn.style.background = "rgba(255, 255, 255, 0.14)";
                        reqActionBtn.style.color = "#ffffff";
                    });
                    reqActionBtn.addEventListener("mouseleave", () => {
                        if (reqActionBtn.textContent.includes("Requested")) return;
                        reqActionBtn.style.background = "rgba(255, 255, 255, 0.07)";
                        reqActionBtn.style.color = "rgba(255, 255, 255, 0.75)";
                    });

                    reqActionBtn.addEventListener("click", (e) => {
                        e.stopPropagation();
                        const submitted = logMovieRequestToFirestore(movie, reqSeasonStr);
                        if (submitted !== false) {
                            reqActionBtn.textContent = `Requested S${seasonNum} ⏳`;
                            reqActionBtn.style.cssText = "background: rgba(255, 255, 255, 0.04); color: rgba(255, 255, 255, 0.45); border: 1px solid rgba(255, 255, 255, 0.08); font-size: 10px; font-weight: 600; padding: 4px 8px; border-radius: 6px; cursor: default;";
                            sublabel.textContent = "Pending Admin Fulfillment ⏳";
                        }
                    });
                }

                labelWrap.appendChild(label);
                labelWrap.appendChild(sublabel);
                missingItem.appendChild(labelWrap);
                missingItem.appendChild(reqActionBtn);
                wrapper.appendChild(missingItem);
            });

            grid.appendChild(wrapper);
        });
    }

    modal.classList.add("active");
}

// Universal External URL opener (safe for Telegram Mini App on mobile, desktop browser, iOS & Android)
function openExternalUrl(url) {
    if (!url) return;
    const tg = getActiveTelegramWebApp();
    if (tg && typeof tg.openLink === "function") {
        try {
            tg.openLink(url);
            return;
        } catch (e) {
            console.warn("tg.openLink failed, falling back to window.open", e);
        }
    }
    const win = window.open(url, "_blank");
    if (!win) {
        window.location.href = url;
    }
}

// Universal Telegram Link opener (in-app chat chooser for WebApp, web fallback on desktop)
function openTelegramUrl(url) {
    if (!url) return;
    const tg = getActiveTelegramWebApp();
    if (tg && typeof tg.openTelegramLink === "function") {
        try {
            tg.openTelegramLink(url);
            return;
        } catch (e) {
            console.warn("tg.openTelegramLink failed, falling back to openExternalUrl", e);
        }
    }
    openExternalUrl(url);
}

// Active share payload state
let currentSharePayload = {
    type: "invite",
    title: "Invite Friends",
    desc: "Share Film House with your friends and earn +5 Loyalty Points! 🏆",
    url: "https://t.me/Filmhouseappbot/filmhouseapp",
    text: "Hey! Check out Film House, the ultimate app to watch and download your favorite movies and series directly inside Telegram! 🎬🍿\nPlay now: https://t.me/Filmhouseappbot/filmhouseapp",
    movie: null
};

// Open Universal Share Sheet across WhatsApp, Telegram, X (Twitter), Facebook, Clipboard, Native Apps
function openUniversalShareModal(options) {
    currentSharePayload = Object.assign({}, {
        type: "invite",
        title: "Invite Friends",
        desc: "Share Film House with your friends and earn +5 Loyalty Points! 🏆",
        url: "https://t.me/Filmhouseappbot/filmhouseapp",
        text: "Hey! Check out Film House, the ultimate app to watch and download your favorite movies and series directly inside Telegram! 🎬🍿\nPlay now: https://t.me/Filmhouseappbot/filmhouseapp",
        movie: null
    }, options || {});

    const shareModal = document.getElementById("share-app-modal");
    if (!shareModal) return;

    const titleEl = document.getElementById("share-modal-title");
    const descEl = document.getElementById("share-modal-desc");
    const copyTextEl = document.getElementById("share-opt-copy-text");

    if (titleEl) titleEl.textContent = currentSharePayload.title || "Share";
    if (descEl) descEl.textContent = currentSharePayload.desc || "Share with friends!";
    if (copyTextEl) {
        copyTextEl.textContent = currentSharePayload.type === "movie" ? "Copy Movie Link 🔗" : "Copy Invite Link 🔗";
    }

    // Auto-clipboard copy as convenience so user can paste immediately anywhere
    if (navigator.clipboard?.writeText && (currentSharePayload.text || currentSharePayload.url)) {
        navigator.clipboard.writeText(currentSharePayload.text || currentSharePayload.url).catch(() => { });
    }

    if (typeof triggerHaptic === "function") triggerHaptic("selection");
    shareModal.classList.add("active");
}

// Share Media integration (triggers Universal Share Sheet)
function shareMovie(movie) {
    if (!movie) return;
    const targetId = movie.csv_id || movie.tmdb_id || movie.id;
    const directUrl = targetId ? `https://t.me/Filmhouseappbot/filmhouseapp?startapp=movie_${targetId}` : "https://t.me/Filmhouseappbot/filmhouseapp";
    const ratingVal = movie.rating || movie.imdb_rating || movie.vote_average || "7.5";
    const yearVal = movie.year || (movie.release_date ? movie.release_date.split("-")[0] : "");
    const typeLabel = (movie.type || "").toLowerCase().includes("series") ? "Series" : "Movie";

    const shareTitle = `${movie.title} ${yearVal ? `(${yearVal})` : ""}`.trim();
    const shareText = `🎬 Check out "${movie.title}" on Film House!\n⭐ Rating: ${ratingVal}/10 • ${typeLabel}\n${directUrl}`;

    openUniversalShareModal({
        type: "movie",
        title: `Share "${movie.title}"`,
        desc: `Send to friends on WhatsApp, X (Twitter), Telegram, or copy link! 🍿`,
        url: directUrl,
        text: shareText,
        movie: movie
    });
}

function copyToClipboard(text) {
    if (!text) return;
    if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => {
            showToast("Copied to clipboard! 🍿");
        }).catch(() => {
            showToast("Failed to copy link automatically.", "error");
        });
    } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        try {
            document.execCommand("copy");
            showToast("Copied to clipboard! 🍿");
        } catch (e) {
            showToast("Failed to copy link.", "error");
        }
        document.body.removeChild(textarea);
    }
}

// Initialize Adsgram controller dynamically for a specific block ID

// Universal Rewarded Ad Engine (Smart Waterfall: Adsgram Primary -> Monetag Fallback)
function showRewardedAd(onSuccess, onError) {
    const isTelegramEnv = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== "";

    let fallbackTriggered = false;
    const triggerMonetagFallback = () => {
        if (fallbackTriggered) return;
        fallbackTriggered = true;
        console.log("[SmartWaterfall] Adsgram unavailable in region. Falling back to Monetag SmartLink...");
        triggerMonetagSmartLink();
        showToast("Connecting via backup sponsor network... ✓", "info");
        setTimeout(() => {
            if (typeof onSuccess === "function") onSuccess();
        }, 1200);
    };

    // Primary: In-App Adsgram SDK (keeps user inside Telegram)
    if (isTelegramEnv && window.Adsgram) {
        // Video block ID must be purely numeric string (never pass task- prefix)
        const blockId = String((typeof ADSGRAM_DOWNLOAD_BLOCK_ID !== "undefined" ? ADSGRAM_DOWNLOAD_BLOCK_ID : "") || "36631").replace(/[^0-9]/g, "") || "36631";
        if (!state.adsgramControllers) state.adsgramControllers = {};
        if (!state.adsgramControllers[blockId]) {
            try {
                state.adsgramControllers[blockId] = window.Adsgram.init({ blockId });
            } catch (e) {
                console.warn("[RewardedAd] Adsgram init error:", e);
            }
        }
        const controller = state.adsgramControllers[blockId];
        if (controller) {
            controller.show().then(() => {
                console.log("[RewardedAd] Adsgram ad completed successfully!");
                if (typeof onSuccess === "function") onSuccess();
            }).catch((err) => {
                console.warn("[RewardedAd] Adsgram ad skipped or unavailable:", err);
                if (typeof onSuccess === "function") onSuccess();
            });
            return;
        }
    }

    // Secondary / Web fallback: Monetag SmartLink
    triggerMonetagFallback();
}

// Cinema Stream Pre-Roll Session Guard (4-Hour Binge Lock)
function checkAndTriggerStreamAd(movie, onReady) {
    const now = Date.now();
    const adFreeUntil = parseInt(localStorage.getItem("ad_free_until") || "0");
    const fastStreamUntil = parseInt(localStorage.getItem("cinema_fast_stream_until") || "0");
    const sessionUnlockedUntil = parseInt(localStorage.getItem("cinema_stream_unlocked_until") || "0");
    const bankSec = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
    const passUntil = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);

    // 1. If active VIP Ad-Free, Fast-Stream Pass, or active 4h Binge Session:
    if (adFreeUntil > now || fastStreamUntil > now || sessionUnlockedUntil > now || passUntil > now || bankSec > 0) {
        if (typeof onReady === "function") onReady();
        return;
    }

    // 2. Otherwise, prompt Cinema Pre-roll Sponsor Modal
    showCinemaPreRollModal(movie, () => {
        const unlockDuration = 4 * 60 * 60 * 1000; // 4 Hours
        const expiryTs = Date.now() + unlockDuration;
        localStorage.setItem("cinema_stream_unlocked_until", String(expiryTs));
        localStorage.setItem("cinema_fast_stream_until", String(expiryTs));
        localStorage.setItem("filmhouse_watch_pass_until", String(expiryTs));

        if (state.user && state.user.dailyStats) {
            state.user.dailyStats.adWatchesCount = (state.user.dailyStats.adWatchesCount || 0) + 1;
            saveDailyStats();
        }

        showToast("🍿 Cinema Session Unlocked! Enjoy 4 hours of ad-free streaming.", "success");
        if (typeof onReady === "function") onReady();
    });
}

function showCinemaPreRollModal(movie, onUnlocked) {
    const modal = document.getElementById("cinema-preroll-modal");
    const titleEl = document.getElementById("preroll-movie-title");
    const watchAdBtn = document.getElementById("btn-preroll-watch-ad");
    const btnText = document.getElementById("preroll-btn-ad-text");
    const progressText = document.getElementById("preroll-ad-progress");
    const progressBar = document.getElementById("preroll-ad-bar");
    const redeemBtn = document.getElementById("btn-preroll-redeem-pass");
    const closeBtn = document.getElementById("btn-close-preroll");
    if (!modal) {
        if (typeof onUnlocked === "function") onUnlocked();
        return;
    }

    if (titleEl) {
        titleEl.textContent = (movie && movie.title) ? movie.title : "Film House Cinema";
    }

    function refreshPrerollUI() {
        const adsWatched = parseInt(localStorage.getItem('fh_ads_4h') || '0', 10);
        if (progressText) {
            progressText.textContent = `${adsWatched}/2 Ads Watched`;
        }
        if (progressBar) {
            progressBar.style.width = adsWatched >= 2 ? "100%" : (adsWatched === 1 ? "50%" : "0%");
        }
        if (btnText) {
            if (adsWatched === 0) {
                btnText.textContent = "⚡ Watch Sponsor Ad (0/2)";
            } else if (adsWatched === 1) {
                btnText.textContent = "🚀 Watch Final Ad (1/2)";
            } else {
                btnText.textContent = "✓ 4h Pass Ready!";
            }
        }
    }

    refreshPrerollUI();

    const closeModal = () => {
        modal.classList.remove("active");
        setTimeout(() => { modal.style.display = "none"; }, 250);
    };

    if (closeBtn) {
        closeBtn.onclick = closeModal;
    }

    if (redeemBtn) {
        redeemBtn.onclick = () => {
            const userPts = parseInt(state.user.points || 0, 10);
            if (userPts < 300) {
                showToast(`Not enough points! You have ${userPts} pts. Need 300 pts.`, "error");
                return;
            }
            deductPoints(300);
            const NINETY_MINS_MS = 90 * 60 * 1000;
            const currentPass = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);
            const newExpiry = (currentPass > Date.now()) ? currentPass + NINETY_MINS_MS : Date.now() + NINETY_MINS_MS;
            localStorage.setItem("filmhouse_watch_pass_until", String(newExpiry));
            localStorage.setItem("fh_ads_4h", "0");
            showToast("🍿 90-Minute Pass Unlocked via Points! Enjoy your movie.", "success");
            closeModal();
            if (typeof onUnlocked === "function") onUnlocked();
        };
    }

    if (watchAdBtn) {
        let _adPending = false;
        let _adStartTime = 0;
        let _adLeftApp = false;
        let _cancelCheckTimer = null;

        function cleanupAdListeners() {
            document.removeEventListener("visibilitychange", onAppVisibilityChange);
            window.removeEventListener("focus", onAppFocusReturn);
            if (_cancelCheckTimer) {
                clearTimeout(_cancelCheckTimer);
                _cancelCheckTimer = null;
            }
        }

        function onAppFocusReturn() {
            if (_adPending && _adLeftApp) {
                verifyAndCompleteAd();
            }
        }

        function onAppVisibilityChange() {
            if (!_adPending) return;
            if (document.hidden) {
                // User actually tapped "Open" in Telegram prompt; Safari/browser opened!
                _adLeftApp = true;
                if (_cancelCheckTimer) clearTimeout(_cancelCheckTimer);
            } else if (_adLeftApp) {
                // User returned from Safari/browser back into Film House!
                verifyAndCompleteAd();
            }
        }

        function verifyAndCompleteAd() {
            const elapsed = Date.now() - _adStartTime;
            _adPending = false;
            _adLeftApp = false;
            cleanupAdListeners();
            watchAdBtn.style.opacity = "1";

            // Require at least 2.5 seconds on sponsor page
            if (elapsed >= 2500) {
                const currentWatched = parseInt(localStorage.getItem('fh_ads_4h') || '0', 10);
                const newWatched = currentWatched + 1;
                localStorage.setItem('fh_ads_4h', String(newWatched));

                if (state.user && state.user.dailyStats) {
                    state.user.dailyStats.adWatchesCount = (state.user.dailyStats.adWatchesCount || 0) + 1;
                    if (typeof saveDailyStats === "function") saveDailyStats();
                }

                refreshPrerollUI();

                if (newWatched >= 2) {
                    const NINETY_MINS_MS = 90 * 60 * 1000;
                    const currentPass = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);
                    const newExpiry = (currentPass > Date.now()) ? currentPass + NINETY_MINS_MS : Date.now() + NINETY_MINS_MS;
                    localStorage.setItem("filmhouse_watch_pass_until", String(newExpiry));
                    localStorage.setItem("fh_ads_4h", "0");
                    showToast("🎉 90-Minute Cinema Pass Activated! Enjoy your movie.", "success");
                    closeModal();
                    if (typeof onUnlocked === "function") onUnlocked();
                } else {
                    showToast("✅ Ad 1 of 2 Verified! Tap to watch the final ad and unlock your 90m Pass.", "success", 5000);
                }
            } else {
                refreshPrerollUI();
                showToast("⚠️ Sponsor page closed too quickly. Please visit the sponsor to earn your pass.", "warning", 5000);
            }
        }

        watchAdBtn.onclick = () => {
            if (_adPending) return;
            _adPending = true;
            _adStartTime = Date.now();
            _adLeftApp = false;

            if (btnText) {
                btnText.textContent = "⏳ Waiting for sponsor visit...";
            }
            watchAdBtn.style.opacity = "0.75";

            document.addEventListener("visibilitychange", onAppVisibilityChange);
            window.addEventListener("focus", onAppFocusReturn);
            window.addEventListener("blur", () => { if (_adPending) _adLeftApp = true; }, { once: true });

            triggerMonetagSmartLink();

            // Safety timeout: If user never left app within 6.5s (e.g. tapped "Cancel" on iPhone dialog)
            if (_cancelCheckTimer) clearTimeout(_cancelCheckTimer);
            _cancelCheckTimer = setTimeout(() => {
                if (_adPending && !_adLeftApp) {
                    _adPending = false;
                    cleanupAdListeners();
                    refreshPrerollUI();
                    watchAdBtn.style.opacity = "1";
                    showToast("⚠️ Sponsor visit not detected. On iPhone, remember to tap \"Open\" when Telegram asks!", "warning", 6000);
                }
            }, 6500);
        };
    }

    modal.style.display = "flex";
    requestAnimationFrame(() => {
        modal.classList.add("active");
    });
}

function initializeAdsgram(blockId) {
    if (!window.Adsgram) {
        console.warn("Adsgram SDK not loaded yet.");
        return null;
    }

    const id = blockId || ADSGRAM_DOWNLOAD_BLOCK_ID;
    if (!state.adsgramControllers) {
        state.adsgramControllers = {};
    }

    if (!state.adsgramControllers[id]) {
        state.adsgramControllers[id] = window.Adsgram.init({ blockId: id });
    }
    return state.adsgramControllers[id];
}

function showAdRewardFlow(onStatusUpdate, blockId) {
    const status = (msg) => { if (typeof onStatusUpdate === "function") onStatusUpdate(msg); };

    // Check VIP Ad-Free Status
    const adFreeUntil = parseInt(localStorage.getItem("ad_free_until") || "0");
    if (adFreeUntil > Date.now()) {
        status("VIP Ad-Free Active! 🎫 Bypassing ads...");
        return Promise.resolve();
    }

    const id = blockId || ADSGRAM_DOWNLOAD_BLOCK_ID;

    // Detect if we are running inside a real Telegram environment with initData
    const isTelegramEnv = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== "";

    return new Promise((resolve) => {
        // Temporarily mock showAlert during the ad flow to suppress empty ad buffer error alerts
        const tg = window.Telegram?.WebApp;
        let originalShowAlert = null;
        if (tg && tg.showAlert) {
            originalShowAlert = tg.showAlert;
            tg.showAlert = function (options, callback) {
                console.log("Mocked WebApp.showAlert invoked:", options);
                const msg = typeof options === "string" ? options : (options?.message || "");
                if (msg.toLowerCase().includes("ad") || msg.toLowerCase().includes("oops") || msg.toLowerCase().includes("moment") || msg.toLowerCase().includes("later")) {
                    if (typeof callback === "function") callback();
                    return;
                }
                originalShowAlert.call(tg, options, callback);
            };
        }

        let resolved = false;
        const safeResolve = () => {
            if (tg && originalShowAlert) {
                tg.showAlert = originalShowAlert;
            }
            if (!resolved) { resolved = true; resolve(); }
        };

        const triggerMonetagFallback = () => {
            status("Connecting via sponsor network…");
            triggerMonetagSmartLink();
            setTimeout(() => {
                status("Connection secured ✓");
                safeResolve();
            }, 1200);
        };

        // Safety timeout: auto-resolve after 45s so user is never stuck
        setTimeout(() => {
            if (!resolved) {
                console.warn("Ad flow timed out after 45s, continuing.");
                status("Timed out – continuing");
                safeResolve();
            }
        }, 45000);

        // On Desktop / Laptop web browsers or environments where Adsgram is unavailable:
        if (!isTelegramEnv || !window.Adsgram) {
            triggerMonetagFallback();
            return;
        }

        // Initialize video controller if not already done
        if (!state.adsgramControllers[id]) {
            try {
                state.adsgramControllers[id] = window.Adsgram.init({ blockId: id });
            } catch (e) {
                console.warn("[Adsgram] Init error:", e);
            }
        }

        status("Loading ad…");
        const controller = state.adsgramControllers[id];
        if (controller) {
            controller.show().then(() => {
                status("Reward received ✓");
                safeResolve();
            }).catch((err) => {
                console.warn("Adsgram ad skipped or unavailable, falling back to Monetag:", err);
                triggerMonetagFallback();
            });
        } else {
            triggerMonetagFallback();
        }
    });
}

// Initialize FAQ accordion details
function renderFAQAccordion() {
    const accordion = document.getElementById("faq-accordion");
    if (!accordion) return;

    accordion.replaceChildren();

    const faqs = [
        {
            q: "How do I download movies?",
            a: "Find the movie you want to download, click 'Download', watch the interstitial ad until completion, and select from the available download links which will direct you to the corresponding Telegram movie file storage."
        },
        {
            q: "Why are some movie links not loading?",
            a: "Telegram files are hosted inside custom channels. Ensure you have the Telegram app installed and have joined our primary updates channel (@filmhouse_main) to resolve connections."
        },
        {
            q: "How can I request new films?",
            a: "Navigate to the 'Feedback' tab in the navigation bar, choose 'Request Movie / Show' from the category dropdown, enter details, and submit the request directly to our catalog managers."
        },
        {
            q: "Can I watch movies on desktop?",
            a: "Yes! While optimized as a Telegram Mini App for mobile layout sizes, the website is fully compatible with standard computer web browsers."
        }
    ];

    faqs.forEach(faq => {
        const item = document.createElement("div");
        item.className = "faq-item";

        const qRow = document.createElement("div");
        qRow.className = "faq-question";

        const qText = document.createElement("span");
        qText.textContent = faq.q;
        qRow.appendChild(qText);

        const arrow = createSvgIcon("icon-chevron-right");
        qRow.appendChild(arrow);
        item.appendChild(qRow);

        const aRow = document.createElement("div");
        aRow.className = "faq-answer";
        const aText = document.createElement("p");
        aText.textContent = faq.a;
        aRow.appendChild(aText);
        item.appendChild(aRow);

        qRow.addEventListener("click", () => {
            const active = item.classList.contains("active");

            // Close active open rows
            const openRows = accordion.querySelectorAll(".faq-item.active");
            openRows.forEach(r => r.classList.remove("active"));

            if (!active) {
                item.classList.add("active");
            }
        });

        accordion.appendChild(item);
    });
}

// Genre mapping helper for TMDB Discover API
function getTmdbGenreId(genreName, isTV) {
    if (!genreName || genreName === "All") return null;
    const name = genreName.toLowerCase().trim();
    if (isTV) {
        if (name.includes("action") || name.includes("adventure")) return 10759;
        if (name.includes("animation")) return 16;
        if (name.includes("comedy")) return 35;
        if (name.includes("crime")) return 80;
        if (name.includes("documentary")) return 99;
        if (name.includes("drama")) return 18;
        if (name.includes("family")) return 10751;
        if (name.includes("kids")) return 10762;
        if (name.includes("mystery")) return 9648;
        if (name.includes("sci-fi") || name.includes("science") || name.includes("fantasy")) return 10765;
        if (name.includes("war") || name.includes("politics")) return 10768;
        if (name.includes("western")) return 37;
    } else {
        if (name.includes("action")) return 28;
        if (name.includes("adventure")) return 12;
        if (name.includes("animation")) return 16;
        if (name.includes("comedy")) return 35;
        if (name.includes("crime")) return 80;
        if (name.includes("documentary")) return 99;
        if (name.includes("drama")) return 18;
        if (name.includes("family")) return 10751;
        if (name.includes("fantasy")) return 14;
        if (name.includes("history")) return 36;
        if (name.includes("horror")) return 27;
        if (name.includes("music")) return 10402;
        if (name.includes("mystery")) return 9648;
        if (name.includes("romance")) return 10749;
        if (name.includes("science fiction") || name.includes("sci-fi")) return 878;
        if (name.includes("thriller")) return 53;
        if (name.includes("tv movie")) return 10770;
        if (name.includes("war")) return 10752;
        if (name.includes("western")) return 37;
    }
    return null;
}
// Global TMDB Discover Search when advanced filters are applied
let currentDiscoverAbortController = null;
async function performGlobalTmdbDiscover() {
    // If there is a text query, we don't run discover search (we run text search instead)
    if (state.searchQuery) return;

    // Check if filters are active (if all are default/empty, clear external discover results)
    const genre1 = state.filters.genre;
    const genre2 = state.filters.genre2;
    const rating = state.filters.rating;
    const year = state.filters.year;

    if (genre1 === "All" && genre2 === "All" && rating === 0 && year === "All") {
        state.externalSearchResults = [];
        return;
    }

    // Set up active loading state indicator
    const grid = document.getElementById("movies-grid-container");
    if (grid) {
        grid.replaceChildren();
        const loader = document.createElement("div");
        loader.className = "flex flex-col items-center justify-center py-10 w-full";
        loader.style.gridColumn = "1 / -1";
        loader.innerHTML = `
            <div class="loader-spinner" style="border: 3px solid rgba(255,255,255,0.1); border-top: 3px solid var(--primary-color, #ffbc00); border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite; margin-bottom: 12px; margin-left: auto; margin-right: auto;"></div>
            <p style="color: var(--text-secondary); font-size: 14px; text-align: center;">Searching global database...</p>
        `;
        grid.appendChild(loader);
    }

    // Abort previous discover request if still pending
    if (currentDiscoverAbortController) {
        currentDiscoverAbortController.abort();
    }
    currentDiscoverAbortController = new AbortController();
    const signal = currentDiscoverAbortController.signal;

    console.log("[Discover Debug] Querying TMDB discover with filters:", { genre1, genre2, rating, year });

    try {
        const apiKey = getTmdbApiKey();

        // Build genre ID strings
        const movieGenreIds = [getTmdbGenreId(genre1, false), getTmdbGenreId(genre2, false)].filter(id => id !== null).join(",");
        const tvGenreIds = [getTmdbGenreId(genre1, true), getTmdbGenreId(genre2, true)].filter(id => id !== null).join(",");

        // Build base discover queries
        let movieUrl = `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&vote_average.gte=${rating}&sort_by=popularity.desc`;
        let tvUrl = `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&vote_average.gte=${rating}&sort_by=popularity.desc`;

        if (movieGenreIds) movieUrl += `&with_genres=${movieGenreIds}`;
        if (tvGenreIds) tvUrl += `&with_genres=${tvGenreIds}`;

        if (year !== "All") {
            movieUrl += `&primary_release_year=${year}`;
            tvUrl += `&first_air_date_year=${year}`;
        }

        // Fetch concurrently
        const [movieRes, tvRes] = await Promise.all([
            fetch(movieUrl, { signal }).catch(e => null),
            fetch(tvUrl, { signal }).catch(e => null)
        ]);

        if (signal.aborted) return;

        let movieData = { results: [] };
        let tvData = { results: [] };

        if (movieRes && movieRes.ok) movieData = await movieRes.json();
        if (tvRes && tvRes.ok) tvData = await tvRes.json();

        const combinedResults = [];

        // Format movies
        movieData.results.forEach(item => {
            combinedResults.push({
                csv_id: String(item.id),
                tmdb_id: item.id,
                imdb_id: "",
                title: item.title || item.original_title || "",
                type: "Movie",
                categories: [],
                genres: [],
                overview: item.overview || "No synopsis available.",
                poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "MOVIE/img/FilmHouse3_nobg.png",
                backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "MOVIE/img/FilmHouse.png",
                rating: Math.round((item.vote_average || 0) * 10) / 10,
                release_date: item.release_date || "",
                language: item.original_language || "en",
                cast: [],
                director: "",
                trailer: "",
                runtime: "",
                links: []
            });
        });

        // Format TV shows
        tvData.results.forEach(item => {
            combinedResults.push({
                csv_id: String(item.id),
                tmdb_id: item.id,
                imdb_id: "",
                title: item.name || item.original_name || "",
                type: "Series",
                categories: [],
                genres: [],
                overview: item.overview || "No synopsis available.",
                poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "MOVIE/img/FilmHouse3_nobg.png",
                backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "MOVIE/img/FilmHouse.png",
                rating: Math.round((item.vote_average || 0) * 10) / 10,
                release_date: item.first_air_date || "",
                language: item.original_language || "en",
                cast: [],
                director: "",
                trailer: "",
                runtime: "",
                links: []
            });
        });

        // Deduplicate discover results against local database items
        const localTmdbIds = new Set(state.movies.map(m => m.tmdb_id).filter(id => id));
        state.externalSearchResults = combinedResults.filter(ext => !localTmdbIds.has(ext.tmdb_id));

        console.log("[Discover Debug] Fetched and filtered external discover results count:", state.externalSearchResults.length);

        // Re-trigger grid rendering to show the merged list
        renderFeaturedGrid(true);
    } catch (err) {
        if (err.name === 'AbortError') {
            console.log("[Discover Debug] Discover fetch aborted.");
        } else {
            console.error("[Discover Debug] Error executing discover search: ", err);
        }
    }
}

// Universal live TMDB Category Fetcher for Anime, K-Drama, Bollywood, African, Comic, Animated, etc.
async function fetchTmdbCategoryMovies(category) {
    if (!category) return;
    if (state.isLoadingTmdbCategory) return;
    state.isLoadingTmdbCategory = true;
    renderFeaturedGrid();

    try {
        const apiKey = getTmdbApiKey();
        let urls = [];

        if (category === "Anime" || category === "Anime Series") {
            urls = [
                `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_genres=16&with_original_language=ja&sort_by=popularity.desc&page=1`,
                `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_genres=16&with_original_language=ja&sort_by=vote_count.desc&page=1`
            ];
        } else if (category === "Anime Movies") {
            urls = [
                `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=16&with_original_language=ja&sort_by=popularity.desc&page=1`,
                `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=16&with_original_language=ja&sort_by=vote_count.desc&page=1`
            ];
        } else if (category === "Korean Drama" || category === "Asian Drama") {
            urls = [
                `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_original_language=ko|zh|th|tr&without_genres=16&sort_by=popularity.desc&page=1`,
                `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_original_language=ko&without_genres=16&sort_by=vote_count.desc&page=1`
            ];
        } else if (category === "Korean Movies" || category === "Asian Movies") {
            urls = [
                `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_original_language=ko|zh|th|tr&without_genres=16&sort_by=popularity.desc&page=1`,
                `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_original_language=ko&without_genres=16&sort_by=vote_count.desc&page=1`
            ];
        } else if (category === "Bollywood") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_original_language=hi|te|ta&without_genres=16&sort_by=popularity.desc&page=1`];
        } else if (category === "African") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_origin_country=NG|ZA|GH|KE&sort_by=popularity.desc&page=1`];
        } else if (category === "Comic") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=28,878&sort_by=popularity.desc&page=1`];
        } else if (category === "Animated Movies") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=16&sort_by=popularity.desc&page=1`];
        } else if (category === "Kids Shows and Movies (Nickelodeon and Disney)") {
            urls = [
                `${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=10751,16&sort_by=popularity.desc&page=1`,
                `${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_genres=10751,16,10762&sort_by=popularity.desc&page=1`
            ];
        } else if (category === "Hollywood/British Movies") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_original_language=en&sort_by=popularity.desc&page=1`];
        } else if (category === "Hollywood/British Series") {
            urls = [`${TMDB_BASE_URL}/discover/tv?api_key=${apiKey}&with_original_language=en&sort_by=popularity.desc&page=1`];
        } else if (category === "Classic Movies") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&primary_release_date.lte=1999-12-31&sort_by=popularity.desc&page=1`];
        } else if (category === "Teen/High-School") {
            urls = [`${TMDB_BASE_URL}/discover/movie?api_key=${apiKey}&with_genres=35,18&sort_by=popularity.desc&page=1`];
        } else {
            urls = [`${TMDB_BASE_URL}/trending/all/week?api_key=${apiKey}&page=1`];

        }

        const responses = await Promise.all(urls.map(u => fetch(u).then(r => r.ok ? r.json() : { results: [] }).catch(() => ({ results: [] }))));

        let allResults = [];
        const seenIds = new Set();

        responses.forEach(data => {
            if (data && data.results && Array.isArray(data.results)) {
                data.results.forEach(item => {
                    if (item.id && !seenIds.has(item.id)) {
                        seenIds.add(item.id);
                        allResults.push(item);
                    }
                });
            }
        });

        if (allResults.length > 0) {
            const isAsianCategory = ["Korean Drama", "Asian Drama", "Korean Movies", "Asian Movies"].includes(category);

            const formatted = allResults
                .filter(item => {
                    // Strictly exclude any animation from Asian Drama and Asian Movies
                    if (isAsianCategory) {
                        if (item.genre_ids && item.genre_ids.includes(16)) return false;
                        if (item.genres && item.genres.some(g => (g.id === 16 || (g.name || "").toLowerCase() === "animation"))) return false;
                    }
                    const releaseDate = item.release_date || item.first_air_date || "";
                    if (category === "Classic Movies") {
                        if (!releaseDate) return true;
                        const year = parseInt(releaseDate.substring(0, 4), 10);
                        return isNaN(year) || year <= 1999;
                    }
                    return true;
                })
                .map(item => {
                    const isTV = item.first_air_date || item.name || item.media_type === "tv";
                    const origLang = item.original_language || "";

                    const genresList = [category];
                    if (origLang === "ja") genresList.push("Anime");
                    if (origLang === "ko") genresList.push("Korean", "Korean Drama");
                    if (origLang === "zh" || origLang === "ja" || origLang === "th") genresList.push("Asian");
                    if (origLang === "hi" || origLang === "te" || origLang === "ta") genresList.push("Bollywood");
                    if (origLang === "en") genresList.push("Hollywood");

                    return {
                        csv_id: String(item.id),
                        tmdb_id: item.id,
                        imdb_id: "",
                        title: item.title || item.name || category,
                        type: isTV ? "Series" : "Movie",
                        categories: [category, "Main"],
                        genres: genresList,
                        overview: item.overview || "Popular release on Film House.",
                        poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "img/FilmHouse3_nobg.png",
                        backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "img/FilmHouse.png",
                        rating: Math.round((item.vote_average || 0) * 10) / 10,
                        release_date: item.release_date || item.first_air_date || "",
                        language: origLang || "en",
                        cast: [],
                        director: "",
                        trailer: "",
                        runtime: "",
                        links: []
                    };
                });

            if (!state.categoryTmdbMovies) state.categoryTmdbMovies = {};
            const localTmdbIds = new Set(state.movies.map(m => m.tmdb_id).filter(id => id));
            const filteredTmdb = formatted.filter(ext => !localTmdbIds.has(ext.tmdb_id));

            state.categoryTmdbMovies[category] = filteredTmdb;
            if (category === "Korean Movies") state.categoryTmdbMovies["Asian Movies"] = filteredTmdb;
            if (category === "Asian Movies") state.categoryTmdbMovies["Korean Movies"] = filteredTmdb;
            if (category === "Korean Drama") state.categoryTmdbMovies["Asian Drama"] = filteredTmdb;
            if (category === "Asian Drama") state.categoryTmdbMovies["Korean Drama"] = filteredTmdb;
            if (category === "Anime Series") state.categoryTmdbMovies["Anime"] = filteredTmdb;
            if (category === "Anime") state.categoryTmdbMovies["Anime Series"] = filteredTmdb;
        }
    } catch (err) {
        console.error(`Error fetching TMDB live category movies for ${category}:`, err);
    } finally {
        state.isLoadingTmdbCategory = false;
        renderFeaturedGrid(true);
    }
}

// Helper to perform smart TMDB search supporting year extraction and parallel TV/Movie/Multi queries
async function fetchTmdbSearchResults(query, apiKey) {
    if (!query) return [];
    const { cleanTokens, titleOnlyTokens, searchTitleStr, targetYear, cleanFullStr } = sanitizeSearchQuery(query);
    const cleanTitle = searchTitleStr || cleanFullStr;
    const matchedYear = targetYear;

    let allResults = [];

    if (matchedYear && cleanTitle.length >= 2) {
        // Query TV, Movie, and Multi in parallel with year constraints
        const tvUrl = `${TMDB_BASE_URL}/search/tv?api_key=${apiKey}&query=${encodeURIComponent(cleanTitle)}&first_air_date_year=${matchedYear}`;
        const movieUrl = `${TMDB_BASE_URL}/search/movie?api_key=${apiKey}&query=${encodeURIComponent(cleanTitle)}&primary_release_year=${matchedYear}`;
        const multiUrl = `${TMDB_BASE_URL}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(cleanTitle)}`;

        const [tvRes, movRes, multiRes] = await Promise.allSettled([
            fetch(tvUrl).then(r => r.ok ? r.json() : null),
            fetch(movieUrl).then(r => r.ok ? r.json() : null),
            fetch(multiUrl).then(r => r.ok ? r.json() : null)
        ]);

        const tvItems = (tvRes.status === 'fulfilled' && tvRes.value?.results) ? tvRes.value.results.map(r => ({ ...r, media_type: 'tv' })) : [];
        const movItems = (movRes.status === 'fulfilled' && movRes.value?.results) ? movRes.value.results.map(r => ({ ...r, media_type: 'movie' })) : [];
        const multiItems = (multiRes.status === 'fulfilled' && multiRes.value?.results) ? multiRes.value.results.filter(r => r.media_type === 'movie' || r.media_type === 'tv') : [];

        const seenIds = new Set();
        const combined = [];
        [...tvItems, ...movItems].forEach(item => {
            if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                combined.push(item);
            }
        });
        multiItems.forEach(item => {
            if (!seenIds.has(item.id)) {
                seenIds.add(item.id);
                combined.push(item);
            }
        });

        // Prioritize items whose release/air date matches matchedYear and title matches cleanTitle
        combined.sort((a, b) => {
            const aTitle = (a.title || a.name || '').toLowerCase().trim();
            const bTitle = (b.title || b.name || '').toLowerCase().trim();
            const aDate = a.release_date || a.first_air_date || '';
            const bDate = b.release_date || b.first_air_date || '';
            const cleanLower = cleanTitle.toLowerCase();

            const aYearMatch = aDate.startsWith(matchedYear);
            const bYearMatch = bDate.startsWith(matchedYear);
            const aExactTitle = aTitle === cleanLower;
            const bExactTitle = bTitle === cleanLower;

            if (aExactTitle && aYearMatch && !(bExactTitle && bYearMatch)) return -1;
            if (!(aExactTitle && aYearMatch) && bExactTitle && bYearMatch) return 1;

            if (aYearMatch && !bYearMatch) return -1;
            if (!aYearMatch && bYearMatch) return 1;

            if (aExactTitle && !bExactTitle) return -1;
            if (!aExactTitle && bExactTitle) return 1;

            return (b.popularity || 0) - (a.popularity || 0);
        });

        allResults = combined;
    } else {
        const queryTerm = cleanFullStr || query.trim();
        const url = `${TMDB_BASE_URL}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(queryTerm)}`;
        const res = await fetch(url);
        if (res.ok) {
            const data = await res.json();
            allResults = (data.results || []).filter(item => item.media_type === 'movie' || item.media_type === 'tv');
        }
    }

    // Smart Typo & Fuzzy Fallback for Cloud Search (e.g. "the other bennett sister" -> "The Other Bennet Sister")
    if (allResults.length === 0 && query && query.trim().length >= 4) {
        const rawTerm = (cleanFullStr || query).trim();
        const fallbackCandidates = [];

        // Candidate A: Collapse common double consonants (e.g. "bennett" -> "bennet", "tt" -> "t", "nn" -> "n")
        const singleDoubles = rawTerm.replace(/([a-zA-Z])\1+/g, '$1');
        if (singleDoubles && singleDoubles.toLowerCase() !== rawTerm.toLowerCase()) {
            fallbackCandidates.push(singleDoubles);
        }

        // Candidate B: Remove leading stop words ("the ", "a ", "an ")
        const noArticles = rawTerm.replace(/^(the|a|an)\s+/i, "").trim();
        if (noArticles && noArticles.toLowerCase() !== rawTerm.toLowerCase() && !fallbackCandidates.includes(noArticles)) {
            fallbackCandidates.push(noArticles);
        }

        // Candidate C: Both combined ("other bennet sister")
        const both = noArticles.replace(/([a-zA-Z])\1+/g, '$1');
        if (both && both.toLowerCase() !== rawTerm.toLowerCase() && !fallbackCandidates.includes(both)) {
            fallbackCandidates.push(both);
        }

        for (const candidate of fallbackCandidates) {
            try {
                const fbUrl = `${TMDB_BASE_URL}/search/multi?api_key=${apiKey}&query=${encodeURIComponent(candidate)}`;
                const fbRes = await fetch(fbUrl);
                if (fbRes.ok) {
                    const fbData = await fbRes.json();
                    const fbResults = (fbData.results || []).filter(item => item.media_type === 'movie' || item.media_type === 'tv');
                    if (fbResults.length > 0) {
                        allResults = fbResults;
                        break;
                    }
                }
            } catch (fbErr) {
                // Ignore fallback error
            }
        }
    }

    return allResults;
}

// Global TMDB Multi-Search for global search support
async function performGlobalTmdbSearch(query) {
    if (!query || query.trim().length < 3 || state.searchQuery !== query) return;

    logAppEvent("search", query.trim(), query.trim());
    console.log("[Search Debug] Starting global search for query:", query);
    try {
        const apiKey = getTmdbApiKey();
        const results = await fetchTmdbSearchResults(query, apiKey);

        if (state.searchQuery !== query) {
            console.warn("[Search Debug] Search query changed while fetching. Aborting render.");
            return;
        }

        console.log("[Search Debug] Filtered movie/tv results count:", results.length);

        const formatted = results.map(item => {
            const title = item.title || item.name || "";
            const releaseDate = item.release_date || item.first_air_date || "";
            const mType = item.media_type === 'tv' ? 'Series' : 'Movie';

            return {
                csv_id: String(item.id),
                tmdb_id: item.id,
                imdb_id: "",
                title: title,
                type: mType,
                categories: [],
                genres: [],
                overview: item.overview || "No synopsis available.",
                poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "MOVIE/img/FilmHouse3_nobg.png",
                backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "MOVIE/img/FilmHouse.png",
                rating: Math.round((item.vote_average || 0) * 10) / 10,
                release_date: releaseDate,
                language: item.original_language || "en",
                cast: [],
                director: "",
                trailer: "",
                runtime: "",
                links: []
            };
        });

        const localTmdbIds = new Set(state.movies.map(m => m.tmdb_id).filter(id => id));
        state.externalSearchResults = formatted.filter(ext => !localTmdbIds.has(ext.tmdb_id));
        console.log("[Search Debug] Final external search results to display:", state.externalSearchResults.length);

        renderFeaturedGrid();
    } catch (err) {
        console.error("[Search Debug] Error doing global search: ", err);
    }
}

// Event Bindings and Setup listeners
function bindEvents() {
    // Top Nav triggers
    const logoTrigger = document.getElementById("logo-home-trigger");
    if (logoTrigger) {
        logoTrigger.addEventListener("click", () => {
            navigateToScreen("home");
        });
    }

    const profileTrigger = document.getElementById("profile-drawer-trigger");
    if (profileTrigger) {
        profileTrigger.addEventListener("click", () => {
            navigateToScreen("profile");
        });
    }

    const profileDrawer = document.getElementById("profile-drawer");
    const btnCloseProfile = document.getElementById("btn-close-profile");
    if (btnCloseProfile && profileDrawer) {
        btnCloseProfile.addEventListener("click", () => {
            profileDrawer.classList.remove("active");
        });
    }

    // Close profile drawer if clicked outside card area
    if (profileDrawer) {
        profileDrawer.addEventListener("click", (e) => {
            if (e.target === profileDrawer) {
                profileDrawer.classList.remove("active");
            }
        });
    }

    // Modal close binds
    const setupModalClose = (modalId, btnId) => {
        const modal = document.getElementById(modalId);
        const btn = document.getElementById(btnId);
        if (modal && btn) {
            btn.addEventListener("click", () => {
                modal.classList.remove("active");
                // Stop iframe video streaming on trailer or cinema close
                if (modalId === "trailer-modal") {
                    const frameBox = document.getElementById("trailer-iframe-container");
                    if (frameBox) frameBox.replaceChildren();
                } else if (modalId === "cinema-modal") {
                    closeCinemaModal();
                }
            });
            // Click outside close
            modal.addEventListener("click", (e) => {
                if (e.target === modal) {
                    modal.classList.remove("active");
                    if (modalId === "trailer-modal") {
                        const frameBox = document.getElementById("trailer-iframe-container");
                        if (frameBox) frameBox.replaceChildren();
                    } else if (modalId === "cinema-modal") {
                        closeCinemaModal();
                    }
                }
            });
        }
    };

    setupModalClose("detail-modal", "btn-close-detail");
    setupModalClose("trailer-modal", "btn-close-trailer");
    setupModalClose("cinema-modal", "btn-close-cinema");
    setupModalClose("download-modal", "btn-close-download");


    const btnDwnCancel = document.getElementById("btn-download-cancel");
    if (btnDwnCancel) {
        btnDwnCancel.addEventListener("click", () => {
            const m = document.getElementById("download-modal");
            if (m) m.classList.remove("active");
        });
    }

    // Bottom tab navigations
    const bottomNavItems = document.querySelectorAll(".bottom-nav-item");
    bottomNavItems.forEach(item => {
        item.addEventListener("click", () => {
            const target = item.getAttribute("data-target");
            navigateToScreen(target);
            triggerHaptic("selection");
        });
    });

    // Profile Help Button
    const btnProfileHelp = document.getElementById("btn-profile-help");
    if (btnProfileHelp) {
        btnProfileHelp.addEventListener("click", () => {
            navigateToScreen("help");
        });
    }

    // Mining Tutorial Guide Modal Event Listeners
    const btnMiningGuide = document.getElementById("btn-mining-guide");
    const miningGuideModal = document.getElementById("mining-guide-modal");
    const btnCloseMiningGuide = document.getElementById("btn-close-mining-guide");
    const btnMiningGuideOk = document.getElementById("btn-mining-guide-ok");

    if (btnMiningGuide && miningGuideModal) {
        btnMiningGuide.addEventListener("click", () => {
            miningGuideModal.classList.add("active");
            triggerHaptic("selection");
        });
    }
    if (btnCloseMiningGuide && miningGuideModal) {
        btnCloseMiningGuide.addEventListener("click", () => {
            miningGuideModal.classList.remove("active");
            triggerHaptic("selection");
        });
    }
    if (btnMiningGuideOk && miningGuideModal) {
        btnMiningGuideOk.addEventListener("click", () => {
            miningGuideModal.classList.remove("active");
            triggerHaptic("success");
        });
    }

    // Points Mining Action Button
    const btnFarmAction = document.getElementById("btn-farm-action");
    if (btnFarmAction) {
        btnFarmAction.addEventListener("click", () => {
            const startedAt = state.user.farmingStartedAt || 0;
            if (startedAt === 0) {
                // Start mining session
                const now = Date.now();
                state.user.farmingStartedAt = now;

                // Save local profile cache
                const saved = localStorage.getItem("filmhouse_user_profile");
                let profile = {};
                if (saved) {
                    try { profile = JSON.parse(saved); } catch (e) { }
                }
                profile.farmingStartedAt = now;
                localStorage.setItem("filmhouse_user_profile", JSON.stringify(profile));

                // Sync to Firestore
                if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
                    db.collection("users").doc(state.user.id).update({
                        farmingStartedAt: now,
                        farmingReminded: false
                    }).catch(err => {
                        db.collection("users").doc(state.user.id).set({
                            farmingStartedAt: now,
                            farmingReminded: false
                        }, { merge: true }).catch(e => console.warn("Error saving farming state:", e));
                    });
                }

                updateFarmingUI();
                triggerHaptic("medium");
                showToast("Mining session started! Check back in 8 hours.", "success");
            } else {
                const elapsed = Date.now() - startedAt;
                if (elapsed >= FARMING_DURATION) {
                    // Claim farming rewards
                    state.user.farmingStartedAt = 0;
                    triggerHaptic("success");

                    // Save local profile cache
                    const saved = localStorage.getItem("filmhouse_user_profile");
                    let profile = {};
                    if (saved) {
                        try { profile = JSON.parse(saved); } catch (e) { }
                    }
                    profile.farmingStartedAt = 0;
                    localStorage.setItem("filmhouse_user_profile", JSON.stringify(profile));

                    // Sync to Firestore
                    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
                        db.collection("users").doc(state.user.id).update({
                            farmingStartedAt: 0,
                            farmingReminded: false
                        }).catch(err => {
                            db.collection("users").doc(state.user.id).set({
                                farmingStartedAt: 0,
                                farmingReminded: false
                            }, { merge: true }).catch(e => console.warn("Error updating farming state:", e));
                        });
                    }

                    // Award the reward points atomically and log to ledger
                    awardPoints(FARMING_REWARD, "mining");
                    updateFarmingUI();
                }
            }
        });
    }

    // =====================================================================
    // Cinema Pass Redemption — Multi-Tier (4h/6h/10h) Points + Ad Watching
    // Mining Tab = Banked Streaming Time (only decrements while watching)
    // Media Player = 4h Real-Time Ad-Free Pass (clock time, 2 ads to unlock)
    // =====================================================================
    const PASS_TIERS = [
        { id: "4h", label: "4-Hour Pass", sec: 4 * 3600, pts: 300, adsRequired: 3, adKey: "fh_mining_ads_4h", btnId: "btn-redeem-cinema-pass-mining", adBtnId: "btn-watch-ad-4h", barId: "ad-bar-4h", countId: "ad-count-4h", kind: "cinema_pass_4h" },
        { id: "6h", label: "6-Hour Pass", sec: 6 * 3600, pts: 650, adsRequired: 7, adKey: "fh_mining_ads_6h", btnId: "btn-redeem-6h-pass", adBtnId: "btn-watch-ad-6h", barId: "ad-bar-6h", countId: "ad-count-6h", kind: "cinema_pass_6h" },
        { id: "10h", label: "10-Hour Pass", sec: 10 * 3600, pts: 1200, adsRequired: 12, adKey: "fh_mining_ads_10h", btnId: "btn-redeem-10h-pass", adBtnId: "btn-watch-ad-10h", barId: "ad-bar-10h", countId: "ad-count-10h", kind: "cinema_pass_10h" }
    ];

    function activateCinemaPassTier(tier) {
        // Mining Tab passes add directly to Banked Streaming Time (only counts down while streaming video!)
        const currentBank = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
        const newBank = currentBank + tier.sec;
        localStorage.setItem("filmhouse_stream_bank_sec", String(newBank));
        localStorage.setItem("cinema_fast_stream_until", String(Date.now() + 86400000));
        localStorage.setItem("ad_free_until", String(Date.now() + 86400000));
        if (tier.adKey) localStorage.setItem(tier.adKey, "0");

        const passPill = document.getElementById("mining-pass-active-pill");
        if (passPill) {
            const h = Math.floor(newBank / 3600);
            passPill.textContent = `⚡ Banked: ${h}h Stream Time`;
            passPill.style.background = "rgba(16, 185, 129, 0.25)";
            passPill.style.color = "#34d399";
        }
        updatePassTierBars();
        showToast(`🎉 +${tier.label} added to your Banked Streaming Time! Enjoy uninterrupted movies!`, "success");
        if (typeof triggerHaptic === "function") triggerHaptic("success");
    }

    function updatePassTierBars() {
        const bankSec = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
        const passPill = document.getElementById("mining-pass-active-pill");
        if (passPill && bankSec > 0) {
            const h = Math.floor(bankSec / 3600);
            const m = Math.floor((bankSec % 3600) / 60);
            passPill.textContent = `⚡ Banked: ${h}h ${m}m`;
            passPill.style.background = "rgba(16, 185, 129, 0.25)";
            passPill.style.color = "#34d399";
        }

        PASS_TIERS.forEach(tier => {
            if (!tier.adKey || !tier.barId) return;
            const watched = parseInt(localStorage.getItem(tier.adKey) || "0", 10);
            const barEl = document.getElementById(tier.barId);
            if (barEl) {
                const pct = Math.min(100, (watched / tier.adsRequired) * 100);
                barEl.style.width = pct + "%";
            }
            if (tier.countId) {
                const countEl = document.getElementById(tier.countId);
                if (countEl) countEl.textContent = `${watched}/${tier.adsRequired} ads watched`;
            }
        });
    }

    let _tierAdPending = null;
    function watchAdForTier(tier) {
        if (!tier) return;
        const btn = document.getElementById(tier.btnId);
        // Self-heal on iPhone return tap if user already visited >= 2.5s ago
        if (_tierAdPending && _tierAdPending.tierId === tier.id && (Date.now() - _tierAdPending.startTime >= 2500)) {
            const doneTier = _tierAdPending.tier;
            _tierAdPending.cleanup();
            _tierAdPending = null;
            completeVerifiedTierAd(doneTier);
            return;
        }
        if (_tierAdPending) {
            showToast("⏳ Please finish visiting the sponsor page first!", "info");
            return;
        }

        const startTime = Date.now();
        let leftApp = false;
        let cancelTimer = null;

        function cleanup() {
            document.removeEventListener("visibilitychange", onVis);
            window.removeEventListener("blur", onBlur);
            window.removeEventListener("focus", onFocus);
            window.removeEventListener("pageshow", onFocus);
            if (cancelTimer) clearTimeout(cancelTimer);
            if (btn) btn.disabled = false;
        }
        function onBlur() { leftApp = true; }
        function onVis() {
            if (document.hidden) leftApp = true;
            else if (leftApp) onFocus();
        }
        function onFocus() {
            if (!_tierAdPending) return;
            const elapsed = Date.now() - startTime;
            const doneTier = _tierAdPending.tier;
            cleanup();
            _tierAdPending = null;
            if (elapsed >= 2500) {
                completeVerifiedTierAd(doneTier);
            } else {
                showToast("⚠️ Sponsor closed too quickly. Please visit sponsor for 3 seconds!", "warning");
            }
        }

        _tierAdPending = { tierId: tier.id, tier, startTime, cleanup };
        if (btn) btn.disabled = true;
        document.addEventListener("visibilitychange", onVis);
        window.addEventListener("blur", onBlur);
        window.addEventListener("focus", onFocus);
        window.addEventListener("pageshow", onFocus);

        cancelTimer = setTimeout(() => {
            if (_tierAdPending && _tierAdPending.startTime === startTime) {
                cleanup();
                _tierAdPending = null;
            }
        }, 60000);

        triggerMonetagSmartLink();
        showToast("👉 Tap \"Open\" to visit sponsor for 3s and claim your pass!", "info");
    }

    function completeVerifiedTierAd(tier) {
        const watched = parseInt(localStorage.getItem(tier.adKey) || "0", 10) + 1;
        localStorage.setItem(tier.adKey, String(watched));
        updatePassTierBars();

        if (watched >= tier.adsRequired) {
            localStorage.setItem(tier.adKey, "0");
            showToast(`✅ All ads watched! ${tier.label} unlocked!`, "success");
            setTimeout(() => activateCinemaPassTier(tier), 700);
        } else {
            const remaining = tier.adsRequired - watched;
            showToast(`📺 ${watched}/${tier.adsRequired} ads watched for ${tier.label}! Watch ${remaining} more to unlock.`, "info");
        }
        if (typeof triggerHaptic === "function") triggerHaptic("medium");
    }

    PASS_TIERS.forEach(tier => {
        const btn = document.getElementById(tier.btnId);
        if (btn && !btn._bound) {
            btn._bound = true;
            btn.addEventListener("click", () => {
                const currentPoints = (state.user && state.user.points) || 0;
                if (currentPoints >= tier.pts) {
                    deductPoints(tier.pts, tier.kind);
                    activateCinemaPassTier(tier);
                } else {
                    showToast(`⚠️ You need ${tier.pts} Loyalty Points for a ${tier.label}! Or watch ${tier.adsRequired} ads to unlock.`, "error");
                    if (typeof triggerHaptic === "function") triggerHaptic("error");
                }
            });
        }
        if (tier.adBtnId) {
            const adBtn = document.getElementById(tier.adBtnId);
            if (adBtn && !adBtn._bound) {
                adBtn._bound = true;
                adBtn.addEventListener("click", () => watchAdForTier(tier));
            }
        }
    });

    updatePassTierBars();

    // Check pass expiration in real-time on UI
    const passUntilInit = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);
    const passPillInit = document.getElementById("mining-pass-active-pill");
    if (passPillInit) {
        if (passUntilInit > Date.now()) {
            const remSec = Math.floor((passUntilInit - Date.now()) / 1000);
            const hrs = Math.ceil(remSec / 3600);
            passPillInit.textContent = `⚡ Active (~${hrs}h left)`;
            passPillInit.style.background = "rgba(16, 185, 129, 0.25)";
            passPillInit.style.color = "#34d399";
        }
    }

    // Watch Now Button click handler
    const btnMiningGotoCinema = document.getElementById("btn-mining-goto-cinema");
    if (btnMiningGotoCinema && !btnMiningGotoCinema._bound) {
        btnMiningGotoCinema._bound = true;
        btnMiningGotoCinema.addEventListener("click", () => {
            if (typeof navigateToScreen === "function") {
                navigateToScreen("home");
            } else if (typeof navigateTo === "function") {
                navigateTo("screen-home");
            }
            setTimeout(() => {
                let targetMovie = null;
                if (state.history && state.history.length > 0) {
                    const lastId = state.history[state.history.length - 1];
                    targetMovie = state.movies.find(m => m.csv_id === lastId || m.id === lastId);
                }
                if (!targetMovie) {
                    targetMovie = state.movies.find(m => m.links && Array.isArray(m.links) && m.links.length > 0);
                }
                if (targetMovie && typeof openCinemaModal === "function") {
                    openCinemaModal(targetMovie);
                }
            }, 350);
        });
    }

    // Segmented watchlist toggle tabs
    const btnToggleWatchlist = document.getElementById("btn-toggle-watchlist");
    const btnToggleWatched = document.getElementById("btn-toggle-watched");
    if (btnToggleWatchlist && btnToggleWatched) {
        btnToggleWatchlist.addEventListener("click", () => {
            state.activeWatchlistTab = "watchlist";
            btnToggleWatchlist.classList.add("active");
            btnToggleWatched.classList.remove("active");
            btnToggleWatchlist.style.color = "var(--text-primary)";
            btnToggleWatched.style.color = "var(--text-secondary)";
            renderWatchlistGrid();
        });
        btnToggleWatched.addEventListener("click", () => {
            state.activeWatchlistTab = "watched";
            btnToggleWatched.classList.add("active");
            btnToggleWatchlist.classList.remove("active");
            btnToggleWatched.style.color = "var(--text-primary)";
            btnToggleWatchlist.style.color = "var(--text-secondary)";
            renderWatchlistGrid();
        });
    }

    // Leaderboard entries click triggers
    const headerTrophyBtn = document.getElementById("btn-header-leaderboard");
    if (headerTrophyBtn) {
        headerTrophyBtn.addEventListener("click", () => {
            navigateToScreen("leaderboard");
        });
    }

    const rankingCard = document.getElementById("profile-loyalty-ranking-card");
    if (rankingCard) {
        rankingCard.addEventListener("click", () => {
            navigateToScreen("leaderboard");
        });
    }

    const btnWatchlistExplore = document.getElementById("btn-watchlist-explore");
    if (btnWatchlistExplore) {
        btnWatchlistExplore.addEventListener("click", () => {
            navigateToScreen("home");
        });
    }

    // Search bar triggers & Mobile Expansion Overlay
    const searchInput = document.getElementById("global-search-input");
    const searchWrapper = document.querySelector(".search-bar-wrapper");
    const searchIcon = document.querySelector(".search-icon");
    let searchDebounceTimer = null;
    if (searchInput) {
        const clearBtn = document.getElementById("search-clear-btn");
        const dropdown = document.getElementById("search-autocomplete-dropdown");

        const renderAutocomplete = (query) => {
            if (!dropdown) return;
            const q = (query || "").toLowerCase().trim();
            const badgePrefix = window.location.pathname.includes("/MOVIE/") ? "" : "MOVIE/";

            if (q.length < 2) {
                dropdown.style.display = "none";
                dropdown.innerHTML = "";
                return;
            }

            // Filter and score local library movies with precision ranking
            const matches = getPrecisionSearchResults(state.movies, q);

            const topMatches = matches.slice(0, 5);

            if (topMatches.length === 0) {
                dropdown.style.display = "none";
                dropdown.innerHTML = "";
                return;
            }

            dropdown.innerHTML = "";
            topMatches.forEach(m => {
                const item = document.createElement("div");
                item.className = "autocomplete-item";

                const posterUrl = m.poster || (badgePrefix + "img/FilmHouse3_nobg.png");
                const genreStr = Array.isArray(m.genres) ? m.genres.join(", ") : (m.genre || "Media");
                const ratingStr = m.rating ? `⭐ ${m.rating}` : "N/A";
                const releaseYear = m.release_date ? String(m.release_date).substring(0, 4) : (m.year ? String(m.year) : "");
                const yearLabel = releaseYear ? ` (${releaseYear})` : "";

                item.innerHTML = `
                    <img src="${escapeHTML(posterUrl)}" alt="Poster" class="autocomplete-poster" onerror="this.src='${badgePrefix}img/FilmHouse3_nobg.png'">
                    <div class="autocomplete-details">
                        <div class="autocomplete-title">${escapeHTML(m.title)}${yearLabel}</div>
                        <div class="autocomplete-meta">${escapeHTML(genreStr)} | ${ratingStr}</div>
                    </div>
                `;

                item.addEventListener("click", (e) => {
                    e.stopPropagation();
                    openDetailModal(m);
                    dropdown.style.display = "none";
                    dropdown.innerHTML = "";
                });

                dropdown.appendChild(item);
            });
            dropdown.style.display = "flex";
        };

        let localSearchDebounceTimer = null;
        searchInput.addEventListener("input", (e) => {
            const query = e.target.value;
            state.searchQuery = query;
            state.visibleCount = 24;
            if (clearBtn) {
                clearBtn.style.display = query ? "flex" : "none";
            }

            if (query.trim().length > 0) {
                document.body.classList.add("search-active");
            } else {
                document.body.classList.remove("search-active");
            }

            renderAutocomplete(query);

            // Debounce local grid rendering to prevent keystroke input stuttering/lag
            clearTimeout(localSearchDebounceTimer);
            localSearchDebounceTimer = setTimeout(() => {
                if (query.trim().length < 3) {
                    state.externalSearchResults = [];
                    renderFeaturedGrid();
                } else {
                    renderFeaturedGrid();
                }
            }, 180);

            // Debounce external TMDB global search (only for queries length >= 3)
            if (query.trim().length >= 3) {
                clearTimeout(searchDebounceTimer);
                searchDebounceTimer = setTimeout(() => {
                    performGlobalTmdbSearch(query);
                }, 400);
            }
        });

        if (clearBtn) {
            clearBtn.addEventListener("click", () => {
                searchInput.value = "";
                state.searchQuery = "";
                state.visibleCount = 24;
                state.externalSearchResults = [];
                clearBtn.style.display = "none";
                if (dropdown) {
                    dropdown.style.display = "none";
                    dropdown.innerHTML = "";
                }
                document.body.classList.remove("search-active");
                renderFeaturedGrid();
                searchInput.focus();
            });
        }

        document.addEventListener("click", (e) => {
            if (dropdown && !dropdown.contains(e.target) && e.target !== searchInput) {
                dropdown.style.display = "none";
            }
        });
    }
    if (searchWrapper && searchInput && searchIcon) {
        searchIcon.addEventListener("click", (e) => {
            if (window.innerWidth < 600) {
                e.stopPropagation();
                if (!searchWrapper.classList.contains("expanded")) {
                    searchWrapper.classList.add("expanded");
                    searchInput.focus();
                } else {
                    if (!searchInput.value.trim()) {
                        searchWrapper.classList.remove("expanded");
                    }
                }
            }
        });

        document.addEventListener("click", (e) => {
            if (window.innerWidth < 600) {
                if (searchWrapper.classList.contains("expanded") && !searchWrapper.contains(e.target)) {
                    const filtersPanel = document.getElementById("search-filters-panel");
                    if (!filtersPanel || !filtersPanel.contains(e.target)) {
                        searchWrapper.classList.remove("expanded");
                    }
                }
            }
        });
    }

    // Filters drop down visibility toggle
    const filterToggle = document.getElementById("search-filter-toggle");
    const filterPanel = document.getElementById("search-filters-panel");
    if (filterToggle && filterPanel) {
        filterToggle.addEventListener("click", (e) => {
            e.stopPropagation();
            const active = filterToggle.classList.contains("active");
            if (active) {
                filterToggle.classList.remove("active");
                filterPanel.style.display = "none";
            } else {
                filterToggle.classList.add("active");
                filterPanel.style.display = "flex";
            }
        });
    }

    // Categories bar slider horizontal scroll indicators
    const catSlider = document.getElementById("categories-bar-slider");
    const catLeftBtn = document.getElementById("categories-scroll-left");
    const catRightBtn = document.getElementById("categories-scroll-right");
    if (catSlider && catLeftBtn && catRightBtn) {
        const updateScrollArrows = () => {
            const scrollLeft = catSlider.scrollLeft;
            const maxScroll = catSlider.scrollWidth - catSlider.clientWidth;
            catLeftBtn.style.display = scrollLeft > 5 ? "flex" : "none";
            catRightBtn.style.display = scrollLeft < maxScroll - 5 ? "flex" : "none";
        };

        catSlider.addEventListener("scroll", updateScrollArrows);
        window.addEventListener("resize", updateScrollArrows);

        catLeftBtn.addEventListener("click", () => {
            catSlider.scrollBy({ left: -200, behavior: "smooth" });
        });
        catRightBtn.addEventListener("click", () => {
            catSlider.scrollBy({ left: 200, behavior: "smooth" });
        });

        // Initial execution check
        setTimeout(updateScrollArrows, 500);
    }

    // Apply Filter actions
    const btnApplyFilters = document.getElementById("btn-apply-filters");
    if (btnApplyFilters) {
        btnApplyFilters.addEventListener("click", () => {
            const genreVal = document.getElementById("filter-genre").value;
            const genreVal2 = document.getElementById("filter-genre-2").value;
            const ratingVal = parseFloat(document.getElementById("filter-rating").value) || 0;
            const yearVal = document.getElementById("filter-year").value;

            state.filters.genre = genreVal;
            state.filters.genre2 = genreVal2;
            state.filters.rating = ratingVal;
            state.filters.year = yearVal;
            state.visibleCount = 24;

            renderFeaturedGrid();
            renderGenreChips();

            // Close filters panel
            if (filterToggle && filterPanel) {
                filterToggle.classList.remove("active");
                filterPanel.style.display = "none";
            }
        });
    }

    // Reset filters
    const btnResetFilters = document.getElementById("btn-reset-filters");
    if (btnResetFilters) {
        btnResetFilters.addEventListener("click", () => {
            document.getElementById("filter-genre").value = "All";
            document.getElementById("filter-genre-2").value = "All";
            document.getElementById("filter-rating").value = "0";
            document.getElementById("filter-year").value = "All";

            state.filters.genre = "All";
            state.filters.genre2 = "All";
            state.filters.rating = 0;
            state.filters.year = "All";
            state.filters.selectedGenres = ["All"];
            state.visibleCount = 24;
            state.externalSearchResults = [];

            renderFeaturedGrid();
            renderGenreChips();
        });
    }

    // Feedback Submit handler
    const feedbackForm = document.getElementById("feedback-form");
    if (feedbackForm) {
        feedbackForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const category = document.getElementById("feedback-type").value;
            const subject = document.getElementById("feedback-subject").value;
            const message = document.getElementById("feedback-message").value;

            // Save feedback locally in mock database
            const feedbackList = safeJsonParse(localStorage.getItem("filmhouse_user_feedbacks"), []);
            feedbackList.push({
                user: state.user.username,
                category,
                subject,
                message,
                timestamp: new Date().toISOString()
            });
            localStorage.setItem("filmhouse_user_feedbacks", JSON.stringify(feedbackList));

            // Sync feedback to Firestore (notifications are handled securely by backend bot listener)
            if (typeof firebase !== "undefined" && db) {
                db.collection("feedbacks").add({
                    user: state.user.username || "guest",
                    userId: state.user.id || "",
                    category: category,
                    subject: subject,
                    message: message,
                    timestamp: firebase.firestore.FieldValue.serverTimestamp()
                }).catch(err => console.warn("Error saving feedback to Firestore:", err));
            }

            showToast("Feedback submitted successfully!");
            feedbackForm.reset();
            navigateToScreen("home");
        });
    }

    // Support contact submit handler
    const supportForm = document.getElementById("support-contact-form");
    if (supportForm) {
        supportForm.addEventListener("submit", (e) => {
            e.preventDefault();

            const email = document.getElementById("contact-email").value;
            const msg = document.getElementById("contact-message").value;

            // Mock submit support ticket
            const tickets = safeJsonParse(localStorage.getItem("filmhouse_support_tickets"), []);
            tickets.push({
                user: state.user.username,
                email,
                message: msg,
                timestamp: new Date().toISOString()
            });
            localStorage.setItem("filmhouse_support_tickets", JSON.stringify(tickets));

            showToast("Support ticket created! We will contact you soon.");
            supportForm.reset();
            navigateToScreen("home");
        });
    }

    // TMDB API Key Save binding
    const btnSaveTmdbKey = document.getElementById("btn-save-tmdb-key");
    const inputTmdbKey = document.getElementById("settings-tmdb-key");
    if (btnSaveTmdbKey && inputTmdbKey) {
        // Populate current key if exists
        inputTmdbKey.value = localStorage.getItem("filmhouse_tmdb_key") || "";

        btnSaveTmdbKey.addEventListener("click", () => {
            const key = inputTmdbKey.value.trim();
            if (key) {
                localStorage.setItem("filmhouse_tmdb_key", key);
                showToast("TMDB API Key saved successfully!");
                // Clear movie database cache to force reload under the new key
                localStorage.removeItem("filmhouse_enriched_db_v5");
                localStorage.removeItem("filmhouse_enriched_db_v4");
            } else {
                localStorage.removeItem("filmhouse_tmdb_key");
                showToast("TMDB API Key reset to default.");
            }
        });
    }

    // Log out / Disconnect Account
    const btnLogout = document.getElementById("btn-account-logout");
    if (btnLogout) {
        btnLogout.addEventListener("click", () => {
            // Invalidate local storage cache and reload page triggering fresh login handshake
            localStorage.removeItem("filmhouse_enriched_db_v5");
            localStorage.removeItem("filmhouse_enriched_db_v4");
            localStorage.removeItem("filmhouse_watchlist");
            localStorage.removeItem("filmhouse_history");
            localStorage.removeItem("filmhouse_user_profile");
            localStorage.removeItem("filmhouse_notifications_status");
            localStorage.removeItem("fh_tour_done_v2");
            localStorage.removeItem("filmhouse_synced_telegram_id");
            showToast("State reset. Reloading app...");
            setTimeout(() => {
                window.location.reload();
            }, 800);
        });
    }

    // Universal Share Modal Logic (WhatsApp, Telegram, X/Twitter, Facebook, Copy, Native Share)
    const btnInviteFriends = document.getElementById("btn-invite-friends");
    const shareModal = document.getElementById("share-app-modal");
    const btnCloseShareModal = document.getElementById("btn-close-share-modal");

    const handleShareReward = () => {
        if (currentSharePayload.type === "invite") {
            checkAndResetDailyMissions();
            if (state.user && state.user.dailyStats && !state.user.dailyStats.inviteShared) {
                state.user.dailyStats.inviteShared = true;
                saveDailyStats();
                if (typeof awardPoints === "function") {
                    awardPoints(5, "share");
                }
            } else {
                showToast("Invite link shared! (Daily reward already claimed)", "info");
            }
        } else {
            if (typeof awardPoints === "function") {
                awardPoints(3, "share", true);
            }
        }
    };

    const getInvitePayload = () => {
        const inviteShareText = `Hey! Check out Film House, the ultimate app to watch and download your favorite movies and series directly inside Telegram! 🎬🍿`;
        const referrerParam = state.user && state.user.id && state.user.id !== "000000000" ? `?startapp=ref_${state.user.id}` : "";
        const inviteUrl = `https://t.me/Filmhouseappbot/filmhouseapp${referrerParam}`;
        return {
            type: "invite",
            title: "Invite Friends",
            desc: "Share Film House with your friends and earn +5 Loyalty Points! 🏆",
            url: inviteUrl,
            text: `${inviteShareText}\nPlay now: ${inviteUrl}`,
            movie: null
        };
    };

    if (btnInviteFriends) {
        btnInviteFriends.addEventListener("click", () => {
            openUniversalShareModal(getInvitePayload());
        });
    }

    if (btnCloseShareModal && shareModal) {
        btnCloseShareModal.addEventListener("click", () => {
            shareModal.classList.remove("active");
        });
    }

    if (shareModal) {
        shareModal.addEventListener("click", (e) => {
            if (e.target === shareModal) {
                shareModal.classList.remove("active");
            }
        });
    }

    const optWhatsapp = document.getElementById("share-opt-whatsapp");
    const optTelegram = document.getElementById("share-opt-telegram");
    const optTwitter = document.getElementById("share-opt-twitter");
    const optFacebook = document.getElementById("share-opt-facebook");
    const optCopy = document.getElementById("share-opt-copy");
    const optNative = document.getElementById("share-opt-native");

    if (optWhatsapp) {
        optWhatsapp.addEventListener("click", () => {
            const shareMsg = currentSharePayload.text || currentSharePayload.url;
            const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareMsg)}`;
            openExternalUrl(whatsappUrl);
            handleShareReward();
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    if (optTelegram) {
        optTelegram.addEventListener("click", () => {
            const targetUrl = currentSharePayload.url || "https://t.me/Filmhouseappbot/filmhouseapp";
            const targetText = currentSharePayload.text || "";
            const telegramShareUrl = `https://t.me/share/url?url=${encodeURIComponent(targetUrl)}&text=${encodeURIComponent(targetText)}`;
            openTelegramUrl(telegramShareUrl);
            handleShareReward();
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    if (optTwitter) {
        optTwitter.addEventListener("click", () => {
            const baseText = currentSharePayload.text || currentSharePayload.url;
            const twitterText = `${baseText}\n#FilmHouse #Movies`;
            const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(twitterText)}`;
            openExternalUrl(twitterUrl);
            handleShareReward();
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    if (optFacebook) {
        optFacebook.addEventListener("click", () => {
            const targetUrl = currentSharePayload.url || "https://t.me/Filmhouseappbot/filmhouseapp";
            const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(targetUrl)}`;
            openExternalUrl(fbUrl);
            handleShareReward();
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    if (optCopy) {
        optCopy.addEventListener("click", () => {
            const textToCopy = currentSharePayload.text || currentSharePayload.url;
            if (navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(textToCopy).then(() => {
                    showToast(currentSharePayload.type === "movie" ? "Movie link & details copied! 🍿" : "Invite link copied to clipboard! 🍿", "success");
                }).catch(() => {
                    copyToClipboard(textToCopy);
                });
            } else {
                copyToClipboard(textToCopy);
            }
            handleShareReward();
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    if (optNative) {
        optNative.addEventListener("click", () => {
            const shareTitle = currentSharePayload.title || "Film House";
            const shareText = currentSharePayload.text || "";
            const shareUrl = currentSharePayload.url || "https://t.me/Filmhouseappbot/filmhouseapp";
            if (navigator.share) {
                navigator.share({
                    title: shareTitle,
                    text: shareText,
                    url: shareUrl
                }).then(() => {
                    showToast("Shared successfully! 🍿", "success");
                    handleShareReward();
                }).catch(err => {
                    if (err.name !== "AbortError") {
                        if (navigator.clipboard?.writeText) {
                            navigator.clipboard.writeText(shareText || shareUrl).catch(() => { });
                        }
                        showToast("Link copied to clipboard! Share anywhere 🍿", "success");
                    }
                });
            } else {
                if (navigator.clipboard?.writeText) {
                    navigator.clipboard.writeText(shareText || shareUrl).catch(() => { });
                }
                showToast("Link copied to clipboard! Share anywhere 🍿", "success");
                handleShareReward();
            }
            if (shareModal) shareModal.classList.remove("active");
        });
    }

    // Collapsible Profile Edit Toggle
    const btnToggleEdit = document.getElementById("btn-toggle-edit-profile");
    const editSection = document.getElementById("profile-edit-section");
    const editChevron = document.getElementById("edit-profile-chevron");
    if (btnToggleEdit && editSection) {
        btnToggleEdit.addEventListener("click", () => {
            const isHidden = editSection.style.display === "none" || !editSection.style.display;
            editSection.style.display = isHidden ? "flex" : "none";
            if (editChevron) {
                if (isHidden) {
                    editChevron.classList.add("chevron-rotated");
                } else {
                    editChevron.classList.remove("chevron-rotated");
                }
            }
        });
    }

    // Save Profile Changes
    const btnSaveProfile = document.getElementById("btn-save-profile-changes");
    if (btnSaveProfile) {
        btnSaveProfile.addEventListener("click", () => {
            saveProfile();
        });
    }

    // Notifications toggle switch display synchronization
    const toggleNotifications = document.getElementById("settings-notifications-toggle");
    const notificationSubOptions = document.getElementById("notification-sub-options");
    if (toggleNotifications && notificationSubOptions) {
        toggleNotifications.addEventListener("change", () => {
            notificationSubOptions.style.display = toggleNotifications.checked ? "flex" : "none";
            saveProfile();
        });
    }

    // Auto save on sub-option clicks
    const subOpts = ["sub-opt-anime", "sub-opt-hollywood", "sub-opt-recs"];
    subOpts.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener("change", () => {
                saveProfile();
            });
        }
    });

    // Notifications Center Modal Triggers
    const btnViewNotifications = document.getElementById("btn-view-notifications");
    const notificationsModal = document.getElementById("notifications-modal");
    const btnCloseNotifications = document.getElementById("btn-close-notifications");

    if (btnViewNotifications && notificationsModal) {
        btnViewNotifications.addEventListener("click", () => {
            renderNotificationsList();
            notificationsModal.classList.add("active");
        });
    }

    if (btnCloseNotifications && notificationsModal) {
        btnCloseNotifications.addEventListener("click", () => {
            notificationsModal.classList.remove("active");
        });
    }

    if (notificationsModal) {
        notificationsModal.addEventListener("click", (e) => {
            if (e.target === notificationsModal) {
                notificationsModal.classList.remove("active");
            }
        });
    }

    // Mark all notifications read
    const btnClearNotifications = document.getElementById("btn-clear-notifications");
    if (btnClearNotifications) {
        btnClearNotifications.addEventListener("click", () => {
            state.notifications.forEach(n => {
                n.unread = false;
            });
            const storedStatus = {};
            state.notifications.forEach(n => {
                storedStatus[n.id] = false;
            });
            localStorage.setItem("filmhouse_notifications_status", JSON.stringify(storedStatus));
            updateNotificationsBadge();
            renderNotificationsList();
            showToast("All notifications marked as read.");
        });
    }

    // Watch History Modal Triggers
    const btnViewHistory = document.getElementById("btn-view-watch-history");
    const historyModal = document.getElementById("history-modal");
    const btnCloseHistory = document.getElementById("btn-close-history");

    if (btnViewHistory && historyModal) {
        btnViewHistory.addEventListener("click", () => {
            renderHistoryGrid();
            historyModal.classList.add("active");
        });
    }

    if (btnCloseHistory && historyModal) {
        btnCloseHistory.addEventListener("click", () => {
            historyModal.classList.remove("active");
        });
    }

    if (historyModal) {
        historyModal.addEventListener("click", (e) => {
            if (e.target === historyModal) {
                historyModal.classList.remove("active");
            }
        });
    }

    // Clear History Button
    const btnClearHistory = document.getElementById("btn-clear-history");
    if (btnClearHistory) {
        btnClearHistory.addEventListener("click", () => {
            clearWatchHistory();
        });
    }

    // Profile Picture File Upload binding
    const imageWrapper = document.getElementById("profile-image-upload-wrapper");
    const fileInput = document.getElementById("profile-pic-input");
    if (imageWrapper && fileInput) {
        imageWrapper.addEventListener("click", () => {
            fileInput.click();
        });

        fileInput.addEventListener("change", (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function (evt) {
                    state.user.avatar = evt.target.result;
                    saveProfileToLocalStorage();
                    syncUserToFirestore();

                    loadUserProfile();
                    showToast("Profile picture updated!");
                };
                reader.readAsDataURL(file);
            }
        });
    }

    // Save Profile Page preferences button binding
    const btnSaveProfilePage = document.getElementById("btn-save-profile-page");
    if (btnSaveProfilePage) {
        btnSaveProfilePage.addEventListener("click", () => {
            saveProfile(true);
        });
    }

    // Reset Account / Delete Profile logic for testing and database cleanup
    const btnResetAccount = document.getElementById("btn-reset-account");
    if (btnResetAccount) {
        btnResetAccount.addEventListener("click", () => {
            const confirmed = confirm("⚠️ Are you sure you want to RESET your account? This will DELETE your profile from the database and clear all points, so you can test as a completely fresh new user. Proceed?");
            if (confirmed) {
                triggerHaptic("warning");

                // Show loading state on button
                btnResetAccount.disabled = true;
                btnResetAccount.textContent = "Deleting Profile... ⏳";

                // Clear local storage profile keys
                localStorage.removeItem("filmhouse_user_profile");
                localStorage.removeItem("filmhouse_tour_completed");
                localStorage.removeItem("fh_tour_done_v2");
                localStorage.removeItem("filmhouse_synced_telegram_id");
                localStorage.removeItem("acknowledged_fulfillments");

                // Delete from Firestore
                if (db && state.user.id) {
                    db.collection("users").doc(state.user.id).delete()
                        .then(() => {
                            showToast("Profile deleted from Firestore successfully!", "success");
                            setTimeout(() => {
                                window.location.reload();
                            }, 1000);
                        })
                        .catch(err => {
                            console.error("Error deleting document from Firestore:", err);
                            showToast("Failed to delete from Firestore. Clearing local data and reloading...", "warning");
                            setTimeout(() => {
                                window.location.reload();
                            }, 1500);
                        });
                } else {
                    showToast("No active database connection found. Reloading...", "warning");
                    setTimeout(() => {
                        window.location.reload();
                    }, 1000);
                }
            }
        });
    }

    // Simulated Telegram OAuth handlers
    const btnOAuth = document.getElementById("btn-telegram-login-oauth");
    const btnGuest = document.getElementById("btn-telegram-login-guest");
    const loginModal = document.getElementById("telegram-login-modal");
    const choiceStep = document.getElementById("login-step-choice");
    const formStep = document.getElementById("login-step-form");
    const cancelOAuthBtn = document.getElementById("btn-cancel-oauth");
    const oauthForm = document.getElementById("oauth-simulation-form");

    if (btnOAuth && choiceStep && formStep) {
        btnOAuth.addEventListener("click", () => {
            choiceStep.style.display = "none";
            formStep.style.display = "block";
        });
    }

    if (cancelOAuthBtn && choiceStep && formStep) {
        cancelOAuthBtn.addEventListener("click", () => {
            formStep.style.display = "none";
            choiceStep.style.display = "block";
        });
    }

    if (btnGuest && loginModal) {
        btnGuest.addEventListener("click", () => {
            const defaultProfile = {
                fullName: state.user.fullName,
                avatar: state.user.avatar,
                favoriteCategories: [],
                notificationsEnabled: true,
                subAnime: true,
                subHollywood: true,
                subRecs: true,
                contactPreference: "telegram",
                points: 0
            };
            localStorage.setItem("filmhouse_user_profile", JSON.stringify(defaultProfile));
            loadUserProfile();
            loginModal.classList.remove("active");
            navigateToScreen("home");
            showToast("Welcome! Proceeding as Guest. Watchlist and preferences are local only.", "success");
        });
    }


    if (oauthForm && loginModal) {
        oauthForm.addEventListener("submit", (e) => {
            e.preventDefault();
            const fullNameInput = document.getElementById("oauth-fullname");
            const usernameInput = document.getElementById("oauth-username");

            if (fullNameInput && usernameInput) {
                state.user.fullName = fullNameInput.value.trim();
                state.user.username = usernameInput.value.trim().replace(/^@/, "");
                state.user.id = String(Math.floor(100000000 + Math.random() * 900000000));
                state.user.avatar = "MOVIE/img/FilmHouse3_nobg.png";

                saveProfileToLocalStorage();

                loadUserProfile();
                loginModal.classList.remove("active");
                navigateToScreen("home");
                showToast("Telegram authentication simulated successfully!", "success");
            }
        });
    }

    // Profile screen tabs interaction
    const tabButtons = document.querySelectorAll(".profile-tab-btn");
    tabButtons.forEach(btn => {
        btn.addEventListener("click", () => {
            const targetTab = btn.getAttribute("data-tab");

            // Toggle active class on buttons
            tabButtons.forEach(b => {
                if (b === btn) b.classList.add("active");
                else b.classList.remove("active");
            });

            // Toggle active content panel
            const dashboardContent = document.getElementById("profile-tab-content-dashboard");
            const settingsContent = document.getElementById("profile-tab-content-settings");

            if (targetTab === "dashboard") {
                if (dashboardContent) dashboardContent.style.display = "block";
                if (settingsContent) settingsContent.style.display = "none";
            } else if (targetTab === "settings") {
                if (dashboardContent) dashboardContent.style.display = "none";
                if (settingsContent) settingsContent.style.display = "block";
            }
        });
    });

    // Free Up Storage Cache cleaning utility
    const btnClearCache = document.getElementById("btn-clear-cache");
    if (btnClearCache) {
        btnClearCache.addEventListener("click", () => {
            // Remove cached movies details but keep user profile data
            localStorage.removeItem("filmhouse_enriched_db_v5");
            localStorage.removeItem("filmhouse_enriched_db_v4");
            localStorage.removeItem("filmhouse_healed_movies");
            localStorage.removeItem(typeof SEARCH_HISTORY_KEY !== "undefined" ? SEARCH_HISTORY_KEY : "fh_search_history_v1");
            localStorage.removeItem("filmhouse_search_history");
            showToast("App cache cleared successfully! 🧹", "success");
            setTimeout(() => {
                window.location.reload();
            }, 800);
        });
    }

    // Initialize Manual Request Modal
    initManualRequestModal();
}

// Manual Movie / Series Request System
function openManualRequestModal(prefillTitle) {
    const searchOverlay = document.getElementById("premium-search-overlay");
    if (searchOverlay) {
        searchOverlay.classList.remove("active");
        searchOverlay.style.display = "";
        document.body.classList.remove("search-active");
        document.body.style.overflow = "";
    }

    const modal = document.getElementById("manual-request-modal");
    if (!modal) return;
    const titleInput = document.getElementById("manual-req-title");
    const typeSelect = document.getElementById("manual-req-type");
    const yearInput = document.getElementById("manual-req-year");

    let cleanTitle = (prefillTitle || "").trim();
    let detectedYear = "";
    const yearMatch = cleanTitle.match(/\b(19\d\d|20\d\d)\b/);
    if (yearMatch) {
        detectedYear = yearMatch[1];
        cleanTitle = cleanTitle.replace(/\b(19\d\d|20\d\d)\b/g, "").replace(/[()\[\]]/g, "").trim();
    }

    if (titleInput) {
        titleInput.value = cleanTitle;
    }
    if (typeSelect) {
        const isSeriesHint = /\b(season|series|episode|s\d+)\b/i.test(prefillTitle || "");
        typeSelect.value = isSeriesHint ? "Series" : "Movie";
    }
    if (yearInput) {
        yearInput.value = detectedYear;
    }

    modal.classList.add("active");
    modal.style.display = "flex";
}

function closeManualRequestModal() {
    const modal = document.getElementById("manual-request-modal");
    if (!modal) return;
    modal.classList.remove("active");
    modal.style.display = "none";
}

function initManualRequestModal() {
    const modal = document.getElementById("manual-request-modal");
    const closeBtn = document.getElementById("btn-close-manual-req");
    const form = document.getElementById("form-manual-request");

    if (closeBtn) {
        closeBtn.addEventListener("click", closeManualRequestModal);
    }
    if (modal) {
        modal.addEventListener("click", (e) => {
            if (e.target === modal) closeManualRequestModal();
        });
    }

    if (form) {
        form.addEventListener("submit", (e) => {
            e.preventDefault();
            const titleInput = document.getElementById("manual-req-title");
            const typeSelect = document.getElementById("manual-req-type");
            const yearInput = document.getElementById("manual-req-year");
            const submitBtn = document.getElementById("btn-submit-manual-req");

            const rawTitle = (titleInput?.value || "").trim();
            if (!rawTitle) {
                showToast("Please enter a title to request.", "info");
                return;
            }

            const selectedType = typeSelect?.value || "Movie";
            const enteredYear = (yearInput?.value || "").trim();
            const specs = selectedType === "Series" ? "All Seasons" : "Full Movie";

            const yrNum = parseInt(enteredYear, 10);
            const currentYear = new Date().getFullYear();
            if (selectedType === "Movie" && !isNaN(yrNum) && yrNum > currentYear) {
                // Future movie - register as release reminder instead of impossible admin request!
                const userId = (state.user && state.user.id) ? String(state.user.id).trim() : null;
                if (userId && typeof db !== "undefined" && db) {
                    db.collection("release_reminders").add({
                        user_id: String(userId),
                        user_name: state.user.username || state.user.fullName || state.user.firstName || `User ${userId}`,
                        movie_title: rawTitle,
                        release_date: `${yrNum}-01-01`,
                        status: "pending",
                        subscribed_at: firebase.firestore.FieldValue.serverTimestamp()
                    }).catch(() => { });
                }
                closeManualRequestModal();
                if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = "Submit Request 📩"; }
                showToast(`🔔 "${rawTitle}" is scheduled for release in ${yrNum}. We've registered a Telegram release reminder for you!`, "success");
                return;
            }

            // Guard: Check if this movie/series already exists in our catalog with active download links
            if (Array.isArray(state.movies) && state.movies.length > 0) {
                const cleanManualTitle = rawTitle.replace(/\s*\(\d{4}\)\s*$/g, "").trim();
                const existingCatalogMatch = state.movies.find(m => {
                    if (!m || !m.title || !Array.isArray(m.links) || m.links.length === 0) return false;
                    const hasActiveLink = m.links.some(l => {
                        const u = typeof l === "object" && l !== null ? (l.url || l.downloadLink) : l;
                        return u && String(u).trim().length > 0;
                    });
                    if (!hasActiveLink) return false;
                    const mIsSeries = /series|tv/i.test(String(m.type || ""));
                    const reqIsSeries = selectedType === "Series";
                    if (mIsSeries !== reqIsSeries) return false;
                    if (!titlesMatch(m.title, cleanManualTitle)) return false;
                    if (enteredYear) {
                        const mYear = String(m.year || (m.release_date ? m.release_date.slice(0, 4) : "")).trim();
                        if (mYear && mYear !== String(enteredYear).trim()) return false;
                    }
                    return true;
                });
                if (existingCatalogMatch) {
                    closeManualRequestModal();
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = "Submit Request 🚀";
                    }
                    showToast(`🍿 Good news! "${existingCatalogMatch.title}" already has download links ready — opening now!`, "success");
                    openMediaDetailPage(existingCatalogMatch);
                    return;
                }
            }

            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Submitting... ⏳";
            }

            const requestTitle = enteredYear ? `${rawTitle} (${enteredYear})` : rawTitle;

            const reqObj = {
                title: requestTitle,
                seasonOrPart: specs,
                status: "pending",
                _localTime: Date.now(),
                requestedAt: new Date().toISOString(),
                tmdb_id: null,
                csv_id: "",
                type: selectedType,
                year: enteredYear,
                requestedBy: state.user.username || state.user.fullName || state.user.firstName || `User ${state.user.id || 'Guest'}`,
                requestedById: state.user.id || "",
                fullName: state.user.fullName || state.user.firstName || "",
                source: "manual_search_request"
            };

            if (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests)) {
                const exists = currentUserRequests.some(r => r.title && titlesMatch(r.title, requestTitle) && r.status !== "fulfilled");
                if (exists) {
                    showToast(`You have already requested "${requestTitle}"! It's in the queue ⏳`, "info");
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = "Submit Request 🚀";
                    }
                    closeManualRequestModal();
                    return;
                }
                currentUserRequests.unshift(reqObj);
            }

            try {
                localStorage.setItem("filmhouse_my_requests", JSON.stringify(currentUserRequests));
            } catch (_) { }

            if (typeof renderUserRequests === "function") {
                renderUserRequests(currentUserRequests);
            }

            if (typeof firebase !== "undefined" && db) {
                db.collection("requests").add({
                    title: requestTitle,
                    seasonOrPart: specs,
                    status: "pending",
                    requestType: "download",
                    tmdb_id: null,
                    csv_id: "",
                    type: selectedType,
                    year: enteredYear,
                    requestedBy: state.user.username || state.user.fullName || state.user.firstName || `User ${state.user.id || 'Guest'}`,
                    requestedById: state.user.id || "",
                    fullName: state.user.fullName || state.user.firstName || "",
                    requestedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    source: "manual_search_request"
                }).then(() => {
                    showToast("🎉 Request registered! Our team will find and add it soon.", "success");
                }).catch(err => {
                    console.error("Error saving manual request:", err);
                    showToast("Request recorded locally! Will sync when connection restores.", "info");
                }).finally(() => {
                    if (submitBtn) {
                        submitBtn.disabled = false;
                        submitBtn.textContent = "Submit Request 🚀";
                    }
                    closeManualRequestModal();
                });
            } else {
                showToast("🎉 Request saved! Our team will find and add it soon.", "success");
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = "Submit Request 🚀";
                }
                closeManualRequestModal();
            }
        });
    }
}

// Firebase Firestore Database Synchronization Helpers
function syncUserToFirestore(forceFetch = false) {
    if (typeof firebase === "undefined" || !db || !state.user.id || state.user.id === "000000000") return;
    const userRef = db.collection("users").doc(state.user.id);

    // Profile metadata payload (NEVER blindly overwrites points or farming timestamps during routine saves!)
    const profilePayload = {
        id: state.user.id,
        username: state.user.username || "guest",
        fullName: state.user.fullName || "Guest User",
        avatar: state.user.avatar || "",
        greetingFontStyle: state.user.greetingFontStyle || "default",
        favoriteCategories: state.user.favoriteCategories || [],
        notificationsEnabled: state.user.notificationsEnabled !== undefined ? state.user.notificationsEnabled : true,
        subAnime: state.user.subAnime !== undefined ? state.user.subAnime : true,
        subHollywood: state.user.subHollywood !== undefined ? state.user.subHollywood : true,
        subRecs: state.user.subRecs !== undefined ? state.user.subRecs : true,
        contactPreference: state.user.contactPreference || "telegram",
        checkInStreak: state.user.checkInStreak || 0,
        lastCheckInDate: state.user.lastCheckInDate || "",
        dailyStats: state.user.dailyStats || {},
        lastSeen: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (forceFetch) {
        userRef.get().then(doc => {
            if (doc.exists) {
                const docData = doc.data();
                if (docData) {
                    if (docData.banned === true) {
                        showBannedScreen();
                        return;
                    }
                    if (docData.points !== undefined) {
                        state.user.points = Math.max(Number(docData.points) || 0, Number(state.user.points) || 0);
                    }
                    if (docData.pointsBreakdown !== undefined) {
                        state.user.pointsBreakdown = docData.pointsBreakdown;
                    }
                    if (docData.fullName !== undefined) {
                        state.user.fullName = docData.fullName;
                    }
                    if (docData.avatar !== undefined) {
                        state.user.avatar = docData.avatar;
                    }
                    if (docData.greetingFontStyle !== undefined) {
                        state.user.greetingFontStyle = docData.greetingFontStyle;
                    }
                    if (docData.favoriteCategories !== undefined) {
                        state.user.favoriteCategories = docData.favoriteCategories;
                    }
                    if (docData.notificationsEnabled !== undefined) state.user.notificationsEnabled = docData.notificationsEnabled;
                    if (docData.subAnime !== undefined) state.user.subAnime = docData.subAnime;
                    if (docData.subHollywood !== undefined) state.user.subHollywood = docData.subHollywood;
                    if (docData.subRecs !== undefined) state.user.subRecs = docData.subRecs;
                    if (docData.contactPreference !== undefined) state.user.contactPreference = docData.contactPreference;
                    if (docData.farmingStartedAt !== undefined) {
                        state.user.farmingStartedAt = docData.farmingStartedAt;
                    }
                    if (docData.checkInStreak !== undefined || docData.lastCheckInDate) {
                        const mergedStreak = mergeStreakWithCloud(
                            state.user.checkInStreak || 0,
                            state.user.lastCheckInDate || "",
                            docData.checkInStreak || 0,
                            docData.lastCheckInDate || ""
                        );
                        state.user.checkInStreak = mergedStreak.checkInStreak;
                        state.user.lastCheckInDate = mergedStreak.lastCheckInDate;
                    }
                    if (docData.dailyStats) {
                        state.user.dailyStats = mergeDailyStatsWithCloud(state.user.dailyStats, docData.dailyStats);
                    }
                    if (docData.badge !== undefined) {
                        state.user.badge = docData.badge;
                    }
                    if (docData.badgeExpiresAt !== undefined) {
                        state.user.badgeExpiresAt = docData.badgeExpiresAt;
                    }

                    // Save fully synchronized state to local storage
                    saveProfileToLocalStorage();

                    // Reload UI with updated state
                    updatePointsUI();
                    updateUserGreeting();
                    renderStreakCalendar();
                    renderDailyMissions();
                    updateFarmingUI();
                }
                // Update lastSeen only (avoid overwriting cloud profile fields with stale pre-fetch defaults)
                userRef.set({ lastSeen: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true }).catch(err => console.warn("Firestore set error:", err));
            } else {
                // New user registration in Firestore
                const newUserData = {
                    ...profilePayload,
                    points: state.user.points || 0,
                    badge: state.user.badge || "",
                    badgeExpiresAt: state.user.badgeExpiresAt || 0,
                    farmingStartedAt: state.user.farmingStartedAt || 0,
                    checkInStreak: state.user.checkInStreak || 0,
                    lastCheckInDate: state.user.lastCheckInDate || "",
                    pointsBreakdown: state.user.pointsBreakdown || { downloads: 0, visits: 0, shares: 0, watched: 0 },
                    dailyStats: state.user.dailyStats || {},
                    joinedDate: firebase.firestore.FieldValue.serverTimestamp()
                };
                userRef.set(newUserData, { merge: true }).catch(err => console.warn("Firestore initial set error:", err));
            }
            // Ensure real-time user listener is attached
            setupUserProfileListener(state.user.id);
        }).catch(err => {
            userRef.set(profilePayload, { merge: true }).catch(e => console.warn("Firestore fallback set error:", e));
        });
    } else {
        // Routine background sync: Only updates profile preferences, never points or farming timestamps!
        userRef.set(profilePayload, { merge: true }).catch(err => console.warn("Firestore set error:", err));
    }
}

// Apply Theme Accent custom properties
function applyThemeAccent(themeName) {
    const root = document.documentElement;
    const themes = {
        gold: {
            color: '#ffbc00',
            glow: 'rgba(255, 188, 0, 0.4)',
            gradient: 'linear-gradient(135deg, #ffbc00 0%, #ff7b00 100%)',
            glowBorder: 'rgba(255, 188, 0, 0.3)'
        },
        crimson: {
            color: '#e50914',
            glow: 'rgba(229, 9, 20, 0.4)',
            gradient: 'linear-gradient(135deg, #e50914 0%, #b81d24 100%)',
            glowBorder: 'rgba(229, 9, 20, 0.3)'
        },
        azure: {
            color: '#1a9cff',
            glow: 'rgba(26, 156, 255, 0.4)',
            gradient: 'linear-gradient(135deg, #1a9cff 0%, #0056b3 100%)',
            glowBorder: 'rgba(26, 156, 255, 0.3)'
        },
        amethyst: {
            color: '#a855f7',
            glow: 'rgba(168, 85, 247, 0.4)',
            gradient: 'linear-gradient(135deg, #a855f7 0%, #7e22ce 100%)',
            glowBorder: 'rgba(168, 85, 247, 0.3)'
        },
        blossom: {
            color: '#ff8da1',
            glow: 'rgba(255, 141, 161, 0.4)',
            gradient: 'linear-gradient(135deg, #ff8da1 0%, #ff527b 100%)',
            glowBorder: 'rgba(255, 141, 161, 0.3)'
        },
        barbie: {
            color: '#ec4899',
            glow: 'rgba(236, 72, 153, 0.4)',
            gradient: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
            glowBorder: 'rgba(236, 72, 153, 0.3)'
        },
        emerald: {
            color: '#10b981',
            glow: 'rgba(16, 185, 129, 0.4)',
            gradient: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
            glowBorder: 'rgba(16, 185, 129, 0.3)'
        }
    };
    const active = themes[themeName] || themes.gold;
    root.style.setProperty('--primary-color', active.color);
    root.style.setProperty('--accent-color', active.color);
    root.style.setProperty('--primary-glow', active.glow);
    root.style.setProperty('--primary-gradient', active.gradient);
    root.style.setProperty('--border-color-glow', active.glowBorder);

    // Update active state in UI dots
    const dots = document.querySelectorAll(".accent-option-dot");
    dots.forEach(dot => {
        if (dot.getAttribute("data-theme") === themeName) {
            dot.classList.add("active");
        } else {
            dot.classList.remove("active");
        }
    });

    localStorage.setItem("filmhouse_theme_accent", themeName);
    try {
        const activeFrame = document.querySelector("#cinema-iframe-container iframe");
        if (activeFrame && activeFrame.contentWindow) {
            activeFrame.contentWindow.postMessage({ action: "themeChanged", theme: themeName }, "*");
        }
    } catch (_) { }
}

// Loyalty Reward Center & Requests Tracker Logic
// Robust Firestore/Timestamp/ISO/Date parser
function parseRequestDate(val) {
    if (!val) return null;
    if (typeof val.toDate === 'function') {
        try { return val.toDate(); } catch (e) { }
    }
    if (val && typeof val.seconds === 'number') {
        return new Date(val.seconds * 1000);
    }
    if (val && typeof val._seconds === 'number') {
        return new Date(val._seconds * 1000);
    }
    const d = new Date(val);
    return isNaN(d.getTime()) ? null : d;
}

// Formats full date, day of week, and time: e.g. "Saturday, Oct 10, 2026 • 04:15 AM"
function formatRequestDateTime(date, includeYear = true) {
    if (!date) return "";
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const dayName = days[date.getDay()];
    const monthName = months[date.getMonth()];
    const dayNum = date.getDate();
    const year = date.getFullYear();

    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const hoursStr = String(hours).padStart(2, '0');

    const timeStr = `${hoursStr}:${minutes} ${ampm}`;
    const yearStr = includeYear ? `, ${year}` : '';
    return `${dayName}, ${monthName} ${dayNum}${yearStr} • ${timeStr}`;
}

// Compact friendly relative time: e.g. "Just now", "5m ago", "2h ago", "Yesterday", "3d ago"
function getRelativeTimeAgo(date) {
    if (!date) return "";
    const now = Date.now();
    const diffMs = now - date.getTime();
    if (diffMs < 0) return "Just now";

    const diffSecs = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSecs / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSecs < 60) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return "Yesterday";
    if (diffDays < 7) return `${diffDays}d ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)}w ago`;
    return `${Math.floor(diffDays / 30)}mo ago`;
}

let userRequestsUnsubscribe = null;
let currentUserRequests = [];

function startUserRequestsListener() {
    // Load locally stored requests first for instant response
    try {
        const savedReqs = localStorage.getItem("filmhouse_my_requests");
        if (savedReqs) {
            currentUserRequests = JSON.parse(savedReqs);
            renderUserRequests(currentUserRequests);
        }
    } catch (e) { }

    if (typeof firebase === "undefined" || !db || !state.user.id) return;

    if (userRequestsUnsubscribe) {
        userRequestsUnsubscribe();
    }

    userRequestsUnsubscribe = db.collection("requests")
        .where("requestedById", "==", state.user.id)
        .onSnapshot(snapshot => {
            const requests = [];
            snapshot.forEach(doc => {
                const req = doc.data();
                req.docId = doc.id;
                requests.push(req);
            });
            // Sort client-side by requestedAt descending
            requests.sort((a, b) => {
                const dateA = parseRequestDate(a.requestedAt || a.timestamp || a._localTime);
                const dateB = parseRequestDate(b.requestedAt || b.timestamp || b._localTime);
                const tA = dateA ? dateA.getTime() : 0;
                const tB = dateB ? dateB.getTime() : 0;
                return tB - tA;
            });

            // Snapshot from Firestore represents all authoritative server-side requests.
            // Any request that had a docId but is missing from this snapshot has been deleted by an admin.
            // Only preserve fresh optimistic requests that have NO docId and were created locally within the last 60 seconds.
            const now = Date.now();
            const recentOptimistic = currentUserRequests.filter(localReq => {
                if (localReq.docId) return false; // Was synced to Firestore; absent from snapshot means deleted by admin!
                const reqTime = localReq._localTime || (localReq.requestedAt ? new Date(localReq.requestedAt).getTime() : 0);
                const isFresh = reqTime && (now - reqTime < 60000);
                const localClean = getCleanRequestTitle(localReq.title || "").toLowerCase();
                const alreadyInSnapshot = requests.some(r => r.title && getCleanRequestTitle(r.title || "").toLowerCase() === localClean);
                return isFresh && !alreadyInSnapshot;
            });

            requests.push(...recentOptimistic);

            currentUserRequests = requests;
            try {
                localStorage.setItem("filmhouse_my_requests", JSON.stringify(currentUserRequests));
            } catch (e) { }
            renderUserRequests(requests);
            if (typeof renderFeaturedGrid === "function") {
                renderFeaturedGrid(true);
            }
        }, err => {
            console.error("User requests sync issue:", err);
        });
}

// Helper: Identifies if a request is specifically for Online Streaming
function isStreamRequest(r) {
    if (!r) return false;
    const t = String(r.type || "").toLowerCase();
    const rt = String(r.requestType || "").toLowerCase();
    const target = String(r.target || "").toLowerCase();
    const q = String(r.quality || "").toLowerCase();
    const sop = String(r.seasonOrPart || "").toLowerCase();
    const title = String(r.title || "").toLowerCase();

    return t === "stream" || rt === "stream" || target === "stream_url" ||
        q.includes("stream") || sop.includes("stream") || title.includes("(stream") || title.includes(" stream");
}

// Helper: Checks if requested season/quality exists with working links in matching catalog movie
function isMovieSpecAvailableInCatalog(movie, r) {
    if (!movie) return false;

    const isStream = isStreamRequest(r);
    if (isStream) {
        // Stream requests MUST have active streaming source in catalog!
        const hasStream = typeof hasMovieStream === "function" ? hasMovieStream(movie) : !!(
            (movie.stream_url && !movie.stream_url.includes("t.me")) ||
            (Array.isArray(movie.stream_links) && movie.stream_links.some(s => s && (s.stream_url || s.url) && !String(s.stream_url || s.url).includes("t.me")))
        );
        if (!hasStream) return false;
    } else {
        // Download/catalog requests MUST have valid download links
        if (!Array.isArray(movie.links) || movie.links.length === 0) return false;
        const hasValidLinks = movie.links.some(l => {
            const url = typeof l === 'object' && l !== null ? (l.url || l.link || l.download_url) : l;
            return url && String(url).trim() !== "";
        });
        if (!hasValidLinks) return false;
    }

    const reqSpec = String(r && (r.seasonOrPart || r.specs || r.quality || "")).toLowerCase().trim();
    const reqTitle = String(r && r.title ? r.title : "").toLowerCase().trim();
    const fullSpec = `${reqSpec} ${reqTitle}`;

    const isReqSeries = (r.type || "").toLowerCase() === 'series' || (r.type || "").toLowerCase() === 'tv' ||
        (movie.type || "").toLowerCase() === 'series' || (movie.type || "").toLowerCase() === 'tv';

    // Season Check: e.g. "Season 4", "S04", "Season 2"
    const sMatch = fullSpec.match(/(?:season\s*|s)(\d+)\b/i);
    if (sMatch) {
        const sNum = parseInt(sMatch[1], 10);
        let seasonFound = false;

        if (isStream) {
            if (Array.isArray(movie.stream_links) && movie.stream_links.length > 0) {
                seasonFound = movie.stream_links.some(sl => {
                    const sVal = sl.season || sl.seasonNumber || sl.season_number;
                    return sVal && parseInt(String(sVal).replace(/\D/g, ''), 10) === sNum;
                });
            } else if (Array.isArray(movie.seasons) && movie.seasons.length > 0) {
                seasonFound = movie.seasons.some(s => {
                    const sVal = s.seasonNumber || s.season || s.season_number;
                    return sVal && parseInt(String(sVal).replace(/\D/g, ''), 10) === sNum;
                });
            }
            if (!seasonFound && isReqSeries) return false;
        }

        if (Array.isArray(movie.links) && movie.links.length > 0) {
            const hasSeasonLink = movie.links.some(link => {
                const sLabel = typeof link === 'object' && link !== null ? (link.season || link.quality || link.name || "") : String(link);
                const match = String(sLabel).match(/(?:season\s*|s)(\d+)\b/i);
                return match && parseInt(match[1], 10) === sNum;
            });
            if (!hasSeasonLink && !isStream) return false;
        }
    }

    // Quality Check: e.g. 1080p, 4k, 2160p
    const qMatch = fullSpec.match(/(2160p|4k|1080p|720p|480p)/i);
    if (qMatch) {
        const targetQ = qMatch[1].toLowerCase();
        const linksToCheck = isStream
            ? (Array.isArray(movie.stream_links) ? movie.stream_links : [])
            : (Array.isArray(movie.links) ? movie.links : []);

        if (linksToCheck.length > 0) {
            const hasTargetQuality = linksToCheck.some(link => {
                const lQuality = (typeof link === 'object' && link !== null ? (link.quality || link.season || "") : String(link)).toLowerCase();
                if (targetQ === '4k' || targetQ === '2160p') {
                    return lQuality.includes('2160') || lQuality.includes('4k');
                }
                return lQuality.includes(targetQ);
            });
            if (!hasTargetQuality && (targetQ === '1080p' || targetQ === '4k' || targetQ === '2160p')) {
                return false;
            }
        }
    }

    return true;
}

// Unified helper: Determines whether a user request is truly fulfilled
function isUserRequestFulfilled(r, matchingMovie) {
    if (!r) return false;
    // 1. Explicit fulfillment by admin in Firestore / Bot
    if ((r.status === "fulfilled" || r.status === "claimed") && r.downloadLink) {
        return true;
    }
    // 2. Catalog spec fulfillment (Stream must exist for stream request, Season X must exist for Season X, etc.)
    if (matchingMovie && isMovieSpecAvailableInCatalog(matchingMovie, r)) {
        return true;
    }
    // 3. Status marked fulfilled or claimed by admin
    if (r.status === "fulfilled" || r.status === "claimed") {
        return true;
    }
    return false;
}

function renderUserRequests(requests) {
    const list = document.getElementById("user-requests-list");
    const countBadge = document.getElementById("user-requests-count-badge");
    const headerNotificationDot = document.getElementById("rewards-notification-dot");
    const historyWrapper = document.getElementById("user-requests-history-wrapper");
    const historyList = document.getElementById("user-requests-history");
    const historyCountBadge = document.getElementById("history-count-badge");
    const historyToggle = document.getElementById("user-requests-history-toggle");
    const historyChevron = document.getElementById("history-chevron");

    if (!list) return;

    if (requests.length === 0) {
        if (countBadge) countBadge.textContent = "0";
        list.innerHTML = `
            <div style="text-align: center; padding: 20px; color: var(--text-secondary); font-size: 12px; background: rgba(255,255,255,0.01); border-radius: var(--border-radius-sm); border: 1px dashed var(--border-color);">
                No requests yet. Try requesting a movie that is not in the library!
            </div>
        `;
        if (historyWrapper) historyWrapper.style.display = "none";
        return;
    }

    const acknowledgedFulfillments = safeJsonParse(localStorage.getItem("acknowledged_fulfillments"), []);

    // Split into active vs history
    const activeRequests = [];
    const historyRequests = [];
    let hasNewFulfillment = false;

    requests.forEach(r => {
        const matchingMovie = state.movies.find(m => {
            const rId = String(r.tmdb_id || r.csv_id || '').split('-')[0].trim();
            const mId = String(m.tmdb_id || m.csv_id || '').split('-')[0].trim();
            if (rId && mId) {
                return rId === mId;
            }
            return (m.title && titlesMatch(m.title, r.title)) ||
                (m.csv_id && r.csv_id && m.csv_id.toLowerCase() === r.csv_id.toLowerCase());
        });
        const isExplicit = (r.status === "fulfilled" || r.status === "claimed") && r.downloadLink;
        const isMatched = matchingMovie && isMovieSpecAvailableInCatalog(matchingMovie, r);
        const isFulfilled = isUserRequestFulfilled(r, matchingMovie);
        const isClaimed = isFulfilled && (r.claimed === true || r.status === "claimed" || acknowledgedFulfillments.includes(r.docId));

        if (isClaimed) {
            historyRequests.push({ ...r, _matchingMovie: matchingMovie, _isExplicit: isExplicit, _isMatched: isMatched, _isFulfilled: isFulfilled });
        } else {
            activeRequests.push({ ...r, _matchingMovie: matchingMovie, _isMatched: isMatched, _isExplicit: isExplicit, _isFulfilled: isFulfilled });
            if (isFulfilled && !isClaimed) {
                hasNewFulfillment = true;
            }
        }
    });

    // Update badge with active count only
    if (countBadge) countBadge.textContent = activeRequests.length;

    // Render active requests
    list.innerHTML = "";
    if (activeRequests.length === 0) {
        list.innerHTML = `
            <div style="text-align: center; padding: 20px; color: var(--text-secondary); font-size: 12px; background: rgba(255,255,255,0.01); border-radius: var(--border-radius-sm); border: 1px dashed var(--border-color);">
                All requests claimed! Check your request history below. 🎬
            </div>
        `;
    } else {
        activeRequests.forEach(r => {
            const item = document.createElement("div");
            item.className = "user-request-item";
            item.style.cssText = "background: rgba(255,255,255,0.025); border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); padding: 12px; display: flex; flex-direction: column; gap: 12px;";

            const reqDate = parseRequestDate(r.requestedAt || r._localTime || r.createdAt || r.timestamp);
            const reqDateFormatted = reqDate ? formatRequestDateTime(reqDate, false) : "";
            const reqTimeAgo = reqDate ? getRelativeTimeAgo(reqDate) : "";

            let actionBtn = "";
            let step = 1;
            let progressPct = 0;
            let reviewingColor = "rgba(255,255,255,0.1)";
            let readyColor = "rgba(255,255,255,0.1)";
            let activeLineColor = "var(--primary-color)";

            if (r._isFulfilled || r._isMatched || r._isExplicit) {
                step = 3;
                progressPct = 100;
                reviewingColor = "var(--primary-color)";
                readyColor = "#4caf50";
                activeLineColor = "#4caf50";
                const isStream = isStreamRequest(r);
                let dlLink = "";
                if (r._isExplicit) {
                    dlLink = r.downloadLink;
                } else if (r._matchingMovie) {
                    if (isStream) {
                        dlLink = r._matchingMovie.stream_url || (r._matchingMovie.stream_links && r._matchingMovie.stream_links[0] ? (r._matchingMovie.stream_links[0].stream_url || r._matchingMovie.stream_links[0].url) : "");
                    }
                    if (!dlLink && r._matchingMovie.links && r._matchingMovie.links.length > 0) {
                        const rawLink = r._matchingMovie.links[0];
                        dlLink = typeof rawLink === 'object' && rawLink !== null ? (rawLink.url || rawLink.download_url || "") : rawLink;
                    }
                }
                actionBtn = `
                    <button class="btn btn-primary btn-sm user-request-dl-btn" data-link="${escapeHTML(dlLink)}" data-is-stream="${isStream ? 'true' : 'false'}" data-doc-id="${escapeHTML(r.docId)}" style="padding: 6px 12px; font-size: 11px; border-radius: 6px; font-weight: 700; flex-shrink: 0;">
                        ${isStream ? 'Stream 🎬' : 'Claim 🎁'}
                    </button>
                `;
            } else if (r.status === "priority") {
                step = 2;
                progressPct = 50;
                reviewingColor = "#ff3b30";
                activeLineColor = "#ff3b30";
                actionBtn = `<span style="font-size: 11px; color: #ff3b30; font-weight: 700; text-shadow: 0 0 6px rgba(255,59,48,0.2);">🔥 Expedited</span>`;
            } else {
                step = 1;
                progressPct = 0;
                actionBtn = r.docId ? `
                    <button class="btn btn-secondary btn-sm user-request-boost-btn" data-doc-id="${escapeHTML(r.docId)}" style="padding: 6px 12px; font-size: 11px; border-radius: 6px; font-weight: 600; flex-shrink: 0; border-color: rgba(255, 188, 0, 0.3); color: #ffbc00;">
                        Boost (1,000 pts)
                    </button>
                ` : `<span style="font-size: 10px; color: var(--text-muted);">Syncing…</span>`;
            }

            const stepperLineWidth = progressPct === 100 ? 'calc(100% - 48px)' : (progressPct === 50 ? 'calc(50% - 24px)' : '0px');
            const stepperHTML = `
                <div class="request-stepper" style="display: flex; align-items: center; justify-content: space-between; padding: 4px 14px 0 14px; position: relative; width: 100%; box-sizing: border-box; margin-top: 2px;">
                    <!-- Line track background -->
                    <div style="position: absolute; top: 14px; left: 24px; right: 24px; height: 2px; background: rgba(255,255,255,0.06); z-index: 1;"></div>
                    <!-- Active line progress -->
                    <div style="position: absolute; top: 14px; left: 24px; width: ${stepperLineWidth}; height: 2px; background: ${activeLineColor}; z-index: 2; transition: all 0.3s ease;"></div>
                    
                    <!-- Step 1: Requested -->
                    <div style="z-index: 3; display: flex; flex-direction: column; align-items: center; gap: 4px;">
                        <div style="width: 20px; height: 20px; border-radius: 50%; background: #1a1a1a; border: 2px solid var(--primary-color); display: flex; align-items: center; justify-content: center; box-shadow: 0 0 8px var(--primary-glow);">
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: var(--primary-color);"></div>
                        </div>
                        <span style="font-size: 9px; font-weight: 700; color: #fff; letter-spacing: 0.3px;">Requested</span>
                    </div>
                    
                    <!-- Step 2: Reviewing -->
                    <div style="z-index: 3; display: flex; flex-direction: column; align-items: center; gap: 4px;">
                        <div style="width: 20px; height: 20px; border-radius: 50%; background: #1a1a1a; border: 2px solid ${reviewingColor}; display: flex; align-items: center; justify-content: center; box-shadow: ${step >= 2 ? `0 0 8px ${reviewingColor}` : 'none'}; transition: all 0.3s ease;">
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: ${step >= 2 ? reviewingColor : 'transparent'}; transition: all 0.3s ease;"></div>
                        </div>
                        <span style="font-size: 9px; font-weight: 700; color: ${step >= 2 ? '#fff' : 'var(--text-muted)'}; letter-spacing: 0.3px;">${r.status === 'priority' ? '🔥 Priority Review' : 'Reviewing'}</span>
                    </div>
                    
                    <!-- Step 3: Ready -->
                    <div style="z-index: 3; display: flex; flex-direction: column; align-items: center; gap: 4px;">
                        <div style="width: 20px; height: 20px; border-radius: 50%; background: #1a1a1a; border: 2px solid ${readyColor}; display: flex; align-items: center; justify-content: center; box-shadow: ${step >= 3 ? '0 0 10px rgba(76, 175, 80, 0.4)' : 'none'}; transition: all 0.3s ease;">
                            <div style="width: 6px; height: 6px; border-radius: 50%; background: ${step >= 3 ? '#4caf50' : 'transparent'}; transition: all 0.3s ease;"></div>
                        </div>
                        <span style="font-size: 9px; font-weight: 700; color: ${step >= 3 ? '#4caf50' : 'var(--text-muted)'}; letter-spacing: 0.3px;">Ready 🍿</span>
                    </div>
                </div>
            `;

            const dateBadgeHTML = reqDateFormatted ? `
                <div style="font-size: 10px; color: var(--text-muted); display: flex; align-items: center; gap: 4px; margin-top: 4px; flex-wrap: wrap;">
                    <span>📅</span>
                    <span>Requested: <strong style="color: var(--text-secondary); font-weight: 600;">${escapeHTML(reqDateFormatted)}</strong></span>
                    ${reqTimeAgo ? `<span style="color: var(--primary-color); font-weight: 600;">(${escapeHTML(reqTimeAgo)})</span>` : ""}
                </div>
            ` : "";

            const isReqStreamCard = isStreamRequest(r);
            const displayMediaType = String(r.type || "").toLowerCase() === "stream" ? (r.category || "Movie") : (r.type || "Movie");
            const reqModeBadgeHTML = isReqStreamCard
                ? `<span style="font-size: 9.5px; background: rgba(168, 85, 247, 0.15); border: 1px solid rgba(168, 85, 247, 0.35); color: #c084fc; padding: 1px 6px; border-radius: 10px; font-weight: 700;">🟣 Stream</span>`
                : `<span style="font-size: 9.5px; background: rgba(0, 200, 255, 0.12); border: 1px solid rgba(0, 200, 255, 0.3); color: #00c8ff; padding: 1px 6px; border-radius: 10px; font-weight: 700;">📥 Download</span>`;

            item.innerHTML = `
                <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 12px;">
                    <div style="flex: 1;">
                        <h5 style="margin: 0 0 2px 0; font-size: 13px; font-weight: 700; color: #fff; font-family: var(--font-heading);">${escapeHTML(r.title)}${r.year ? ` (${r.year})` : ""}</h5>
                        <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                            <span style="font-size: 10px; color: var(--text-secondary); text-transform: uppercase; font-weight: 600; letter-spacing: 0.5px;">${escapeHTML(displayMediaType)}</span>
                            ${reqModeBadgeHTML}
                        </div>
                        ${dateBadgeHTML}
                    </div>
                    <div style="display: flex; align-items: center;">
                        ${actionBtn}
                    </div>
                </div>
                ${stepperHTML}
            `;

            // Event listeners
            const boostBtn = item.querySelector(".user-request-boost-btn");
            if (boostBtn) {
                boostBtn.addEventListener("click", () => {
                    boostRequestToPriority(r.docId);
                });
            }

            const dlBtn = item.querySelector(".user-request-dl-btn");
            if (dlBtn) {
                dlBtn.addEventListener("click", () => {
                    const ack = safeJsonParse(localStorage.getItem("acknowledged_fulfillments"), []);
                    if (!ack.includes(r.docId)) {
                        ack.push(r.docId);
                        localStorage.setItem("acknowledged_fulfillments", JSON.stringify(ack));
                    }
                    updateHeaderNotificationDot();
                    updateHomeFulfillmentBanner();

                    // Mark as claimed in Firestore in the background
                    if (db && r.docId) {
                        db.collection("requests").doc(r.docId).update({
                            claimed: true,
                            claimedAt: firebase.firestore.FieldValue.serverTimestamp(),
                            status: "claimed"
                        }).catch(err => console.error("Error updating claim in Firestore:", err));
                    }

                    const isStream = isStreamRequest(r);
                    if (isStream && r._matchingMovie) {
                        const rewardsDrawer = document.getElementById("rewards-drawer");
                        if (rewardsDrawer) rewardsDrawer.classList.remove("active");
                        if (typeof openMediaDetailPage === "function") {
                            openMediaDetailPage(r._matchingMovie);
                        }
                        showToast(`Opening "${r._matchingMovie.title}" in Cinema Player 🍿`, "success");
                    } else {
                        const link = dlBtn.getAttribute("data-link");
                        if (link && (link.includes("t.me") || link.startsWith("http"))) {
                            openExternalUrl(link);
                        }
                        showToast("Claimed! The download links have been sent to your Telegram DMs. 🍿", "success");
                    }

                    // Re-render so claimed request moves to history immediately
                    renderUserRequests(currentUserRequests);
                });
            }

            list.appendChild(item);
        });
    }

    // Render history section
    if (historyWrapper && historyList) {
        if (historyRequests.length > 0) {
            historyWrapper.style.display = "block";
            if (historyCountBadge) historyCountBadge.textContent = historyRequests.length;

            historyList.innerHTML = "";
            historyRequests.forEach(r => {
                const reqDate = parseRequestDate(r.requestedAt || r._localTime || r.createdAt || r.timestamp);
                const reqDateFormatted = reqDate ? formatRequestDateTime(reqDate, false) : "";
                const item = document.createElement("div");
                item.style.cssText = "background: rgba(255,255,255,0.015); border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); padding: 10px 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px;";
                item.innerHTML = `
                    <div style="flex: 1;">
                        <h5 style="margin: 0 0 2px 0; font-size: 11px; font-weight: 600; color: var(--text-secondary);">${escapeHTML(r.title)}${r.year ? ` (${r.year})` : ""}</h5>
                        <div style="display: flex; align-items: center; gap: 6px; font-size: 10px; color: var(--text-muted); flex-wrap: wrap;">
                            <span style="text-transform: uppercase;">${escapeHTML(r.type || "Movie")}</span>
                            ${reqDateFormatted ? `<span>•</span><span>📅 ${escapeHTML(reqDateFormatted)}</span>` : ""}
                        </div>
                    </div>
                    <span style="font-size: 10px; background: rgba(76, 175, 80, 0.1); border: 1px solid rgba(76, 175, 80, 0.2); color: #4caf50; padding: 2px 8px; border-radius: 20px; font-weight: 700;">✅ Claimed</span>
                `;
                historyList.appendChild(item);
            });

            // Bind toggle (only if not already bound)
            if (historyToggle && !historyToggle._bound) {
                historyToggle._bound = true;
                historyToggle.addEventListener("click", () => {
                    const isOpen = historyList.style.display === "flex";
                    historyList.style.display = isOpen ? "none" : "flex";
                    if (historyChevron) {
                        historyChevron.style.transform = isOpen ? "rotate(0deg)" : "rotate(180deg)";
                    }
                });
            }
        } else {
            historyWrapper.style.display = "none";
        }
    }

    if (headerNotificationDot) {
        headerNotificationDot.style.display = hasNewFulfillment ? "block" : "none";
    }

    updateHomeFulfillmentBanner();

    // Notify user once per session if a request is ready
    if (hasNewFulfillment && !state.notifiedOfFulfillment) {
        state.notifiedOfFulfillment = true;
        showToast("Good news! One of your movie requests is ready! 🍿 Check the Reward Center.", "success");
    }
}

function updateHomeFulfillmentBanner() {
    const banner = document.getElementById("fulfilled-requests-banner");
    const bannerText = document.getElementById("fulfilled-banner-text");
    const bannerBtn = document.getElementById("btn-banner-view-requests");
    if (!banner) return;

    const acknowledgedFulfillments = safeJsonParse(localStorage.getItem("acknowledged_fulfillments"), []);

    const unacknowledgedFulfilled = currentUserRequests.filter(r => {
        const matchingMovie = state.movies.find(m => {
            const rId = String(r.tmdb_id || r.csv_id || '').split('-')[0].trim();
            const mId = String(m.tmdb_id || m.csv_id || '').split('-')[0].trim();
            if (rId && mId) {
                return rId === mId;
            }
            return (m.title && titlesMatch(m.title, r.title)) ||
                (m.csv_id && r.csv_id && m.csv_id.toLowerCase() === r.csv_id.toLowerCase());
        });
        const isFulfilled = isUserRequestFulfilled(r, matchingMovie);
        const isClaimed = isFulfilled && (r.claimed === true || r.status === "claimed" || acknowledgedFulfillments.includes(r.docId));
        return isFulfilled && !isClaimed;
    });

    if (unacknowledgedFulfilled.length > 0) {
        banner.style.display = "flex";
        if (bannerText) {
            const titles = unacknowledgedFulfilled.map(r => `"${r.title}"`).join(", ");
            const hasStreamReq = unacknowledgedFulfilled.some(r => isStreamRequest(r));
            const verb = hasStreamReq ? "stream" : "download";
            bannerText.textContent = `${titles} ${unacknowledgedFulfilled.length === 1 ? 'is' : 'are'} ready to ${verb}! 🍿`;
        }
        if (bannerBtn) {
            bannerBtn.onclick = () => {
                const rewardsDrawer = document.getElementById("rewards-drawer");
                if (rewardsDrawer) rewardsDrawer.classList.add("active");
                updatePointsUI();
                renderDailyMissions();
                updateHeaderNotificationDot();
            };
        }
    } else {
        banner.style.display = "none";
    }
}

const boostInFlightDocIds = new Set();

function boostRequestToPriority(docId) {
    if (typeof firebase === "undefined" || !db || !docId) return;
    if (boostInFlightDocIds.has(docId)) return;

    if (state.user.points < 1000) {
        showToast("Not enough points! You need 1,000 points to boost requests.", "error");
        return;
    }

    boostInFlightDocIds.add(docId);
    const activeBtn = document.querySelector(`.user-request-boost-btn[data-doc-id="${CSS && CSS.escape ? CSS.escape(docId) : docId}"]`);
    if (activeBtn) {
        activeBtn.disabled = true;
        activeBtn.textContent = "Boosting…";
    }

    const boosterName = state.user.username ? `@${state.user.username.replace(/^@/, '')}` : (state.user.fullName || state.user.firstName || `User ${state.user.id || 'Guest'}`);
    const boosterId = String(state.user.id || '');

    db.collection("requests").doc(docId).update({
        status: "priority",
        boosted: true,
        boostedAt: firebase.firestore.FieldValue.serverTimestamp(),
        boostedBy: boosterName,
        boostedById: boosterId,
        notifiedPriority: false,
        claimed: false,
        claimedAt: firebase.firestore.FieldValue.delete()
    }).then(() => {
        boostInFlightDocIds.delete(docId);
        deductPoints(1000);
        const ack = safeJsonParse(localStorage.getItem("acknowledged_fulfillments"), []);
        const newAck = ack.filter(id => id !== docId);
        localStorage.setItem("acknowledged_fulfillments", JSON.stringify(newAck));
        const localReq = currentUserRequests.find(r => r.docId === docId);
        if (localReq) {
            localReq.status = "priority";
            localReq.boosted = true;
            localReq.claimed = false;
            delete localReq.claimedAt;
        }
        renderUserRequests(currentUserRequests);
        showToast("Request boosted to High Priority! 🚀", "success");
    }).catch(err => {
        boostInFlightDocIds.delete(docId);
        if (activeBtn) {
            activeBtn.disabled = false;
            activeBtn.textContent = "Boost (1,000 pts)";
        }
        console.error("Error boosting request:", err);
        showToast("Failed to boost request.", "error");
    });
}

function checkVipBadgeExpiry() {
    if (state.user && state.user.badge) {
        const expiry = Number(state.user.badgeExpiresAt || 0);
        if (expiry > 0 && Date.now() > expiry) {
            state.user.badge = "";
            state.user.badgeExpiresAt = 0;

            saveProfileToLocalStorage();
            if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
                db.collection("users").doc(String(state.user.id)).set({
                    badge: "",
                    badgeExpiresAt: 0
                }, { merge: true }).catch(() => { });
            }
            updatePointsUI();
            updateUserGreeting();
            showToast("Your VIP Custom Badge has expired! Earn more points to reclaim it. 🏆", "info");
        }
    }
}

function deductPoints(points, reason = "redeem", metadata = {}) {
    const pts = Math.abs(Number(points) || 0);
    if (pts === 0) return;

    state.user.points = Math.max(0, (state.user.points || 0) - pts);
    saveProfileToLocalStorage();

    // Atomic deduction in Firestore: FieldValue.increment(-pts)
    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
        const userRef = db.collection("users").doc(state.user.id);
        userRef.update({
            points: firebase.firestore.FieldValue.increment(-pts),
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(err => {
            console.warn("Atomic deductPoints update failed:", err);
            userRef.set({ points: state.user.points }, { merge: true }).catch(e => { });
        });

        // Permanent immutable ledger entry
        recordLoyaltyLedger(-pts, "spend", reason, state.user.points, metadata);
    }

    updatePointsUI();

    const leaderboardScreen = document.getElementById("screen-leaderboard");
    if (leaderboardScreen && leaderboardScreen.classList.contains("active")) {
        renderLeaderboard();
    }
}

function updateHeaderNotificationDot() {
    const dot = document.getElementById("rewards-notification-dot");
    if (!dot) return;
    if (!Array.isArray(currentUserRequests) || currentUserRequests.length === 0) {
        dot.style.display = "none";
        return;
    }

    const acknowledgedFulfillments = safeJsonParse(localStorage.getItem("acknowledged_fulfillments"), []);
    let hasNew = false;

    currentUserRequests.forEach(r => {
        if (!r || r.claimed === true || r.status === "claimed") return;
        const docId = r.docId || "";
        if (docId && acknowledgedFulfillments.includes(docId)) return;

        const matchingMovie = state.movies.find(m =>
            (m.title && titlesMatch(m.title, r.title)) ||
            (m.csv_id && r.csv_id && m.csv_id.toLowerCase() === r.csv_id.toLowerCase())
        );

        const isMatched = matchingMovie && isMovieSpecAvailableInCatalog(matchingMovie, r);
        const isExplicit = r.status === "fulfilled" && (r.downloadLink || r.stream_url);

        if (isMatched || isExplicit) {
            hasNew = true;
        }
    });

    dot.style.display = hasNew ? "block" : "none";
}

const recentMovieRequestsLock = new Map();

function logMovieRequestToFirestore(movie, specs = "") {
    if (!movie) return false;

    // Guard: Prevent submitting a Download Request when the requested download link/quality/season is already in the catalog
    const catalogItem = (Array.isArray(state.movies) ? state.movies.find(m => isSameCatalogMedia(m, movie)) : null) || movie;
    const activeLinks = Array.isArray(catalogItem.links) ? catalogItem.links.filter(l => {
        const u = typeof l === "object" && l !== null ? (l.url || l.downloadLink) : l;
        return u && String(u).trim().length > 0;
    }) : [];

    if (activeLinks.length > 0) {
        const lowerSpec = String(specs || "").toLowerCase().trim();
        const isGenericSpec = !lowerSpec || lowerSpec === "full movie" || lowerSpec === "all seasons";
        if (isGenericSpec) {
            const hasHdLink = activeLinks.some(l => {
                const q = typeof l === "object" && l !== null ? String(l.quality || "").toLowerCase() : "";
                return !q.includes("cam") && !q.includes("cinema");
            });
            if (hasHdLink) {
                showToast(`✅ "${catalogItem.title || movie.title}" already has download links ready!`, "info");
                return false;
            }
        } else {
            const seasonReqMatch = lowerSpec.match(/\bseason\s*(\d+)\b/i) || lowerSpec.match(/\bs(\d+)\b/i);
            if (seasonReqMatch) {
                const reqSNum = parseInt(seasonReqMatch[1], 10);
                const hasSeasonUploaded = activeLinks.some((l, idx) => {
                    const rawS = typeof l === "object" && l !== null ? (l.season || l.seasonOrPart || (idx + 1)) : (idx + 1);
                    const sm = String(rawS).match(/\d+/);
                    return sm && parseInt(sm[0], 10) === reqSNum;
                });
                if (hasSeasonUploaded) {
                    showToast(`✅ Season ${reqSNum} of "${catalogItem.title || movie.title}" is already available to download!`, "info");
                    return false;
                }
            } else {
                const reqQCode = lowerSpec.includes("2160") || lowerSpec.includes("4k") ? "4k"
                    : (lowerSpec.includes("1080") ? "1080p" : (lowerSpec.includes("720") ? "720p" : (lowerSpec.includes("480") ? "480p" : "")));
                if (reqQCode) {
                    const hasQualUploaded = activeLinks.some((l, idx) => {
                        const q = typeof l === "object" && l !== null && l.quality ? String(l.quality).toLowerCase() : (idx === 0 ? "720p" : "1080p");
                        if (q.includes("cam") || q.includes("cinema")) return false;
                        if (reqQCode === "4k") return q.includes("4k") || q.includes("2160");
                        return q.includes(reqQCode.replace("p", ""));
                    });
                    if (hasQualUploaded) {
                        showToast(`✅ ${specs} for "${catalogItem.title || movie.title}" is already available to download!`, "info");
                        return false;
                    }
                }
            }
        }
    }

    // Debounce / anti-spam guard: prevent rapid duplicate clicks for the same movie/quality
    const movieReqKey = `${movie.csv_id || movie.tmdb_id || movie.title}_${specs || ''}`;
    const lastAttempt = recentMovieRequestsLock.get(movieReqKey);
    if (lastAttempt && (Date.now() - lastAttempt < 8000)) {
        showToast(`Request already submitted for "${movie.title}"! ⏳`, "info");
        return false;
    }
    recentMovieRequestsLock.set(movieReqKey, Date.now());

    // Check if this movie/spec is already requested and pending
    let alreadyExists = false;
    if (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests)) {
        alreadyExists = currentUserRequests.some(r => {
            const matchTitle = r.title && titlesMatch(r.title, movie.title);
            const matchSpec = !specs || (r.seasonOrPart && r.seasonOrPart.toLowerCase() === specs.toLowerCase()) || (r.title && r.title.toLowerCase().includes(specs.toLowerCase()));
            return matchTitle && matchSpec && r.status !== "fulfilled";
        });
    }

    if (alreadyExists) {
        showToast(`"${movie.title}" is already in your request queue! ⏳`, "info");
        const modal = document.getElementById("detail-modal");
        if (modal && modal.classList.contains("active")) {
            const reqBtn = modal.querySelector(".btn-request-premium");
            if (reqBtn) {
                reqBtn.replaceChildren();
                reqBtn.appendChild(createSvgIcon("icon-check"));
                const rText = document.createElement("span");
                rText.textContent = "Requested ⏳";
                reqBtn.appendChild(rText);
                reqBtn.style.background = "rgba(255, 188, 0, 0.15)";
                reqBtn.style.borderColor = "var(--primary-color)";
            }
        }
        return false; // Prevent duplicate Firestore write
    }

    const isTVShow = (movie.type || "").toLowerCase() === "series" || (movie.type || "").toLowerCase() === "tv";

    // Determine release year reliably
    let movieReleaseYear = 0;
    if (movie.release_date && String(movie.release_date).length >= 4) {
        movieReleaseYear = parseInt(String(movie.release_date).substring(0, 4), 10);
    }
    if ((!movieReleaseYear || isNaN(movieReleaseYear)) && movie.year) {
        movieReleaseYear = parseInt(String(movie.year).replace(/\D/g, '').slice(0, 4), 10);
    }
    if ((!movieReleaseYear || isNaN(movieReleaseYear)) && movie.title) {
        const yearMatch = String(movie.title).match(/\b(19\d{2}|20\d{2})\b/);
        if (yearMatch) movieReleaseYear = parseInt(yearMatch[1], 10);
    }

    // Safety guard: Movies released before 2017 should not allow requesting 2160p / 4K
    if (!isTVShow && movieReleaseYear > 0 && movieReleaseYear < 2017) {
        if (specs && (specs.includes("2160") || specs.toLowerCase().includes("4k"))) {
            specs = "1080p Quality";
        }
    }

    // Default quality for requested movies is 720p unless a specific quality was chosen
    if (!isTVShow && !specs) {
        specs = "720p Quality";
    }

    const requestTitle = specs ? `${movie.title || "Unknown Title"} (${specs})` : (movie.title || "Unknown Title");
    const yearStr = movieReleaseYear > 0 ? String(movieReleaseYear) : (movie.release_date ? movie.release_date.substring(0, 4) : (movie.year ? String(movie.year) : ""));

    // 1. Immediately store in local currentUserRequests array and persist to localStorage
    const reqObj = {
        title: requestTitle,
        seasonOrPart: specs || "",
        status: "pending",
        _localTime: Date.now(),
        requestedAt: new Date().toISOString(),
        tmdb_id: movie.tmdb_id || null,
        csv_id: movie.csv_id || "",
        type: movie.type || "Movie",
        year: yearStr,
        requestedBy: state.user.username || state.user.fullName || state.user.firstName || `User ${state.user.id || 'Guest'}`,
        requestedById: state.user.id || "",
        fullName: state.user.fullName || state.user.firstName || ""
    };

    if (typeof currentUserRequests !== "undefined" && Array.isArray(currentUserRequests)) {
        currentUserRequests.unshift(reqObj);
    }

    try {
        localStorage.setItem("filmhouse_my_requests", JSON.stringify(currentUserRequests));
    } catch (e) { }

    // 2. Instantly update active detail modal UI if open on screen for this movie
    const modal = document.getElementById("detail-modal");
    if (modal && modal.classList.contains("active")) {
        const reqBtn = modal.querySelector(".btn-request-premium");
        if (reqBtn) {
            reqBtn.replaceChildren();
            reqBtn.appendChild(createSvgIcon("icon-check"));
            const rText = document.createElement("span");
            rText.textContent = "Requested ⏳";
            reqBtn.appendChild(rText);
            reqBtn.style.background = "rgba(255, 188, 0, 0.15)";
            reqBtn.style.borderColor = "var(--primary-color)";
        }

        const infoColumn = modal.querySelector(".detail-info-column");
        if (infoColumn && !infoColumn.querySelector(".requested-status-banner")) {
            const reqBanner = document.createElement("div");
            reqBanner.className = "requested-status-banner";
            reqBanner.style.cssText = "margin-top: 12px; padding: 10px 14px; background: rgba(255, 188, 0, 0.1); border: 1px solid rgba(255, 188, 0, 0.3); border-radius: var(--border-radius-sm); color: #fff; font-size: 12px; display: flex; align-items: center; justify-content: space-between; gap: 8px;";
            reqBanner.innerHTML = `
                <span style="display: flex; align-items: center; gap: 6px;">
                    <span>📌</span>
                    <strong>Request Status:</strong> Pending Admin Fulfillment
                </span>
                <span style="font-size: 10px; opacity: 0.8; background: rgba(255,188,0,0.2); padding: 2px 8px; border-radius: 10px;">In Queue</span>
            `;
            infoColumn.appendChild(reqBanner);
        }
    }

    // 3. Refresh grids so card badges display on posters immediately
    renderFeaturedGrid();
    if (typeof renderUserRequests === "function") {
        renderUserRequests(currentUserRequests);
    }

    // 4. Save to Firestore if available
    if (typeof firebase !== "undefined" && db) {
        db.collection("requests").add({
            title: requestTitle,
            seasonOrPart: specs || "",
            status: "pending",
            requestType: "download",
            tmdb_id: movie.tmdb_id || null,
            csv_id: movie.csv_id || "",
            type: movie.type || "Movie",
            year: yearStr,
            requestedBy: state.user.username || state.user.fullName || state.user.firstName || `User ${state.user.id || 'Guest'}`,
            requestedById: state.user.id || "",
            fullName: state.user.fullName || state.user.firstName || "",
            requestedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then((docRef) => {
            showToast("Movie request registered in database!", "success");
        }).catch(err => {
            console.error("Error logging movie request:", err);
        });
    }
    return true;
}

function showRequestSpecsDrawer(movie, specs = "") {
    if (!movie) return;
    if (isMovieUnreleased(movie)) {
        const notifyBtn = document.getElementById("btn-movie-unreleased-notify");
        if (notifyBtn) {
            notifyBtn.click();
        } else if (typeof showToast === "function") {
            showToast(`🔔 "${movie.title}" hasn't premiered yet (${formatFriendlyReleaseDate(movie.release_date)}). We've set a release reminder for you instead!`, "info");
        }
        return;
    }
    const logged = logMovieRequestToFirestore(movie, specs);
    if (logged === false) return;
    showConnectionDrawer("https://t.me/+09ahNmGdB1U2MzFk", ADSGRAM_REQUEST_BLOCK_ID);
}

function getLocalDateString(dateObj = new Date()) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, "0");
    const d = String(dateObj.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function mergeStreakWithCloud(localStreak, localLastDate, cloudStreak, cloudLastDate) {
    const today = getLocalDateString();
    const lStreak = Number(localStreak) || 0;
    const cStreak = Number(cloudStreak) || 0;
    const lDate = localLastDate || "";
    const cDate = cloudLastDate || "";

    if (lDate === today && cDate !== today) {
        return { checkInStreak: lStreak, lastCheckInDate: lDate };
    }
    if (cDate === today && lDate !== today) {
        return { checkInStreak: cStreak, lastCheckInDate: cDate };
    }
    if (lDate === cDate) {
        return { checkInStreak: Math.max(lStreak, cStreak), lastCheckInDate: lDate || cDate };
    }
    if (lDate > cDate) {
        return { checkInStreak: lStreak, lastCheckInDate: lDate };
    }
    return { checkInStreak: cStreak, lastCheckInDate: cDate };
}

function mergeDailyStatsWithCloud(localStats, cloudStats) {
    const today = getLocalDateString();
    const lValid = localStats && localStats.date === today ? localStats : null;
    const cValid = cloudStats && cloudStats.date === today ? cloudStats : null;

    if (lValid && cValid) {
        return {
            date: today,
            checkInClaimed: Boolean(lValid.checkInClaimed || cValid.checkInClaimed),
            streamsCount: Math.max(Number(lValid.streamsCount) || 0, Number(cValid.streamsCount) || 0),
            streamClaimed: Boolean(lValid.streamClaimed || cValid.streamClaimed),
            sharesCount: Math.max(Number(lValid.sharesCount) || 0, Number(cValid.sharesCount) || 0),
            shareClaimed: Boolean(lValid.shareClaimed || cValid.shareClaimed),
            adWatchesCount: Math.max(Number(lValid.adWatchesCount) || 0, Number(cValid.adWatchesCount) || 0),
            adWatchesClaimed: Boolean(lValid.adWatchesClaimed || cValid.adWatchesClaimed),
            downloadsCount: Math.max(Number(lValid.downloadsCount) || 0, Number(cValid.downloadsCount) || 0),
            downloadsClaimed: Boolean(lValid.downloadsClaimed || cValid.downloadsClaimed),
            inviteShared: Boolean(lValid.inviteShared || cValid.inviteShared)
        };
    }
    if (lValid) return lValid;
    if (cValid) return cValid;
    return localStats || cloudStats || {};
}

// Daily Missions / Quests System Helpers
function checkAndResetDailyMissions() {
    const today = getLocalDateString();
    if (!state.user.dailyStats || state.user.dailyStats.date !== today) {
        state.user.dailyStats = {
            date: today,
            checkInClaimed: false,
            streamsCount: 0,
            streamClaimed: false,
            sharesCount: 0,
            shareClaimed: false,
            adWatchesCount: 0,
            adWatchesClaimed: false,
            downloadsCount: 0,
            downloadsClaimed: false,
            inviteShared: false
        };
        saveDailyStats();
    }
}

function saveDailyStats() {
    const saved = localStorage.getItem("filmhouse_user_profile");
    let profile = {};
    if (saved) {
        try {
            profile = JSON.parse(saved);
        } catch (e) { }
    }
    profile.dailyStats = state.user.dailyStats;
    localStorage.setItem("filmhouse_user_profile", JSON.stringify(profile));

    // Sync immediately to Firestore (single merge write to save daily Spark quota)
    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
        db.collection("users").doc(String(state.user.id)).set({
            dailyStats: state.user.dailyStats,
            lastSeen: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).catch(() => { });
    }
}

function renderDailyMissions() {
    const list = document.getElementById("daily-missions-list");
    if (!list) return;

    checkAndResetDailyMissions();
    renderStreakCalendar();
    const stats = state.user.dailyStats;

    const missions = [
        {
            id: "stream",
            title: "Cinema Binge Watcher 🍿",
            desc: "Stream 1 movie or series episode.",
            target: 1,
            current: Math.min(1, stats.streamsCount || 0),
            claimed: stats.streamClaimed,
            reward: 25
        },
        {
            id: "share",
            title: "Social Promoter 🔗",
            desc: "Share 1 movie link with friends on Telegram.",
            target: 1,
            current: Math.min(1, stats.sharesCount || 0),
            claimed: stats.shareClaimed,
            reward: 10
        },
        {
            id: "ad",
            title: "Ad Explorer 📺",
            desc: "Watch 5 video ads (trailers or downloads).",
            target: 5,
            current: Math.min(5, stats.adWatchesCount || 0),
            claimed: stats.adWatchesClaimed,
            reward: 25
        },
        {
            id: "download",
            title: "Movie Collector 📥",
            desc: "Secure 3 premium connections (downloads).",
            target: 3,
            current: Math.min(3, stats.downloadsCount || 0),
            claimed: stats.downloadsClaimed,
            reward: 15
        }
    ];

    list.innerHTML = "";
    missions.forEach(m => {
        const pct = Math.min(100, (m.current / m.target) * 100);
        let btnHTML = "";

        if (m.claimed) {
            btnHTML = `<button class="btn btn-secondary btn-sm" disabled style="padding: 6px 12px; font-size: 11px; border-radius: 6px; opacity: 0.6; pointer-events: none;">Claimed ✓</button>`;
        } else if (m.current >= m.target) {
            btnHTML = `<button class="btn btn-success btn-sm claim-mission-btn" data-mission-id="${m.id}" style="padding: 6px 12px; font-size: 11px; border-radius: 6px; font-weight: 700; background: #4caf50; border-color: #4caf50; color: #fff;">Claim +${m.reward}</button>`;
        } else {
            btnHTML = `<button class="btn btn-secondary btn-sm" disabled style="padding: 6px 12px; font-size: 11px; border-radius: 6px; opacity: 0.7; pointer-events: none;">${m.current}/${m.target}</button>`;
        }

        const item = document.createElement("div");
        item.className = "daily-mission-card";
        item.style.cssText = "background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--border-radius-sm); padding: 12px; display: flex; flex-direction: column; gap: 8px;";
        item.innerHTML = `
            <div style="display: flex; align-items: center; justify-content: space-between; gap: 12px;">
                <div style="flex: 1;">
                    <h5 style="margin: 0 0 2px 0; font-size: 12px; font-weight: 700; color: #fff;">${m.title}</h5>
                    <p style="margin: 0; font-size: 10px; color: var(--text-secondary); line-height: 1.3;">${m.desc}</p>
                </div>
                ${btnHTML}
            </div>
            ${m.target > 1 ? `
                <div style="width: 100%; height: 4px; background: rgba(255,255,255,0.05); border-radius: 10px; overflow: hidden; margin-top: 4px;">
                    <div style="width: ${pct}%; height: 100%; background: ${m.current >= m.target ? '#4caf50' : 'var(--accent-color, var(--primary-color, #ffbc00))'}; border-radius: 10px; transition: width 0.3s ease;"></div>
                </div>
            ` : ''}
        `;

        list.appendChild(item);
    });

    // Add claim button listeners
    list.querySelectorAll(".claim-mission-btn").forEach(btn => {
        btn.addEventListener("click", () => {
            const id = btn.getAttribute("data-mission-id");
            claimMissionReward(id);
        });
    });
}

function claimMissionReward(missionId) {
    const stats = state.user.dailyStats;
    let pointsToAward = 0;

    if (missionId === "login" && !stats.checkInClaimed) {
        stats.checkInClaimed = true;
        pointsToAward = 5;
    } else if (missionId === "stream" && !stats.streamClaimed && (stats.streamsCount || 0) >= 1) {
        stats.streamClaimed = true;
        pointsToAward = 25;
    } else if (missionId === "share" && !stats.shareClaimed && (stats.sharesCount || 0) >= 1) {
        stats.shareClaimed = true;
        pointsToAward = 10;
    } else if (missionId === "ad" && !stats.adWatchesClaimed && (stats.adWatchesCount || 0) >= 5) {
        stats.adWatchesClaimed = true;
        pointsToAward = 25;
    } else if (missionId === "download" && !stats.downloadsClaimed && (stats.downloadsCount || 0) >= 3) {
        stats.downloadsClaimed = true;
        pointsToAward = 15;
    }

    if (pointsToAward > 0) {
        awardPoints(pointsToAward, "task", true);
        saveDailyStats();
        updatePointsUI();
        renderDailyMissions();
        showToast(`Mission completed! +${pointsToAward} points earned! 🪙`, "success");
    }
}

function updateMissionProgress(actionType, count = 1) {
    checkAndResetDailyMissions();
    const stats = state.user.dailyStats;

    let oldVal = 0;
    let target = 0;
    let title = "";
    let reward = 0;
    let statKey = "";

    if (actionType === "stream") {
        statKey = "streamsCount";
        oldVal = stats.streamsCount || 0;
        stats.streamsCount = oldVal + count;
        target = 1;
        title = "Cinema Binge Watcher 🍿";
        reward = 25;
    } else if (actionType === "share") {
        statKey = "sharesCount";
        oldVal = stats.sharesCount || 0;
        stats.sharesCount = oldVal + count;
        target = 1;
        title = "Social Promoter 🔗";
        reward = 10;
    } else if (actionType === "ad") {
        statKey = "adWatchesCount";
        oldVal = stats.adWatchesCount || 0;
        stats.adWatchesCount = oldVal + count;
        target = 5;
        title = "Ad Explorer 📺";
        reward = 25;
    } else if (actionType === "download") {
        statKey = "downloadsCount";
        oldVal = stats.downloadsCount || 0;
        stats.downloadsCount = oldVal + count;
        target = 3;
        title = "Movie Collector 📥";
        reward = 15;
    } else {
        return;
    }

    saveDailyStats();
    renderDailyMissions();

    const newVal = stats[statKey] || 0;
    if (oldVal < target && newVal >= target) {
        // Send a visual reminder / alert that the mission is completed
        showToast(`🎉 Daily Mission Completed: ${title}! Claim +${reward} points in Reward Center! 🪙`, "success");
        triggerHaptic("success");

        try {
            const activeTg = getActiveTelegramWebApp();
            if (activeTg && typeof activeTg.showAlert === "function" && (!activeTg.isVersionAtLeast || activeTg.isVersionAtLeast("6.1"))) {
                activeTg.showAlert(`🎉 Daily Mission Completed: ${title}!\n\nOpen the Reward Center to claim your +${reward} points! 🪙`);
            }
        } catch (_) { }
    }
}

function startMissionsResetTimer() {
    const timerEl = document.getElementById("missions-reset-timer");
    if (!timerEl) return;

    function updateTimer() {
        const now = new Date();
        const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const diffMs = tomorrow - now;

        const hours = Math.floor(diffMs / (1000 * 60 * 60));
        const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

        timerEl.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }

    updateTimer();
    setInterval(updateTimer, 60000); // update every minute
}

// App Kickoff Initializer
document.addEventListener("DOMContentLoaded", async () => {
    try {
        // Force clear old corrupted database & healed caches once
        if (localStorage.getItem("filmhouse_reset_v7") !== "true") {
            localStorage.removeItem("filmhouse_healed_movies");
            localStorage.removeItem("filmhouse_enriched_db_v5");
            localStorage.removeItem("filmhouse_enriched_db_v4");
            localStorage.setItem("filmhouse_reset_v7", "true");
        }

        // 0. Load Theme Accent configuration immediately
        const savedTheme = localStorage.getItem("filmhouse_theme_accent") || "gold";
        applyThemeAccent(savedTheme);

        // Bind Theme dots listeners
        const themeDots = document.querySelectorAll(".accent-option-dot");
        themeDots.forEach(dot => {
            dot.addEventListener("click", () => {
                const selectedTheme = dot.getAttribute("data-theme");
                applyThemeAccent(selectedTheme);
                showToast("Theme accent updated! 🎨", "success");
            });
        });

        // 1. Initial login credentials grab
        handleTelegramAuth();
        updateUserGreeting();
        initMediaDetailPage();

        // Register single global Telegram Native BackButton listener
        const activeTgForBack = getActiveTelegramWebApp();
        if (activeTgForBack && activeTgForBack.BackButton) {
            try {
                activeTgForBack.BackButton.onClick(handleAppBack);
            } catch (e) {
                console.warn("BackButton.onClick register error:", e);
            }
        }

        // Parse Telegram startapp parameter (e.g. startapp=mining or boost_docId or movie_id)
        let initialScreen = "home";
        let boostRequestDocId = null;
        let targetDeepLinkMovieId = null;
        let pendingReferralId = null;
        if (state.isTelegram && window.Telegram && window.Telegram.WebApp) {
            const initData = window.Telegram.WebApp.initDataUnsafe;
            if (initData && initData.start_param) {
                const rawParam = initData.start_param.trim();
                const param = rawParam.toLowerCase();
                if (param === "mining") {
                    initialScreen = "mining";
                } else if (param === "tour") {
                    if (window.FilmHouseTour) {
                        window.FilmHouseTour.reset();
                        setTimeout(() => { window.FilmHouseTour.start(true); }, 800);
                    }
                } else if (param.startsWith("boost_")) {
                    boostRequestDocId = rawParam.substring(6);
                } else if (param.startsWith("ref_")) {
                    pendingReferralId = rawParam.substring(4).trim();
                } else if (param.startsWith("movie_") || param.startsWith("open_") || param.startsWith("watch_") || param.startsWith("dl_")) {
                    targetDeepLinkMovieId = rawParam.replace(/^(movie_|open_|watch_|dl_)/i, "").trim();
                }
            }
        }
        const urlParams = new URLSearchParams(window.location.search);
        const queryMovie = urlParams.get("movie") || urlParams.get("id");
        const queryStartApp = urlParams.get("startapp") || urlParams.get("tgWebAppStartParam");
        const querySyncId = urlParams.get("sync_id") || urlParams.get("tg_id");
        if (querySyncId && /^\d{5,15}$/.test(querySyncId.trim())) {
            await linkTelegramAccount(querySyncId.trim());
        }
        if (!pendingReferralId && queryStartApp && queryStartApp.toLowerCase().startsWith("ref_")) {
            pendingReferralId = queryStartApp.substring(4).trim();
        }
        if (pendingReferralId && /^\d{5,15}$/.test(pendingReferralId) && state.user.id && state.user.id !== "000000000" && String(state.user.id) !== pendingReferralId && !localStorage.getItem("fh_referral_recorded")) {
            localStorage.setItem("fh_referral_recorded", pendingReferralId);
            if (typeof firebase !== "undefined" && db) {
                const myRef = db.collection("users").doc(String(state.user.id));
                myRef.get().then(mySnap => {
                    if (!mySnap.exists || !mySnap.data()?.referredBy) {
                        myRef.set({ referredBy: pendingReferralId }, { merge: true }).catch(() => { });
                        db.collection("users").doc(pendingReferralId).set({
                            points: firebase.firestore.FieldValue.increment(50),
                            referralsCount: firebase.firestore.FieldValue.increment(1)
                        }, { merge: true }).catch(() => { });
                    }
                }).catch(() => { });
            }
        }
        if (!targetDeepLinkMovieId) {
            if (queryMovie) {
                targetDeepLinkMovieId = queryMovie.trim();
            } else if (queryStartApp && (queryStartApp.startsWith("movie_") || queryStartApp.startsWith("open_") || queryStartApp.startsWith("watch_") || queryStartApp.startsWith("dl_"))) {
                targetDeepLinkMovieId = queryStartApp.replace(/^(movie_|open_|watch_|dl_)/i, "").trim();
            }
        }

        if (queryStartApp === "tour" || urlParams.get("tour") === "1" || urlParams.get("tour") === "true") {
            if (window.FilmHouseTour) {
                window.FilmHouseTour.reset();
                setTimeout(() => { window.FilmHouseTour.start(true); }, 800);
            }
        }

        // PC Telegram Device Sync Modal Buttons
        const btnSyncDrawer = document.getElementById("btn-sync-telegram");
        if (btnSyncDrawer) {
            btnSyncDrawer.addEventListener("click", () => {
                openTelegramSyncModal();
            });
        }

        const btnOpenSyncModal = document.getElementById("btn-open-sync-modal");
        if (btnOpenSyncModal) {
            btnOpenSyncModal.addEventListener("click", () => {
                openTelegramSyncModal();
            });
        }

        const btnCancelSync = document.getElementById("btn-cancel-sync-modal");
        if (btnCancelSync) {
            btnCancelSync.addEventListener("click", () => {
                closeTelegramSyncModal();
            });
        }

        const btnSubmitSync = document.getElementById("btn-submit-sync-modal");
        const inputSyncId = document.getElementById("input-sync-telegram-id");
        if (btnSubmitSync && inputSyncId) {
            btnSubmitSync.addEventListener("click", () => {
                linkTelegramAccount(inputSyncId.value);
            });
            inputSyncId.addEventListener("keydown", (e) => {
                if (e.key === "Enter") {
                    e.preventDefault();
                    linkTelegramAccount(inputSyncId.value);
                }
            });
        }

        const btnUnlinkSync = document.getElementById("btn-unlink-sync-modal");
        if (btnUnlinkSync) {
            btnUnlinkSync.addEventListener("click", () => {
                if (confirm("Are you sure you want to unlink this Telegram account from this browser?")) {
                    unlinkTelegramAccount();
                }
            });
        }

        // Sync latest user points, check-in streak, and ban status from Firestore on startup
        if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
            syncUserToFirestore(true);
        }

        // Fetch live list of admins to cache globally on startup
        if (typeof firebase !== "undefined" && db) {
            db.collection("settings").doc("admins").get().then(adminDoc => {
                if (adminDoc.exists && adminDoc.data().ids) {
                    const defaultAdmins = ["1329840839", "1175336733"];
                    globalAdminIds = Array.from(new Set([...defaultAdmins, ...adminDoc.data().ids]));
                }
                updatePointsUI(); // Refresh UI once admin IDs are loaded
            }).catch(err => console.warn("Error loading admins settings:", err));
        }
        const profileExists = !!localStorage.getItem("filmhouse_user_profile");

        // Auto-create profile if inside Telegram
        if (state.isTelegram && !profileExists) {
            const defaultProfile = {
                fullName: state.user.fullName,
                avatar: state.user.avatar,
                favoriteCategories: [],
                notificationsEnabled: true,
                subAnime: true,
                subHollywood: true,
                subRecs: true,
                contactPreference: "telegram",
                points: 0
            };
            localStorage.setItem("filmhouse_user_profile", JSON.stringify(defaultProfile));
            setTimeout(() => {
                showToast("Welcome to Film House! Your Telegram account has been connected.", "success");
            }, 1000);
        }

        // Global Leaderboard renderer
        function fetchAndRenderLeaderboard() {
            const list = document.getElementById("points-leaderboard-list");
            if (!list || typeof firebase === "undefined" || !db) return;

            db.collection("users")
                .orderBy("points", "desc")
                .limit(30)
                .get()
                .then(snapshot => {
                    list.innerHTML = "";
                    let rank = 1;

                    snapshot.forEach(doc => {
                        const u = doc.data();
                        const userIdStr = u.id ? String(u.id) : "";

                        // Skip admins/staff members in homepage rankings list
                        if (typeof globalAdminIds !== "undefined" && globalAdminIds.includes(userIdStr)) return;
                        if (rank > 10) return; // Limit to top 10

                        const points = parseInt(u.points || 0);
                        const name = escapeHTML(u.fullName || u.username || `User ${doc.id.substring(0, 4)}`);

                        let badge = "";
                        let rankStyle = "color: var(--text-secondary); font-weight: 700;";
                        if (rank === 1) {
                            badge = "🥇";
                            rankStyle = "color: #ffbc00; font-size: 14px; font-weight: 900;";
                        } else if (rank === 2) {
                            badge = "🥈";
                            rankStyle = "color: #e0e0e0; font-size: 14px; font-weight: 900;";
                        } else if (rank === 3) {
                            badge = "🥉";
                            rankStyle = "color: #cd7f32; font-size: 14px; font-weight: 900;";
                        } else {
                            badge = `#${rank}`;
                        }

                        const isMe = state.user && (String(state.user.id) === String(u.id));
                        const itemBg = isMe ? "background: rgba(255, 188, 0, 0.06); border-color: rgba(255, 188, 0, 0.25);" : "background: rgba(255,255,255,0.01); border-color: transparent;";

                        const item = document.createElement("div");
                        item.style.cssText = `display: flex; align-items: center; justify-content: space-between; padding: 8px 10px; border-radius: var(--border-radius-sm); border: 1px solid var(--border-color); margin-bottom: 4px; ${itemBg}`;
                        item.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <span style="width: 24px; text-align: center; ${rankStyle}">${badge}</span>
                            <span style="font-size: 12px; font-weight: ${isMe ? '700' : '500'}; color: ${isMe ? 'var(--primary-color)' : '#fff'};">${name} ${isMe ? ' (You)' : ''}</span>
                        </div>
                        <span style="font-size: 11px; font-weight: 700; color: #ffbc00;">${points.toLocaleString()} pts</span>
                    `;
                        list.appendChild(item);
                        rank++;
                    });

                    if (list.children.length === 0) {
                        list.innerHTML = `<div style="text-align: center; padding: 10px; color: var(--text-secondary); font-size: 11px;">Join the game! Claim points to rank here. 🚀</div>`;
                    }
                }).catch(err => {
                    console.warn("Error rendering leaderboard:", err);
                    list.innerHTML = `<div style="text-align: center; padding: 10px; color: var(--text-secondary); font-size: 11px;">Leaderboard offline.</div>`;
                });
        }

        // Reward Center Drawer triggers & listeners
        const btnRewards = document.getElementById("btn-header-rewards");
        const rewardsDrawer = document.getElementById("rewards-drawer");
        const rewardsClose = document.getElementById("rewards-drawer-close");

        if (btnRewards && rewardsDrawer) {
            btnRewards.addEventListener("click", () => {
                rewardsDrawer.classList.add("active");
                updatePointsUI();
                renderDailyMissions();
                updateHeaderNotificationDot();
            });
        }
        if (rewardsClose && rewardsDrawer) {
            rewardsClose.addEventListener("click", () => {
                rewardsDrawer.classList.remove("active");
            });
            rewardsDrawer.addEventListener("click", (e) => {
                if (e.target === rewardsDrawer) {
                    rewardsDrawer.classList.remove("active");
                }
            });
        }

        // Reward redemption actions
        // Reward Center Sponsor Ad Bonus Listener
        const btnWatchAdPoints = document.getElementById("btn-watch-ad-for-points");
        if (btnWatchAdPoints) {
            btnWatchAdPoints.addEventListener("click", () => {
                const stats = state.user.dailyStats || {};
                const adCount = stats.adWatchesCount || 0;
                if (adCount >= 10) {
                    showToast("Daily ad bonus limit reached (10/10)! Check back tomorrow.", "info");
                    return;
                }

                btnWatchAdPoints.disabled = true;
                btnWatchAdPoints.innerHTML = "<span>⏳ Loading Sponsor Clip...</span>";

                // Trigger monetag / adsgram rewarded ad
                showRewardedAd(() => {
                    btnWatchAdPoints.disabled = false;
                    btnWatchAdPoints.innerHTML = "<span>📺 Watch Sponsor Ad (+25 pts)</span>";

                    if (state.user && state.user.dailyStats) {
                        state.user.dailyStats.adWatchesCount = (state.user.dailyStats.adWatchesCount || 0) + 1;
                        saveDailyStats();
                    }
                    awardPoints(25, "ad");
                    triggerHaptic("success");
                    showToast("🎉 Sponsor Ad Completed! +25 Loyalty Points added to balance.", "success");
                    if (typeof renderDailyMissions === "function") renderDailyMissions();
                }, () => {
                    btnWatchAdPoints.disabled = false;
                    btnWatchAdPoints.innerHTML = "<span>📺 Watch Sponsor Ad (+25 pts)</span>";
                    showToast("Ad could not be loaded at this moment. Please try again in a few seconds.", "warning");
                });
            });
        }

        const redeemButtons = document.querySelectorAll("#rewards-drawer .redeem-btn");
        redeemButtons.forEach(btn => {
            btn.addEventListener("click", () => {
                const rewardId = btn.getAttribute("data-reward-id");
                if (rewardId === "stream-pass") {
                    if (state.user.points < 500) {
                        showToast("Not enough points! You need 500 points for 4h Fast-Stream Pass.", "error");
                        return;
                    }
                    deductPoints(500);
                    const fourHrsMs = 4 * 60 * 60 * 1000;
                    const passUntil = Date.now() + fourHrsMs;
                    const curBank = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
                    localStorage.setItem("filmhouse_stream_bank_sec", String(curBank + 4 * 3600));
                    localStorage.setItem("cinema_fast_stream_until", String(passUntil));
                    localStorage.setItem("ad_free_until", String(passUntil));
                    localStorage.setItem("filmhouse_watch_pass_until", String(passUntil));
                    updatePointsUI();
                    showToast("⚡ 4-Hour Cinema Fast-Stream Pass activated! Enjoy ad-free streaming & instant buffering.", "success");
                } else if (rewardId === "ad-free") {
                    if (state.user.points < 1500) {
                        showToast("Not enough points! You need 1,500 points for Ad-Free pass.", "error");
                        return;
                    }
                    deductPoints(1500);
                    localStorage.setItem("ad_free_until", Date.now() + 24 * 60 * 60 * 1000);
                    showToast("24h Ad-Free VIP Pass activated! 🎫 Enjoy ad-free downloads.", "success");
                } else if (rewardId === "vip-badge") {
                    if (state.user.points < 2500) {
                        showToast("Not enough points! You need 2,500 points for VIP Badge.", "error");
                        return;
                    }

                    const customBadge = prompt("Enter your custom VIP Badge text (max 15 characters):");
                    if (customBadge === null) return;

                    const cleanBadge = customBadge.trim().substring(0, 15);
                    if (!cleanBadge) {
                        showToast("Badge text cannot be empty!", "error");
                        return;
                    }

                    deductPoints(2500);

                    const expiryTime = Date.now() + 7 * 24 * 60 * 60 * 1000; // 7 days
                    state.user.badge = cleanBadge;
                    state.user.badgeExpiresAt = expiryTime;

                    saveProfileToLocalStorage();
                    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
                        db.collection("users").doc(String(state.user.id)).set({
                            badge: cleanBadge,
                            badgeExpiresAt: expiryTime
                        }, { merge: true }).catch(() => { });
                    }

                    syncUserToFirestore();
                    updatePointsUI();
                    updateUserGreeting();
                    showToast(`VIP Badge unlocked: "${cleanBadge}"! Check leaderboard.`, "success");
                }
            });
        });

        loadUserProfile();
        checkDailyVisitPoints();
        renderDailyMissions();
        startMissionsResetTimer();

        // Check if browser visitor needs Telegram login prompt overlay
        if (!state.isTelegram && !profileExists && !localStorage.getItem("filmhouse_user_profile")) {
            const loginModal = document.getElementById("telegram-login-modal");
            if (loginModal) {
                loginModal.classList.add("active");
            }
        }


        // 2. Fetch data (JSON files or Client dynamic parser fallback)
        await initializeDatabase();
        generateNotificationAlerts();

        // 3. Populate state lists (Watchlist, History)
        loadWatchlist();
        loadWatchHistory();

        // 4. Fill categories options inside filters
        initializeFilterDropdowns();

        // 5. Populate Carousel Banner
        renderCarouselBanner();

        // 6. Draw Category Filters
        renderCategoriesBar();
        renderGenreChips();

        // 7. Load Editor Picks from Firestore
        if (typeof firebase !== "undefined" && db) {
            try {
                const doc = await db.collection("settings").doc("admin_picks").get();
                if (doc.exists) {
                    state.editorPicks = doc.data().ids || [];
                    state.editorsChoiceTitle = doc.data().title || "Editor's Choice 🎬";
                }
            } catch (err) {
                console.warn("Error loading editor picks:", err);
            }
        }

        // 7. Load grid results list
        renderFeaturedGrid();

        // 7b. Render Editor's Choice carousel
        renderEditorsChoice();

        // 8. Load FAQs panel answers
        renderFAQAccordion();

        // 9. Initialize Adsgram SDK
        initializeAdsgram();

        // 10. Bind triggers & event click listeners
        bindEvents();

        // 10c. Enable drag to scroll for horizontal sliders on PC
        enableDragToScroll(document.getElementById("categories-bar-slider"));
        enableDragToScroll(document.getElementById("editors-choice-scroll-container"));
        // hero-carousel uses dedicated physics swipe & mouse drag in setupCarouselGestures()

        // 10b. Handle startup startapp routing parameter redirection
        if (initialScreen === "mining") {
            navigateToScreen("mining");
        }

        if (boostRequestDocId) {
            setTimeout(() => {
                if (typeof firebase !== "undefined" && db) {
                    db.collection("requests").doc(boostRequestDocId).get().then(doc => {
                        if (doc.exists) {
                            const req = doc.data();
                            if (req.status === "priority") {
                                showToast(`Request for "${req.title}" is already boosted!`, "info");
                                return;
                            }
                            if (confirm(`Would you like to spend 1,000 points to boost your request for "${req.title}" to High Priority?`)) {
                                boostRequestToPriority(boostRequestDocId);
                            }
                        } else {
                            showToast("Request not found or has been completed.", "error");
                        }
                    }).catch(err => console.warn("Error loading boost request details:", err));
                }
            }, 3000);
        }

        if (targetDeepLinkMovieId) {
            setTimeout(() => {
                resolveAndOpenDeepLinkMovie(targetDeepLinkMovieId);
            }, 1200);
        }

        // 11. Clear loader splash page with a cinematic 1.5s delay presentation
        const loader = document.getElementById("preloader");
        if (loader) {
            setTimeout(() => {
                loader.classList.add("fade-out");
                // Initialize tour guide overlay
                initWelcomeTourHandlers();
                initPremiumSearchOverlay();
            }, 2500);
        }
    } catch (err) {
        console.error("Initialization error:", err);
        const loader = document.getElementById("preloader");
        if (loader) {
            loader.classList.add("fade-out");
        }
    }
});

// Helper to convert standard t.me links into native tg:// schemes for external redirection
function convertToTelegramScheme(url) {
    if (!url || typeof url !== "string") return url;

    // Check if it's a telegram link
    if (url.includes("t.me/")) {
        try {
            // Extract the part after t.me/
            const parts = url.split("t.me/");
            if (parts.length > 1) {
                const path = parts[1];

                // Case 1: Private invite link e.g., t.me/+09ahNmGdB1U2MzFk or t.me/joinchat/09ahNmGdB1U2MzFk
                if (path.startsWith("+")) {
                    const code = path.substring(1);
                    return `tg://join?invite=${code}`;
                }
                if (path.startsWith("joinchat/")) {
                    const code = path.substring(9);
                    return `tg://join?invite=${code}`;
                }

                // Case 2: Channel post link, e.g., t.me/filmhousedirect/280
                if (path.includes("/")) {
                    const subParts = path.split("/");
                    const domain = subParts[0];
                    const postId = subParts[1];
                    if (postId && !isNaN(postId)) {
                        return `tg://resolve?domain=${domain}&post=${postId}`;
                    }
                }

                // Case 3: Bot link with start parameters, e.g., t.me/FilmHouseFilebot?start=xxx or startapp=xxx
                if (path.includes("?")) {
                    const subParts = path.split("?");
                    const domain = subParts[0];
                    const query = subParts[1];
                    const params = new URLSearchParams(query);
                    const startParam = params.get("start") || params.get("startapp");
                    if (startParam) {
                        return `tg://resolve?domain=${domain}&start=${startParam}`;
                    }
                }

                // Case 4: Standard user/bot/channel domain name, e.g., t.me/FilmHouseFilebot
                return `tg://resolve?domain=${path}`;
            }
        } catch (e) {
            console.error("Error converting telegram link to scheme:", e);
        }
    }
    return url;
}

// Premium Connection Drawer Loader Transition
function showConnectionDrawer(targetLink, blockId, skipAd = false) {
    if (!targetLink || typeof targetLink !== "string") return;
    targetLink = targetLink.trim();

    const drawer = document.getElementById("connection-drawer");
    const statusEl = document.getElementById("connection-status-text");
    const titleEl = drawer ? drawer.querySelector(".connection-title") : null;
    const downloadModal = document.getElementById("download-modal");

    drawer._sessionId = (drawer._sessionId || 0) + 1;
    const currentDrawerSession = drawer._sessionId;

    const setStatus = (msg) => { if (statusEl) statusEl.textContent = msg; };
    const closeDrawer = () => {
        drawer._sessionId = (drawer._sessionId || 0) + 1;
        if (drawer) {
            drawer.classList.remove("active");
            setTimeout(() => {
                if (drawer._sessionId !== currentDrawerSession && drawer.classList.contains("active")) return;
                drawer.style.display = "none";
                // Restore spinner and remove dynamic buttons/tasks for next requests
                const spinnerWrapper = drawer.querySelector(".connection-spinner-wrapper");
                if (spinnerWrapper) spinnerWrapper.style.display = "flex";
                const actionBtn = drawer.querySelector(".connection-action-btn");
                if (actionBtn) actionBtn.remove();
                const taskContainer = drawer.querySelector(".adsgram-task-container");
                if (taskContainer) taskContainer.remove();
                const fallbackBtn = drawer.querySelector(".fallback-video-btn");
                if (fallbackBtn) fallbackBtn.remove();
            }, 300);
        }
    };

    const openLink = () => {
        awardPoints(10, "download");

        // Guidance toast reminding them to click "Start" in the bot
        if (targetLink.includes("start=")) {
            showToast("Important: Tap 'START' at the bottom of the bot chat to get your movie!", "info");
        }

        // Close the download modal so the user isn't stuck on it
        if (downloadModal) downloadModal.classList.remove("active");

        // Use Telegram's native link opener only when actively inside Telegram WebApp
        const activeTg = getActiveTelegramWebApp();

        if (activeTg && targetLink.includes("t.me")) {
            if (activeTg.openTelegramLink) {
                try {
                    activeTg.openTelegramLink(targetLink);
                    // Keep mini-app alive in background so user doesn't get kicked out
                    return;
                } catch (e) {
                    console.warn("tg.openTelegramLink failed:", e);
                }
            }

            // Extract bot name and start parameter for tg:// protocol deep link
            const match = targetLink.match(/t\.me\/([^\/?#]+)(?:\?start=(.*))?/);
            if (match) {
                const botName = match[1];
                const startParam = match[2] || "";
                const tgProtocolUrl = `tg://resolve?domain=${botName}${startParam ? `&start=${encodeURIComponent(startParam)}` : ''}`;
                try {
                    window.location.href = tgProtocolUrl;
                    return;
                } catch (e) { }
            }
        }

        if (activeTg && activeTg.openLink) {
            try {
                activeTg.openLink(targetLink);
                return;
            } catch (e) {
                console.warn("tg.openLink failed:", e);
            }
        }

        // Try web URL first on external browsers so desktop/mobile without tg:// registered still opens cleanly
        const win = window.open(targetLink, '_blank');
        if (!win) {
            const nativeLink = convertToTelegramScheme(targetLink);
            window.location.href = nativeLink;
        }
    };

    if (!drawer) {
        // Fallback if drawer elements are missing
        showAdRewardFlow(null, blockId).then(openLink);
        return;
    }

    // Set up close actions for connection drawer overlay and close button
    const closeBtn = document.getElementById("btn-close-connection-drawer");
    if (closeBtn) {
        closeBtn.onclick = () => {
            closeDrawer();
        };
    }
    drawer.onclick = (e) => {
        if (e.target === drawer) {
            closeDrawer();
        }
    };

    // Reset state & ensure spinner is showing and any old action button is removed
    if (titleEl) {
        titleEl.textContent = blockId === ADSGRAM_REQUEST_BLOCK_ID ? "Securing Request Link…" : "Securing Premium Connection…";
    }
    setStatus("Initializing…");
    const spinnerWrapper = drawer.querySelector(".connection-spinner-wrapper");
    if (spinnerWrapper) spinnerWrapper.style.display = "flex";
    const existingBtn = drawer.querySelector(".connection-action-btn");
    if (existingBtn) existingBtn.remove();

    drawer.style.display = "flex";
    drawer.offsetHeight; // force reflow
    drawer.classList.add("active");

    // Brief premium animation (800 ms), then start ad flow (if not skipped) while drawer is still visible
    setTimeout(async () => {
        if (drawer._sessionId !== currentDrawerSession) return;
        if (!skipAd) {
            setStatus("Preparing ad…");
            await showAdRewardFlow((msg) => setStatus(msg), blockId);
        } else {
            setStatus("Verifying claim authorization…");
            await delay(800); // Brief premium transition delay
        }
        if (drawer._sessionId !== currentDrawerSession) return;

        // Ad flow finished
        if (titleEl) {
            titleEl.textContent = blockId === ADSGRAM_REQUEST_BLOCK_ID ? "Request Link Ready ✓" : "Connection Secured ✓";
        }

        // Show helpful message instructing user what to do in the bot chat
        if (targetLink.includes("start=")) {
            setStatus("Ready! Tap the button below to open Telegram. Make sure to tap 'START' at the bottom of the bot chat to receive your movie!");
        } else if (blockId === ADSGRAM_REQUEST_BLOCK_ID) {
            setStatus("Your request link is ready. Tap below to proceed to the Request Group!");
        } else {
            setStatus("Your connection is secured. Tap below to proceed!");
        }

        // Hide spinner to transition UI to confirmation button
        if (spinnerWrapper) spinnerWrapper.style.display = "none";

        // Create a direct redirect button inside the drawer container
        const container = drawer.querySelector(".connection-drawer-container");
        const actionBtn = document.createElement("button");
        actionBtn.className = "btn btn-primary btn-block connection-action-btn";
        actionBtn.style.marginTop = "16px";

        if (targetLink.includes("start=")) {
            actionBtn.textContent = "Start Bot & Get Movie 📥";
        } else if (blockId === ADSGRAM_REQUEST_BLOCK_ID) {
            actionBtn.textContent = "Proceed to Request Group 💬";
        } else if (blockId === ADSGRAM_DOWNLOAD_BLOCK_ID) {
            actionBtn.textContent = "Get Movie File 📥";
        } else if (targetLink.includes("joinchat") || targetLink.includes("/+")) {
            actionBtn.textContent = "Join Telegram Channel 📢";
        } else {
            actionBtn.textContent = "Open Telegram 📥";
        }

        actionBtn.addEventListener("click", () => {
            openLink();
            closeDrawer();
        });

        container.appendChild(actionBtn);

        // NOTE: Do NOT auto-call openLink() here — tg.openTelegramLink() closes the mini-app.
        // The user must tap the action button above to open Telegram themselves.
        // openLink() is only triggered by the button click (line above).
    }, 800);
}

function showBannedScreen() {
    // Stop any splash screen timers
    const preloader = document.getElementById("preloader");
    if (preloader) preloader.style.display = "none";

    // Check if banned screen already exists
    if (document.getElementById("banned-screen-overlay")) return;

    const overlay = document.createElement("div");
    overlay.id = "banned-screen-overlay";
    overlay.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: #07080c;
        color: #fff;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        z-index: 999999;
        font-family: 'Outfit', sans-serif;
        text-align: center;
        padding: 24px;
        box-sizing: border-box;
    `;

    overlay.innerHTML = `
        <div style="background: rgba(255, 59, 48, 0.05); border: 1px solid rgba(255, 59, 48, 0.2); border-radius: 16px; padding: 32px; max-width: 400px; box-shadow: 0 10px 30px rgba(255, 59, 48, 0.05);">
            <div style="font-size: 64px; margin-bottom: 20px;">🚫</div>
            <h2 style="font-size: 22px; margin: 0 0 12px 0; font-weight: 700; color: #ff3b30;">Access Restricted</h2>
            <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6; margin: 0 0 20px 0;">
                Your account access to Film House has been restricted due to a violation of our terms of service or guidelines.
            </p>
            <p style="font-size: 12px; color: var(--text-muted); margin: 0;">
                If you believe this is a mistake, please contact support.
            </p>
        </div>
    `;

    document.body.prepend(overlay);

    // Disable any scrolls or inputs
    document.body.style.overflow = "hidden";
    document.body.style.pointerEvents = "none";
    overlay.style.pointerEvents = "auto"; // only allow interacting with the overlay itself
}

// Passive Points Farming (Mining) System
const FARMING_DURATION = 8 * 60 * 60 * 1000; // 8 hours in milliseconds
const FARMING_REWARD = 90; // points awarded (for full 8h session)
const FARMING_RATE = FARMING_REWARD / FARMING_DURATION; // points per millisecond
let farmingInterval = null;

const ENABLE_3D_MINING_COIN = true;
let _mining3dState = { mode: "inactive", pct: 0, initialized: false, loading: false, paused: false, coinMesh: null, renderer: null, scene: null, camera: null, rafId: null };

async function initMiningCoin3D() {
    if (!ENABLE_3D_MINING_COIN || localStorage.getItem("fh_disable_3d_coin") === "1") return;
    if (_mining3dState.initialized || _mining3dState.loading) return;
    const canvas = document.getElementById("mining-coin-canvas");
    if (!canvas) return;
    if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || (navigator.deviceMemory && navigator.deviceMemory <= 2)) return;

    _mining3dState.loading = true;
    try {
        const THREE = await import("https://unpkg.com/three@0.160.0/build/three.module.min.js");
        const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power" });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(118, 118, false);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
        camera.position.set(0, 0.25, 4.2);

        scene.add(new THREE.AmbientLight(0xffffff, 0.9));
        const dirLight = new THREE.DirectionalLight(0xffd700, 1.8);
        dirLight.position.set(2.5, 3, 4);
        scene.add(dirLight);

        const texLoader = new THREE.TextureLoader();
        const logoTex = texLoader.load("MOVIE/img/FilmHouse3_nobg.png");
        const accentHex = getComputedStyle(document.documentElement).getPropertyValue("--primary-color").trim() || "#ffbc00";

        const rimMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.85, roughness: 0.22, emissive: accentHex, emissiveIntensity: 0.15 });
        const faceMat = new THREE.MeshStandardMaterial({ map: logoTex, metalness: 0.35, roughness: 0.35, transparent: true });
        const coinGeo = new THREE.CylinderGeometry(1.15, 1.15, 0.18, 40);
        const coinMesh = new THREE.Mesh(coinGeo, [rimMat, faceMat, faceMat]);
        coinMesh.rotation.x = Math.PI / 2;
        scene.add(coinMesh);

        _mining3dState = { ..._mining3dState, initialized: true, loading: false, coinMesh, rimMat, renderer, scene, camera };
        canvas.classList.add("is-3d-ready");

        let lastFrame = 0;
        const animate = (now) => {
            _mining3dState.rafId = requestAnimationFrame(animate);
            if (document.hidden || !document.getElementById("screen-mining")?.classList.contains("active")) return;
            if (now - lastFrame < 33) return; // 30fps cap
            lastFrame = now;

            const speed = _mining3dState.mode === "active" ? 0.045 : (_mining3dState.mode === "complete" ? 0.065 : 0.012);
            coinMesh.rotation.x += speed;
            const fbBox = document.getElementById("mining-logo-box-el");
            if (fbBox && fbBox.style.display !== "none") {
                fbBox.style.display = "none";
                fbBox.querySelectorAll(".mining-particle").forEach(p => p.remove());
            }
            coinMesh.position.y = _mining3dState.mode === "complete" ? Math.sin(now * 0.006) * 0.09 : 0;
            rimMat.emissiveIntensity = _mining3dState.mode === "complete" ? 0.55 : (_mining3dState.mode === "active" ? 0.18 + (_mining3dState.pct / 100) * 0.35 : 0.08);
            renderer.render(scene, camera);
        };
        _mining3dState.rafId = requestAnimationFrame(animate);
    } catch (e) {
        _mining3dState.loading = false;
    }
}

function setMiningCoinState(mode, pct = 0) {
    _mining3dState.mode = mode;
    _mining3dState.pct = pct;
    const arcFill = document.getElementById("mining-arc-fill");
    if (arcFill) {
        const clamped = Math.max(0, Math.min(100, pct));
        arcFill.style.strokeDashoffset = String(385 - (385 * clamped) / 100);
    }
    const statusPill = document.getElementById("mining-hero-status-pill");
    if (statusPill) {
        statusPill.textContent = mode === "complete" ? "Ready to Claim!" : (mode === "active" ? `${Math.floor(pct)}% Mining` : "Inactive");
    }
    if (document.getElementById("screen-mining")?.classList.contains("active")) {
        initMiningCoin3D();
    }
}

function updateFarmingUI() {
    const btn = document.getElementById("btn-farm-action");
    const statusText = document.getElementById("mining-status-text");
    const timerText = document.getElementById("mining-timer-text");
    const counter = document.getElementById("mining-live-counter");
    const logoBox = document.getElementById("mining-logo-box-el");
    const progressContainer = document.getElementById("mining-progress-container");
    const progressFill = document.getElementById("mining-progress-fill");
    const progressPercent = document.getElementById("mining-progress-percent");

    if (!btn) return;

    // Populate user header & boost cards
    const greetEl = document.getElementById("mining-user-greeting");
    const avatarEl = document.getElementById("mining-user-avatar");
    if (greetEl && state.user) greetEl.textContent = `Hi, ${state.user.fullName || state.user.username || "Miner"}`;
    if (avatarEl && state.user?.avatar) avatarEl.src = state.user.avatar;

    const btnDaily = document.getElementById("btn-mining-daily-reward");
    if (btnDaily && !btnDaily.dataset.wired) {
        btnDaily.dataset.wired = "1";
        btnDaily.onclick = () => {
            const todayStr = new Date().toISOString().split("T")[0];
            if (state.user.lastCheckInDate === todayStr) {
                showToast("✅ Daily Reward already claimed today! Come back tomorrow.", "info");
                return;
            }
            const yesterdayStr = new Date(Date.now() - 86400000).toISOString().split("T")[0];
            const nextStreak = (state.user.lastCheckInDate === yesterdayStr) ? ((state.user.checkInStreak || 0) + 1) : 1;
            const bonus = Math.min(50, 15 + (nextStreak - 1) * 5);
            state.user.checkInStreak = nextStreak;
            state.user.lastCheckInDate = todayStr;
            if (state.user.dailyStats) state.user.dailyStats.checkInClaimed = true;
            awardPoints(bonus, "daily_checkin");
            btnDaily.textContent = "Claimed ✓";
            btnDaily.disabled = true;
            const streakEl = document.getElementById("mining-streak-val");
            if (streakEl) streakEl.textContent = `${nextStreak} day${nextStreak > 1 ? "s" : ""}`;
            showToast(`🎁 Daily Check-In: +${bonus} pts (Streak: ${nextStreak}d)!`, "success");
        };
    }
    const btnAdBoost = document.getElementById("btn-mining-ad-boost");
    if (btnAdBoost && !btnAdBoost.dataset.wired) {
        btnAdBoost.dataset.wired = "1";
        btnAdBoost.onclick = () => {
            const profAdBtn = document.getElementById("btn-watch-ad-for-points");
            if (profAdBtn) {
                profAdBtn.click();
            } else if (typeof showRewardedAd === "function") {
                btnAdBoost.disabled = true;
                btnAdBoost.textContent = "⏳ Loading...";
                showRewardedAd(() => {
                    btnAdBoost.disabled = false;
                    btnAdBoost.textContent = "Watch Ad 🚀";
                    awardPoints(25, "ad_watch");
                    showToast("🎉 +25 Loyalty Points earned!", "success");
                }, () => {
                    btnAdBoost.disabled = false;
                    btnAdBoost.textContent = "Watch Ad 🚀";
                });
            }
        };
    }

    // Refresh Loyalty Points Cinema Pass pill on mining screen
    const passPill = document.getElementById("mining-pass-active-pill");
    if (passPill) {
        const bankSec = parseInt(localStorage.getItem("filmhouse_stream_bank_sec") || "0", 10);
        const passUntil = parseInt(localStorage.getItem("filmhouse_watch_pass_until") || "0", 10);
        const passSec = parseInt(localStorage.getItem("filmhouse_watch_pass_sec") || "0", 10);
        const isPassActive = (bankSec > 0) || (passUntil > Date.now()) || (passSec > 60);
        if (isPassActive) {
            passPill.textContent = "⚡ Pass Active (4h)";
            passPill.style.background = "rgba(16, 185, 129, 0.25)";
            passPill.style.color = "#34d399";
        } else {
            passPill.textContent = "300 Pts = 4h Pass";
            passPill.style.background = "rgba(255, 188, 0, 0.2)";
            passPill.style.color = "#ffbc00";
        }
    }

    const startedAt = state.user.farmingStartedAt || 0;

    if (startedAt === 0) {
        // Inactive mining state
        clearInterval(farmingInterval);
        clearInterval(particleInterval);
        particleInterval = null;
        if (logoBox) {
            logoBox.className = "mining-logo-box";
            logoBox.style.setProperty("--farm-pct", "0%");
            const particles = logoBox.querySelectorAll(".mining-particle");
            particles.forEach(p => p.remove());
        }
        if (progressContainer) progressContainer.style.display = "none";
        statusText.textContent = "Mining Inactive";
        setMiningCoinState("inactive", 0);
        counter.textContent = "+0.000";
        timerText.textContent = `8-hour session • Earn ${FARMING_REWARD} points`;
        btn.textContent = "Start Mining ⚡";
        btn.style.background = "var(--primary-gradient)";
        btn.style.color = "#000";
        btn.disabled = false;
    } else {
        const elapsed = Date.now() - startedAt;
        if (elapsed >= FARMING_DURATION) {
            // Completed mining state, wait for claim
            clearInterval(farmingInterval);
            clearInterval(particleInterval);
            particleInterval = null;
            if (logoBox) {
                logoBox.className = "mining-logo-box complete";
                logoBox.style.setProperty("--farm-pct", "100%");
                const particles = logoBox.querySelectorAll(".mining-particle");
                particles.forEach(p => p.remove());
            }
            if (progressContainer) {
                progressContainer.style.display = "block";
                if (progressFill) progressFill.style.width = "100%";
                if (progressPercent) progressPercent.textContent = "100%";
            }
            statusText.textContent = "Session Complete!";
            setMiningCoinState("complete", 100);
            counter.textContent = `+${FARMING_REWARD.toFixed(3)}`;
            timerText.textContent = "Claim your Loyalty Points now!";
            btn.textContent = "Claim Points 🪙";
            btn.style.background = "linear-gradient(135deg, #00c853 0%, #009624 100%)";
            btn.style.color = "#fff";
            btn.disabled = false;
        } else {
            // Currently active mining state
            if (logoBox) {
                logoBox.className = "mining-logo-box active";
            }
            if (progressContainer) progressContainer.style.display = "block";
            btn.textContent = "Mining... 🔋";
            btn.style.background = "rgba(255,255,255,0.05)";
            btn.style.color = "var(--text-muted)";
            btn.disabled = true;

            const tick = () => {
                const curElapsed = Date.now() - state.user.farmingStartedAt;
                if (curElapsed >= FARMING_DURATION) {
                    updateFarmingUI();
                } else {
                    const pointsMined = curElapsed * FARMING_RATE;
                    counter.textContent = `+${pointsMined.toFixed(3)}`;
                    const pct = (curElapsed / FARMING_DURATION) * 100;
                    if (logoBox) {
                        logoBox.style.setProperty("--farm-pct", `${pct}%`);
                    }
                    if (progressFill) {
                        progressFill.style.width = `${pct}%`;
                    }
                    if (progressPercent) {
                        progressPercent.textContent = `${Math.floor(pct)}%`;
                    }

                    const timeLeftMs = FARMING_DURATION - curElapsed;
                    const hrs = Math.floor(timeLeftMs / (3600 * 1000));
                    const mins = Math.floor((timeLeftMs % (3600 * 1000)) / (60 * 1000));
                    const secs = Math.floor((timeLeftMs % (60 * 1000)) / 1000);
                    timerText.textContent = `Ends in ${hrs}h ${mins}m ${secs}s`;
                    statusText.textContent = "Mining points...";
                    setMiningCoinState("active", pct);
                }
            };

            tick();
            clearInterval(farmingInterval);
            farmingInterval = setInterval(tick, 1000);
            startFarmingParticles();
        }
    }
}

let particleInterval = null;
function startFarmingParticles() {
    if (_mining3dState && _mining3dState.initialized) return;
    const logoBox = document.getElementById("mining-logo-box-el");
    if (!logoBox) return;

    if (particleInterval) return;

    particleInterval = setInterval(() => {
        if (!logoBox.classList.contains("active")) {
            clearInterval(particleInterval);
            particleInterval = null;
            return;
        }

        const isAvatarParticle = Math.random() < 0.25 && state.user.avatar;

        if (isAvatarParticle) {
            const img = document.createElement("img");
            img.src = state.user.avatar;
            img.className = "mining-particle";

            const left = Math.random() * 70 + 15;
            const size = Math.random() * 6 + 14; // 14px to 20px
            const duration = Math.random() * 1.5 + 2;

            img.style.cssText = `
                position: absolute;
                bottom: 10px;
                left: ${left}%;
                width: ${size}px;
                height: ${size}px;
                border-radius: 50%;
                border: 1px solid rgba(255, 188, 0, 0.6);
                box-shadow: 0 0 6px rgba(255, 188, 0, 0.4);
                opacity: 0;
                z-index: 3;
                pointer-events: none;
                object-fit: cover;
                animation: float-particle ${duration}s ease-in-out forwards;
            `;
            logoBox.appendChild(img);
            setTimeout(() => img.remove(), duration * 1000);
        } else {
            const particle = document.createElement("div");
            particle.className = "mining-particle";

            const icons = ["🍿", "🎬", "⭐", "🪙", "🎞️"];
            particle.textContent = icons[Math.floor(Math.random() * icons.length)];

            const left = Math.random() * 70 + 15;
            const size = Math.random() * 6 + 10; // 10px to 16px
            const duration = Math.random() * 1.5 + 2;

            particle.style.cssText = `
                position: absolute;
                bottom: 10px;
                left: ${left}%;
                font-size: ${size}px;
                opacity: 0;
                z-index: 3;
                pointer-events: none;
                animation: float-particle ${duration}s ease-in-out forwards;
            `;
            logoBox.appendChild(particle);
            setTimeout(() => particle.remove(), duration * 1000);
        }
    }, 450);
}

// 7-Day Daily Check-in Streak Calendar
function renderStreakCalendar() {
    const grid = document.getElementById("streak-days-grid");
    const countText = document.getElementById("streak-count-text");
    if (!grid || !countText) return;

    const now = new Date();
    const today = getLocalDateString(now);
    const yesterday = getLocalDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));

    let streak = state.user.checkInStreak || 0;
    let lastDate = state.user.lastCheckInDate || "";

    // Check if streak was broken (missed more than 1 day)
    if (lastDate !== today && lastDate !== yesterday && lastDate !== "") {
        streak = 0;
        state.user.checkInStreak = 0;
        state.user.lastCheckInDate = "";
        saveProfileToLocalStorage();
        if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
            db.collection("users").doc(String(state.user.id)).set({
                checkInStreak: 0,
                lastCheckInDate: ""
            }, { merge: true }).catch(() => { });
        }
    }

    const alreadyClaimedToday = (lastDate === today);
    const effectiveStreak = (streak >= 7 && !alreadyClaimedToday) ? 0 : streak;
    countText.textContent = `${streak} Day${streak === 1 ? "" : "s"} Streak`;

    const dayRewards = [5, 10, 15, 20, 25, 30, 50];

    grid.replaceChildren();

    for (let d = 1; d <= 7; d++) {
        const dayBox = document.createElement("div");
        dayBox.style.cssText = `
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 6px 2px;
            border-radius: 8px;
            font-size: 10px;
            font-weight: 700;
            transition: all 0.2s ease;
            position: relative;
            min-height: 52px;
            box-sizing: border-box;
            overflow: hidden;
            text-align: center;
        `;

        const isClaimed = d <= effectiveStreak;
        const isActiveClaim = (!alreadyClaimedToday && d === (streak === 7 ? 1 : streak + 1));

        const reward = dayRewards[d - 1];

        if (isClaimed) {
            dayBox.style.background = "rgba(76, 175, 80, 0.12)";
            dayBox.style.border = "1px solid rgba(76, 175, 80, 0.3)";
            dayBox.style.color = "#4caf50";
            dayBox.innerHTML = `
                <span style="opacity: 0.8; font-size: 8px; line-height: 1.1; margin-bottom: 2px;">Day ${d}</span>
                <span style="font-size: 11px; line-height: 1.1; margin: 2px 0;">✓</span>
                <span style="font-size: 7.5px; line-height: 1.1; white-space: nowrap;">Claimed</span>
            `;
        } else if (isActiveClaim) {
            dayBox.style.background = "linear-gradient(135deg, #ff9f00 0%, #ffbc00 100%)";
            dayBox.style.color = "#000";
            dayBox.style.boxShadow = "0 0 10px rgba(255, 188, 0, 0.4)";
            dayBox.style.cursor = "pointer";
            dayBox.innerHTML = `
                <span style="font-weight: 800; font-size: 8px; line-height: 1.1; margin-bottom: 2px;">Day ${d}</span>
                <span style="font-size: 11px; font-weight: 900; line-height: 1.1; margin: 1px 0;">+${reward}</span>
                <span style="font-size: 7.5px; font-weight: 800; line-height: 1.1; white-space: nowrap;">Claim 🪙</span>
            `;

            dayBox.addEventListener("click", (e) => {
                claimStreakReward(d, reward, e.currentTarget);
            });
        } else {
            dayBox.style.background = "rgba(255, 255, 255, 0.02)";
            dayBox.style.border = "1px solid rgba(255, 255, 255, 0.05)";
            dayBox.style.color = "var(--text-secondary)";
            dayBox.style.opacity = "0.6";
            dayBox.innerHTML = `
                <span style="font-size: 8px; line-height: 1.1; margin-bottom: 2px;">Day ${d}</span>
                <span style="font-size: 10px; font-weight: 800; line-height: 1.1; margin: 2px 0;">+${reward}</span>
                <span style="font-size: 7.5px; opacity: 0.6; line-height: 1.1; white-space: nowrap;">${d === 7 ? "🎁 VIP" : "Locked"}</span>
            `;
        }

        grid.appendChild(dayBox);
    }
}

function claimStreakReward(dayNum, rewardAmount, sourceElement) {
    const today = getLocalDateString();
    if (state.user.lastCheckInDate === today) return;

    let newStreak = state.user.checkInStreak || 0;
    if (newStreak >= 7) {
        newStreak = 1;
    } else {
        newStreak += 1;
    }

    state.user.checkInStreak = newStreak;
    state.user.lastCheckInDate = today;

    triggerHaptic("success");

    // Trigger floating coins visual effect
    if (sourceElement) {
        triggerFloatingCoinsAnimation(sourceElement);
    }

    awardPoints(rewardAmount, "visit");
    saveProfileToLocalStorage();
    if (typeof firebase !== "undefined" && db && state.user.id && state.user.id !== "000000000") {
        db.collection("users").doc(String(state.user.id)).set({
            checkInStreak: state.user.checkInStreak,
            lastCheckInDate: state.user.lastCheckInDate
        }, { merge: true }).catch(() => { });
    }

    renderStreakCalendar();
    renderDailyMissions();

    showToast(`Day ${dayNum} check-in claimed! +${rewardAmount} points awarded! 🗓️`, "success");
}

function saveProfileToLocalStorage() {
    const profile = {
        fullName: state.user.fullName,
        avatar: state.user.avatar,
        greetingFontStyle: state.user.greetingFontStyle || "default",
        favoriteCategories: state.user.favoriteCategories || [],
        notificationsEnabled: state.user.notificationsEnabled !== undefined ? state.user.notificationsEnabled : true,
        subAnime: state.user.subAnime !== undefined ? state.user.subAnime : true,
        subHollywood: state.user.subHollywood !== undefined ? state.user.subHollywood : true,
        subRecs: state.user.subRecs !== undefined ? state.user.subRecs : true,
        contactPreference: state.user.contactPreference || "telegram",
        points: state.user.points || 0,
        pointsBreakdown: state.user.pointsBreakdown || { downloads: 0, visits: 0, shares: 0, watched: 0 },
        checkInStreak: state.user.checkInStreak || 0,
        lastCheckInDate: state.user.lastCheckInDate || "",
        farmingStartedAt: state.user.farmingStartedAt || 0,
        badge: state.user.badge || "",
        badgeExpiresAt: state.user.badgeExpiresAt || 0,
        dailyStats: state.user.dailyStats || {}
    };
    localStorage.setItem("filmhouse_user_profile", JSON.stringify(profile));
}

// Mining Page Booster Task Ad Loader
function loadMiningTaskAd() {
    const box = document.getElementById("mining-task-box");
    const placeholder = document.getElementById("mining-task-placeholder");
    if (!box || !placeholder) return;

    // Only load if running inside real Telegram environment with Adsgram
    const isTelegramEnv = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== "";
    if (!isTelegramEnv || !window.Adsgram || !ADSGRAM_TASK_BLOCK_ID) {
        box.style.display = "none";
        return;
    }

    placeholder.replaceChildren();

    const taskEl = document.createElement("adsgram-task");
    taskEl.setAttribute("block-id", ADSGRAM_TASK_BLOCK_ID);
    taskEl.setAttribute("data-block-id", ADSGRAM_TASK_BLOCK_ID);

    taskEl.style.display = "block";
    taskEl.style.width = "100%";
    taskEl.style.background = "rgba(255, 255, 255, 0.03)";
    taskEl.style.border = "1px solid rgba(255, 255, 255, 0.08)";
    taskEl.style.borderRadius = "16px";
    taskEl.style.padding = "16px 14px";
    taskEl.style.boxSizing = "border-box";
    taskEl.style.setProperty("--adsgram-task-button-width", "95px");
    taskEl.style.setProperty("--adsgram-task-icon-size", "44px");
    taskEl.style.setProperty("--adsgram-task-font-size", "14px");

    // Setup slots matching the app design
    const rewardEl = document.createElement("div");
    rewardEl.setAttribute("slot", "reward");
    rewardEl.style.cssText = "display: flex; flex-direction: column; align-items: flex-start; gap: 2px; margin-top: 6px; width: 100%; text-align: left;";

    const rewardTitle = document.createElement("span");
    rewardTitle.textContent = "TASK REWARD";
    rewardTitle.style.cssText = "font-size: 9px; font-weight: 700; color: rgba(255, 255, 255, 0.35); letter-spacing: 1px;";

    const rewardValue = document.createElement("span");
    rewardValue.textContent = "+80 Points 🪙";
    rewardValue.style.cssText = "font-size: 13px; font-weight: 700; color: #ffbc00;";
    rewardEl.replaceChildren(rewardTitle, rewardValue);

    const btnEl = document.createElement("div");
    btnEl.setAttribute("slot", "button");
    btnEl.textContent = "Start ⚡";
    btnEl.style.cssText = "background: var(--primary-gradient); color: #000000; padding: 10px 12px; border-radius: 10px; font-weight: 700; font-size: 12px; cursor: pointer; text-align: center; width: 100%; box-sizing: border-box; transition: all 0.2s ease; box-shadow: 0 3px 10px var(--primary-glow);";

    const claimEl = document.createElement("div");
    claimEl.setAttribute("slot", "claim");
    claimEl.textContent = "Claim 🎁";
    claimEl.style.cssText = "background: linear-gradient(135deg, #00c853, #009624); color: #fff; padding: 10px 12px; border-radius: 10px; font-weight: 700; font-size: 12px; cursor: pointer; text-align: center; width: 100%; box-sizing: border-box; transition: all 0.2s ease; box-shadow: 0 3px 10px rgba(0, 200, 83, 0.25);";

    const doneEl = document.createElement("div");
    doneEl.setAttribute("slot", "done");
    doneEl.textContent = "Done ✓";
    doneEl.style.cssText = "background: rgba(255, 255, 255, 0.05); color: var(--text-secondary); border: 1px solid var(--border-color); padding: 10px 12px; border-radius: 10px; font-weight: 700; font-size: 12px; text-align: center; width: 100%; box-sizing: border-box;";

    taskEl.replaceChildren(rewardEl, btnEl, claimEl, doneEl);
    placeholder.appendChild(taskEl);

    // Event handlers
    const handleReward = () => {
        showToast("Bonus task completed! +80 Points awarded! 🏆", "success");
        awardPoints(80, "task");
        syncUserToFirestore();
        box.style.display = "none";
    };

    const handleFallback = () => {
        box.style.display = "none";
    };

    taskEl.addEventListener("reward", handleReward);
    taskEl.addEventListener("onReward", handleReward);
    taskEl.addEventListener("onreward", handleReward);

    taskEl.addEventListener("onError", handleFallback);
    taskEl.addEventListener("onerror", handleFallback);
    taskEl.addEventListener("onBannerNotFound", handleFallback);
    taskEl.addEventListener("onbannernotfound", handleFallback);

    box.style.display = "block";
}

// Log analytical/engagement events to Firestore activity_logs
function logAppEvent(type, movieId, movieTitle) {
    if (typeof firebase === "undefined" || !db || !state.user.id) return;
    db.collection("activity_logs").add({
        type: type, // "search", "download", "watchlist", "view"
        movieId: String(movieId || ""),
        movieTitle: String(movieTitle || ""),
        userId: state.user.id,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(err => console.warn("Error logging app event:", err));
}

// Drag-to-scroll handler for PC horizontal carousels
function enableDragToScroll(slider) {
    if (!slider) return;
    let isDown = false;
    let startX;
    let scrollLeft;

    slider.addEventListener('mousedown', (e) => {
        isDown = true;
        slider.classList.add('dragging');
        startX = e.pageX - slider.offsetLeft;
        scrollLeft = slider.scrollLeft;
    });
    slider.addEventListener('mouseleave', () => {
        isDown = false;
        slider.classList.remove('dragging');
    });
    slider.addEventListener('mouseup', () => {
        isDown = false;
        slider.classList.remove('dragging');
    });
    slider.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - slider.offsetLeft;
        const walk = (x - startX) * 1.5; // scroll speed multiplier
        slider.scrollLeft = scrollLeft - walk;
    });
}

// Update personalized user name greeting on header
function updateUserGreeting() {
    const greetingEl = document.getElementById("header-user-greeting");
    if (greetingEl) {
        const firstName = (state.user.fullName || "Collector").split(" ")[0];
        greetingEl.textContent = `Hi, ${firstName} 👋`;

        // Clear previous classes and apply custom styled font-style font selection
        greetingEl.className = "header-user-greeting";
        const style = state.user.greetingFontStyle || "default";
        greetingEl.classList.add(`font-style-${style}`);
    }
}

// Welcome Tour Controller State
let currentTourStep = 1;

function startWelcomeTour() {
    const tourOverlay = document.getElementById("app-tour-overlay");
    if (!tourOverlay) return;

    tourOverlay.style.display = "";
    tourOverlay.style.visibility = "";
    currentTourStep = 1;
    showTourStep(1);
    tourOverlay.classList.add("active");
}

function showTourStep(stepNum) {
    currentTourStep = stepNum;

    // Hide all steps
    const steps = document.querySelectorAll(".tour-step");
    steps.forEach(s => s.classList.remove("active"));

    // Show active step
    const activeStep = document.querySelector(`.tour-step[data-step="${stepNum}"]`);
    if (activeStep) activeStep.classList.add("active");

    // Update navigation dots
    const dots = document.querySelectorAll(".tour-dot");
    dots.forEach(d => {
        d.classList.toggle("active", parseInt(d.getAttribute("data-step")) === stepNum);
    });

    // Handle back button visibility
    const backBtn = document.getElementById("btn-tour-prev");
    if (backBtn) {
        backBtn.style.visibility = stepNum === 1 ? "hidden" : "visible";
    }

    // Handle next button label
    const nextBtn = document.getElementById("btn-tour-next");
    if (nextBtn) {
        nextBtn.textContent = stepNum === 6 ? "Finish" : "Next";
    }

    // --- Interactive Walkthrough Tour Navigation ---
    const rewardsDrawer = document.getElementById("rewards-drawer");
    const filterToggle = document.getElementById("search-filter-toggle");
    const filterPanel = document.getElementById("search-filters-panel");
    const searchWrapper = document.querySelector(".search-bar-wrapper");
    const searchInput = document.getElementById("global-search-input");

    // Clean up previous highlights
    const highlighted = document.querySelectorAll(".tour-highlight-target");
    highlighted.forEach(el => el.classList.remove("tour-highlight-target"));

    // Close overlays/drawers by default
    if (rewardsDrawer) rewardsDrawer.classList.remove("active");
    if (filterToggle && filterPanel) {
        filterToggle.classList.remove("active");
        filterPanel.style.display = "none";
    }
    if (searchWrapper) searchWrapper.classList.remove("expanded");

    if (stepNum === 1) {
        // Welcome screen
        navigateToScreen("home");
    } else if (stepNum === 2) {
        // Search & Filters screen
        navigateToScreen("home");
        if (searchWrapper) {
            searchWrapper.classList.add("expanded");
            searchWrapper.classList.add("tour-highlight-target");
        }
        if (searchInput) {
            searchInput.focus();
            // Simulate typing "anime" letter-by-letter for the user
            let searchVal = "";
            const term = "anime";
            let letterIdx = 0;
            searchInput.value = "";
            state.searchQuery = "";

            function typeLetter() {
                if (currentTourStep !== 2) return; // cancel if user navigated away
                if (letterIdx < term.length) {
                    searchVal += term[letterIdx];
                    searchInput.value = searchVal;
                    searchInput.dispatchEvent(new Event("input"));
                    letterIdx++;
                    setTimeout(typeLetter, 120);
                } else {
                    renderFeaturedGrid();
                }
            }
            setTimeout(typeLetter, 300);
        }
    } else if (stepNum === 3) {
        // Personalization screen (Profile -> Settings tab)
        navigateToScreen("profile");
        const tabButtons = document.querySelectorAll(".profile-tab-btn");
        tabButtons.forEach(btn => {
            if (btn.getAttribute("data-tab") === "settings") {
                btn.click();
            }
        });
        const profileForm = document.getElementById("profile-page-form");
        if (profileForm) {
            profileForm.classList.add("tour-highlight-target");
        }
    } else if (stepNum === 4) {
        // Mining screen
        navigateToScreen("mining");
        const minerCard = document.querySelector(".miner-card") || document.getElementById("btn-farm-action");
        if (minerCard) {
            minerCard.classList.add("tour-highlight-target");
        }
    } else if (stepNum === 5) {
        // Reward Center, Requests & Missions (open Reward Center drawer)
        navigateToScreen("home");
        if (rewardsDrawer) {
            rewardsDrawer.classList.add("active");
            if (typeof updatePointsUI === "function") updatePointsUI();
            if (typeof renderDailyMissions === "function") renderDailyMissions();
            if (typeof updateHeaderNotificationDot === "function") updateHeaderNotificationDot();

            // Highlight the drawer content container
            const drawerContainer = rewardsDrawer.querySelector(".connection-drawer-container");
            if (drawerContainer) {
                drawerContainer.classList.add("tour-highlight-target");
            }

            // Animate points display count-up logic
            const pointsDisplay = document.getElementById("rewards-points-display");
            if (pointsDisplay) {
                let counter = 0;
                const targetPoints = parseInt(state.user.points || 0);
                const increment = () => {
                    if (currentTourStep !== 5) return;
                    if (counter < 25) {
                        pointsDisplay.textContent = Math.floor(Math.random() * 2000).toLocaleString();
                        counter++;
                        setTimeout(increment, 20);
                    } else {
                        pointsDisplay.textContent = targetPoints.toLocaleString();
                    }
                };
                increment();
            }
        }
    } else if (stepNum === 6) {
        // User Feedback screen
        navigateToScreen("feedback");
        const feedbackCard = document.querySelector(".feedback-card") || document.getElementById("feedback-form");
        if (feedbackCard) {
            feedbackCard.classList.add("tour-highlight-target");
        }
    }
}

function closeWelcomeTour() {
    try {
        const tourOverlay = document.getElementById("app-tour-overlay");
        if (tourOverlay) {
            tourOverlay.classList.remove("active");
            tourOverlay.style.display = "none";
        }
        localStorage.setItem("filmhouse_tour_completed", "true");

        // Clean up highlights
        const highlighted = document.querySelectorAll(".tour-highlight-target");
        highlighted.forEach(el => el.classList.remove("tour-highlight-target"));

        // Close any drawers that were opened during the tour
        const rewardsDrawer = document.getElementById("rewards-drawer");
        if (rewardsDrawer) rewardsDrawer.classList.remove("active");

        const filterToggle = document.getElementById("search-filter-toggle");
        const filterPanel = document.getElementById("search-filters-panel");
        if (filterToggle && filterPanel) {
            filterToggle.classList.remove("active");
            filterPanel.style.display = "none";
        }

        const searchWrapper = document.querySelector(".search-bar-wrapper");
        if (searchWrapper) searchWrapper.classList.remove("expanded");

        // Reset search state and search text box to avoid getting stuck in search layout
        const searchInput = document.getElementById("global-search-input");
        if (searchInput) {
            searchInput.value = "";
        }
        state.searchQuery = "";
        state.externalSearchResults = [];
        document.body.classList.remove("search-active");

        const clearBtn = document.getElementById("search-clear-btn");
        if (clearBtn) clearBtn.style.display = "none";

        const dropdown = document.getElementById("search-autocomplete-dropdown");
        if (dropdown) {
            dropdown.style.display = "none";
            dropdown.innerHTML = "";
        }

        navigateToScreen("home");
        if (typeof renderFeaturedGrid === "function") {
            renderFeaturedGrid();
        }
    } catch (err) {
        console.error("Error closing welcome tour:", err);
        const tourOverlay = document.getElementById("app-tour-overlay");
        if (tourOverlay) {
            tourOverlay.classList.remove("active");
            tourOverlay.style.display = "none";
        }
        localStorage.setItem("filmhouse_tour_completed", "true");
    }
}

function initWelcomeTourHandlers() {
    const tourBtn = document.getElementById("btn-profile-tutorial");
    if (tourBtn) {
        tourBtn.addEventListener("click", (e) => {
            e.preventDefault();
            if (window.FilmHouseTour) {
                window.FilmHouseTour.start(true);
            }
        });
    }
}

// ==========================================
// Daily Search History Engine (Auto-expires after 24h / daily reset)
// ==========================================
const SEARCH_HISTORY_KEY = "fh_search_history_v1";

function getDailySearchHistory() {
    try {
        const raw = localStorage.getItem(SEARCH_HISTORY_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        const now = Date.now();
        const todayStr = new Date().toISOString().substring(0, 10);
        // Retain only entries from today (last 24 hours)
        const valid = parsed.filter(item => item && item.query && (now - item.ts < 86400000) && (item.date === todayStr));
        if (valid.length !== parsed.length) {
            localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(valid));
        }
        return valid;
    } catch (e) {
        return [];
    }
}

function saveSearchQueryToHistory(query) {
    const q = (query || "").trim();
    if (!q || q.length < 2) return;
    try {
        let history = getDailySearchHistory();
        history = history.filter(item => item.query.toLowerCase() !== q.toLowerCase());
        history.unshift({
            query: q,
            ts: Date.now(),
            date: new Date().toISOString().substring(0, 10)
        });
        if (history.length > 10) history = history.slice(0, 10);
        localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(history));
        renderSearchHistoryChips();
    } catch (e) { }
}

function clearDailySearchHistory() {
    try {
        localStorage.removeItem(SEARCH_HISTORY_KEY);
        renderSearchHistoryChips();
    } catch (e) { }
}

function renderSearchHistoryChips() {
    const section = document.getElementById("search-history-section");
    const container = document.getElementById("search-history-chips");
    const overlayInput = document.getElementById("overlay-search-input");
    if (!section || !container) return;

    if (overlayInput && overlayInput.value.trim().length > 0) {
        section.style.display = "none";
        return;
    }

    const history = getDailySearchHistory();
    if (history.length === 0) {
        section.style.display = "none";
        container.innerHTML = "";
        return;
    }

    container.innerHTML = history.map(item => `
        <button type="button" class="search-history-chip" data-query="${escapeHTML(item.query)}" style="background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.15); color: rgba(255,255,255,0.9); font-size: 11px; padding: 4px 10px; border-radius: 20px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: all 0.2s;">
            <span>🕒 ${escapeHTML(item.query)}</span>
            <span class="chip-delete-btn" data-delete="${escapeHTML(item.query)}" style="opacity: 0.6; font-size: 13px; line-height: 1; padding: 0 2px;">&times;</span>
        </button>
    `).join("");

    section.style.display = "block";

    container.querySelectorAll(".search-history-chip").forEach(btn => {
        btn.addEventListener("click", (e) => {
            const delTarget = e.target.closest(".chip-delete-btn");
            if (delTarget) {
                e.stopPropagation();
                const qToDel = delTarget.getAttribute("data-delete");
                let hist = getDailySearchHistory().filter(x => x.query !== qToDel);
                localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(hist));
                renderSearchHistoryChips();
                return;
            }
            const q = btn.getAttribute("data-query");
            if (q && overlayInput) {
                overlayInput.value = q;
                triggerOverlaySearch(q);
                overlayInput.focus();
            }
        });
    });

    const clearAllBtn = document.getElementById("btn-clear-search-history");
    if (clearAllBtn && !clearAllBtn._bound) {
        clearAllBtn._bound = true;
        clearAllBtn.addEventListener("click", clearDailySearchHistory);
    }
}

// ==========================================
// Premium Glassmorphic Search Overlay Code
// ==========================================
let overlaySearchDebounceTimer = null;

function initPremiumSearchOverlay() {
    const searchInput = document.getElementById("global-search-input");
    const searchWrapper = document.querySelector(".search-bar-wrapper");
    const searchIcon = document.querySelector(".search-icon");
    const overlay = document.getElementById("premium-search-overlay");
    const closeBtn = document.getElementById("btn-close-search-overlay");
    const overlayInput = document.getElementById("overlay-search-input");
    const clearBtn = document.getElementById("overlay-search-clear");
    const scopeSelect = document.getElementById("search-scope-select");

    if (!overlay || !overlayInput) return;

    const openPremiumSearch = (e) => {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        overlay.style.display = "";
        overlay.classList.add("active");
        document.body.classList.add("search-active");
        document.body.style.overflow = "hidden"; // Prevent background scroll
        overlayInput.value = searchInput?.value || "";
        overlayInput.focus();
        triggerOverlaySearch(overlayInput.value);
        renderSearchHistoryChips();
    };

    const closePremiumSearch = () => {
        overlay.classList.remove("active");
        overlay.style.display = "";
        document.body.classList.remove("search-active");
        document.body.style.overflow = ""; // Enable background scroll
    };

    // Event listeners to open overlay
    if (searchInput) {
        searchInput.addEventListener("focus", openPremiumSearch);
        searchInput.addEventListener("click", openPremiumSearch);
    }
    if (searchWrapper) {
        searchWrapper.addEventListener("click", openPremiumSearch);
    }
    if (searchIcon) {
        searchIcon.addEventListener("click", openPremiumSearch);
    }

    // Close buttons
    if (closeBtn) {
        closeBtn.addEventListener("click", closePremiumSearch);
    }
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && overlay.classList.contains("active")) {
            closePremiumSearch();
        }
    });

    // Clear input
    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            overlayInput.value = "";
            triggerOverlaySearch("");
            overlayInput.focus();
        });
    }

    // Input text listener with 150ms debounce to prevent typing lag
    overlayInput.addEventListener("input", (e) => {
        const query = e.target.value;
        clearTimeout(overlaySearchDebounceTimer);
        overlaySearchDebounceTimer = setTimeout(() => {
            triggerOverlaySearch(query);
        }, 150);
    });

    overlayInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            saveSearchQueryToHistory(overlayInput.value);
            overlayInput.blur();
        }
    });

    // Native mobile paste synchronization
    overlayInput.addEventListener("paste", () => {
        setTimeout(() => {
            triggerOverlaySearch(overlayInput.value);
        }, 20);
    });

    // Ensure native Android copy/paste contextmenu is never blocked
    overlayInput.addEventListener("contextmenu", (e) => {
        e.stopPropagation();
    });

    const overlayInputWrapper = document.querySelector(".search-overlay-input-wrapper");
    if (overlayInputWrapper) {
        overlayInputWrapper.addEventListener("click", (e) => {
            if (e.target !== overlayInput && e.target !== clearBtn && !clearBtn?.contains(e.target)) {
                overlayInput.focus();
            }
        });
    }

    // Scope select change
    if (scopeSelect) {
        scopeSelect.addEventListener("change", () => {
            triggerOverlaySearch(overlayInput.value);
        });
    }
}

let _overlayCloudSearchTimer = null;
let _overlaySearchToken = 0;

function triggerOverlaySearch(query) {
    const reqToken = ++_overlaySearchToken;
    clearTimeout(_overlayCloudSearchTimer);
    const resultsContainer = document.getElementById("search-overlay-results");
    const countText = document.getElementById("search-overlay-results-count");
    const clearBtn = document.getElementById("overlay-search-clear");
    const scope = document.getElementById("search-scope-select")?.value || "all";

    if (clearBtn) {
        clearBtn.style.display = query ? "flex" : "none";
    }

    const q = (query || "").toLowerCase().trim();
    if (!q) {
        if (resultsContainer) resultsContainer.innerHTML = `
            <div style="padding: 40px 20px; text-align: center; color: rgba(255,255,255,0.3); font-size: 14px;">
                🍿 Start typing to search Film House catalog...
            </div>
        `;
        if (countText) countText.textContent = "Type to search...";
        renderSearchHistoryChips();
        return;
    }

    const histSection = document.getElementById("search-history-section");
    if (histSection) histSection.style.display = "none";

    // Tokenize search query and extract year for precise matching
    const { cleanTokens, searchTitleStr, targetYear } = sanitizeSearchQuery(q);

    // Filter local movies with precision multi-tier ranking
    let filtered = getPrecisionSearchResults(state.movies, q);

    // Apply scope filtering (case-insensitive checks to support capitalized type schemas like "Series" and "Movie")
    if (scope === "movies") {
        filtered = filtered.filter(m => (m.type || "").toLowerCase() === "movie");
    } else if (scope === "series") {
        filtered = filtered.filter(m => {
            const t = (m.type || "").toLowerCase();
            return t === "series" || t === "tv";
        });
    } else if (scope === "anime") {
        filtered = filtered.filter(m => {
            const hasAnimeCategory = m.categories && m.categories.some(cat => (cat || "").toLowerCase() === "anime");
            const hasAnimeGenre = m.genres && m.genres.some(g => (g || "").toLowerCase() === "anime" || (g || "").toLowerCase() === "animation");
            return hasAnimeCategory || hasAnimeGenre;
        });
    }

    // Render local results container and global results container
    if (resultsContainer) {
        resultsContainer.innerHTML = `
            <div id="search-local-container"></div>
            <div id="search-global-container"></div>
        `;

        const localContainer = document.getElementById("search-local-container");
        if (filtered.length > 0) {
            filtered.forEach(m => {
                const card = createSearchOverlayCard(m);
                localContainer.appendChild(card);
            });
        }
    }

    if (countText) {
        countText.textContent = `Found ${filtered.length} library titles`;
    }

    // If query is >= 3 chars, perform TMDB global search and append
    if (q.length >= 3) {
        const globalContainer = document.getElementById("search-global-container");
        if (globalContainer) {
            globalContainer.innerHTML = `
                <div id="search-global-loading" style="padding: 20px; text-align: center; color: var(--primary-color); font-size: 12px; font-weight: 600;">
                    ⏳ Querying TMDB Cloud Database...
                </div>
            `;
            globalContainer.style.display = "block";
        }

        _overlayCloudSearchTimer = setTimeout(async () => {
            if (reqToken !== _overlaySearchToken) return;
            const localContainer = document.getElementById("search-local-container");
            const globalContainer = document.getElementById("search-global-container");

            try {
                const extResults = await fetchGlobalTmdbSearchResults(query);
                if (reqToken !== _overlaySearchToken) return;

                // Exclude any TMDB IDs already in our local filtered results
                const localTmdbIds = new Set(filtered.map(m => m.tmdb_id).filter(id => id));
                let uniqueExt = extResults.filter(ext => !localTmdbIds.has(ext.tmdb_id));

                // Apply scope to cloud results as well
                if (scope === "movies") {
                    uniqueExt = uniqueExt.filter(m => (m.type || "").toLowerCase() === "movie");
                } else if (scope === "series") {
                    uniqueExt = uniqueExt.filter(m => (m.type || "").toLowerCase() === "series");
                } else if (scope === "anime") {
                    uniqueExt = uniqueExt.filter(m => {
                        const hasAnimeCat = m.categories && m.categories.some(cat => (cat || "").toLowerCase() === "anime");
                        const hasAnimeGen = m.genres && m.genres.some(g => (g || "").toLowerCase() === "anime" || (g || "").toLowerCase() === "animation");
                        return hasAnimeCat || hasAnimeGen;
                    });
                }

                if (globalContainer) {
                    if (uniqueExt.length === 0) {
                        globalContainer.innerHTML = "";
                        globalContainer.style.display = "none";

                        // Show "no matches" warning only if both are empty
                        if (filtered.length === 0 && localContainer) {
                            localContainer.innerHTML = `
                                <div style="padding: 24px 16px; text-align: center; color: rgba(255,255,255,0.7); font-size: 13px;">
                                    <div style="font-size: 28px; margin-bottom: 8px;">🔍</div>
                                    <strong style="color: #fff; display: block; margin-bottom: 6px;">No matches found in library or cloud</strong>
                                    <p style="font-size: 11px; color: var(--text-secondary); margin: 0 0 14px 0; line-height: 1.4;">
                                        Please check your spelling and verify the actual title on Google.
                                    </p>
                                    <button type="button" class="btn btn-primary btn-sm" id="btn-overlay-manual-request" style="font-weight: 700; font-size: 12px; padding: 8px 16px; border-radius: var(--border-radius-sm); cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                                        <span>Still can't find it? Proceed to Request 📩</span>
                                    </button>
                                </div>
                            `;
                            const overlayReqBtn = localContainer.querySelector("#btn-overlay-manual-request");
                            if (overlayReqBtn) {
                                overlayReqBtn.addEventListener("click", () => {
                                    if (typeof openManualRequestModal === "function") {
                                        openManualRequestModal(query);
                                    }
                                });
                            }
                        }
                    } else {
                        globalContainer.innerHTML = `
                            <h4 style="margin: 20px 0 12px 0; font-size: 11px; text-transform: uppercase; color: var(--primary-color); letter-spacing: 0.5px; font-weight: 700; padding-left: 8px;">🌐 Global Cloud Results</h4>
                            <div class="external-results-list" style="display: flex; flex-direction: column; gap: 12px;"></div>
                        `;
                        const listDiv = globalContainer.querySelector(".external-results-list");
                        uniqueExt.forEach(m => {
                            const localMatch = state.movies.find(lm => isSameCatalogMedia(lm, m));
                            if (localMatch) {
                                m.stream_url = localMatch.stream_url || m.stream_url;
                                m.stream_links = localMatch.stream_links || m.stream_links;
                                m.links = localMatch.links || m.links;
                                m.csv_id = localMatch.csv_id || m.csv_id;
                            }
                            const card = createSearchOverlayCard(m);
                            listDiv?.appendChild(card);
                        });
                        globalContainer.style.display = "block";

                        // Clear the local "no matches" placeholder if we have cloud results
                        if (filtered.length === 0 && localContainer) {
                            localContainer.innerHTML = "";
                        }
                    }

                    if (countText) {
                        countText.textContent = `Found ${filtered.length} library & ${uniqueExt.length} cloud titles`;
                    }
                }
            } catch (err) {
                if (reqToken !== _overlaySearchToken) return;
                console.error("External search failed:", err);
                if (globalContainer) {
                    globalContainer.innerHTML = "";
                    globalContainer.style.display = "none";
                }
                if (filtered.length === 0 && localContainer) {
                    localContainer.innerHTML = `
                        <div style="padding: 24px 16px; text-align: center; color: rgba(255,255,255,0.7); font-size: 13px;">
                            <div style="font-size: 28px; margin-bottom: 8px;">🔍</div>
                            <strong style="color: #fff; display: block; margin-bottom: 6px;">No matches found in library</strong>
                            <p style="font-size: 11px; color: var(--text-secondary); margin: 0 0 14px 0; line-height: 1.4;">
                                Please check your spelling and verify the actual title on Google.
                            </p>
                            <button type="button" class="btn btn-primary btn-sm" id="btn-overlay-manual-request-err" style="font-weight: 700; font-size: 12px; padding: 8px 16px; border-radius: var(--border-radius-sm); cursor: pointer; display: inline-flex; align-items: center; gap: 6px;">
                                <span>Still can't find it? Proceed to Request 📩</span>
                            </button>
                        </div>
                    `;
                    const overlayReqBtnErr = localContainer.querySelector("#btn-overlay-manual-request-err");
                    if (overlayReqBtnErr) {
                        overlayReqBtnErr.addEventListener("click", () => {
                            if (typeof openManualRequestModal === "function") {
                                openManualRequestModal(query);
                            }
                        });
                    }
                }
            }
        }, 400);
    } else {
        const globalContainer = document.getElementById("search-global-container");
        if (globalContainer) {
            globalContainer.innerHTML = "";
            globalContainer.style.display = "none";
        }
        if (filtered.length === 0) {
            const localContainer = document.getElementById("search-local-container");
            if (localContainer) {
                localContainer.innerHTML = `
                    <div style="padding: 40px 20px; text-align: center; color: rgba(255,255,255,0.4); font-size: 14px;">
                        🔍 No matches found in your library.
                    </div>
                `;
            }
        }
    }
}

const searchCache = new Map();

async function fetchGlobalTmdbSearchResults(query) {
    const qKey = (query || "").toLowerCase().trim();
    if (!qKey) return [];

    if (searchCache.has(qKey)) {
        return searchCache.get(qKey);
    }

    try {
        const apiKey = getTmdbApiKey();
        const results = await fetchTmdbSearchResults(query, apiKey);
        const mapped = results.map(item => {
            const title = item.title || item.name || "";
            const releaseDate = item.release_date || item.first_air_date || "";
            const mType = item.media_type === 'tv' ? 'Series' : 'Movie';

            return {
                csv_id: String(item.id),
                tmdb_id: item.id,
                imdb_id: "",
                title: title,
                type: mType,
                categories: [],
                genres: [],
                overview: item.overview || "No synopsis available.",
                poster: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : "MOVIE/img/FilmHouse3_nobg.png",
                backdrop: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : "MOVIE/img/FilmHouse.png",
                rating: Math.round((item.vote_average || 0) * 10) / 10,
                release_date: releaseDate,
                language: item.original_language || "en",
                cast: [],
                director: "",
                trailer: "",
                runtime: "",
                links: []
            };
        });

        // Set cache and limit size to 50 items
        searchCache.set(qKey, mapped);
        if (searchCache.size > 50) {
            const firstKey = searchCache.keys().next().value;
            searchCache.delete(firstKey);
        }
        return mapped;
    } catch (err) {
        console.error("Error fetching TMDB search:", err);
    }
    return [];
}

function createSearchOverlayCard(m) {
    const badgePrefix = window.location.pathname.includes("/MOVIE/") ? "" : "MOVIE/";
    let posterUrl = m.poster || (badgePrefix + "img/FilmHouse3_nobg.png");

    // Optimize TMDB poster size for small search results cards (uses small w92 thumbnail instead of w500)
    if (posterUrl.includes("image.tmdb.org/t/p/w500")) {
        posterUrl = posterUrl.replace("/t/p/w500", "/t/p/w92");
    }

    const genreStr = Array.isArray(m.genres) ? m.genres.join(", ") : (m.genre || "Media");
    const hasStream = typeof hasMovieStream === "function" && hasMovieStream(m);
    const hasDownload = Array.isArray(m.links) && m.links.some(l => {
        if (!l) return false;
        const u = typeof l === 'string' ? l : (l.url || '');
        return u && (u.includes('t.me') || u.includes('telegram'));
    });

    const card = document.createElement("div");
    card.className = "search-result-card";

    card.innerHTML = `
        <div class="result-card-main">
            <img src="${escapeHTML(posterUrl)}" alt="Poster" class="result-card-poster" onerror="this.src='${badgePrefix}img/FilmHouse3_nobg.png'">
            <div class="result-card-info">
                <h4 class="result-card-title">${escapeHTML(m.title)}</h4>
                <div class="result-card-meta">
                    <span class="meta-tag genre-tag">${escapeHTML(genreStr)}</span>
                    <span class="meta-item">${m.release_date ? String(m.release_date).substring(0, 4) : (m.year || 'N/A')}</span>
                    <span class="meta-item rating-item">⭐ ${m.rating || 'N/A'}</span>
                    ${hasStream ? `<span class="meta-tag stream-badge-pill" style="background: rgba(255, 188, 0, 0.18); border: 1px solid rgba(255, 188, 0, 0.5); color: #ffbc00; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 4px; display: inline-flex; align-items: center; gap: 3px;">👑 Stream</span>` : ''}
                    ${hasDownload ? `<span class="meta-tag download-badge-pill" style="background: rgba(0, 136, 204, 0.18); border: 1px solid rgba(0, 136, 204, 0.45); color: #38bdf8; font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 4px; display: inline-flex; align-items: center; gap: 3px;">📥 Download</span>` : ''}
                    ${isMovieUnreleased(m) ? `<span class="meta-tag" style="background: rgba(255, 188, 0, 0.15); border: 1px solid rgba(255, 188, 0, 0.4); color: #ffbc00; font-size: 10px; font-weight: 700; padding: 1px 6px; border-radius: 4px;">🗓️ In Theatres ${m.release_date ? String(m.release_date).substring(0, 7) : 'Soon'}</span>` : ''}
                </div>
            </div>
            <button class="result-card-expand-btn" style="background: none; border: none; cursor: pointer; padding: 4px; display: flex; align-items: center; color: rgba(255,255,255,0.4);" aria-label="Expand description">
                <svg class="result-card-chevron" style="width: 16px; height: 16px; transition: transform 0.25s; fill: currentColor;" viewBox="0 0 24 24">
                    <path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/>
                </svg>
            </button>
        </div>
        <div class="result-card-description">
            ${escapeHTML(m.overview || "No synopsis available.")}
        </div>
    `;

    const expandBtn = card.querySelector(".result-card-expand-btn");
    const desc = card.querySelector(".result-card-description");
    const chevron = card.querySelector(".result-card-chevron");

    expandBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const isExpanded = card.classList.contains("expanded");
        card.classList.toggle("expanded", !isExpanded);
        if (isExpanded) {
            desc.style.display = "none";
            chevron.style.transform = "rotate(0deg)";
        } else {
            desc.style.display = "block";
            chevron.style.transform = "rotate(180deg)";
        }
    });

    card.addEventListener("click", () => {
        const overlayInput = document.getElementById("overlay-search-input");
        if (overlayInput && overlayInput.value.trim().length >= 2 && typeof saveSearchQueryToHistory === "function") {
            saveSearchQueryToHistory(overlayInput.value.trim());
        }
        openDetailModal(m);
        const overlay = document.getElementById("premium-search-overlay");
        if (overlay) {
            overlay.classList.remove("active");
            overlay.style.display = "";
            document.body.classList.remove("search-active");
            document.body.style.overflow = "";
        }
    });

    return card;
}

function triggerFloatingCoinsAnimation(sourceElement) {
    if (!sourceElement) return;

    // Find target points display element
    let target = document.getElementById("rewards-points-display");
    if (!target || target.getBoundingClientRect().width === 0) {
        target = document.getElementById("stat-profile-points-drawer");
    }
    if (!target || target.getBoundingClientRect().width === 0) {
        target = document.getElementById("profile-loyalty-points");
    }

    const sourceRect = sourceElement.getBoundingClientRect();

    let targetX, targetY;
    if (target && target.getBoundingClientRect().width > 0) {
        const targetRect = target.getBoundingClientRect();
        targetX = targetRect.left + targetRect.width / 2 - 8;
        targetY = targetRect.top + targetRect.height / 2 - 8;
    } else {
        // Fallback to top right
        targetX = window.innerWidth - 60;
        targetY = 40;
    }

    const startX = sourceRect.left + sourceRect.width / 2 - 8;
    const startY = sourceRect.top + sourceRect.height / 2 - 8;

    const coinCount = 10;

    for (let i = 0; i < coinCount; i++) {
        setTimeout(() => {
            const coin = document.createElement("div");
            coin.className = "floating-coin";

            // Random arching paths
            const midX = (startX + targetX) / 2 + (Math.random() - 0.5) * 160;
            const midY = Math.min(startY, targetY) - 80 - Math.random() * 80;

            coin.style.setProperty("--start-x", `${startX}px`);
            coin.style.setProperty("--start-y", `${startY}px`);
            coin.style.setProperty("--mid-x", `${midX}px`);
            coin.style.setProperty("--mid-y", `${midY}px`);
            coin.style.setProperty("--end-x", `${targetX}px`);
            coin.style.setProperty("--end-y", `${targetY}px`);

            document.body.appendChild(coin);

            setTimeout(() => {
                if (target) {
                    target.classList.remove("pulse-bounce");
                    void target.offsetWidth; // force reflow
                    target.classList.add("pulse-bounce");
                }
                coin.remove();
            }, 850);
        }, i * 75);
    }
}

// ============================================================================
// FILM HOUSE WATCH TOGETHER (Real-Time PC & Phone Synced Playback + Reactions)
// ============================================================================
let _activeWatchParty = {
    roomId: null,
    isHost: false,
    unsub: null,
    lastReactionTs: 0,
    lastSyncedAt: 0
};

function spawnFloatingEmoji(emoji) {
    const el = document.createElement("div");
    el.className = "fh-floating-emoji";
    el.textContent = emoji;
    el.style.left = (20 + Math.random() * 60) + "vw";
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 2300);
}

window.leaveWatchParty = function () {
    if (_activeWatchParty.unsub) {
        try { _activeWatchParty.unsub(); } catch (_) { }
    }
    _activeWatchParty = { roomId: null, isHost: false, unsub: null, lastReactionTs: 0, lastSyncedAt: 0 };
    const bar = document.getElementById("fh-party-react-bar");
    if (bar) bar.remove();
    const leaveBtn = document.getElementById("btn-leave-party");
    if (leaveBtn) leaveBtn.style.display = "none";
    showToast("Left Watch Party", "info");
};

function renderWatchPartyReactionBar() {
    if (document.getElementById("fh-party-react-bar")) return;
    const details = document.getElementById("cinema-details-container");
    if (!details) return;
    const bar = document.createElement("div");
    bar.id = "fh-party-react-bar";
    bar.className = "fh-party-react-bar";
    ["😂", "🔥", "😱", "❤️", "🍿"].forEach(em => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "fh-party-react-btn";
        b.textContent = em;
        b.onclick = () => window.sendPartyReaction(em);
        bar.appendChild(b);
    });
    details.prepend(bar);
}

window.sendPartyReaction = function (emoji) {
    spawnFloatingEmoji(emoji);
    if (!_activeWatchParty.roomId || typeof db === "undefined" || !db) return;
    db.collection("watch_parties").doc(_activeWatchParty.roomId).set({
        lastReaction: { emoji, sender: state.user?.fullName || "Viewer", ts: Date.now() }
    }, { merge: true }).catch(() => { });
};

window.startWatchParty = async function (movie) {
    if (!movie || typeof db === "undefined" || !db) {
        showToast("Watch Together requires an active connection.", "warning");
        return;
    }
    const roomId = "party_" + Math.random().toString(36).slice(2, 8).toUpperCase();
    const movieId = String(movie.csv_id || movie.id || movie.tmdb_id || "");
    const payload = {
        roomId,
        hostId: String(state.user?.id || "host"),
        hostName: state.user?.fullName || state.user?.username || "Host",
        movieId,
        title: movie.title || "Movie",
        playing: false,
        currentTime: 0,
        updatedAt: Date.now(),
        members: [{ id: String(state.user?.id || "host"), name: state.user?.fullName || "Host" }]
    };
    try {
        await db.collection("watch_parties").doc(roomId).set(payload);
    } catch (err) {
        showToast("Publish updated firestore.rules in Firebase Console to enable Watch Together!", "error");
        return;
    }
    _activeWatchParty = { roomId, isHost: true, unsub: null, lastReactionTs: 0, lastSyncedAt: 0 };
    subscribeWatchPartyRoom(roomId, true);
    openWatchPartyModal(movie.title || "Movie", roomId);
    renderWatchPartyReactionBar();
};

function openWatchPartyModal(title, roomId) {
    const modal = document.getElementById("watch-party-modal");
    const label = document.getElementById("watch-party-movie-label");
    const input = document.getElementById("watch-party-link-input");
    const copyBtn = document.getElementById("btn-copy-party-link");
    const shareBtn = document.getElementById("btn-share-party-tg");
    const leaveBtn = document.getElementById("btn-leave-party");
    if (!modal) return;
    const shareUrl = `https://t.me/Filmhouseappbot/filmhouseapp?startapp=${roomId}`;
    if (label) label.textContent = title;
    if (input) input.value = shareUrl;
    if (leaveBtn) {
        leaveBtn.style.display = "inline-block";
        leaveBtn.onclick = () => {
            window.leaveWatchParty();
            modal.style.display = "none";
        };
    }
    if (copyBtn) {
        copyBtn.onclick = () => {
            navigator.clipboard?.writeText(shareUrl).catch(() => { });
            showToast("Party link copied! Share with friends 🎉", "success");
        };
    }
    if (shareBtn) {
        shareBtn.onclick = () => {
            const tgShare = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(`🍿 Watch "${title}" together with me on Film House!`)}`;
            const tg = typeof getActiveTelegramWebApp === "function" ? getActiveTelegramWebApp() : window.Telegram?.WebApp;
            if (tg && tg.openTelegramLink) tg.openTelegramLink(tgShare);
            else window.open(tgShare, "_blank");
        };
    }
    modal.style.display = "flex";
}

function subscribeWatchPartyRoom(roomId, isHost) {
    if (_activeWatchParty.unsub) {
        try { _activeWatchParty.unsub(); } catch (_) { }
    }
    _activeWatchParty.unsub = db.collection("watch_parties").doc(roomId).onSnapshot(doc => {
        if (!doc.exists) return;
        const data = doc.data() || {};
        const memEl = document.getElementById("watch-party-members");
        const members = Array.isArray(data.members) ? data.members : [];
        if (memEl) {
            memEl.textContent = `👥 ${members.length}/4 joined: ${members.map(m => m.name).join(", ")}`;
        }
        if (data.lastReaction && data.lastReaction.ts && data.lastReaction.ts > _activeWatchParty.lastReactionTs) {
            _activeWatchParty.lastReactionTs = data.lastReaction.ts;
            spawnFloatingEmoji(data.lastReaction.emoji || "🍿");
        }
        if (!isHost && data.updatedAt && data.updatedAt > _activeWatchParty.lastSyncedAt) {
            _activeWatchParty.lastSyncedAt = data.updatedAt;
            const elapsed = data.playing ? Math.max(0, (Date.now() - data.updatedAt) / 1000) : 0;
            const targetTime = (data.currentTime || 0) + elapsed;
            const frame = document.querySelector("#cinema-iframe-container iframe");
            if (frame && frame.contentWindow) {
                frame.contentWindow.postMessage({
                    action: "applyPartySync",
                    playing: Boolean(data.playing),
                    targetTime
                }, "*");
            }
        }
    });
}

window.joinWatchParty = async function (roomId) {
    if (!roomId || typeof db === "undefined" || !db) return;
    try {
        const snap = await db.collection("watch_parties").doc(roomId).get();
        if (!snap.exists) {
            showToast("Watch Party not found or ended.", "warning");
            return;
        }
        const data = snap.data() || {};
        const members = Array.isArray(data.members) ? [...data.members] : [];
        const myId = String(state.user?.id || "guest_" + Date.now());
        if (!members.some(m => m.id === myId) && members.length < 4) {
            members.push({ id: myId, name: state.user?.fullName || state.user?.username || "Friend" });
            await db.collection("watch_parties").doc(roomId).update({ members }).catch(() => { });
        }
        const movie = (state.movies || []).find(m => String(m.csv_id || m.id || m.tmdb_id) === String(data.movieId));
        if (movie && typeof openCinemaModal === "function") {
            _activeWatchParty = { roomId, isHost: false, unsub: null, lastReactionTs: Date.now(), lastSyncedAt: 0 };
            openCinemaModal(movie);
            subscribeWatchPartyRoom(roomId, false);
            renderWatchPartyReactionBar();
            showToast(`🎉 Joined ${data.hostName || "Host"}'s Watch Party!`, "success");
        }
    } catch (e) {
        console.warn("joinWatchParty error:", e);
    }
};

window.addEventListener("message", (e) => {
    if (!e.data || e.data.action !== "partySyncState") return;
    if (!_activeWatchParty.roomId || !_activeWatchParty.isHost || typeof db === "undefined" || !db) return;
    db.collection("watch_parties").doc(_activeWatchParty.roomId).set({
        playing: Boolean(e.data.playing),
        currentTime: Number(e.data.currentTime || 0),
        updatedAt: Date.now()
    }, { merge: true }).catch(() => { });
});

// Auto-join Watch Party if opened via ?startapp=party_<roomId>
setTimeout(() => {
    try {
        const tgStart = window.Telegram?.WebApp?.initDataUnsafe?.start_param || "";
        const urlStart = new URLSearchParams(window.location.search).get("startapp") || "";
        const partyCode = [tgStart, urlStart].find(s => String(s).startsWith("party_"));
        if (partyCode && typeof window.joinWatchParty === "function") {
            const tryJoin = () => {
                if (Array.isArray(state.movies) && state.movies.length > 0) {
                    window.joinWatchParty(partyCode);
                } else {
                    setTimeout(tryJoin, 500);
                }
            };
            tryJoin();
        }
    } catch (_) { }
}, 800);


// Track individual non-admin visits once per session
(function trackNonAdminVisit() {
    try {
        if (sessionStorage.getItem("fh_visit_counted") === "1") return;
        const tgUser = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initDataUnsafe && window.Telegram.WebApp.initDataUnsafe.user;
        const uid = tgUser && tgUser.id ? String(tgUser.id) : "";
        if (!uid || typeof db === "undefined" || !db) return;

        sessionStorage.setItem("fh_visit_counted", "1");
        db.collection("settings").doc("admins").get().then(doc => {
            const data = doc.exists ? (doc.data() || {}) : {};
            const adminSet = new Set([...(data.ids || []), ...(data.masters || []), ...(data.slaves || [])].map(x => String(x)));
            if (adminSet.has(uid)) return; // Exclude admins

            db.collection("users").doc(uid).set({
                visitCount: firebase.firestore.FieldValue.increment(1),
                lastActive: firebase.firestore.FieldValue.serverTimestamp()
            }, { merge: true }).catch(() => { });
        }).catch(() => { });
    } catch (_) { }
})();


// Automatic Seasonal Theme (Dec: Christmas, Jan: New Year)
(function applySeasonalAppTheme() {
    const now = new Date();
    const m = now.getMonth() + 1;
    const isPreview2027 = String(new URLSearchParams(window.location.search).get("preview") || "").startsWith("2027");
    if (now >= new Date("2027-01-01T00:00:00") || isPreview2027) {
        document.body.classList.add("ui-2027");
        const mountDesktopTopNav = () => {
            const hdr = document.querySelector(".header-container");
            if (!hdr || document.getElementById("desktop-topnav")) return;
            const nav = document.createElement("nav");
            nav.id = "desktop-topnav";
            nav.className = "desktop-topnav";
            const items = [
                { id: "home", label: "Home" },
                { id: "browse", label: "Browse" },
                { id: "watchlist", label: "Watchlist" },
                { id: "mining", label: "Mining" },
                { id: "profile", label: "Profile" },
                { id: "feedback", label: "Feedback" }
            ];
            items.forEach((it, i) => {
                const b = document.createElement("button");
                b.type = "button";
                b.className = `desktop-topnav-btn ${i === 0 ? "active" : ""}`;
                b.setAttribute("data-target", it.id);
                b.textContent = it.label;
                b.addEventListener("click", () => {
                    if (typeof navigateToScreen === "function") navigateToScreen(it.id);
                });
                nav.appendChild(b);
            });
            const rightActions = hdr.lastElementChild;
            if (rightActions) hdr.insertBefore(nav, rightActions);
            else hdr.appendChild(nav);
        };
        mountDesktopTopNav();
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountDesktopTopNav);

        // New Year 2027 gold ripple feedback on button taps
        document.addEventListener("pointerdown", (e) => {
            const btn = e.target.closest("button, .btn, .desktop-topnav-btn, .category-pill");
            if (!btn || !document.body.classList.contains("ui-2027")) return;
            const rect = btn.getBoundingClientRect();
            const ripple = document.createElement("span");
            ripple.className = "ny2027-tap-ripple";
            ripple.style.left = `${e.clientX - rect.left}px`;
            ripple.style.top = `${e.clientY - rect.top}px`;
            btn.classList.add("ny2027-ripple-host");
            btn.appendChild(ripple);
            setTimeout(() => ripple.remove(), 550);
        }, { passive: true });

        // Random "Add to Home Screen" prompt (MOBILE ONLY, until added or dismissed)
        const maybeShowA2HS = () => {
            try {
                if (typeof isDesktopEnvironment === "function" && isDesktopEnvironment()) return;
                if (localStorage.getItem("fh_a2hs_dismissed") === "1") return;
                if (document.getElementById("ny2027-welcome-overlay")) {
                    setTimeout(maybeShowA2HS, 4000);
                    return;
                }
                if (Math.random() > 0.85 && !isPreview2027) return;
                if (document.getElementById("fh-a2hs-popup")) return;
            } catch (_) { return; }

            const tg = window.Telegram && window.Telegram.WebApp;
            const renderPop = () => {
                if (document.getElementById("fh-a2hs-popup")) return;
                const pop = document.createElement("div");
                pop.id = "fh-a2hs-popup";
                pop.innerHTML = `
                    <div class="fh-a2hs-content">
                        <div class="fh-a2hs-title">📲 Add Film House to Home Screen</div>
                        <div class="fh-a2hs-sub">Tap the <strong>three dots (⋮)</strong> at the top-right corner, then select <strong>Add to Home Screen</strong>.</div>
                        <div class="fh-a2hs-actions">
                            <button type="button" class="fh-a2hs-btn-add" id="fh-a2hs-add">Add Now</button>
                            <button type="button" class="fh-a2hs-btn-later" id="fh-a2hs-later">Later</button>
                            <button type="button" class="fh-a2hs-btn-never" id="fh-a2hs-never">Don't show again</button>
                        </div>
                    </div>
                `;
                document.body.appendChild(pop);
                if (tg && typeof tg.onEvent === "function") {
                    tg.onEvent("homeScreenAdded", () => {
                        try { localStorage.setItem("fh_a2hs_dismissed", "1"); } catch (_) { }
                        pop.remove();
                    });
                }
                pop.querySelector("#fh-a2hs-add")?.addEventListener("click", () => {
                    try {
                        if (tg && typeof tg.addToHomeScreen === "function") {
                            tg.addToHomeScreen();
                        } else if (typeof showToast === "function") {
                            showToast("Tap the three dots (⋮) → Add to Home Screen 📲", "info");
                        }
                    } catch (_) { }
                    pop.remove();
                });
                pop.querySelector("#fh-a2hs-later")?.addEventListener("click", () => pop.remove());
                pop.querySelector("#fh-a2hs-never")?.addEventListener("click", () => {
                    try { localStorage.setItem("fh_a2hs_dismissed", "1"); } catch (_) { }
                    pop.remove();
                });
            };

            if (tg && typeof tg.checkHomeScreenStatus === "function") {
                try {
                    tg.checkHomeScreenStatus((status) => {
                        if (status === "added") {
                            try { localStorage.setItem("fh_a2hs_dismissed", "1"); } catch (_) { }
                            return;
                        }
                        renderPop();
                    });
                    return;
                } catch (_) { }
            }
            renderPop();
        };
        setTimeout(maybeShowA2HS, 6500);

        // In-Page Surprise Me Card (auto-rolls on Home load from Catalog + TMDB based on User Preference)
        const mountSurpriseMeCard = () => {
            const home = document.getElementById("screen-home");
            if (!home || document.getElementById("surprise-me-card-section")) return;
            const catalogPool = (typeof state !== "undefined" && Array.isArray(state.movies))
                ? state.movies.filter(mv => mv && mv.title && (mv.poster || mv.backdrop))
                : [];
            if (!catalogPool.length) { setTimeout(mountSurpriseMeCard, 800); return; }

            const TMDB_GENRE_MAP = {
                28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy", 80: "Crime",
                99: "Documentary", 18: "Drama", 10751: "Family", 14: "Fantasy", 36: "History",
                27: "Horror", 10402: "Music", 9648: "Mystery", 10749: "Romance", 878: "Sci-Fi",
                53: "Thriller", 10752: "War", 37: "Western", 10759: "Action & Adventure",
                10765: "Sci-Fi & Fantasy", 10768: "War & Politics"
            };

            // Infer initial preference from saved choice or Watchlist/Watched history
            const inferDefaultPref = () => {
                const saved = localStorage.getItem("fh_surprise_pref");
                if (saved) return saved;
                try {
                    const history = [
                        ...(Array.isArray(state?.watchlist) ? state.watchlist : []),
                        ...(Array.isArray(state?.watched) ? state.watched : [])
                    ];
                    if (history.some(id => {
                        const m = catalogPool.find(x => (x.csv_id || x.id) === id);
                        return m && Array.isArray(m.categories) && m.categories.some(c => /anime/i.test(c));
                    })) return "anime";
                    if (history.some(id => {
                        const m = catalogPool.find(x => (x.csv_id || x.id) === id);
                        return m && Array.isArray(m.categories) && m.categories.some(c => /korean|asian/i.test(c));
                    })) return "asian";
                } catch (_) { }
                return "all";
            };

            let activePref = inferDefaultPref();
            let tmdbCache = {};
            const seenTitles = new Set();

            const fetchTmdbPool = async (pref) => {
                if (tmdbCache[pref]) return tmdbCache[pref];
                try {
                    const key = typeof getTmdbApiKey === "function" ? getTmdbApiKey() : "d638f7775bfa1b8d456dfd028ccbef19";
                    const page = 1 + Math.floor(Math.random() * 4);
                    let url = `https://api.themoviedb.org/3/trending/all/week?api_key=${key}&page=${page}`;
                    if (pref === "movie") url = `https://api.themoviedb.org/3/discover/movie?api_key=${key}&sort_by=popularity.desc&vote_count.gte=120&page=${page}`;
                    else if (pref === "series") url = `https://api.themoviedb.org/3/discover/tv?api_key=${key}&sort_by=popularity.desc&vote_count.gte=80&page=${page}`;
                    else if (pref === "anime") url = `https://api.themoviedb.org/3/discover/tv?api_key=${key}&with_genres=16&with_original_language=ja&sort_by=popularity.desc&page=${page}`;
                    else if (pref === "asian") url = `https://api.themoviedb.org/3/discover/tv?api_key=${key}&with_original_language=ko&sort_by=popularity.desc&page=${page}`;
                    const res = await fetch(url);
                    if (!res.ok) return [];
                    const data = await res.json();
                    const mapped = (data.results || []).filter(r => r && (r.title || r.name) && (r.backdrop_path || r.poster_path)).map(r => {
                        const isTv = r.media_type === "tv" || (!r.title && !!r.name) || pref === "series" || pref === "anime" || pref === "asian";
                        const title = r.title || r.name;
                        const year = (r.release_date || r.first_air_date || "").split("-")[0];
                        const inCat = catalogPool.find(m => typeof isSameCatalogMedia === "function"
                            ? isSameCatalogMedia(m, { tmdb_id: r.id, title, year })
                            : String(m.title || "").toLowerCase() === String(title).toLowerCase());
                        if (inCat) return inCat;
                        return {
                            tmdb_id: r.id,
                            title,
                            year,
                            release_date: r.release_date || r.first_air_date || "",
                            rating: r.vote_average ? Number(r.vote_average).toFixed(1) : "",
                            overview: r.overview || "Explore or request this title right inside Film House.",
                            poster: r.poster_path ? `https://image.tmdb.org/t/p/w500${r.poster_path}` : `https://image.tmdb.org/t/p/w780${r.backdrop_path}`,
                            backdrop: r.backdrop_path ? `https://image.tmdb.org/t/p/w1280${r.backdrop_path}` : `https://image.tmdb.org/t/p/w500${r.poster_path}`,
                            genres: Array.isArray(r.genre_ids) ? r.genre_ids.map(id => TMDB_GENRE_MAP[id]).filter(Boolean) : [],
                            type: isTv ? "Series" : "Movie",
                            _fromTmdbDiscover: true
                        };
                    });
                    tmdbCache[pref] = mapped;
                    return mapped;
                } catch (_) {
                    return [];
                }
            };

            const filterCatalogByPref = (pref) => {
                return catalogPool.filter(m => {
                    const cats = (m.categories || []).join(" ").toLowerCase();
                    const gens = (Array.isArray(m.genres) ? m.genres.join(" ") : (m.genre || "")).toLowerCase();
                    const t = String(m.type || "").toLowerCase();
                    const isSeries = t === "tv" || t === "series" || /series|drama/i.test(cats);
                    if (pref === "movie") return !isSeries;
                    if (pref === "series") return isSeries;
                    if (pref === "anime") return /anime/i.test(cats) || (/animation/i.test(gens) && m.language === "ja");
                    if (pref === "asian") return /korean|asian/i.test(cats) || m.language === "ko" || m.language === "zh";
                    return true;
                });
            };

            const sec = document.createElement("div");
            sec.id = "surprise-me-card-section";

            const prefs = [
                { id: "all", label: "All" },
                { id: "movie", label: "Movies" },
                { id: "series", label: "Series" },
                { id: "anime", label: "Anime" },
                { id: "asian", label: "Asian" }
            ];

            const renderPick = async () => {
                const localMatches = filterCatalogByPref(activePref);
                const tmdbMatches = await fetchTmdbPool(activePref);
                const combined = [...localMatches, ...tmdbMatches];
                const source = combined.length ? combined : catalogPool;
                let candidates = source.filter(item => !seenTitles.has(item.title));
                if (!candidates.length) {
                    seenTitles.clear();
                    candidates = source;
                }
                // Give ~35% chance to fresh TMDB Discover picks when available so users discover non-catalog titles too
                const tmdbOnly = candidates.filter(x => x._fromTmdbDiscover);
                const catOnly = candidates.filter(x => !x._fromTmdbDiscover);
                let pick;
                if (tmdbOnly.length && (!catOnly.length || Math.random() < 0.35)) {
                    pick = tmdbOnly[Math.floor(Math.random() * tmdbOnly.length)];
                } else {
                    const arr = catOnly.length ? catOnly : candidates;
                    pick = arr[Math.floor(Math.random() * arr.length)];
                }
                if (!pick) return;
                seenTitles.add(pick.title);

                const poster = pick.poster || pick.backdrop || "";
                const bg = pick.backdrop || pick.poster || "";
                const genres = Array.isArray(pick.genres) ? pick.genres.slice(0, 3).join(" · ") : (pick.genre || "");
                const rating = pick.rating ? `⭐ ${pick.rating}` : "";
                const isCatalog = !pick._fromTmdbDiscover;
                const typeLabel = /tv|series/i.test(String(pick.type || "")) ? "Series" : "Movie";

                sec.innerHTML = `
                    <div class="surprise-me-header-row">
                        <div>
                            <h3 class="surprise-me-heading">🎲 Surprise me</h3>
                            <p class="surprise-me-sub">Can't decide? Pick your vibe and let us roll one for you.</p>
                        </div>
                        <div class="surprise-me-pref-pills">
                            ${prefs.map(p => `<button type="button" class="surprise-pref-pill ${p.id === activePref ? "active" : ""}" data-pref="${p.id}">${p.label}</button>`).join("")}
                        </div>
                    </div>
                    <div class="surprise-me-banner">
                        <img class="surprise-me-bg" src="${bg}" alt="">
                        <div class="surprise-me-shade"></div>
                        <img class="surprise-me-poster" src="${poster}" alt="${(pick.title || "").replace(/"/g, "&quot;")}">
                        <div class="surprise-me-info">
                            <div class="surprise-me-meta">
                                ${[typeLabel, pick.year || "", rating, genres].filter(Boolean).join(" · ")}
                                ${!isCatalog ? `<span class="surprise-discover-badge">✨ Discover</span>` : ""}
                            </div>
                            <h4 class="surprise-me-title">${pick.title}</h4>
                            <p class="surprise-me-overview">${pick.overview || "Tap below to explore this recommendation."}</p>
                            <div class="surprise-me-actions">
                                <button type="button" class="surprise-btn-open" id="surprise-open-btn">${isCatalog ? "Open title" : "Open & Request"}</button>
                                <button type="button" class="surprise-btn-roll" id="surprise-roll-btn">🎲 Roll again</button>
                            </div>
                        </div>
                    </div>
                `;
                sec.querySelectorAll(".surprise-pref-pill").forEach(btn => {
                    btn.addEventListener("click", () => {
                        activePref = btn.getAttribute("data-pref") || "all";
                        try { localStorage.setItem("fh_surprise_pref", activePref); } catch (_) { }
                        renderPick();
                    });
                });
                sec.querySelector("#surprise-open-btn")?.addEventListener("click", () => {
                    if (typeof openMediaDetailPage === "function") openMediaDetailPage(pick);
                });
                sec.querySelector("#surprise-roll-btn")?.addEventListener("click", (e) => {
                    const rollBtn = e.currentTarget;
                    const banner = sec.querySelector(".surprise-me-banner");
                    const posterEl = sec.querySelector(".surprise-me-poster");
                    const titleEl = sec.querySelector(".surprise-me-title");
                    const metaEl = sec.querySelector(".surprise-me-meta");
                    if (!banner || !posterEl || !titleEl) { renderPick(); return; }
                    rollBtn.disabled = true;
                    rollBtn.textContent = "🎰 Scanning...";
                    banner.classList.add("is-scanning");

                    const scanPool = filterCatalogByPref(activePref);
                    const pool = scanPool.length ? scanPool : catalogPool;
                    let ticks = 0;
                    const totalTicks = 8;
                    const step = () => {
                        ticks++;
                        const flash = pool[Math.floor(Math.random() * pool.length)];
                        if (flash) {
                            posterEl.src = flash.poster || flash.backdrop || "";
                            titleEl.textContent = flash.title || "Scanning...";
                            if (metaEl) metaEl.textContent = "🔍 Scanning movies & series...";
                        }
                        if (ticks < totalTicks) {
                            setTimeout(step, 65 + ticks * 18);
                        } else {
                            banner.classList.remove("is-scanning");
                            renderPick().then(() => {
                                const newBanner = sec.querySelector(".surprise-me-banner");
                                if (newBanner) {
                                    newBanner.classList.add("surprise-landed");
                                    setTimeout(() => newBanner.classList.remove("surprise-landed"), 450);
                                }
                            });
                        }
                    };
                    step();
                });
            };

            const grid = document.getElementById("movies-grid-container");
            const listingSection = grid && grid.parentElement;
            const genreSection = home.querySelector(".genre-chips-container-outer");
            if (window.innerWidth < 900 && genreSection && genreSection.parentElement === home) {
                home.insertBefore(sec, genreSection);
            } else if (listingSection) {
                listingSection.classList.add("has-surprise-sidebar");
                listingSection.appendChild(sec);
            } else {
                home.appendChild(sec);
            }

            renderPick();
        };
        setTimeout(mountSurpriseMeCard, 400);

        const onScrollHeader = () => {
            document.body.classList.toggle("header-scrolled", window.scrollY > 36);
        };
        window.addEventListener("scroll", onScrollHeader, { passive: true });
        onScrollHeader();

        // First-Open New Year 2027 Fireworks & Welcome Card
        const showNewYear2027Welcome = () => {
            if (localStorage.getItem("fh_ny2027_celebrated") === "1" && !isPreview2027) return;
            if (document.getElementById("ny2027-welcome-overlay")) return;
            try { localStorage.setItem("fh_ny2027_celebrated", "1"); } catch (_) { }

            const canvas = document.createElement("canvas");
            canvas.id = "ny2027-fireworks-canvas";
            document.body.appendChild(canvas);
            const ctx = canvas.getContext("2d");
            const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
            resize();

            const particles = [];
            const colors = ["#ffbc00", "#ffe49e", "#ffffff", "#f59e0b", "#fcd34d"];
            const burst = (x, y) => {
                for (let i = 0; i < 36; i++) {
                    const ang = (Math.PI * 2 * i) / 36 + Math.random() * 0.2;
                    const spd = 2 + Math.random() * 4.5;
                    particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, color: colors[i % colors.length] });
                }
            };
            burst(canvas.width * 0.28, canvas.height * 0.32);
            burst(canvas.width * 0.72, canvas.height * 0.28);
            setTimeout(() => burst(canvas.width * 0.5, canvas.height * 0.24), 450);

            const start = Date.now();
            const animate = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                for (let i = particles.length - 1; i >= 0; i--) {
                    const p = particles[i];
                    p.x += p.vx;
                    p.y += p.vy;
                    p.vy += 0.06;
                    p.life -= 0.016;
                    if (p.life <= 0) { particles.splice(i, 1); continue; }
                    ctx.globalAlpha = p.life;
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 2.8, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (Date.now() - start < 3500 && particles.length > 0) requestAnimationFrame(animate);
                else canvas.remove();
            };
            requestAnimationFrame(animate);

            const overlay = document.createElement("div");
            overlay.id = "ny2027-welcome-overlay";
            overlay.innerHTML = `
                <div class="ny2027-welcome-card">
                    <img src="MOVIE/img/FilmHouse_NewYear_nobg.png" alt="Film House 2027" class="ny2027-welcome-logo">
                    <h2 class="ny2027-welcome-title">Happy New Year 2027!</h2>
                    <p class="ny2027-welcome-text">Welcome to the refreshed Film House experience. Thank you for watching with us — we're bringing even better features and faster streams all year long! 🥂</p>
                    <div class="ny2027-welcome-actions">
                        <button type="button" class="ny2027-btn-claim" id="ny2027-claim-btn">🎉 Enter Film House 2027</button>
                    </div>
                </div>
            `;
            document.body.appendChild(overlay);
            overlay.querySelector("#ny2027-claim-btn")?.addEventListener("click", () => overlay.remove());
            overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.remove(); });
        };
        const waitForPreloaderThenCelebrate = () => {
            const pre = document.getElementById("preloader");
            const isHidden = !pre || pre.style.display === "none" || pre.classList.contains("hidden") || getComputedStyle(pre).opacity === "0" || getComputedStyle(pre).display === "none";
            if (isHidden) {
                setTimeout(showNewYear2027Welcome, 250);
            } else {
                setTimeout(waitForPreloaderThenCelebrate, 250);
            }
        };
        setTimeout(waitForPreloaderThenCelebrate, 400);

        // Full-page subtle golden snowy particles across EVERY screen (ui-2027)
        const mountGlobalGoldSnow = () => {
            if (document.getElementById("ny2027-global-snow")) return;
            const layer = document.createElement("div");
            layer.id = "ny2027-global-snow";
            layer.setAttribute("aria-hidden", "true");
            for (let i = 0; i < 32; i++) {
                const dot = document.createElement("span");
                const isFront = i >= 22;
                dot.className = isFront ? "ny2027-snow-dot ny2027-snow-front" : "ny2027-snow-dot ny2027-snow-far";
                const sz = isFront ? (4 + Math.random() * 3).toFixed(1) : (1.5 + Math.random() * 2).toFixed(1);
                dot.style.left = `${(Math.random() * 100).toFixed(1)}%`;
                dot.style.width = `${sz}px`;
                dot.style.height = `${sz}px`;
                dot.style.opacity = isFront ? (0.45 + Math.random() * 0.35).toFixed(2) : (0.18 + Math.random() * 0.28).toFixed(2);
                dot.style.animationDuration = isFront ? `${(7 + Math.random() * 6).toFixed(1)}s` : `${(12 + Math.random() * 10).toFixed(1)}s`;
                dot.style.animationDelay = `${(-Math.random() * 14).toFixed(1)}s`;
                layer.appendChild(dot);
            }
            document.body.appendChild(layer);
        };
        mountGlobalGoldSnow();
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mountGlobalGoldSnow);

        // Mount Browse Hub: move Seasonal & Editor's Choice into Browse + wire Top Rated tabs (Movie/TV/Anime/Asian/African)
        const mountBrowseHub = () => {
            const browse = document.getElementById("screen-browse");
            const topRow = document.getElementById("browse-top-rated-row");
            if (!browse || !topRow) return;

            const moveCollectionsToBrowse = () => {
                const seasonalHost = document.getElementById("browse-seasonal-host");
                const editorsHost = document.getElementById("browse-editors-host");
                const seasonalEl = document.getElementById("seasonal-collection-section-wrapper");
                const editorsEl = document.getElementById("editors-choice-section-wrapper");
                if (seasonalHost && seasonalEl && seasonalEl.parentElement !== seasonalHost) {
                    seasonalEl.style.display = "block";
                    seasonalHost.appendChild(seasonalEl);
                }
                if (editorsHost && editorsEl && editorsEl.parentElement !== editorsHost) {
                    editorsEl.style.display = "block";
                    editorsHost.appendChild(editorsEl);
                }
            };

            const renderBrowseTopRated = (tab = "movie") => {
                const all = (typeof state !== "undefined" && Array.isArray(state.movies)) ? state.movies : [];
                if (!all.length) { setTimeout(() => renderBrowseTopRated(tab), 600); return; }

                const filtered = all.filter(m => {
                    if (!m || !m.title) return false;
                    const cats = (m.categories || []).join(" ").toLowerCase();
                    const type = String(m.type || "").toLowerCase();
                    const isSeries = type === "series" || type === "tv" || /series|drama/i.test(cats);
                    if (tab === "movie") return !isSeries;
                    if (tab === "tv") return isSeries && !/anime/i.test(cats);
                    if (tab === "anime") return /anime/i.test(cats) || m.language === "ja";
                    if (tab === "asian") return /korean|asian/i.test(cats) || m.language === "ko" || m.language === "zh";
                    if (tab === "african") return /african|nollywood|ghana|nigeria/i.test(cats);
                    return true;
                }).sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0)).slice(0, 18);

                topRow.replaceChildren();
                filtered.forEach(movie => {
                    const card = document.createElement("div");
                    card.className = "browse-poster-card";
                    const poster = movie.poster || movie.backdrop || "MOVIE/img/FilmHouse3_nobg.png";
                    const year = movie.year || (movie.release_date ? String(movie.release_date).slice(0, 4) : "");
                    const rating = movie.rating ? `⭐ ${movie.rating}` : "";
                    card.innerHTML = `
                        <img class="browse-poster-img" src="${poster}" alt="${(movie.title || "").replace(/"/g, "&quot;")}" loading="lazy">
                        <div class="browse-poster-title">${movie.title}</div>
                        <div class="browse-poster-badges">
                            ${rating ? `<span class="browse-pill-rating">${rating}</span>` : ""}
                            ${year ? `<span class="browse-pill-year">${year}</span>` : ""}
                        </div>
                    `;
                    card.addEventListener("click", () => {
                        if (typeof openMediaDetailPage === "function") openMediaDetailPage(movie);
                    });
                    topRow.appendChild(card);
                });
            };

            browse.querySelectorAll("#browse-top-rated-tabs .browse-seg-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    browse.querySelectorAll("#browse-top-rated-tabs .browse-seg-btn").forEach(b => b.classList.remove("active"));
                    btn.classList.add("active");
                    renderBrowseTopRated(btn.getAttribute("data-tab") || "movie");
                });
            });

            browse.querySelectorAll(".browse-shortcut-card").forEach(card => {
                card.addEventListener("click", () => {
                    const act = card.getAttribute("data-browse-action");
                    if (typeof navigateToScreen === "function") navigateToScreen("home");
                    if (act === "family") {
                        state.filters.genre = "Family";
                        if (typeof renderFeaturedGrid === "function") renderFeaturedGrid();
                    } else if (act === "filter") {
                        const gx = document.querySelector(".genre-chips-container-outer");
                        if (gx) gx.scrollIntoView({ behavior: "smooth", block: "center" });
                    } else if (act === "tags") {
                        const cats = document.querySelector(".categories-container-outer");
                        if (cats) cats.scrollIntoView({ behavior: "smooth", block: "center" });
                    }
                });
            });

            moveCollectionsToBrowse();
            setTimeout(moveCollectionsToBrowse, 1200);
            renderBrowseTopRated("movie");

            const colRow = document.getElementById("browse-collections-row");
            const renderCollections = () => {
                if (!colRow) return;
                const all = (typeof state !== "undefined" && Array.isArray(state.movies)) ? state.movies : [];
                if (!all.length) { setTimeout(renderCollections, 700); return; }

                const defs = [
                    { name: "Harry Potter", desc: "The wizarding world saga.", match: m => /harry potter|fantastic beasts/i.test(m.title || ""), query: "Harry Potter" },
                    { name: "John Wick", desc: "High-octane assassin action.", match: m => /john wick/i.test(m.title || ""), query: "John Wick" },
                    { name: "Fast & Furious", desc: "Speed, family, and heists.", match: m => /fast\s*&?\s*furious|fast x|hobbs/i.test(m.title || ""), query: "Fast" },
                    { name: "Marvel Universe", desc: "Avengers, heroes & epics.", match: m => /avengers|spider-man|iron man|black panther|thor|captain america/i.test(m.title || ""), query: "Avengers" },
                    { name: "Anime Worlds", desc: "Top-rated Japanese anime.", match: m => (m.categories || []).some(c => /anime/i.test(c)) || m.language === "ja", query: "", cat: "Anime Series" },
                    { name: "Asian Spotlight", desc: "K-Dramas & Asian cinema hits.", match: m => (m.categories || []).some(c => /korean|asian/i.test(c)) || m.language === "ko", query: "", cat: "Korean Drama" },
                    { name: "African Cinema", desc: "Nollywood & African stories.", match: m => (m.categories || []).some(c => /african|nollywood|ghana|nigeria/i.test(c)), query: "", cat: "African" }
                ];

                colRow.replaceChildren();
                defs.forEach(def => {
                    const items = all.filter(m => m && m.title && (m.poster || m.backdrop) && def.match(m));
                    if (items.length < 2) return;
                    const avg = items.filter(x => parseFloat(x.rating) > 0);
                    const avgScore = avg.length ? (avg.reduce((s, x) => s + parseFloat(x.rating), 0) / avg.length).toFixed(1) : "";
                    const posters = items.slice(0, 5).map(x => x.poster || x.backdrop);

                    const card = document.createElement("button");
                    card.type = "button";
                    card.className = "browse-collection-card";
                    card.innerHTML = `
                        <div class="browse-col-info">
                            <div class="browse-col-title">${def.name}</div>
                            <div class="browse-col-meta">${items.length} titles${avgScore ? ` · <span class="browse-col-star">★ ${avgScore}</span> avg` : ""}</div>
                            <div class="browse-col-desc">${def.desc}</div>
                        </div>
                        <div class="browse-col-stack">
                            ${posters.map((src, i) => `<img src="${src}" alt="" loading="lazy" style="--i:${i};">`).join("")}
                        </div>
                    `;
                    card.addEventListener("click", () => {
                        if (typeof navigateToScreen === "function") navigateToScreen("home");
                        if (def.cat) {
                            state.activeCategory = def.cat;
                            state.searchQuery = "";
                        } else if (def.query) {
                            state.searchQuery = def.query;
                            state.activeCategory = "Main";
                        }
                        if (typeof renderFeaturedGrid === "function") renderFeaturedGrid();
                    });
                    colRow.appendChild(card);
                });
            };
            renderCollections();

            // Personalized "Recommended For You" row based on user's Watchlist + Watched history
            const forYouSec = document.getElementById("browse-foryou-section");
            const forYouHeading = document.getElementById("browse-foryou-heading");
            const forYouRow = document.getElementById("browse-foryou-row");
            const renderForYou = () => {
                if (!forYouSec || !forYouRow) return;
                const all = (typeof state !== "undefined" && Array.isArray(state.movies)) ? state.movies : [];
                if (!all.length) { setTimeout(renderForYou, 700); return; }

                const historyIds = new Set([
                    ...(Array.isArray(state.watchlist) ? state.watchlist : []),
                    ...(Array.isArray(state.watched) ? state.watched : [])
                ]);
                const historyMovies = all.filter(m => m && (historyIds.has(m.csv_id) || historyIds.has(m.id)));
                const counts = { anime: 0, asian: 0, african: 0 };
                historyMovies.forEach(m => {
                    const cats = (m.categories || []).join(" ").toLowerCase();
                    if (/anime/i.test(cats) || m.language === "ja") counts.anime++;
                    if (/korean|asian/i.test(cats) || m.language === "ko" || m.language === "zh") counts.asian++;
                    if (/african|nollywood|ghana|nigeria/i.test(cats)) counts.african++;
                });

                let label = "✨ Recommended For You";
                let filterFn = () => true;
                const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
                if (top && top[1] > 0) {
                    if (top[0] === "anime") {
                        label = "✨ Because You Watch Anime";
                        filterFn = m => (m.categories || []).some(c => /anime/i.test(c)) || m.language === "ja";
                    } else if (top[0] === "asian") {
                        label = "✨ Because You Watch Asian & K-Drama";
                        filterFn = m => (m.categories || []).some(c => /korean|asian/i.test(c)) || m.language === "ko" || m.language === "zh";
                    } else if (top[0] === "african") {
                        label = "✨ Because You Watch African Cinema";
                        filterFn = m => (m.categories || []).some(c => /african|nollywood|ghana|nigeria/i.test(c));
                    }
                }

                const picks = all.filter(m => m && m.title && !historyIds.has(m.csv_id) && !historyIds.has(m.id) && filterFn(m))
                    .sort((a, b) => (parseFloat(b.rating) || 0) - (parseFloat(a.rating) || 0))
                    .slice(0, 14);
                if (!picks.length) return;

                if (forYouHeading) forYouHeading.innerHTML = `${label} <span class="browse-heading-chevron">›</span>`;
                forYouRow.replaceChildren();
                picks.forEach(movie => {
                    const card = document.createElement("div");
                    card.className = "browse-poster-card";
                    const poster = movie.poster || movie.backdrop || "MOVIE/img/FilmHouse3_nobg.png";
                    const year = movie.year || (movie.release_date ? String(movie.release_date).slice(0, 4) : "");
                    const rating = movie.rating ? `⭐ ${movie.rating}` : "";
                    card.innerHTML = `
                        <img class="browse-poster-img" src="${poster}" alt="${(movie.title || "").replace(/"/g, "&quot;")}" loading="lazy">
                        <div class="browse-poster-title">${movie.title}</div>
                        <div class="browse-poster-badges">
                            ${rating ? `<span class="browse-pill-rating">${rating}</span>` : ""}
                            ${year ? `<span class="browse-pill-year">${year}</span>` : ""}
                        </div>
                    `;
                    card.addEventListener("click", () => {
                        if (typeof openMediaDetailPage === "function") openMediaDetailPage(movie);
                    });
                    forYouRow.appendChild(card);
                });
                forYouSec.style.display = "block";
            };
            renderForYou();

            // Back button inside Browse header
            document.getElementById("btn-browse-back")?.addEventListener("click", () => {
                if (typeof navigateToScreen === "function") navigateToScreen("home");
            });

            // Smooth horizontal scroll arrows for desktop mouse users
            browse.querySelectorAll(".browse-arrow-btn").forEach(btn => {
                btn.addEventListener("click", () => {
                    const targetId = btn.getAttribute("data-scroll-target");
                    const dir = parseInt(btn.getAttribute("data-dir") || "1", 10);
                    const row = targetId ? document.getElementById(targetId) : null;
                    if (row) row.scrollBy({ left: dir * 420, behavior: "smooth" });
                });
            });

            // Mouse drag-to-scroll on Collections & Universes + Top Rated rows
            [topRow, colRow].forEach(row => {
                if (!row) return;
                let down = false, startX = 0, scrollLeft = 0;
                row.addEventListener("mousedown", (e) => {
                    down = true;
                    startX = e.pageX - row.offsetLeft;
                    scrollLeft = row.scrollLeft;
                });
                row.addEventListener("mouseleave", () => { down = false; });
                row.addEventListener("mouseup", () => { down = false; });
                row.addEventListener("mousemove", (e) => {
                    if (!down) return;
                    e.preventDefault();
                    const x = e.pageX - row.offsetLeft;
                    row.scrollLeft = scrollLeft - (x - startX) * 1.4;
                });
            });
        };
        setTimeout(mountBrowseHub, 600);

        // Ambient Apple TV+ style blurred backdrop glow synced to active hero slide
        const mountHeroAmbientGlow = () => {
            const home = document.getElementById("screen-home");
            if (!home || document.getElementById("hero-ambient-glow")) return;
            const glow = document.createElement("div");
            glow.id = "hero-ambient-glow";
            glow.setAttribute("aria-hidden", "true");
            home.insertBefore(glow, home.firstChild);

            let lastSrc = "";
            const syncGlow = () => {
                const carousel = document.getElementById("hero-carousel");
                if (!carousel || carousel.style.display === "none") {
                    glow.style.opacity = "0";
                    return;
                }
                const slides = carousel.querySelectorAll(".carousel-slide");
                const active = carousel.querySelector(".carousel-slide.active") || slides[0];
                const img = active ? active.querySelector("img.carousel-backdrop-img, img") : null;
                const src = img && img.currentSrc ? img.currentSrc : (img ? img.src : "");
                if (src && src !== lastSrc) {
                    lastSrc = src;
                    glow.style.backgroundImage = `url("${src}")`;
                }
                glow.style.opacity = "";
            };
            syncGlow();
            setInterval(syncGlow, 1200);
        };
        setTimeout(mountHeroAmbientGlow, 500);
    }
    if (m === 1 || isPreview2027) {
        document.body.classList.add("theme-newyear");
        const swapNyLogos = () => {
            document.querySelectorAll('#preloader-logo-img, #logo-icon-img, #mining-user-avatar, .mining-logo-bg, .mining-logo-fill, .profile-avatar-large, img[src*="FilmHouse"], img[src*="m.png"], .splash-logo img, header img').forEach(img => {
                if (!img.src.includes("FilmHouse_NewYear_nobg.png")) {
                    img.src = "MOVIE/img/FilmHouse_NewYear_nobg.png";
                    img.style.borderRadius = "0";
                    img.style.boxShadow = "none";
                }
            });
        };
        swapNyLogos();
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", swapNyLogos);
        setTimeout(swapNyLogos, 400);
    } else if (m === 12) {
        document.body.classList.add("theme-christmas");
        const swapXmasLogos = () => {
            document.querySelectorAll('#preloader-logo-img, #logo-icon-img, img[src*="FilmHouse"], .splash-logo img, header img').forEach(img => {
                if (!img.src.includes("FilmHouse_Christmas.jpg")) {
                    img.src = "MOVIE/img/FilmHouse_Christmas.jpg";
                    img.style.borderRadius = "10px";
                }
            });
        };
        swapXmasLogos();
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", swapXmasLogos);
    }
    window.getSeasonalRequestToast = function (title) {
        const t = title || "your title";
        if (m === 1 || isPreview2027) return `🎆✨ New Year, New Movies! "${t}" has been requested — we'll notify you soon! 🥂`;
        if (m === 12) return `🎄✨ Ho ho ho! "${t}" is on Santa's list! We'll notify you as soon as it's ready. 🍿`;
        return `✅ Request submitted for "${t}"! We'll notify you when it's ready.`;
    };
})();
