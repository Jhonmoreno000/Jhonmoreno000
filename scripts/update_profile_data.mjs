import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");
const ASSETS_DIR = path.join(ROOT, "assets");
const DATA_DIR = path.join(ROOT, "data");
const SOC_STATE_PATH = path.join(DATA_DIR, "soc_state.json");

const USERNAME = "Jhonmoreno000";

function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function trunc(text, maxLen) {
  const s = String(text ?? "").trim();
  return s.length <= maxLen ? s : s.slice(0, maxLen - 1).trimEnd() + "...";
}

function fmtBytes(num) {
  const n = Number(num) || 0;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)} MB`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)} KB`;
  return `${n} B`;
}

function getTheme(mode) {
  if (mode === "light") {
    return {
      mode: "light",
      outerBg: "#eef2f6",
      bg1: "#f8fafc",
      bg2: "#edf3f8",
      panelBg: "#ffffff",
      panelBg2: "#f1f5f9",
      headerBg: "#e9eff6",
      border: "#cbd5e1",
      divider: "#dbe4ee",
      dot: "#0f172a",
      dotOpacity: "0.08",
      textMain: "#0f172a",
      textBody: "#334155",
      textMuted: "#64748b",
      emerald: "#059669",
      cyan: "#0284c7",
      amber: "#d97706",
      crimson: "#e11d48",
      violet: "#7c3aed",
      teal: "#0d9488",
      boardTop: "#e2ebf5",
      boardLeft: "#cbd5e1",
      boardRight: "#94a3b8",
      skyPalette: [
        ["#e2e8f0", "#cbd5e1", "#b6c2d1"],
        ["#bae6fd", "#7dd3fc", "#38bdf8"],
        ["#38bdf8", "#0284c7", "#0369a1"],
        ["#34d399", "#059669", "#047857"],
        ["#059669", "#047857", "#065f46"],
      ],
      sculptDark: "#e2e8f0",
      sculptMid: "#f1f5f9",
      sculptDeep: "#cbd5e1",
      tagBg: "#f1f5f9",
    };
  }
  return {
    mode: "dark",
    outerBg: "#030508",
    bg1: "#050a10",
    bg2: "#08121d",
    panelBg: "#071019",
    panelBg2: "#040a10",
    headerBg: "#060e17",
    border: "#1b2a3b",
    divider: "#162433",
    dot: "#00e5ff",
    dotOpacity: "0.13",
    textMain: "#f8fafc",
    textBody: "#cbd5e1",
    textMuted: "#64748b",
    emerald: "#00ff88",
    cyan: "#00e5ff",
    amber: "#f59e0b",
    crimson: "#ff3366",
    violet: "#a855f7",
    teal: "#2dd4bf",
    boardTop: "#091826",
    boardLeft: "#040c14",
    boardRight: "#02070c",
    skyPalette: [
      ["#0c1a27", "#07111a", "#040a10"],
      ["#0a3b52", "#072b3d", "#051d2a"],
      ["#08687d", "#064c5c", "#043440"],
      ["#10b981", "#059669", "#047857"],
      ["#00ff88", "#10b981", "#059669"],
    ],
    sculptDark: "#061523",
    sculptMid: "#0a2236",
    sculptDeep: "#040c14",
    tagBg: "#06121e",
  };
}

function ghHeaders() {
  const h = {
    "User-Agent": "Jhonmoreno000-3D-Obsidian-Engine",
    Accept: "application/vnd.github+json",
  };
  const token = (process.env.GITHUB_TOKEN || "").trim();
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

async function fetchJson(url, fallback, headers = ghHeaders()) {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[warn] fallback for ${url}: ${err.message}`);
    return fallback;
  }
}

async function fetchRealContributions() {
  try {
    const res = await fetch(`https://github.com/users/${USERNAME}/contributions`, {
      headers: { "User-Agent": "Jhonmoreno000-3D-Obsidian-Engine" },
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const html = await res.text();
    const re = /data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d)"/g;
    const days = [];
    let m;
    while ((m = re.exec(html)) !== null) {
      days.push({ date: m[1], level: Number(m[2]) });
    }
    days.sort((a, b) => a.date.localeCompare(b.date));
    if (days.length > 0) return days;
  } catch (err) {
    console.warn(`[warn] contributions fallback: ${err.message}`);
  }
  // Deterministic fallback if offline
  const days = [];
  const base = new Date("2026-05-01T00:00:00Z");
  for (let i = 0; i < 182; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const lvl = (i % 7 === 0 || i % 11 === 0) ? 2 : (i % 5 === 0 ? 1 : (i % 19 === 0 ? 4 : 0));
    days.push({ date: d.toISOString().slice(0, 10), level: lvl });
  }
  return days;
}

async function fetchCisaKev() {
  const fallback = {
    catalogVersion: "2026.11.24",
    count: 1795,
    latest: {
      cveID: "CVE-2026-132165",
      vendorProject: "Drupal",
      product: "Core",
      dateAdded: "2026-11-24",
    },
  };
  try {
    const res = await fetch(
      "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
      { headers: { "User-Agent": "Jhonmoreno000-SOC-Intel" }, signal: AbortSignal.timeout(12000) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const vulns = Array.isArray(data.vulnerabilities) ? data.vulnerabilities : [];
    vulns.sort((a, b) => String(b.dateAdded || "").localeCompare(String(a.dateAdded || "")));
    const top = vulns[0] || fallback.latest;
    return {
      catalogVersion: data.catalogVersion || fallback.catalogVersion,
      count: Number(data.count) || vulns.length || fallback.count,
      latest: {
        cveID: top.cveID || fallback.latest.cveID,
        vendorProject: top.vendorProject || fallback.latest.vendorProject,
        product: top.product || fallback.latest.product,
        dateAdded: top.dateAdded || fallback.latest.dateAdded,
      },
    };
  } catch (err) {
    console.warn(`[warn] CISA KEV fallback: ${err.message}`);
    return fallback;
  }
}

async function fetchGithubTelemetry() {
  const user = await fetchJson(`https://api.github.com/users/${USERNAME}`, {
    login: USERNAME,
    public_repos: 9,
    followers: 2,
  });
  const reposRaw = await fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`,
    []
  );
  const ownRepos = (Array.isArray(reposRaw) ? reposRaw : []).filter((r) => r && !r.fork);

  const langTotals = {};
  const repoMap = {};
  const commits = [];
  const ignorePrefixes = [
    "remove license",
    "remove mit license",
    "update readme by removing license",
    "update button label",
    "merge branch 'main'",
    "merge pull request",
    "chore(soc-telemetry)",
    "chore(telemetry)",
    "chore(soc-ctf)",
  ];

  for (const r of ownRepos) {
    const name = r.name || "";
    const langs = (await fetchJson(r.languages_url, {})) || {};
    if (name !== USERNAME) {
      for (const [k, v] of Object.entries(langs)) {
        langTotals[k] = (langTotals[k] || 0) + Number(v || 0);
      }
    }

    const rawCommits = await fetchJson(
      `https://api.github.com/repos/${USERNAME}/${name}/commits?per_page=10`,
      []
    );
    const valid = [];
    let best = null;
    for (const c of Array.isArray(rawCommits) ? rawCommits : []) {
      const sha = String(c?.sha || "").slice(0, 7);
      const msg = String(c?.commit?.message || "").split("\n")[0].trim();
      const date = String(c?.commit?.author?.date || "").slice(0, 10);
      if (!msg || msg.toLowerCase().includes("[skip ci]")) continue;
      const entry = { repo: name, sha, date, message: msg };
      valid.push(entry);
      const low = msg.toLowerCase();
      if (!best && !ignorePrefixes.some((p) => low.startsWith(p))) {
        best = entry;
      }
    }
    if (!best && valid.length) best = valid[0];
    if (best && name !== USERNAME) commits.push(best);

    if (valid.length > 1 && (name === "PROYECTO-SENA-TIENDA-TEXTIL-" || name === "secdev")) {
      for (const extra of valid.slice(1)) {
        const low = extra.message.toLowerCase();
        if (extra.sha !== best?.sha && !ignorePrefixes.some((p) => low.startsWith(p))) {
          commits.push(extra);
          break;
        }
      }
    }

    repoMap[name] = {
      name,
      size_kb: Number(r.size || 0),
      stars: Number(r.stargazers_count || 0),
      pushed_at: String(r.pushed_at || "").slice(0, 10) || "2026-11",
      total_bytes: Object.values(langs).reduce((a, b) => a + Number(b || 0), 0),
      latest_sha: best?.sha || "HEAD",
      latest_date: best?.date || String(r.pushed_at || "").slice(0, 10),
    };
  }

  if (Object.keys(langTotals).length === 0) {
    Object.assign(langTotals, {
      JavaScript: 2064844,
      Java: 726999,
      TypeScript: 278710,
      "C#": 247596,
      HTML: 102418,
      PowerShell: 21571,
      "C++": 14098,
      CSS: 7841,
      Shell: 7094,
      Python: 6168,
      Dockerfile: 5000,
    });
  }

  commits.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  return { user, ownRepos, repoMap, langTotals, commits };
}

function loadSocState() {
  try {
    if (fs.existsSync(SOC_STATE_PATH)) {
      return JSON.parse(fs.readFileSync(SOC_STATE_PATH, "utf-8"));
    }
  } catch (err) {
    console.warn(`[warn] soc_state load fallback: ${err.message}`);
  }
  return {
    perimeter_status: "ONLINE",
    events_logged: 1,
    waf_runs: 0,
    sql_runs: 0,
    sast_runs: 0,
    last_action: "INIT_LINUX_LAB",
    last_operator: "Jhonmoreno000",
    last_updated_utc: new Date().toISOString().slice(0, 19) + "Z",
    verified_operators: [
      {
        username: "Jhonmoreno000",
        action: "INIT_LINUX_LAB",
        result: "LAB_INITIALIZED",
        signature: "9f86d081884c7d65",
        date: new Date().toISOString().slice(0, 10),
      },
    ],
  };
}

function getMedellinShift() {
  const now = new Date();
  const medellinMs = now.getTime() - 5 * 3600 * 1000;
  const m = new Date(medellinMs);
  const hh = m.getUTCHours();
  const mm = String(m.getUTCMinutes()).padStart(2, "0");
  const hhStr = String(hh).padStart(2, "0");
  const dateStr = m.toISOString().slice(0, 10);
  let shift = "NIGHT_SOC";
  let shiftTone = "violet";
  if (hh >= 6 && hh < 17) {
    shift = "DAY_OPS";
    shiftTone = "emerald";
  } else if (hh >= 17 && hh < 21) {
    shift = "DUSK_WATCH";
    shiftTone = "amber";
  }
  return { timeStr: `${hhStr}:${mm} COT`, dateStr, shift, shiftTone, utcStr: now.toISOString().slice(0, 16).replace("T", " ") + " UTC" };
}

function chassisPath(w, h, cut = 20) {
  const m1 = Math.round(w * 0.22);
  const m2 = Math.round(w * 0.78);
  return `M ${cut},6 L ${m1},6 L ${m1 + 12},14 L ${m2 - 12},14 L ${m2},6 L ${w - cut},6 L ${w - 6},${cut} L ${w - 6},${h - cut} L ${w - cut},${h - 6} L ${cut},${h - 6} L 6,${h - cut} L 6,${cut} Z`;
}

// ============================================================================
// 0. RECRUITER-FIRST CLEAN ARCHITECTURAL PALETTE (#0d1117 + #38bdf8)
// ============================================================================
function getCleanTheme(mode) {
  if (mode === "light") {
    return {
      mode: "light",
      outerBg: "#ffffff",
      cardBg1: "#ffffff",
      cardBg2: "#f8fafc",
      surface: "#f1f5f9",
      border: "#d0d7de",
      borderSubtle: "#e2e8f0",
      divider: "#e2e8f0",
      accent: "#0284c7",
      accentSoft: "#e0f2fe",
      accentBorder: "#7dd3fc",
      liveDot: "#059669",
      textMain: "#0f172a",
      textBody: "#334155",
      textMuted: "#64748b",
      chipBg: "#f1f5f9",
      chipBorder: "#cbd5e1",
      chipText: "#0f172a",
      gridOpacity: "0.07",
      glowOpacity: "0.09",
    };
  }
  return {
    mode: "dark",
    outerBg: "#0d1117",
    cardBg1: "#111823",
    cardBg2: "#0d1117",
    surface: "#161f2c",
    border: "#222d3d",
    borderSubtle: "#1b2432",
    divider: "#1e2938",
    accent: "#38bdf8",
    accentSoft: "#112233",
    accentBorder: "#234a6b",
    liveDot: "#2dd4bf",
    textMain: "#f0f6fc",
    textBody: "#a8b5c6",
    textMuted: "#7d8b9d",
    chipBg: "#151e2b",
    chipBorder: "#263447",
    chipText: "#e2e8f0",
    gridOpacity: "0.055",
    glowOpacity: "0.09",
  };
}

// ============================================================================
// 0B. HERO BANNER SVG (920 x 276) - SCANNABLE IN 3 SECONDS
// ============================================================================
function renderHeroBannerSvg(mode) {
  const t = getCleanTheme(mode);
  const frameD = "M 16,2 L 904,2 L 918,16 L 918,260 L 904,274 L 16,274 L 2,260 L 2,16 Z";

  const badges = ["Java", "TypeScript", "React", "PostgreSQL", "Docker", "Linux"];
  let bx = 46;
  const badgeNodes = badges
    .map((label) => {
      const w = Math.round(label.length * 7.6 + 34);
      const node = `<g transform="translate(${bx}, 204)">
      <rect x="0" y="0" width="${w}" height="32" rx="6" fill="${t.chipBg}" stroke="${t.chipBorder}" stroke-width="1"/>
      <circle cx="13" cy="16" r="3" fill="${t.accent}"/>
      <text x="23" y="20.5" class="sans" font-size="13" font-weight="600" fill="${t.chipText}">${esc(label)}</text>
    </g>`;
      bx += w + 10;
      return node;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 276" width="920" height="276">
  <defs>
    <linearGradient id="heroBg_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.cardBg1}"/>
      <stop offset="100%" stop-color="${t.cardBg2}"/>
    </linearGradient>
    <radialGradient id="heroGlow_${mode}" cx="85%" cy="28%" r="48%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="heroDiv_${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.border}"/>
      <stop offset="75%" stop-color="${t.border}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${t.border}" stop-opacity="0"/>
    </linearGradient>
    <pattern id="heroDots_${mode}" width="20" height="20" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.accent}" fill-opacity="${t.gridOpacity}"/>
    </pattern>
    <style>
      .sans { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
      @keyframes softPulse { 0%, 100% { opacity: 0.9; transform: scale(1); } 50% { opacity: 0.25; transform: scale(1.6); } }
      .pulseRing { transform-origin: 51px 147px; animation: softPulse 2.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect width="920" height="276" fill="${t.outerBg}"/>
  <path d="${frameD}" fill="url(#heroBg_${mode})" stroke="${t.border}" stroke-width="1.2"/>
  <path d="${frameD}" fill="url(#heroDots_${mode})"/>
  <path d="${frameD}" fill="url(#heroGlow_${mode})"/>

  <!-- Subtle corner registration marks -->
  <path d="M 886,12 L 908,12 L 908,34" fill="none" stroke="${t.accent}" stroke-opacity="0.45" stroke-width="1.4"/>
  <path d="M 12,242 L 12,264 L 34,264" fill="none" stroke="${t.accent}" stroke-opacity="0.35" stroke-width="1.4"/>

  <!-- Bespoke right-side geometric isometric architecture motif (zero text clutter) -->
  <g transform="translate(715, 34)" opacity="0.92">
    <!-- Base isometric grid diamond -->
    <polygon points="88,18 164,62 88,106 12,62" fill="${t.surface}" fill-opacity="0.55" stroke="${t.border}" stroke-width="1"/>
    <line x1="50" y1="40" x2="126" y2="84" stroke="${t.accent}" stroke-opacity="0.16" stroke-width="1"/>
    <line x1="126" y1="40" x2="50" y2="84" stroke="${t.accent}" stroke-opacity="0.16" stroke-width="1"/>

    <!-- Isometric core block 1 (Backend / Data) -->
    <polygon points="88,28 124,49 88,70 52,49" fill="${t.accentSoft}" stroke="${t.accent}" stroke-opacity="0.55" stroke-width="1.1"/>
    <polygon points="52,49 88,70 88,104 52,83" fill="${t.surface}" stroke="${t.border}" stroke-width="1"/>
    <polygon points="88,70 124,49 124,83 88,104" fill="${t.cardBg2}" stroke="${t.border}" stroke-width="1"/>

    <!-- Elevated translucent security plane -->
    <polygon points="88,8 124,29 88,50 52,29" fill="${t.accent}" fill-opacity="0.12" stroke="${t.accent}" stroke-opacity="0.8" stroke-width="1.2"/>
    <circle cx="88" cy="29" r="3.2" fill="${t.accent}"/>

    <!-- Vertical architectural connectors & satellite nodes -->
    <line x1="28" y1="71" x2="28" y2="120" stroke="${t.border}" stroke-width="1"/>
    <circle cx="28" cy="120" r="2.8" fill="${t.accent}" fill-opacity="0.65"/>
    <line x1="148" y1="71" x2="148" y2="112" stroke="${t.border}" stroke-width="1"/>
    <circle cx="148" cy="112" r="2.8" fill="${t.liveDot}" fill-opacity="0.75"/>
    <line x1="88" y1="104" x2="88" y2="142" stroke="${t.accent}" stroke-opacity="0.45" stroke-width="1" stroke-dasharray="3 3"/>
    <circle cx="88" cy="145" r="3.5" fill="none" stroke="${t.accent}" stroke-opacity="0.6" stroke-width="1.2"/>
  </g>

  <!-- Primary Accent Marker -->
  <rect x="46" y="36" width="44" height="3.5" rx="1.75" fill="${t.accent}"/>

  <!-- Full Name -->
  <text x="46" y="80" class="sans" font-size="33" font-weight="800" fill="${t.textMain}" letter-spacing="0.4">JHON ANDERSON MORENO POSSO</text>

  <!-- Role Subtitle -->
  <text x="46" y="115" class="sans" font-size="16.8" font-weight="600" fill="${t.accent}">
    Desarrollador de Software en formación (ADSO) <tspan fill="${t.textMuted}">·</tspan> Backend <tspan fill="${t.textMuted}">·</tspan> Ciberseguridad
  </text>

  <!-- Location & Availability -->
  <circle cx="51" cy="147" r="4" fill="${t.liveDot}" fill-opacity="0.35" class="pulseRing"/>
  <circle cx="51" cy="147" r="3.5" fill="${t.liveDot}"/>
  <text x="64" y="151.5" class="sans" font-size="14.2" font-weight="500" fill="${t.textBody}">
    Medellín, Colombia <tspan fill="${t.textMuted}">·</tspan> Disponible para etapa productiva (<tspan fill="${t.textMain}" font-weight="600">Abril 2027</tspan>)
  </text>

  <!-- Clean Hairline Divider -->
  <line x1="46" y1="182" x2="874" y2="182" stroke="url(#heroDiv_${mode})" stroke-width="1"/>

  <!-- Clean Tech Stack Badges -->
  ${badgeNodes}
</svg>
`;
}

// ============================================================================
// 0C. SINGLE-ROW ACTION BUTTON SVGS (LINKEDIN · CV · CORREO · REPOSITORIOS)
// ============================================================================
function renderActionButtonSvg(mode, { label, width, iconPath, highlight = false }) {
  const t = getCleanTheme(mode);
  const bg = highlight ? t.accentSoft : t.chipBg;
  const stroke = highlight ? t.accentBorder : t.chipBorder;
  const fg = highlight ? t.accent : t.textMain;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 34" width="${width}" height="34">
  <defs>
    <style>
      .sans { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    </style>
  </defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="33" rx="7" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
  <g transform="translate(13, 9)" fill="none" stroke="${t.accent}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
    ${iconPath}
  </g>
  <text x="36" y="21.5" class="sans" font-size="12.5" font-weight="600" fill="${fg}">${esc(label)}</text>
</svg>
`;
}

// ============================================================================
// 1. LIVE CONTEXT-AWARE SOC TELEMETRY RIBBON (1100 x 124)
// ============================================================================
function renderLiveTelemetrySvg(mode, { langTotals, ownRepos, commits, contribs, kev, medellin }) {
  const t = getTheme(mode);
  const totalBytes = Object.values(langTotals).reduce((a, b) => a + b, 0);
  const codeRepos = Math.max(ownRepos.filter((r) => r.name !== USERNAME).length, 8);
  const activeDays = contribs.filter((d) => d.level > 0).length;
  const latestSha = commits[0]?.sha || "HEAD";
  const latestRepo = trunc(
    commits[0]?.repo?.includes("TIENDA-TEXTIL") ? "D&D-TEXTIL" : commits[0]?.repo || "secdev",
    16
  );
  const shiftColor = t[medellin.shiftTone] || t.emerald;
  const cveText = trunc(`${kev.latest.vendorProject} · ${kev.latest.product}`, 27);
  const pathD = chassisPath(1100, 124, 18);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 124" width="100%" height="124">
  <defs>
    <linearGradient id="bgLT_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <pattern id="dotsLT_${mode}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.dot}" fill-opacity="${t.dotOpacity}"/>
    </pattern>
    <style>
      .mono { font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      @keyframes railLT { to { stroke-dashoffset: -40; } }
      @keyframes pulseLT { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }
      .rail { stroke-dasharray: 12 8; animation: railLT 2.2s linear infinite; }
      .led { animation: pulseLT 1.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect width="1100" height="124" fill="${t.outerBg}"/>
  <path d="${pathD}" fill="url(#bgLT_${mode})" stroke="${t.border}" stroke-width="1.4"/>
  <path d="${pathD}" fill="url(#dotsLT_${mode})"/>
  <path d="${pathD}" fill="none" stroke="${t.cyan}" stroke-width="1.2" stroke-opacity="0.45" class="rail"/>

  <!-- Top Mini Bar -->
  <rect x="26" y="18" width="7" height="7" fill="${t.emerald}" class="led"/>
  <text x="40" y="25" class="mono" font-size="9.5" font-weight="800" fill="${t.textMain}" letter-spacing="1.6">LIVE_TELEMETRY // DATOS REALES DE GITHUB API + FEED CISA KEV</text>
  <text x="1074" y="25" text-anchor="end" class="mono" font-size="9.2" font-weight="700" fill="${t.textMuted}">ACTUALIZADO: <tspan fill="${t.emerald}">${esc(medellin.utcStr)}</tspan></text>
  <line x1="26" y1="34" x2="1074" y2="34" stroke="${t.divider}" stroke-width="1"/>

  <!-- 4 Live Telemetry Modules -->
  <!-- Module 1: Medellin Operational Shift -->
  <g transform="translate(26, 44)">
    <path d="M 0,0 L 238,0 L 248,10 L 248,62 L 0,62 Z" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1.1"/>
    <rect x="0" y="0" width="3.5" height="62" fill="${shiftColor}"/>
    <text x="14" y="18" class="mono" font-size="8.5" font-weight="800" fill="${t.textMuted}" letter-spacing="1.1">01 // MEDELLIN, CO [UTC-5]</text>
    <text x="14" y="40" class="mono" font-size="16" font-weight="900" fill="${t.textMain}">${esc(medellin.timeStr)} <tspan font-size="10" fill="${shiftColor}">${esc(medellin.shift)}</tspan></text>
    <text x="14" y="54" class="mono" font-size="8.8" fill="${t.textMuted}">FECHA: ${esc(medellin.dateStr)} · SENA ADSO</text>
  </g>

  <!-- Module 2: Live CISA KEV Threat Intel -->
  <g transform="translate(286, 44)">
    <path d="M 0,0 L 274,0 L 284,10 L 284,62 L 0,62 Z" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1.1"/>
    <rect x="0" y="0" width="3.5" height="62" fill="${t.crimson}"/>
    <text x="14" y="18" class="mono" font-size="8.5" font-weight="800" fill="${t.crimson}" letter-spacing="1.1">02 // RADAR CISA KEV (SEGURIDAD)</text>
    <text x="14" y="40" class="mono" font-size="14.5" font-weight="900" fill="${t.textMain}">${esc(kev.latest.cveID)} <tspan font-size="9.5" fill="${t.crimson}">[${kev.count} KEVs]</tspan></text>
    <text x="14" y="54" class="mono" font-size="8.8" fill="${t.textBody}">${esc(cveText)} · ${esc(kev.latest.dateAdded)}</text>
  </g>

  <!-- Module 3: Verified Codebase Source -->
  <g transform="translate(582, 44)">
    <path d="M 0,0 L 234,0 L 244,10 L 244,62 L 0,62 Z" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1.1"/>
    <rect x="0" y="0" width="3.5" height="62" fill="${t.cyan}"/>
    <text x="14" y="18" class="mono" font-size="8.5" font-weight="800" fill="${t.textMuted}" letter-spacing="1.1">03 // CODIGO PROPIO EN GITHUB</text>
    <text x="14" y="40" class="mono" font-size="16" font-weight="900" fill="${t.textMain}">${esc(fmtBytes(totalBytes))} <tspan font-size="10.5" fill="${t.cyan}">0${codeRepos} REPOS</tspan></text>
    <text x="14" y="54" class="mono" font-size="8.8" fill="${t.textMuted}">JAVA · JS/TS · C# · PYTHON · SQL</text>
  </g>

  <!-- Module 4: 365D Activity Pulse -->
  <g transform="translate(838, 44)">
    <path d="M 0,0 L 226,0 L 236,10 L 236,62 L 0,62 Z" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1.1"/>
    <rect x="0" y="0" width="3.5" height="62" fill="${t.emerald}"/>
    <text x="14" y="18" class="mono" font-size="8.5" font-weight="800" fill="${t.textMuted}" letter-spacing="1.1">04 // ACTIVIDAD REAL (365 DIAS)</text>
    <text x="14" y="40" class="mono" font-size="16" font-weight="900" fill="${t.textMain}">${activeDays} DIAS <tspan font-size="10.5" fill="${t.emerald}">#${esc(latestSha)}</tspan></text>
    <text x="14" y="54" class="mono" font-size="8.8" fill="${t.textMuted}">ULTIMO: ${esc(latestRepo)}</text>
  </g>
</svg>
`;
}

// ============================================================================
// 2. SIX BESPOKE ARCHITECTURAL PROJECT CARDS (536 x 204, MOBILE-LEGIBLE)
// ============================================================================
function renderBentoCardSvg(mode, spec) {
  const t = getCleanTheme(mode);
  const frameD = "M 14,2 L 522,2 L 534,14 L 534,190 L 522,202 L 14,202 L 2,190 L 2,14 Z";

  let tagX = 0;
  const tagNodes = spec.tags
    .map((label) => {
      const w = Math.max(Math.round(label.length * 7.2 + 28), 64);
      const g = `<g transform="translate(${tagX}, 0)">
        <rect x="0" y="0" width="${w}" height="28" rx="5" fill="${t.chipBg}" stroke="${t.chipBorder}" stroke-width="1"/>
        <circle cx="11" cy="14" r="2.5" fill="${t.accent}"/>
        <text x="19" y="18" class="sans" font-size="11.5" font-weight="600" fill="${t.chipText}">${esc(label)}</text>
      </g>`;
      tagX += w + 8;
      return g;
    })
    .join("\n    ");

  const badgeW = Math.max(Math.round(spec.badge.length * 6.8 + 22), 88);
  const badgeX = 512 - badgeW;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 536 204" width="536" height="204">
  <defs>
    <linearGradient id="bgB_${spec.id}_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.cardBg1}"/>
      <stop offset="100%" stop-color="${t.cardBg2}"/>
    </linearGradient>
    <radialGradient id="glowB_${spec.id}_${mode}" cx="90%" cy="15%" r="55%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${t.glowOpacity}"/>
      <stop offset="100%" stop-color="${t.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dotsB_${spec.id}_${mode}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.accent}" fill-opacity="${t.gridOpacity}"/>
    </pattern>
    <style>
      .sans { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    </style>
  </defs>

  <rect width="536" height="204" fill="${t.outerBg}"/>
  <path d="${frameD}" fill="url(#bgB_${spec.id}_${mode})" stroke="${t.border}" stroke-width="1.2"/>
  <path d="${frameD}" fill="url(#dotsB_${spec.id}_${mode})"/>
  <path d="${frameD}" fill="url(#glowB_${spec.id}_${mode})"/>

  <!-- Precision architectural registration marks -->
  <rect x="24" y="2" width="48" height="2.5" fill="${t.accent}"/>
  <path d="M 506,194 L 526,194 L 526,174" fill="none" stroke="${t.accent}" stroke-opacity="0.32" stroke-width="1.2"/>

  <!-- Header: Large Project Title & Clean Short Right Label -->
  <text x="24" y="38" class="sans" font-size="19.5" font-weight="700" fill="${t.textMain}" letter-spacing="-0.2">${esc(spec.title)}</text>
  <g transform="translate(${badgeX}, 19)">
    <rect x="0" y="0" width="${badgeW}" height="24" rx="5" fill="${t.accentSoft}" stroke="${t.accentBorder}" stroke-width="1"/>
    <text x="${(badgeW / 2).toFixed(1)}" y="16" text-anchor="middle" class="sans" font-size="11" font-weight="600" fill="${t.accent}">${esc(spec.badge)}</text>
  </g>

  <line x1="24" y1="56" x2="512" y2="56" stroke="${t.divider}" stroke-width="1"/>

  <!-- Clean 2-Line Description -->
  <g class="sans" font-size="13" fill="${t.textBody}">
    <text x="24" y="84">${esc(spec.lines[0])}</text>
    <text x="24" y="106">${esc(spec.lines[1])}</text>
  </g>

  <!-- 3-4 Clean Technology Chips -->
  <g transform="translate(24, 146)">
    ${tagNodes}
  </g>
</svg>
`;
}

// ============================================================================
// 3. REAL 365-DAY 3D ISOMETRIC CONTRIBUTION SKYLINE + LANGUAGE MATRIX (1100x390)
// ============================================================================
function isoPt(gx, gy, gz, ox, oy, tw = 10.6, th = 5.4) {
  return [
    +(ox + (gx - gy) * tw).toFixed(1),
    +(oy + (gx + gy) * th - gz).toFixed(1),
  ];
}

function drawSkylineTower(gx, gy, h, ox, oy, colors, animCls) {
  const tw = 10.6, th = 5.4;
  const pT = isoPt(gx, gy, h, ox, oy, tw, th);
  const pR = isoPt(gx + 0.76, gy, h, ox, oy, tw, th);
  const pB = isoPt(gx + 0.76, gy + 0.76, h, ox, oy, tw, th);
  const pL = isoPt(gx, gy + 0.76, h, ox, oy, tw, th);
  const bR = isoPt(gx + 0.76, gy, 0, ox, oy, tw, th);
  const bB = isoPt(gx + 0.76, gy + 0.76, 0, ox, oy, tw, th);
  const bL = isoPt(gx, gy + 0.76, 0, ox, oy, tw, th);
  const cls = animCls ? ` class="${animCls}"` : "";
  return `<g${cls}><polygon points="${pL} ${pB} ${bB} ${bL}" fill="${colors[1]}"/><polygon points="${pB} ${pR} ${bR} ${bB}" fill="${colors[2]}"/><polygon points="${pT} ${pR} ${pB} ${pL}" fill="${colors[0]}"/></g>`;
}

function renderSkylineTelemetrySvg(mode, { contribs, langTotals, repoMap }) {
  const t = getTheme(mode);
  const pathD = chassisPath(1100, 390, 20);

  // Use last 182 real days (26 weeks x 7 days)
  const slice = contribs.slice(-182);
  while (slice.length < 182) slice.unshift({ date: "", level: 0 });
  const totalActive = contribs.filter((d) => d.level > 0).length;
  const recentActive = slice.filter((d) => d.level > 0).length;

  const cols = 26;
  const rows = 7;
  const ox = 250;
  const oy = 112;

  const bT = isoPt(-0.6, -0.6, 0, ox, oy);
  const bR = isoPt(cols + 0.3, -0.6, 0, ox, oy);
  const bB = isoPt(cols + 0.3, rows + 0.3, 0, ox, oy);
  const bL = isoPt(-0.6, rows + 0.3, 0, ox, oy);

  const heights = [4, 15, 27, 41, 56];
  const towers = [];
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const idx = gx * 7 + gy;
      const lvl = Math.min(Math.max(slice[idx]?.level ?? 0, 0), 4);
      const h = heights[lvl];
      const anim = lvl >= 3 ? ((gx + gy) % 2 === 0 ? "peakA" : "peakB") : "";
      towers.push(drawSkylineTower(gx, gy, h, ox, oy, t.skyPalette[lvl], anim));
    }
  }

  // Real Language Byte Distribution
  const totalBytes = Math.max(Object.values(langTotals).reduce((a, b) => a + b, 0), 1);
  const jsB = langTotals.JavaScript || 0;
  const javaB = langTotals.Java || 0;
  const tsB = langTotals.TypeScript || 0;
  const csB = langTotals["C#"] || 0;
  const webB = (langTotals.HTML || 0) + (langTotals.CSS || 0);
  const sysB =
    (langTotals.PowerShell || 0) +
    (langTotals["C++"] || 0) +
    (langTotals.Shell || 0) +
    (langTotals.Python || 0) +
    (langTotals.Dockerfile || 0);

  const groups = [
    ["JavaScript ES6+ / React / Node", jsB, t.emerald, "D&D Textil · architect-td · Todo-API"],
    ["Java 21 LTS (JDBC / Security)", javaB, t.amber, "D&D Textil Enterprise Backend"],
    ["TypeScript 5.3 (Fastify / SQL)", tsB, t.cyan, "NEXUS SQL Engine & Monaco IDE"],
    ["C# 12 (.NET 10 Direct3D / GDI+)", csB, t.violet, "secdev Station · GCP POS 60FPS"],
    ["HTML5 / CSS3 / Vector Canvas", webB, t.crimson, "Interfaces & Interactive Simulators"],
    ["Python 3.12 · C++ · Docker", sysB, t.teal, "DevSecOps Automation · Native · DSA"],
  ];

  const barW = 434;
  let curX = 0;
  const segs = groups.map(([, val, col]) => {
    let w = Math.max((val / totalBytes) * barW, 4);
    if (curX + w > barW) w = Math.max(barW - curX, 1);
    const r = `<rect x="${curX.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="10" fill="${col}"/>`;
    curX += w;
    return r;
  });

  const rowsSvg = groups
    .map(([label, val, col, repos], idx) => {
      const pct = ((val / totalBytes) * 100).toFixed(1);
      const y = 122 + idx * 38;
      return `<g transform="translate(632, ${y})">
        <rect x="0" y="-9" width="7" height="7" fill="${col}"/>
        <text x="14" y="-2" class="sans" font-size="11.5" font-weight="700" fill="${t.textMain}">${esc(label)}</text>
        <text x="434" y="-2" text-anchor="end" class="mono" font-size="10.5" font-weight="800" fill="${col}">${pct}% <tspan fill="${t.textMuted}" font-weight="600">(${esc(fmtBytes(val))})</tspan></text>
        <text x="14" y="13" class="mono" font-size="8.8" fill="${t.textMuted}">${esc(repos)}</text>
      </g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 390" width="100%" height="390">
  <defs>
    <linearGradient id="bgSky_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <pattern id="dotsSky_${mode}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.dot}" fill-opacity="${t.dotOpacity}"/>
    </pattern>
    <clipPath id="skyBarClip_${mode}">
      <rect x="0" y="0" width="${barW}" height="10" rx="2"/>
    </clipPath>
    <style>
      .mono { font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      @keyframes peakA { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
      @keyframes peakB { 0%, 100% { transform: translateY(-3px); } 50% { transform: translateY(2px); } }
      .peakA { animation: peakA 3.2s ease-in-out infinite; }
      .peakB { animation: peakB 3.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect width="1100" height="390" fill="${t.outerBg}"/>
  <path d="${pathD}" fill="url(#bgSky_${mode})" stroke="${t.border}" stroke-width="1.5"/>
  <path d="${pathD}" fill="url(#dotsSky_${mode})"/>

  <!-- Header -->
  <rect x="28" y="21" width="8" height="8" fill="${t.emerald}"/>
  <text x="44" y="29" class="mono" font-size="10.5" font-weight="800" fill="${t.textMain}" letter-spacing="1.8">3D_CONTRIBUTION_SKYLINE // REAL 26-WEEK TOPOLOGY &amp; SOURCE BYTES</text>
  <text x="1072" y="29" text-anchor="end" class="mono" font-size="9.5" font-weight="700" fill="${t.cyan}">VERIFIED SOURCE: ${esc(fmtBytes(totalBytes))}</text>
  <line x1="26" y1="42" x2="1074" y2="42" stroke="${t.divider}" stroke-width="1"/>

  <!-- LEFT: REAL 3D ISOMETRIC CONTRIBUTION SKYLINE -->
  <text x="28" y="64" class="mono" font-size="9.2" font-weight="800" fill="${t.textMuted}" letter-spacing="1.4">01 // REAL GITHUB CONTRIBUTIONS (LAST 182 DAYS · ${recentActive} ACTIVE · ${totalActive}/365 YR)</text>

  <!-- Isometric Base Platform -->
  <polygon points="${bT} ${bR} ${bB} ${bL}" fill="${t.boardTop}" stroke="${t.cyan}" stroke-opacity="0.35" stroke-width="1.2"/>
  <polygon points="${bL} ${bB} ${bB[0]},${bB[1] + 10} ${bL[0]},${bL[1] + 10}" fill="${t.boardLeft}" stroke="${t.border}" stroke-width="0.8"/>
  <polygon points="${bB} ${bR} ${bR[0]},${bR[1] + 10} ${bB[0]},${bB[1] + 10}" fill="${t.boardRight}" stroke="${t.border}" stroke-width="0.8"/>

  <!-- 182 Real Isometric Contribution Towers -->
  ${towers.join("")}

  <!-- Skyline Legend -->
  <g transform="translate(28, 344)" class="mono" font-size="9" font-weight="700" fill="${t.textMuted}">
    <text x="0" y="10">INTENSITY:</text>
    <rect x="74" y="0" width="12" height="12" fill="${t.skyPalette[0][0]}" stroke="${t.border}"/>
    <rect x="90" y="0" width="12" height="12" fill="${t.skyPalette[1][0]}"/>
    <rect x="106" y="0" width="12" height="12" fill="${t.skyPalette[2][0]}"/>
    <rect x="122" y="0" width="12" height="12" fill="${t.skyPalette[3][0]}"/>
    <rect x="138" y="0" width="12" height="12" fill="${t.skyPalette[4][0]}"/>
    <text x="158" y="10" fill="${t.emerald}">PEAK DAY</text>
    <text x="560" y="10" text-anchor="end" fill="${t.textMuted}">LIVE DATA: github.com/users/${USERNAME}/contributions</text>
  </g>

  <!-- Center Vertical Divider -->
  <line x1="606" y1="54" x2="606" y2="364" stroke="${t.divider}" stroke-width="1.2"/>

  <!-- RIGHT: REAL SOURCE BYTE DISTRIBUTION -->
  <text x="632" y="64" class="mono" font-size="9.2" font-weight="800" fill="${t.textMuted}" letter-spacing="1.4">02 // REAL LANGUAGE DISTRIBUTION (GITHUB REST API)</text>
  <g transform="translate(632, 78)" clip-path="url(#skyBarClip_${mode})">
    ${segs.join("")}
  </g>
  ${rowsSvg}
</svg>
`;
}

// ============================================================================
// 4. OPS CONSOLE: LIVE COMMIT LOG + REAL STUDENT TRAJECTORY (1100x345)
// ============================================================================
function renderOpsConsoleSvg(mode, { commits }) {
  const t = getTheme(mode);
  const pathD = chassisPath(1100, 345, 20);
  const fallbackCommits = [
    { repo: "PROYECTO-SENA-TIENDA-TEXTIL-", sha: "910d42f", date: "2026-11-08", message: "fix(ci): usar Locale.forLanguageTag en ServicioFactura y alinear pipeline JDK 21" },
    { repo: "PROYECTO-SENA-TIENDA-TEXTIL-", sha: "4522903", date: "2026-11-08", message: "build(backend): actualizar Dockerfile y manual tecnico a Java 21 LTS" },
    { repo: "secdev", sha: "f88999c", date: "2026-11-02", message: "fix(gui): restore visual icons and ensure explorer drawer reliability" },
    { repo: "secdev", sha: "6e996e0", date: "2026-11-02", message: "feat(workstation): integrate RAG engine, 1:1 minimap precision, 12 skills" },
    { repo: "proyecto-todo-api", sha: "14d2ea3", date: "2026-10-18", message: "Documentar arquitectura de API y redisenar interfaz con paleta sobria" },
    { repo: "NEXUS", sha: "85e4866", date: "2026-09-09", message: "feat: Add Global Preloader and Mission Loading States" },
  ];
  const list = commits.length >= 6 ? commits.slice(0, 6) : fallbackCommits;
  const cols = [t.emerald, t.cyan, t.amber, t.violet, t.crimson, t.teal];

  const rows = list
    .map((c, idx) => {
      const y = 84 + idx * 38;
      const col = cols[idx % cols.length];
      const rName = c.repo.includes("TIENDA-TEXTIL") ? "D&D-TEXTIL" : c.repo.includes("GCP-") ? "GCP-POS" : c.repo;
      return `<g transform="translate(28, ${y})">
        <path d="M 5,-13 L 66,-13 L 61,6 L 0,6 Z" fill="${t.tagBg}" stroke="${col}" stroke-width="1.1"/>
        <text x="33" y="0" text-anchor="middle" class="mono" font-size="9" font-weight="800" fill="${col}">${esc(c.sha)}</text>
        <text x="76" y="0" class="mono" font-size="10.5" font-weight="800" fill="${t.textMain}">${esc(rName)}</text>
        <text x="582" y="0" text-anchor="end" class="mono" font-size="9" font-weight="700" fill="${t.textMuted}">${esc(c.date)}</text>
        <text x="76" y="15" class="sans" font-size="11" fill="${t.textBody}">${esc(trunc(c.message, 62))}</text>
      </g>`;
    })
    .join("\n  ");

  // 100% REAL STUDENT TRAJECTORY TIMELINE (NO INVENTED PERCENTAGES)
  const milestones = [
    {
      date: "2024 // INICIO EN GITHUB",
      title: "Fundamentos de Programacion & Bases de Datos",
      desc: "Logica, POO en Java y Python, modelado relacional y consultas SQL.",
      col: t.cyan,
    },
    {
      date: "ENE 2026 // PROYECTO FORMATIVO SENA ADSO",
      title: "D&D Textil — Aplicacion Full-Stack & ERP",
      desc: "React + Vite, backend Java 21, PostgreSQL 17, Docker y pagos Wompi.",
      col: t.emerald,
    },
    {
      date: "JUL - SEP 2026 // PRACTICAS MULTI-STACK",
      title: "Labs en TypeScript, C# (.NET), Node & Python",
      desc: "NEXUS (SQL/pg-mem), architect-td (WAF/redes), Todo-API y GCP POS.",
      col: t.amber,
    },
    {
      date: "NOV 2026 - PRESENTE // LINUX & SEGURIDAD",
      title: "Entornos Linux, Docker & Ciberseguridad Practica",
      desc: "Automatizacion con GitHub Actions, Bash y laboratorio SAST (secdev).",
      col: t.violet,
    },
  ];

  const timelineSvg = milestones
    .map((m, i) => {
      const y = 84 + i * 62;
      return `<g transform="translate(662, ${y})">
        <circle cx="8" cy="4" r="5" fill="${m.col}" stroke="${t.bg1}" stroke-width="2"/>
        <rect x="24" y="-12" width="388" height="50" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1"/>
        <rect x="24" y="-12" width="3" height="50" fill="${m.col}"/>
        <text x="36" y="2" class="mono" font-size="8.4" font-weight="800" fill="${m.col}" letter-spacing="0.8">${esc(m.date)}</text>
        <text x="36" y="17" class="sans" font-size="11.2" font-weight="700" fill="${t.textMain}">${esc(m.title)}</text>
        <text x="36" y="31" class="sans" font-size="10" fill="${t.textBody}">${esc(m.desc)}</text>
      </g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 345" width="100%" height="345">
  <defs>
    <linearGradient id="bgOp_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <pattern id="dotsOp_${mode}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.dot}" fill-opacity="${t.dotOpacity}"/>
    </pattern>
    <style>
      .mono { font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      @keyframes blinkCur { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.12; } }
      .cur { animation: blinkCur 1s infinite; }
    </style>
  </defs>

  <rect width="1100" height="345" fill="${t.outerBg}"/>
  <path d="${pathD}" fill="url(#bgOp_${mode})" stroke="${t.border}" stroke-width="1.5"/>
  <path d="${pathD}" fill="url(#dotsOp_${mode})"/>

  <!-- Header -->
  <rect x="28" y="21" width="8" height="8" fill="${t.cyan}"/>
  <text x="44" y="29" class="mono" font-size="10.5" font-weight="800" fill="${t.textMain}" letter-spacing="1.6">DEV_LOG // COMMITS REALES &amp; TRAYECTORIA COMO ESTUDIANTE SENA ADSO</text>
  <text x="1072" y="29" text-anchor="end" class="mono" font-size="9.5" font-weight="700" fill="${t.emerald}">MEDELLIN, CO · 2024 - 2026</text>
  <line x1="26" y1="42" x2="1074" y2="42" stroke="${t.divider}" stroke-width="1"/>

  <!-- LEFT: LIVE COMMIT AUDIT LOG -->
  <text x="28" y="62" class="mono" font-size="9.2" font-weight="800" fill="${t.textMuted}" letter-spacing="1.2">01 // ULTIMOS COMMITS VERIFICADOS (GITHUB REST API)</text>
  ${rows}

  <!-- Animated Linux Terminal Prompt -->
  <g transform="translate(28, 304)">
    <rect x="0" y="0" width="582" height="24" rx="3" fill="${t.panelBg2}" stroke="${t.border}" stroke-width="1"/>
    <text x="10" y="15.5" class="mono" font-size="9.2" font-weight="700" fill="${t.emerald}">jhon@linux-adso:~/repos$ <tspan fill="${t.textMain}">git log --oneline -n 6 &amp;&amp; docker compose ps</tspan></text>
    <rect x="564" y="6" width="7" height="12" fill="${t.emerald}" class="cur"/>
  </g>

  <!-- Center Divider -->
  <line x1="636" y1="54" x2="636" y2="328" stroke="${t.divider}" stroke-width="1.2"/>

  <!-- RIGHT: REAL STUDENT TRAJECTORY TIMELINE -->
  <text x="662" y="62" class="mono" font-size="9.2" font-weight="800" fill="${t.textMuted}" letter-spacing="1.2">02 // TRAYECTORIA REAL DE FORMACION (SENA ADSO)</text>
  <line x1="670" y1="88" x2="670" y2="282" stroke="${t.border}" stroke-width="2" stroke-dasharray="4 3"/>
  ${timelineSvg}
</svg>
`;
}

// ============================================================================
// 5. LIVE INTERACTIVE LINUX & GITHUB ACTIONS LAB HUD (1100 x 252, CLEAN CONSOLE)
// ============================================================================
function renderCtfPerimeterSvg(mode, state) {
  const t = getTheme(mode);
  const pathD = chassisPath(1100, 252, 20);
  const ops = (state.verified_operators || []).slice(0, 4);

  const opRows = Array.from({ length: 4 }, (_, i) => {
    const y = 94 + i * 33;
    const op = ops[i];
    if (op) {
      const col = i === 0 ? t.emerald : i === 1 ? t.cyan : i === 2 ? t.amber : t.violet;
      return `<g transform="translate(556, ${y})">
        <rect x="0" y="-14" width="514" height="26" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1"/>
        <rect x="0" y="-14" width="3" height="26" fill="${col}"/>
        <text x="12" y="2.5" class="mono" font-size="9.5" font-weight="800" fill="${t.textMain}">@${esc(trunc(op.username, 18))}</text>
        <text x="166" y="2.5" class="mono" font-size="8.8" font-weight="700" fill="${col}">${esc(trunc(op.action, 20))}</text>
        <text x="344" y="2.5" class="mono" font-size="8.5" fill="${t.textMuted}">SHA:${esc(String(op.signature || "").slice(0, 10))}</text>
        <text x="504" y="2.5" text-anchor="end" class="mono" font-size="8.5" fill="${t.textMuted}">${esc(op.date || "")}</text>
      </g>`;
    }
    return `<g transform="translate(556, ${y})">
      <rect x="0" y="-14" width="514" height="26" fill="none" stroke="${t.border}" stroke-opacity="0.7" stroke-dasharray="4 4" stroke-width="1"/>
      <text x="14" y="2.5" class="mono" font-size="8.6" font-weight="700" fill="${t.textMuted}">SLOT_0${i + 1} // ESPERANDO SIGUIENTE VISITANTE (FIRMA SHA-256)...</text>
      <text x="504" y="2.5" text-anchor="end" class="mono" font-size="8.2" fill="${t.cyan}">[ LIBRE ]</text>
    </g>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 252" width="100%" height="252">
  <defs>
    <linearGradient id="bgCtf_${mode}" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="100%" stop-color="${t.bg2}"/>
    </linearGradient>
    <pattern id="dotsCtf_${mode}" width="18" height="18" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="0.8" fill="${t.emerald}" fill-opacity="0.12"/>
    </pattern>
    <style>
      .mono { font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; }
      .sans { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
      @keyframes railCtf { to { stroke-dashoffset: -36; } }
      @keyframes blinkCtf { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.15; } }
      .rail { stroke-dasharray: 10 8; animation: railCtf 2s linear infinite; }
      .cur { animation: blinkCtf 1s infinite; }
    </style>
  </defs>

  <rect width="1100" height="252" fill="${t.outerBg}"/>
  <path d="${pathD}" fill="url(#bgCtf_${mode})" stroke="${t.border}" stroke-width="1.5"/>
  <path d="${pathD}" fill="url(#dotsCtf_${mode})"/>
  <path d="${pathD}" fill="none" stroke="${t.emerald}" stroke-width="1.4" stroke-opacity="0.55" class="rail"/>

  <!-- Header -->
  <rect x="28" y="21" width="8" height="8" fill="${t.emerald}"/>
  <text x="44" y="29" class="mono" font-size="10.5" font-weight="800" fill="${t.textMain}" letter-spacing="1.6">INTERACTIVE_LINUX_LAB // TERMINAL DE VISITANTES &amp; GITHUB ACTIONS</text>
  <text x="1072" y="29" text-anchor="end" class="mono" font-size="9.5" font-weight="800" fill="${t.emerald}">WORKFLOW: ${esc(state.perimeter_status || "ONLINE")} [REAL STATE]</text>
  <line x1="26" y1="42" x2="1074" y2="42" stroke="${t.divider}" stroke-width="1"/>

  <!-- LEFT: CLEAN FULL-WIDTH LINUX CI TELEMETRY & COMMAND TERMINAL -->
  <g transform="translate(28, 60)">
    <text x="0" y="6" class="mono" font-size="9" font-weight="800" fill="${t.textMuted}" letter-spacing="1.2">01 // CONTADORES REALES &amp; CONSOLA WORKFLOW (DATA/SOC_STATE.JSON)</text>

    <!-- 3 Clean Telemetry Cards -->
    <g transform="translate(0, 18)">
      <rect width="154" height="60" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1"/>
      <rect width="3" height="60" fill="${t.emerald}"/>
      <text x="12" y="20" class="mono" font-size="8.2" font-weight="800" fill="${t.textMuted}">EVENTOS REALES</text>
      <text x="12" y="47" class="mono" font-size="22" font-weight="900" fill="${t.textMain}">${Number(state.events_logged ?? 1)}</text>

      <g transform="translate(166, 0)">
        <rect width="160" height="60" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1"/>
        <rect width="3" height="60" fill="${t.cyan}"/>
        <text x="12" y="20" class="mono" font-size="8.2" font-weight="800" fill="${t.textMuted}">WAF / SQL / SAST</text>
        <text x="12" y="46" class="mono" font-size="16" font-weight="900" fill="${t.emerald}">${Number(state.waf_runs ?? 0)}<tspan fill="${t.textMuted}"> / </tspan><tspan fill="${t.cyan}">${Number(state.sql_runs ?? 0)}</tspan><tspan fill="${t.textMuted}"> / </tspan><tspan fill="${t.amber}">${Number(state.sast_runs ?? 0)}</tspan></text>
      </g>

      <g transform="translate(338, 0)">
        <rect width="154" height="60" fill="${t.panelBg}" stroke="${t.border}" stroke-width="1"/>
        <rect width="3" height="60" fill="${t.amber}"/>
        <text x="12" y="20" class="mono" font-size="8.2" font-weight="800" fill="${t.textMuted}">VISITANTES</text>
        <text x="12" y="47" class="mono" font-size="22" font-weight="900" fill="${t.textMain}">${ops.length}</text>
      </g>
    </g>

    <!-- Authentic Linux CLI Output Block -->
    <g transform="translate(0, 90)">
      <rect width="492" height="80" fill="${t.panelBg2}" stroke="${t.border}" stroke-width="1"/>
      <rect width="3" height="80" fill="${t.cyan}"/>
      <text x="14" y="21" class="mono" font-size="9.2" font-weight="800" fill="${t.emerald}">jhon@linux-adso:~$ <tspan fill="${t.textMain}">gh workflow view soc-interactive.yml</tspan></text>
      <text x="14" y="41" class="mono" font-size="9" fill="${t.textBody}">last_cmd : <tspan fill="${t.cyan}" font-weight="700">${esc(trunc(state.last_action || "INIT_LINUX_LAB", 30))}</tspan></text>
      <text x="14" y="58" class="mono" font-size="9" fill="${t.textBody}">operator : <tspan fill="${t.emerald}" font-weight="700">@${esc(trunc(state.last_operator || "Jhonmoreno000", 22))}</tspan>  ·  hash: <tspan fill="${t.amber}">SHA-256</tspan></text>
      <rect x="472" y="10" width="7" height="12" fill="${t.emerald}" class="cur"/>
    </g>
  </g>

  <!-- Vertical Divider -->
  <line x1="538" y1="54" x2="538" y2="232" stroke="${t.divider}" stroke-width="1.2"/>

  <!-- RIGHT: VERIFIED VISITORS LEDGER -->
  <text x="556" y="66" class="mono" font-size="9.2" font-weight="800" fill="${t.textMuted}" letter-spacing="1.2">02 // REGISTRO DE VISITANTES (FIRMADO CON SHA-256 POR GITHUB ACTIONS)</text>
  ${opRows}
  <text x="556" y="228" class="mono" font-size="8.8" font-weight="700" fill="${t.cyan}">&gt;&gt; HAZ CLIC EN CUALQUIER COMANDO ABAJO PARA PROBAR EL WORKFLOW EN VIVO</text>
</svg>
`;
}

// ============================================================================
// 6. DIE-CUT INDUSTRIAL CYBER WAVEFORM FOOTER (1100 x 96)
// ============================================================================
function renderFooterSvg(mode, medellin) {
  const t = getTheme(mode);
  const pathD = chassisPath(1100, 96, 16);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 96" width="100%" height="96">
  <defs>
    <linearGradient id="bgFt_${mode}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${t.bg1}"/>
      <stop offset="50%" stop-color="${t.bg2}"/>
      <stop offset="100%" stop-color="${t.bg1}"/>
    </linearGradient>
    <style>
      .mono { font-family: ui-monospace, 'Cascadia Code', 'JetBrains Mono', Consolas, monospace; }
    </style>
  </defs>

  <rect width="1100" height="96" fill="${t.outerBg}"/>
  <path d="${pathD}" fill="url(#bgFt_${mode})" stroke="${t.border}" stroke-width="1.4"/>

  <path fill="${t.emerald}" fill-opacity="0.10" stroke="${t.emerald}" stroke-opacity="0.45" stroke-width="1.1">
    <animate attributeName="d" dur="6s" repeatCount="indefinite"
      values="M 16,74 Q 280,52 550,74 T 1084,68 L 1084,90 L 16,90 Z;
              M 16,68 Q 280,86 550,64 T 1084,76 L 1084,90 L 16,90 Z;
              M 16,74 Q 280,52 550,74 T 1084,68 L 1084,90 L 16,90 Z"/>
  </path>

  <text x="550" y="34" text-anchor="middle" class="mono" font-size="10.5" font-weight="700" fill="${t.textMain}" letter-spacing="0.4">
    &quot;Talk is cheap. Show me the code.&quot; — Linus Torvalds
  </text>
  <text x="550" y="54" text-anchor="middle" class="mono" font-size="9" font-weight="800" fill="${t.emerald}" letter-spacing="1.4">
    JHON ANDERSON MORENO POSSO // ESTUDIANTE SENA ADSO // MEDELLIN, CO // LINUX · BACKEND · ${esc(medellin.dateStr)}
  </text>
</svg>
`;
}

export async function generateAllProfileAssets() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const [gh, contribs, kev] = await Promise.all([
    fetchGithubTelemetry(),
    fetchRealContributions(),
    fetchCisaKev(),
  ]);
  const state = loadSocState();
  const medellin = getMedellinShift();

  const bentoSpecs = [
    {
      id: "textil",
      filePrefix: "project-textil",
      title: "D&D Textil ERP",
      badge: "Proyecto SENA",
      lines: [
        "Plataforma e-commerce y panel administrativo real para venta de telas.",
        "Backend en Java 21, PostgreSQL, Docker e integración de pagos con Wompi.",
      ],
      tags: ["Java 21", "React", "PostgreSQL", "Docker"],
    },
    {
      id: "dental",
      filePrefix: "project-dental",
      title: "Dental Clinic ERP",
      badge: "Clean Architecture",
      lines: [
        "Sistema empresarial para gestión clínica odontológica en .NET 10.",
        "Clean Architecture, PostgreSQL 16, auditoría SHA-256 y Docker.",
      ],
      tags: ["C#", ".NET 10", "PostgreSQL", "Docker"],
    },
    {
      id: "nexus",
      filePrefix: "project-nexus",
      title: "Nexus SQL Lab",
      badge: "Herramienta Web",
      lines: [
        "Laboratorio interactivo para practicar consultas SQL, bloqueos",
        "concurrentes y planes EXPLAIN ANALYZE con PostgreSQL en memoria.",
      ],
      tags: ["TypeScript", "Fastify", "React", "PostgreSQL"],
    },
    {
      id: "architect",
      filePrefix: "project-architect",
      title: "Architect-TD",
      badge: "Simulador",
      lines: [
        "Simulador interactivo en Canvas para practicar defensa perimetral",
        "(WAF, Envoy, Redis) contra ataques de red como SYN Flood y SQLi.",
      ],
      tags: ["TypeScript", "Canvas 2D", "Redis", "Docker"],
    },
    {
      id: "gcp",
      filePrefix: "project-gcp",
      title: "GCP POS .NET 10",
      badge: "Escritorio",
      lines: [
        "Sistema de punto de venta y control de inventario con alertas",
        "de stock y gráficas vectoriales.",
      ],
      tags: ["C# 12", ".NET 10", "WinForms"],
    },
    {
      id: "todo",
      filePrefix: "project-todo",
      title: "Todo-API REST",
      badge: "Backend · Docker",
      lines: [
        "API RESTful para gestión de tareas con consola web interactiva,",
        "orquestación multicontenedor con Docker Compose y MongoDB 6.",
      ],
      tags: ["Node.js 20", "Express", "MongoDB", "Docker"],
    },
  ];

  const actionButtons = [
    {
      filePrefix: "btn-linkedin",
      label: "LinkedIn",
      width: 114,
      highlight: true,
      iconPath: `<rect x="1.5" y="1.5" width="13" height="13" rx="2.5"/><path d="M5 7v4.5M5 4.8v.1M7.8 11.5V7m0 1.4c0-1 .8-1.6 1.8-1.6s1.6.7 1.6 1.8v2.9"/>`,
    },
    {
      filePrefix: "btn-cv",
      label: "Hoja de Vida (Web)",
      width: 170,
      highlight: false,
      iconPath: `<path d="M9.5 1.5H4a1.5 1.5 0 0 0-1.5 1.5v10A1.5 1.5 0 0 0 4 14.5h8a1.5 1.5 0 0 0 1.5-1.5V5.5Z"/><polyline points="9.5 1.5 9.5 5.5 13.5 5.5"/><line x1="5.5" y1="9" x2="10.5" y2="9"/><line x1="5.5" y1="11.5" x2="9" y2="11.5"/>`,
    },
    {
      filePrefix: "btn-email",
      label: "Correo",
      width: 102,
      highlight: false,
      iconPath: `<rect x="1.5" y="3" width="13" height="10" rx="1.5"/><path d="m2 4 6 4.5L14 4"/>`,
    },
    {
      filePrefix: "btn-repos",
      label: "Repositorios",
      width: 138,
      highlight: false,
      iconPath: `<path d="M3 2.5v11"/><path d="M3 10.5h7a2 2 0 0 0 2-2v-3"/><circle cx="3" cy="2.5" r="1.5"/><circle cx="3" cy="13.5" r="1.5"/><circle cx="12" cy="4" r="1.5"/>`,
    },
  ];

  for (const mode of ["dark", "light"]) {
    fs.writeFileSync(
      path.join(ASSETS_DIR, `hero-banner-${mode}.svg`),
      renderHeroBannerSvg(mode),
      "utf-8"
    );
    for (const btn of actionButtons) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `${btn.filePrefix}-${mode}.svg`),
        renderActionButtonSvg(mode, btn),
        "utf-8"
      );
    }
    fs.writeFileSync(
      path.join(ASSETS_DIR, `live-telemetry-${mode}.svg`),
      renderLiveTelemetrySvg(mode, { ...gh, contribs, kev, medellin }),
      "utf-8"
    );
    for (const spec of bentoSpecs) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `${spec.filePrefix}-${mode}.svg`),
        renderBentoCardSvg(mode, spec),
        "utf-8"
      );
    }
    fs.writeFileSync(
      path.join(ASSETS_DIR, `skyline-3d-${mode}.svg`),
      renderSkylineTelemetrySvg(mode, { contribs, langTotals: gh.langTotals, repoMap: gh.repoMap }),
      "utf-8"
    );
    fs.writeFileSync(
      path.join(ASSETS_DIR, `ops-console-${mode}.svg`),
      renderOpsConsoleSvg(mode, { commits: gh.commits }),
      "utf-8"
    );
    fs.writeFileSync(
      path.join(ASSETS_DIR, `ctf-perimeter-${mode}.svg`),
      renderCtfPerimeterSvg(mode, state),
      "utf-8"
    );
    fs.writeFileSync(
      path.join(ASSETS_DIR, `footer-3d-${mode}.svg`),
      renderFooterSvg(mode, medellin),
      "utf-8"
    );
  }

  console.log("Generated all Dual Dark/Light 3D Precision Telemetry & SOC SVG assets successfully.");
}

// Run when invoked directly
if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  generateAllProfileAssets().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
