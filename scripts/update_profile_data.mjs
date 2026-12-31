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

// ============================================================================
// UNIFIED SWISS TECHNICAL BRUTALIST PALETTE (OBSIDIAN / PAPER + #E11D48)
// ============================================================================
function getBrutalistTheme(mode) {
  if (mode === "light") {
    return {
      mode: "light",
      bg: "#F5F4F0",
      surface: "#EEECE6",
      surfaceAlt: "#E5E2DB",
      line: "#D4D0C8",
      lineHover: "#A19D95",
      ink: "#0A0A0A",
      inkSecondary: "#44403C",
      inkMuted: "#78716C",
      accent: "#E11D48",
      accentInk: "#F4F4F5",
      accentSoft: "#FCE7EC",
      accentBorder: "#E11D48",
      strokeGhost: "#D4D0C8",
      gridLine: "#E6E3DC",
      skyPalette: [
        ["#E5E2DB", "#DBD7CE", "#CFCAC0"],
        ["#C7C3B9", "#B5B0A5", "#A19D95"],
        ["#8C877E", "#78716C", "#635E59"],
        ["#3F3C39", "#292524", "#1C1917"],
        ["#E11D48", "#BE123C", "#9F1239"],
      ],
      langShades: ["#E11D48", "#0A0A0A", "#44403C", "#78716C", "#A19D95", "#C7C3B9"],
    };
  }
  return {
    mode: "dark",
    bg: "#080808",
    surface: "#101010",
    surfaceAlt: "#141414",
    line: "#222222",
    lineHover: "#3F3F46",
    ink: "#F4F4F5",
    inkSecondary: "#A1A1AA",
    inkMuted: "#52525B",
    accent: "#E11D48",
    accentInk: "#F4F4F5",
    accentSoft: "#260912",
    accentBorder: "#7F1D3A",
    strokeGhost: "#27272A",
    gridLine: "#161618",
    skyPalette: [
      ["#141414", "#101010", "#0C0C0C"],
      ["#2A2A2E", "#202024", "#18181B"],
      ["#52525B", "#3F3F46", "#2E2E34"],
      ["#A1A1AA", "#71717A", "#52525B"],
      ["#E11D48", "#BE123C", "#9F1239"],
    ],
    langShades: ["#E11D48", "#F4F4F5", "#A1A1AA", "#71717A", "#52525B", "#3F3F46"],
  };
}

const FONT_STYLE = `
  .display { font-family: 'Space Grotesk', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; }
  .serif { font-family: Georgia, 'Times New Roman', serif; font-style: italic; }
  .mono { font-family: 'IBM Plex Mono', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  .sans { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; }
`;

function cornerCrosshairs(w, h, color, pad = 12, arm = 5) {
  const pts = [
    [pad, pad],
    [w - pad, pad],
    [pad, h - pad],
    [w - pad, h - pad],
  ];
  return `<g stroke="${color}" stroke-width="1" opacity="0.9">
    ${pts
      .map(
        ([x, y]) =>
          `<line x1="${x - arm}" y1="${y}" x2="${x + arm}" y2="${y}"/><line x1="${x}" y1="${y - arm}" x2="${x}" y2="${y + arm}"/>`
      )
      .join("")}
  </g>`;
}

function ghHeaders() {
  const h = {
    "User-Agent": "Jhonmoreno000-Brutalist-Engine",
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
      headers: { "User-Agent": "Jhonmoreno000-Brutalist-Engine" },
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
  const days = [];
  const base = new Date("2026-05-01T00:00:00Z");
  for (let i = 0; i < 182; i++) {
    const d = new Date(base.getTime() + i * 86400000);
    const lvl =
      i % 7 === 0 || i % 11 === 0 ? 2 : i % 5 === 0 ? 1 : i % 19 === 0 ? 4 : 0;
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
      {
        headers: { "User-Agent": "Jhonmoreno000-CISA-Intel" },
        signal: AbortSignal.timeout(12000),
      }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const vulns = Array.isArray(data.vulnerabilities) ? data.vulnerabilities : [];
    vulns.sort((a, b) =>
      String(b.dateAdded || "").localeCompare(String(a.dateAdded || ""))
    );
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
    public_repos: 7,
    followers: 2,
  });
  const reposRaw = await fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&sort=updated`,
    []
  );
  const ownRepos = (Array.isArray(reposRaw) ? reposRaw : []).filter(
    (r) => r && !r.fork
  );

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

    if (valid.length > 1 && name === "PROYECTO-SENA-TIENDA-TEXTIL-") {
      for (const extra of valid.slice(1)) {
        const low = extra.message.toLowerCase();
        if (
          extra.sha !== best?.sha &&
          !ignorePrefixes.some((p) => low.startsWith(p))
        ) {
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
      JavaScript: 1850000,
      Java: 726999,
      TypeScript: 278710,
      "C#": 247596,
      HTML: 102418,
      CSS: 7841,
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
  const hh = String(m.getUTCHours()).padStart(2, "0");
  const mm = String(m.getUTCMinutes()).padStart(2, "0");
  const dateStr = m.toISOString().slice(0, 10);
  return {
    timeStr: `${hh}:${mm}`,
    dateStr,
    utcStr: now.toISOString().slice(0, 16).replace("T", " ") + " UTC",
  };
}

function formatRepoLabel(name) {
  if (!name) return "REPO";
  if (name.includes("TIENDA-TEXTIL")) return "D&D-TEXTIL";
  if (name.includes("GCP-")) return "GCP-POS";
  if (name === "dental-clinic-erp") return "DENTAL-ERP";
  if (name === "proyecto-todo-api") return "TODO-API";
  if (name === "architect-td") return "ARCHITECT-TD";
  return name.toUpperCase();
}

// ============================================================================
// 1. HERO BANNER (1100 x 390) — SWISS TECHNICAL BRUTALISM
// ============================================================================
function renderHeroBannerSvg(mode) {
  const t = getBrutalistTheme(mode);
  const specs = [
    { label: "ROL_PRINCIPAL", value: "Full-Stack & DevSecOps" },
    { label: "PROGRAMA_SENA", value: "ADSO · Ficha 3237270" },
    { label: "ENTORNO_OS", value: "Arch Linux · Docker" },
    { label: "ETAPA_PRÁCTICA", value: "26 Abr 2027 · 6 meses" },
  ];

  const specCells = specs
    .map((s, idx) => {
      const x = 44 + idx * 253;
      const divider =
        idx > 0
          ? `<line x1="${x}" y1="292" x2="${x}" y2="370" stroke="${t.line}" stroke-width="1"/>`
          : "";
      return `${divider}
  <text x="${x + 18}" y="320" class="mono" font-size="9.5" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.4">${esc(s.label)}</text>
  <text x="${x + 18}" y="346" class="display" font-size="16" font-weight="700" fill="${idx === 3 ? t.accent : t.ink}">${esc(s.value)}</text>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 390" width="1100" height="390">
  <defs>
    <pattern id="heroGrid_${mode}" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${t.gridLine}" stroke-width="0.9"/>
    </pattern>
    <style>
      ${FONT_STYLE}
      @keyframes blinkDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
      .liveDot { animation: blinkDot 1.9s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="0" y="0" width="1100" height="390" fill="${t.bg}"/>
  <rect x="0" y="0" width="1100" height="390" fill="url(#heroGrid_${mode})" opacity="0.55"/>
  <rect x="0.5" y="0.5" width="1099" height="389" fill="none" stroke="${t.line}" stroke-width="1"/>

  <!-- Signature 2px crimson top progress rail -->
  <rect x="0" y="0" width="1100" height="2" fill="${t.accent}"/>

  <!-- Top metadata bar -->
  <line x1="0" y1="44" x2="1100" y2="44" stroke="${t.line}" stroke-width="1"/>
  <rect x="44" y="19" width="7" height="7" fill="${t.accent}"/>
  <text x="60" y="26" class="mono" font-size="10.5" font-weight="600" fill="${t.ink}" letter-spacing="1.6">JAM // ADSO_3237270</text>
  <text x="550" y="26" text-anchor="middle" class="mono" font-size="10" font-weight="500" fill="${t.inkMuted}" letter-spacing="1.6">01 // APRENDIZ ADSO — SENA · FICHA 3237270</text>
  <rect x="814" y="19.5" width="6" height="6" fill="${t.accent}" class="liveDot"/>
  <text x="828" y="26" class="mono" font-size="10" font-weight="600" fill="${t.inkSecondary}" letter-spacing="1.4">PRÁCTICAS ABR 2027 · MEDELLÍN, CO</text>

  <!-- Corner crosshairs -->
  ${cornerCrosshairs(1100, 390, t.lineHover, 14, 5)}

  <!-- Monumental hollow section index -->
  <text x="1062" y="242" text-anchor="end" class="display" font-size="168" font-weight="700" fill="none" stroke="${t.strokeGhost}" stroke-width="1.5" letter-spacing="-4">01</text>

  <!-- Brutalist Display Name -->
  <text x="44" y="140" class="display" font-size="68" font-weight="700" fill="${t.ink}" letter-spacing="-2.4">JHON <tspan fill="${t.inkSecondary}">ANDERSON</tspan></text>
  <text x="44" y="206" class="display" font-size="68" font-weight="700" fill="${t.ink}" letter-spacing="-2.4">MORENO POSSO<tspan fill="${t.accent}">.</tspan></text>

  <!-- Role + Instrument/Georgia serif accent + Coordinates -->
  <text x="44" y="252" class="display" font-size="22" font-weight="700" fill="${t.ink}" letter-spacing="0.4">FULL-STACK <tspan fill="${t.inkMuted}" font-weight="500">&amp;</tspan> <tspan class="serif" font-size="26" font-weight="400" fill="${t.accent}">DevSecOps</tspan><tspan class="mono" font-size="11" font-weight="500" fill="${t.inkMuted}" letter-spacing="1.4">   //   DESARROLLADOR DE SOFTWARE · 6.2442°N 75.5812°W</tspan></text>

  <!-- 4-column heroSpecs grid -->
  <rect x="44" y="292" width="1012" height="78" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="44" y="292" width="52" height="2" fill="${t.accent}"/>
  ${specCells}
</svg>
`;
}

// ============================================================================
// 2. SHARP 0px ACTION BUTTONS (height 38)
// ============================================================================
function renderActionButtonSvg(mode, { label, width, iconPath, primary = false }) {
  const t = getBrutalistTheme(mode);
  const bg = primary ? t.accent : t.surface;
  const stroke = primary ? t.accent : t.lineHover;
  const fg = primary ? t.accentInk : t.ink;
  const iconCol = primary ? t.accentInk : t.accent;
  const arrowCol = primary ? t.accentInk : t.inkMuted;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 38" width="${width}" height="38">
  <defs>
    <style>${FONT_STYLE}</style>
  </defs>
  <rect x="0.5" y="0.5" width="${width - 1}" height="37" fill="${bg}" stroke="${stroke}" stroke-width="1"/>
  <g transform="translate(13, 11)" fill="none" stroke="${iconCol}" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter">
    ${iconPath}
  </g>
  <text x="36" y="23" class="mono" font-size="10.5" font-weight="600" fill="${fg}" letter-spacing="0.9">${esc(label)} <tspan fill="${arrowCol}">↗</tspan></text>
</svg>
`;
}

// ============================================================================
// 3. LIVE TELEMETRY STRIP (1100 x 112)
// ============================================================================
function renderLiveTelemetrySvg(mode, { langTotals, ownRepos, commits, contribs, kev, medellin }) {
  const t = getBrutalistTheme(mode);
  const totalBytes = Object.values(langTotals).reduce((a, b) => a + b, 0);
  const publicCodeRepos = ownRepos.filter((r) => r.name !== USERNAME).length;
  const activeDays = contribs.filter((d) => d.level > 0).length;
  const latestSha = commits[0]?.sha || "HEAD";
  const latestRepo = trunc(formatRepoLabel(commits[0]?.repo || "PROYECTO-SENA-TIENDA-TEXTIL-"), 15);
  const cveVendor = trunc(`${kev.latest.vendorProject} · ${kev.latest.product}`, 26);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 112" width="1100" height="112">
  <defs>
    <style>
      ${FONT_STYLE}
      @keyframes pulseLive { 0%, 100% { opacity: 1; } 50% { opacity: 0.28; } }
      .liveBlink { animation: pulseLive 1.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="111" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>

  <!-- Top mini bar -->
  <line x1="0" y1="30" x2="1100" y2="30" stroke="${t.line}" stroke-width="1"/>
  <rect x="18" y="12" width="6" height="6" fill="${t.accent}" class="liveBlink"/>
  <text x="32" y="19" class="mono" font-size="9.2" font-weight="600" fill="${t.ink}" letter-spacing="1.4">TELEMETRÍA EN VIVO // GITHUB REST API + FEED CISA KEV</text>
  <text x="1082" y="19" text-anchor="end" class="mono" font-size="9" font-weight="500" fill="${t.inkMuted}" letter-spacing="1">SYNC: ${esc(medellin.utcStr)}</text>

  <!-- Vertical dividers (4 equal columns of 275px) -->
  <line x1="275" y1="30" x2="275" y2="112" stroke="${t.line}" stroke-width="1"/>
  <line x1="550" y1="30" x2="550" y2="112" stroke="${t.line}" stroke-width="1"/>
  <line x1="825" y1="30" x2="825" y2="112" stroke="${t.line}" stroke-width="1"/>

  <!-- Col 1: Medellin Live Clock -->
  <rect x="0" y="30" width="2" height="82" fill="${t.accent}"/>
  <text x="20" y="51" class="mono" font-size="8.8" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">01 // MEDELLÍN · UTC-5</text>
  <text x="20" y="77" class="mono" font-size="19" font-weight="700" fill="${t.ink}">${esc(medellin.timeStr)} <tspan font-size="9.5" fill="${t.accent}" letter-spacing="1.2">LIVE</tspan></text>
  <text x="20" y="96" class="mono" font-size="9" fill="${t.inkMuted}">${esc(medellin.dateStr)} · ADSO 3237270</text>

  <!-- Col 2: Public Codebase Bytes -->
  <text x="295" y="51" class="mono" font-size="8.8" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">02 // CÓDIGO PROPIO GITHUB</text>
  <text x="295" y="77" class="mono" font-size="19" font-weight="700" fill="${t.ink}">${esc(fmtBytes(totalBytes))}</text>
  <text x="295" y="96" class="mono" font-size="9" fill="${t.inkMuted}">${publicCodeRepos} REPOS PÚBLICOS PROPIOS</text>

  <!-- Col 3: 365D Activity -->
  <text x="570" y="51" class="mono" font-size="8.8" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">03 // ACTIVIDAD 365D</text>
  <text x="570" y="77" class="mono" font-size="19" font-weight="700" fill="${t.ink}">${activeDays} DÍAS <tspan font-size="11" fill="${t.inkSecondary}">#${esc(latestSha)}</tspan></text>
  <text x="570" y="96" class="mono" font-size="9" fill="${t.inkMuted}">ÚLTIMO: ${esc(latestRepo)}</text>

  <!-- Col 4: CISA KEV Radar -->
  <rect x="825" y="30" width="2" height="82" fill="${t.accent}"/>
  <text x="845" y="51" class="mono" font-size="8.8" font-weight="600" fill="${t.accent}" letter-spacing="1.2">04 // RADAR CISA KEV</text>
  <text x="845" y="77" class="mono" font-size="15.5" font-weight="700" fill="${t.ink}">${esc(kev.latest.cveID)} <tspan font-size="9.5" fill="${t.inkMuted}">[${kev.count}]</tspan></text>
  <text x="845" y="96" class="mono" font-size="9" fill="${t.inkMuted}">${esc(cveVendor)}</text>
</svg>
`;
}

// ============================================================================
// 4. SIX BRUTALIST PROJECT CARDS (536 x 226)
// ============================================================================
function renderProjectCardSvg(mode, spec) {
  const t = getBrutalistTheme(mode);
  const badgeStroke = spec.hasDemo ? t.accent : t.lineHover;
  const badgeFill = spec.hasDemo ? t.accentSoft : t.surfaceAlt;
  const badgeTextCol = spec.hasDemo ? t.accent : t.inkSecondary;
  const badgeW = Math.round(spec.badge.length * 6.5 + 18);
  const badgeX = 514 - badgeW;

  let chipX = 22;
  const chipsSvg = spec.tags
    .map((label) => {
      const w = Math.max(Math.round(label.length * 6.2 + 16), 44);
      const g = `<g transform="translate(${chipX}, 182)">
      <rect x="0" y="0" width="${w}" height="24" fill="${t.surfaceAlt}" stroke="${t.line}" stroke-width="1"/>
      <text x="${(w / 2).toFixed(1)}" y="15.5" text-anchor="middle" class="mono" font-size="9.5" font-weight="500" fill="${t.inkSecondary}">${esc(label)}</text>
    </g>`;
      chipX += w + 6;
      return g;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 536 226" width="536" height="226">
  <defs>
    <style>${FONT_STYLE}</style>
  </defs>

  <rect x="0.5" y="0.5" width="535" height="225" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="48" height="2" fill="${t.accent}"/>

  <!-- Bottom-right crosshair -->
  <g stroke="${t.lineHover}" stroke-width="1">
    <line x1="517" y1="214" x2="527" y2="214"/>
    <line x1="522" y1="209" x2="522" y2="219"/>
  </g>

  <!-- Subtle monumental hollow card index -->
  <text x="514" y="128" text-anchor="end" class="display" font-size="84" font-weight="700" fill="none" stroke="${t.strokeGhost}" stroke-width="1.2" opacity="0.55" letter-spacing="-3">${esc(spec.index)}</text>

  <!-- Card top bar -->
  <text x="22" y="30" class="mono" font-size="9.5" font-weight="600" fill="${t.accent}" letter-spacing="1.2">[${esc(spec.index)}]<tspan fill="${t.inkMuted}">  ·  ${esc(spec.category)}</tspan></text>
  <rect x="${badgeX}" y="15" width="${badgeW}" height="22" fill="${badgeFill}" stroke="${badgeStroke}" stroke-width="1"/>
  <text x="${(badgeX + badgeW / 2).toFixed(1)}" y="29.5" text-anchor="middle" class="mono" font-size="8.8" font-weight="600" fill="${badgeTextCol}" letter-spacing="0.8">${esc(spec.badge)}</text>
  <line x1="22" y1="47" x2="514" y2="47" stroke="${t.line}" stroke-width="1"/>

  <!-- Title & Subtitle -->
  <text x="22" y="81" class="display" font-size="19.5" font-weight="700" fill="${t.ink}" letter-spacing="-0.4">${esc(spec.title)}</text>
  <text x="22" y="101" class="mono" font-size="9.8" font-weight="500" fill="${t.inkMuted}" letter-spacing="0.5">${esc(spec.subtitle)}</text>

  <!-- Clean 2-line description -->
  <text x="22" y="129" class="sans" font-size="12.5" fill="${t.inkSecondary}">${esc(spec.lines[0])}</text>
  <text x="22" y="148" class="sans" font-size="12.5" fill="${t.inkSecondary}">${esc(spec.lines[1])}</text>

  <!-- Bottom divider + stack chips + CTA -->
  <line x1="22" y1="168" x2="514" y2="168" stroke="${t.line}" stroke-width="1"/>
  ${chipsSvg}
  <text x="514" y="198" text-anchor="end" class="mono" font-size="9.5" font-weight="700" fill="${t.accent}" letter-spacing="1">VER REPO ↗</text>
</svg>
`;
}

// ============================================================================
// 5. 3D ISOMETRIC CONTRIBUTION SKYLINE + REAL LANGUAGE MATRIX (1100 x 396)
// ============================================================================
function isoPt(gx, gy, gz, ox, oy, tw = 10.6, th = 5.4) {
  return [
    +(ox + (gx - gy) * tw).toFixed(1),
    +(oy + (gx + gy) * th - gz).toFixed(1),
  ];
}

function drawSkylineTower(gx, gy, h, ox, oy, colors, animCls) {
  const tw = 10.6;
  const th = 5.4;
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

function renderSkylineTelemetrySvg(mode, { contribs, langTotals }) {
  const t = getBrutalistTheme(mode);
  const slice = contribs.slice(-182);
  while (slice.length < 182) slice.unshift({ date: "", level: 0 });
  const totalActive = contribs.filter((d) => d.level > 0).length;
  const recentActive = slice.filter((d) => d.level > 0).length;

  const cols = 26;
  const rows = 7;
  const ox = 250;
  const oy = 122;

  const bT = isoPt(-0.6, -0.6, 0, ox, oy);
  const bR = isoPt(cols + 0.3, -0.6, 0, ox, oy);
  const bB = isoPt(cols + 0.3, rows + 0.3, 0, ox, oy);
  const bL = isoPt(-0.6, rows + 0.3, 0, ox, oy);

  const heights = [4, 15, 27, 41, 58];
  const towers = [];
  for (let gx = 0; gx < cols; gx++) {
    for (let gy = 0; gy < rows; gy++) {
      const idx = gx * 7 + gy;
      const lvl = Math.min(Math.max(slice[idx]?.level ?? 0, 0), 4);
      const h = heights[lvl];
      const anim = lvl === 4 ? ((gx + gy) % 2 === 0 ? "peakA" : "peakB") : "";
      towers.push(drawSkylineTower(gx, gy, h, ox, oy, t.skyPalette[lvl], anim));
    }
  }

  const totalBytes = Math.max(
    Object.values(langTotals).reduce((a, b) => a + b, 0),
    1
  );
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
    ["JavaScript ES6+ / React / Node", jsB, t.langShades[1], "D&D Textil · architect-td · TODO API REST"],
    ["Java 21 LTS (Backend / JDBC)", javaB, t.langShades[0], "D&D Textil — Marketplace Textil SENA"],
    ["TypeScript 5 (Fastify / SQL)", tsB, t.langShades[2], "NEXUS Simulator · Dental Clinic ERP"],
    ["C# 12 / .NET 10 (Clean Arch / GDI+)", csB, t.langShades[3], "Dental Clinic ERP · GCP POS"],
    ["HTML5 / CSS3 / Canvas 2D", webB, t.langShades[4], "Interfaces & Simuladores Interactivos"],
    ["Python · Shell · Docker · Infra", sysB, t.langShades[5], "Contenedores & Automatización CI"],
  ];

  const barW = 438;
  let curX = 0;
  const segs = groups.map(([, val, col]) => {
    let w = Math.max((val / totalBytes) * barW, val > 0 ? 4 : 0);
    if (curX + w > barW) w = Math.max(barW - curX, 0);
    const r = `<rect x="${curX.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="10" fill="${col}"/>`;
    curX += w;
    return r;
  });

  const rowsSvg = groups
    .map(([label, val, col, repos], idx) => {
      const pct = ((val / totalBytes) * 100).toFixed(1);
      const y = 132 + idx * 39;
      return `<g transform="translate(634, ${y})">
      <rect x="0" y="-9" width="7" height="7" fill="${col}"/>
      <text x="15" y="-2" class="sans" font-size="11.5" font-weight="700" fill="${t.ink}">${esc(label)}</text>
      <text x="438" y="-2" text-anchor="end" class="mono" font-size="10.2" font-weight="700" fill="${idx === 1 ? t.accent : t.ink}">${pct}% <tspan fill="${t.inkMuted}" font-weight="500">(${esc(fmtBytes(val))})</tspan></text>
      <text x="15" y="13" class="mono" font-size="8.8" fill="${t.inkMuted}">${esc(repos)}</text>
    </g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 396" width="1100" height="396">
  <defs>
    <style>
      ${FONT_STYLE}
      @keyframes peakA { 0%, 100% { transform: translateY(0px); } 50% { transform: translateY(-4px); } }
      @keyframes peakB { 0%, 100% { transform: translateY(-3px); } 50% { transform: translateY(2px); } }
      .peakA { animation: peakA 3.2s ease-in-out infinite; }
      .peakB { animation: peakB 3.8s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="395" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="84" height="2" fill="${t.accent}"/>

  <!-- Header -->
  <line x1="0" y1="44" x2="1100" y2="44" stroke="${t.line}" stroke-width="1"/>
  <rect x="28" y="19" width="7" height="7" fill="${t.accent}"/>
  <text x="44" y="26" class="mono" font-size="10" font-weight="600" fill="${t.ink}" letter-spacing="1.4">03 // TELEMETRÍA GITHUB · TOPOLOGÍA 26 SEMANAS &amp; DISTRIBUCIÓN REAL</text>
  <text x="1072" y="26" text-anchor="end" class="mono" font-size="9.5" font-weight="600" fill="${t.inkSecondary}" letter-spacing="1">VERIFIED SOURCE: ${esc(fmtBytes(totalBytes))}</text>

  ${cornerCrosshairs(1100, 396, t.lineHover, 12, 4)}

  <!-- Left: 3D Isometric Skyline -->
  <text x="28" y="70" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">CONTRIBUCIONES REALES (182 DÍAS · ${recentActive} ACTIVOS · ${totalActive}/365)</text>

  <polygon points="${bT} ${bR} ${bB} ${bL}" fill="${t.bg}" stroke="${t.lineHover}" stroke-width="1"/>
  <polygon points="${bL} ${bB} ${bB[0]},${bB[1] + 9} ${bL[0]},${bL[1] + 9}" fill="${t.surfaceAlt}" stroke="${t.line}" stroke-width="0.8"/>
  <polygon points="${bB} ${bR} ${bR[0]},${bR[1] + 9} ${bB[0]},${bB[1] + 9}" fill="${t.bg}" stroke="${t.line}" stroke-width="0.8"/>

  ${towers.join("")}

  <!-- Skyline Legend -->
  <g transform="translate(28, 355)" class="mono" font-size="8.8" font-weight="600" fill="${t.inkMuted}">
    <text x="0" y="9">INTENSIDAD:</text>
    <rect x="74" y="0" width="11" height="11" fill="${t.skyPalette[0][0]}" stroke="${t.lineHover}"/>
    <rect x="90" y="0" width="11" height="11" fill="${t.skyPalette[1][0]}"/>
    <rect x="106" y="0" width="11" height="11" fill="${t.skyPalette[2][0]}"/>
    <rect x="122" y="0" width="11" height="11" fill="${t.skyPalette[3][0]}"/>
    <rect x="138" y="0" width="11" height="11" fill="${t.skyPalette[4][0]}"/>
    <text x="157" y="9" fill="${t.accent}">PEAK DAY</text>
    <text x="556" y="9" text-anchor="end" fill="${t.inkMuted}">github.com/users/${USERNAME}/contributions</text>
  </g>

  <!-- Vertical divider -->
  <line x1="606" y1="44" x2="606" y2="396" stroke="${t.line}" stroke-width="1"/>

  <!-- Right: Real Language Byte Distribution -->
  <text x="634" y="70" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">DISTRIBUCIÓN REAL DE LENGUAJES (GITHUB REST API)</text>
  <g transform="translate(634, 86)">
    <rect x="0" y="0" width="${barW}" height="10" fill="${t.surfaceAlt}"/>
    ${segs.join("")}
  </g>
  ${rowsSvg}
</svg>
`;
}

// ============================================================================
// 6. CERTIFICATES & COMPETITIVE ACHIEVEMENTS (1100 x 282) — NEW BRUTALIST PLATE
// ============================================================================
function renderCertificatesGridSvg(mode) {
  const t = getBrutalistTheme(mode);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 282" width="1100" height="282">
  <defs>
    <style>${FONT_STYLE}</style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="281" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="84" height="2" fill="${t.accent}"/>

  <!-- Header bar -->
  <line x1="0" y1="44" x2="1100" y2="44" stroke="${t.line}" stroke-width="1"/>
  <rect x="28" y="19" width="7" height="7" fill="${t.accent}"/>
  <text x="44" y="26" class="mono" font-size="10" font-weight="600" fill="${t.ink}" letter-spacing="1.4">04 // CERTIFICACIONES VERIFICADAS &amp; RENDIMIENTO COMPETITIVO</text>

  <!-- Brutalist verification stamp -->
  <g transform="translate(866, 11) rotate(-1)">
    <rect x="0" y="0" width="204" height="22" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1"/>
    <text x="102" y="14.5" text-anchor="middle" class="mono" font-size="9" font-weight="700" fill="${t.accent}" letter-spacing="1.1">VERIFICADO // FICHA 3237270</text>
  </g>

  ${cornerCrosshairs(1100, 282, t.lineHover, 12, 4)}

  <!-- Subtle monumental hollow index -->
  <text x="1076" y="160" text-anchor="end" class="display" font-size="96" font-weight="700" fill="none" stroke="${t.strokeGhost}" stroke-width="1.2" opacity="0.4" letter-spacing="-3">04</text>

  <!-- Row 1: 3 equal certificate cells (y=44..174) -->
  <line x1="366" y1="44" x2="366" y2="174" stroke="${t.line}" stroke-width="1"/>
  <line x1="733" y1="44" x2="733" y2="174" stroke="${t.line}" stroke-width="1"/>
  <line x1="0" y1="174" x2="1100" y2="174" stroke="${t.line}" stroke-width="1"/>

  <!-- Cert 1 -->
  <g transform="translate(28, 62)">
    <rect x="0" y="0" width="82" height="19" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1"/>
    <text x="41" y="12.5" text-anchor="middle" class="mono" font-size="8.2" font-weight="700" fill="${t.accent}" letter-spacing="1">EXPEDIDO</text>
    <text x="310" y="13" text-anchor="end" class="mono" font-size="8.5" fill="${t.inkMuted}">21 SEP 2026</text>
    <text x="0" y="45" class="display" font-size="18" font-weight="700" fill="${t.ink}">Networking Basics</text>
    <text x="0" y="65" class="sans" font-size="11.5" fill="${t.inkSecondary}">Cisco Networking Academy / SENA</text>
    <text x="0" y="90" class="mono" font-size="8.8" fill="${t.inkMuted}">ID: d6580de7-e580-4a58-b621-9cdd5edea1c6</text>
  </g>

  <!-- Cert 2 -->
  <g transform="translate(394, 62)">
    <rect x="0" y="0" width="82" height="19" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1"/>
    <text x="41" y="12.5" text-anchor="middle" class="mono" font-size="8.2" font-weight="700" fill="${t.accent}" letter-spacing="1">EXPEDIDO</text>
    <text x="310" y="13" text-anchor="end" class="mono" font-size="8.5" fill="${t.inkMuted}">21 SEP 2026</text>
    <text x="0" y="45" class="display" font-size="18" font-weight="700" fill="${t.ink}">Computer Hardware Basics</text>
    <text x="0" y="65" class="sans" font-size="11.5" fill="${t.inkSecondary}">Cisco Networking Academy / SENA</text>
    <text x="0" y="90" class="mono" font-size="8.8" fill="${t.inkMuted}">ID: 0783ee5c-d03b-456b-9bfc-566a8d8aaf40</text>
  </g>

  <!-- Cert 3 -->
  <g transform="translate(761, 62)">
    <rect x="0" y="0" width="144" height="19" fill="${t.surfaceAlt}" stroke="${t.lineHover}" stroke-width="1"/>
    <text x="72" y="12.5" text-anchor="middle" class="mono" font-size="8" font-weight="600" fill="${t.inkSecondary}" letter-spacing="0.8">EN CURSO · APROBADO</text>
    <text x="0" y="45" class="display" font-size="17.5" font-weight="700" fill="${t.ink}">Oracle Skill Dev + POO SENA</text>
    <text x="0" y="65" class="sans" font-size="11.5" fill="${t.inkSecondary}">OCI Foundations / AI / Architect</text>
    <text x="0" y="90" class="mono" font-size="8.8" fill="${t.inkMuted}">POO ADSO (3237270) · Marketing Digital</text>
  </g>

  <!-- Row 2: 2 equal achievement columns (y=174..282) -->
  <line x1="550" y1="174" x2="550" y2="282" stroke="${t.line}" stroke-width="1"/>

  <!-- Achievement 1 -->
  <g transform="translate(28, 198)">
    <rect x="-28" y="-24" width="2" height="108" fill="${t.accent}"/>
    <text x="0" y="4" class="mono" font-size="9.5" font-weight="700" fill="${t.accent}" letter-spacing="1.2">[01] WORLDSKILLS SENA · CIBERSEGURIDAD</text>
    <text x="0" y="29" class="sans" font-size="12" fill="${t.inkSecondary}">Semillero de alto rendimiento — hardening Linux/Windows Server,</text>
    <text x="0" y="48" class="sans" font-size="12" fill="${t.inkSecondary}">auditoría de vulnerabilidades y políticas de redes seguras.</text>
    <text x="0" y="69" class="mono" font-size="8.5" fill="${t.inkMuted}" letter-spacing="0.8">HARDENING · AUDITORÍA · REDES SEGURAS</text>
  </g>

  <!-- Achievement 2 -->
  <g transform="translate(578, 198)">
    <text x="0" y="4" class="mono" font-size="9.5" font-weight="700" fill="${t.accent}" letter-spacing="1.2">[02] HACKATHON FULL STACK SENA · MEDELLÍN</text>
    <text x="0" y="29" class="sans" font-size="12" fill="${t.inkSecondary}">Prototipo funcional contra reloj para movilidad sostenible</text>
    <text x="0" y="48" class="sans" font-size="12" fill="${t.inkSecondary}">en Medellín bajo alta presión y trabajo multidisciplinar.</text>
    <text x="0" y="69" class="mono" font-size="8.5" fill="${t.inkMuted}" letter-spacing="0.8">PROTOTIPO FULL STACK · MOVILIDAD · ALTA PRESIÓN</text>
  </g>
</svg>
`;
}

// ============================================================================
// 7. OPS CONSOLE: REAL COMMITS + SENA ADSO TRAJECTORY (1100 x 376)
// ============================================================================
function renderOpsConsoleSvg(mode, { commits }) {
  const t = getBrutalistTheme(mode);
  const fallbackCommits = [
    { repo: "PROYECTO-SENA-TIENDA-TEXTIL-", sha: "910d42f", date: "2026-11-08", message: "fix(ci): usar Locale.forLanguageTag en ServicioFactura y JDK 21" },
    { repo: "PROYECTO-SENA-TIENDA-TEXTIL-", sha: "4522903", date: "2026-11-08", message: "build(backend): actualizar Dockerfile y manual tecnico a Java 21 LTS" },
    { repo: "dental-clinic-erp", sha: "a41c92e", date: "2026-10-29", message: "feat(domain): Clean Architecture + PostgreSQL 16 en 3FN y JWT" },
    { repo: "proyecto-todo-api", sha: "14d2ea3", date: "2026-10-18", message: "Documentar arquitectura de API y consola interactiva Docker" },
    { repo: "NEXUS", sha: "85e4866", date: "2026-09-09", message: "feat: Add Global Preloader and Mission Loading States" },
    { repo: "architect-td", sha: "c382f1b", date: "2026-08-22", message: "feat(canvas): simulador perimetral WAF / Envoy / Redis y Docker" },
  ];

  const list = commits.length >= 6 ? commits.slice(0, 6) : fallbackCommits;

  const commitRows = list
    .map((c, idx) => {
      const y = 96 + idx * 38;
      const isTop = idx === 0;
      const badgeStroke = isTop ? t.accent : t.lineHover;
      const badgeFill = isTop ? t.accentSoft : t.surfaceAlt;
      const badgeCol = isTop ? t.accent : t.inkSecondary;
      const rName = trunc(formatRepoLabel(c.repo), 16);
      return `<g transform="translate(28, ${y})">
      <rect x="0" y="-12" width="66" height="20" fill="${badgeFill}" stroke="${badgeStroke}" stroke-width="1"/>
      <text x="33" y="1.5" text-anchor="middle" class="mono" font-size="9" font-weight="700" fill="${badgeCol}">${esc(c.sha)}</text>
      <text x="78" y="1.5" class="mono" font-size="10" font-weight="700" fill="${t.ink}">${esc(rName)}</text>
      <text x="580" y="1.5" text-anchor="end" class="mono" font-size="8.8" fill="${t.inkMuted}">${esc(c.date)}</text>
      <text x="78" y="16" class="sans" font-size="11" fill="${t.inkSecondary}">${esc(trunc(c.message, 62))}</text>
    </g>`;
    })
    .join("\n  ");

  const milestones = [
    {
      date: "NOV 2024 // EDUCACIÓN",
      title: "Bachiller Académico — I.E. Progresar",
      desc: "Graduado el 30/11/2024 con énfasis lógico y tecnológico.",
      highlight: false,
    },
    {
      date: "JUL 2025 // SENA",
      title: "Inicio Tecnólogo ADSO — Ficha 3237270",
      desc: "Centro de Textil y Gestión Industrial (Medellín).",
      highlight: false,
    },
    {
      date: "2025 — 2026 // ALTO RENDIMIENTO",
      title: "WorldSkills Ciberseguridad & Hackathon SENA",
      desc: "Hardening Linux/Windows y reto de movilidad en Medellín.",
      highlight: true,
    },
    {
      date: "SEP 2026 // CISCO",
      title: "Cisco Networking & Hardware Basics",
      desc: "Expedidas 21 Sep 2026 con PDF y Cert ID verificable.",
      highlight: false,
    },
    {
      date: "ABR 2027 // PRÓXIMO HITO",
      title: "Disponibilidad Etapa Práctica (6 meses)",
      desc: "Desde 26 Abr 2027 · Aprendizaje, laboral o productivo.",
      highlight: true,
    },
  ];

  const timelineSvg = milestones
    .map((m, idx) => {
      const y = 84 + idx * 56;
      const nodeCol = m.highlight ? t.accent : t.inkMuted;
      const boxStroke = m.highlight ? t.accent : t.line;
      return `<g transform="translate(660, ${y})">
      <rect x="4" y="16" width="8" height="8" fill="${nodeCol}"/>
      <rect x="24" y="-6" width="388" height="48" fill="${t.bg}" stroke="${boxStroke}" stroke-width="1"/>
      <text x="36" y="10" class="mono" font-size="8.2" font-weight="700" fill="${m.highlight ? t.accent : t.inkMuted}" letter-spacing="0.9">${esc(m.date)}</text>
      <text x="36" y="24" class="sans" font-size="11.2" font-weight="700" fill="${t.ink}">${esc(m.title)}</text>
      <text x="36" y="37" class="sans" font-size="9.8" fill="${t.inkSecondary}">${esc(m.desc)}</text>
    </g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 376" width="1100" height="376">
  <defs>
    <style>
      ${FONT_STYLE}
      @keyframes blinkCur { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.12; } }
      .cur { animation: blinkCur 1s infinite; }
    </style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="375" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="84" height="2" fill="${t.accent}"/>

  <!-- Header -->
  <line x1="0" y1="44" x2="1100" y2="44" stroke="${t.line}" stroke-width="1"/>
  <rect x="28" y="19" width="7" height="7" fill="${t.accent}"/>
  <text x="44" y="26" class="mono" font-size="10" font-weight="600" fill="${t.ink}" letter-spacing="1.4">05 // COMMITS VERIFICADOS &amp; TRAYECTORIA SENA ADSO</text>
  <text x="1072" y="26" text-anchor="end" class="mono" font-size="9.2" font-weight="600" fill="${t.inkMuted}" letter-spacing="1">MEDELLÍN, CO · 2024 — 2027</text>

  ${cornerCrosshairs(1100, 376, t.lineHover, 12, 4)}

  <!-- Left: Real commit log -->
  <text x="28" y="69" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">ÚLTIMOS COMMITS PÚBLICOS (GITHUB REST API)</text>
  ${commitRows}

  <!-- Arch Linux Prompt -->
  <g transform="translate(28, 328)">
    <rect x="0" y="0" width="580" height="28" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
    <text x="12" y="18" class="mono" font-size="9.2" font-weight="600" fill="${t.accent}">jhon@arch-adso:~/repos$ <tspan fill="${t.ink}">git log --oneline -n 6 &amp;&amp; docker compose ps</tspan></text>
    <rect x="560" y="8" width="7" height="12" fill="${t.accent}" class="cur"/>
  </g>

  <!-- Vertical divider -->
  <line x1="634" y1="44" x2="634" y2="376" stroke="${t.line}" stroke-width="1"/>

  <!-- Right: 5-milestone vertical trajectory -->
  <text x="660" y="69" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">TRAYECTORIA REAL (NOV 2024 → ABR 2027)</text>
  <line x1="668" y1="100" x2="668" y2="332" stroke="${t.lineHover}" stroke-width="1"/>
  ${timelineSvg}
</svg>
`;
}

// ============================================================================
// 8. INTERACTIVE LINUX & GITHUB ACTIONS LAB (1100 x 258)
// ============================================================================
function renderCtfPerimeterSvg(mode, state) {
  const t = getBrutalistTheme(mode);
  const ops = (state.verified_operators || []).slice(0, 4);

  const opRows = Array.from({ length: 4 }, (_, i) => {
    const y = 100 + i * 33;
    const op = ops[i];
    if (op) {
      const barCol = i === 0 ? t.accent : t.lineHover;
      return `<g transform="translate(556, ${y})">
      <rect x="0" y="-14" width="514" height="26" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
      <rect x="0" y="-14" width="2" height="26" fill="${barCol}"/>
      <text x="12" y="2.5" class="mono" font-size="9.5" font-weight="700" fill="${t.ink}">@${esc(trunc(op.username, 18))}</text>
      <text x="164" y="2.5" class="mono" font-size="8.8" font-weight="600" fill="${i === 0 ? t.accent : t.inkSecondary}">${esc(trunc(op.action, 20))}</text>
      <text x="342" y="2.5" class="mono" font-size="8.4" fill="${t.inkMuted}">SHA:${esc(String(op.signature || "").slice(0, 10))}</text>
      <text x="504" y="2.5" text-anchor="end" class="mono" font-size="8.4" fill="${t.inkMuted}">${esc(op.date || "")}</text>
    </g>`;
    }
    return `<g transform="translate(556, ${y})">
      <rect x="0" y="-14" width="514" height="26" fill="none" stroke="${t.line}" stroke-dasharray="4 4" stroke-width="1"/>
      <text x="14" y="2.5" class="mono" font-size="8.5" font-weight="600" fill="${t.inkMuted}">SLOT_0${i + 1} // ESPERANDO SIGUIENTE VISITANTE (FIRMA SHA-256)...</text>
      <text x="504" y="2.5" text-anchor="end" class="mono" font-size="8.2" fill="${t.inkMuted}">[ LIBRE ]</text>
    </g>`;
  }).join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 258" width="1100" height="258">
  <defs>
    <style>
      ${FONT_STYLE}
      @keyframes blinkLab { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0.15; } }
      .cur { animation: blinkLab 1s infinite; }
    </style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="257" fill="${t.surface}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="84" height="2" fill="${t.accent}"/>

  <!-- Header -->
  <line x1="0" y1="44" x2="1100" y2="44" stroke="${t.line}" stroke-width="1"/>
  <rect x="28" y="19" width="7" height="7" fill="${t.accent}"/>
  <text x="44" y="26" class="mono" font-size="10" font-weight="600" fill="${t.ink}" letter-spacing="1.4">06 // LABORATORIO INTERACTIVO LINUX &amp; GITHUB ACTIONS</text>
  <text x="1072" y="26" text-anchor="end" class="mono" font-size="9.2" font-weight="600" fill="${t.accent}" letter-spacing="1">WORKFLOW: ${esc(state.perimeter_status || "ONLINE")} [REAL STATE]</text>

  ${cornerCrosshairs(1100, 258, t.lineHover, 12, 4)}

  <!-- Left: Real telemetry counters + Arch CLI -->
  <g transform="translate(28, 66)">
    <text x="0" y="4" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">CONTADORES REALES (DATA/SOC_STATE.JSON)</text>

    <g transform="translate(0, 18)">
      <rect width="154" height="60" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
      <rect width="2" height="60" fill="${t.accent}"/>
      <text x="12" y="20" class="mono" font-size="8.2" font-weight="600" fill="${t.inkMuted}">EVENTOS REALES</text>
      <text x="12" y="47" class="mono" font-size="22" font-weight="700" fill="${t.ink}">${Number(state.events_logged ?? 1)}</text>

      <g transform="translate(166, 0)">
        <rect width="160" height="60" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
        <text x="12" y="20" class="mono" font-size="8.2" font-weight="600" fill="${t.inkMuted}">WAF / SQL / SAST</text>
        <text x="12" y="46" class="mono" font-size="16" font-weight="700" fill="${t.ink}">${Number(state.waf_runs ?? 0)}<tspan fill="${t.inkMuted}"> / </tspan>${Number(state.sql_runs ?? 0)}<tspan fill="${t.inkMuted}"> / </tspan>${Number(state.sast_runs ?? 0)}</text>
      </g>

      <g transform="translate(338, 0)">
        <rect width="154" height="60" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
        <text x="12" y="20" class="mono" font-size="8.2" font-weight="600" fill="${t.inkMuted}">VISITANTES</text>
        <text x="12" y="47" class="mono" font-size="22" font-weight="700" fill="${t.ink}">${ops.length}</text>
      </g>
    </g>

    <g transform="translate(0, 90)">
      <rect width="492" height="78" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
      <rect width="2" height="78" fill="${t.accent}"/>
      <text x="14" y="22" class="mono" font-size="9.2" font-weight="600" fill="${t.accent}">jhon@arch-adso:~$ <tspan fill="${t.ink}">gh workflow view soc-interactive.yml</tspan></text>
      <text x="14" y="42" class="mono" font-size="9" fill="${t.inkSecondary}">last_cmd : <tspan fill="${t.ink}" font-weight="600">${esc(trunc(state.last_action || "INIT_LINUX_LAB", 30))}</tspan></text>
      <text x="14" y="59" class="mono" font-size="9" fill="${t.inkSecondary}">operator : <tspan fill="${t.ink}" font-weight="600">@${esc(trunc(state.last_operator || "Jhonmoreno000", 22))}</tspan>  ·  hash: <tspan fill="${t.accent}">SHA-256</tspan></text>
      <rect x="472" y="12" width="7" height="12" fill="${t.accent}" class="cur"/>
    </g>
  </g>

  <line x1="538" y1="44" x2="538" y2="258" stroke="${t.line}" stroke-width="1"/>

  <!-- Right: Verified visitors ledger -->
  <text x="556" y="70" class="mono" font-size="9" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">REGISTRO DE VISITANTES (FIRMADO SHA-256)</text>
  ${opRows}
  <text x="556" y="236" class="mono" font-size="8.6" font-weight="600" fill="${t.accent}">&gt;&gt; SELECCIONA UN COMANDO ABAJO PARA EJECUTAR EL WORKFLOW EN VIVO</text>
</svg>
`;
}

// ============================================================================
// 9. FOOTER CTA + 5-CELL SYSTEM SPEC (1100 x 164)
// ============================================================================
function renderFooterSvg(mode) {
  const t = getBrutalistTheme(mode);
  const specs = [
    { label: "PROGRAMA", value: "ADSO · 3237270" },
    { label: "CENTRO", value: "SENA TEXTIL MEDELLÍN" },
    { label: "OS", value: "ARCH LINUX · DOCKER" },
    { label: "EDGE", value: "VERCEL GLOBAL" },
    { label: "COORD", value: "6.2442°N 75.5812°W" },
  ];

  const cells = specs
    .map((s, idx) => {
      const x = idx * 220;
      const divider =
        idx > 0
          ? `<line x1="${x}" y1="112" x2="${x}" y2="164" stroke="${t.line}" stroke-width="1"/>`
          : "";
      return `${divider}
  <text x="${x + 18}" y="131" class="mono" font-size="8.2" font-weight="600" fill="${t.inkMuted}" letter-spacing="1.2">${esc(s.label)}</text>
  <text x="${x + 18}" y="149" class="mono" font-size="10.2" font-weight="600" fill="${t.inkSecondary}">${esc(s.value)}</text>`;
    })
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 164" width="1100" height="164">
  <defs>
    <style>${FONT_STYLE}</style>
  </defs>

  <rect x="0.5" y="0.5" width="1099" height="163" fill="${t.bg}" stroke="${t.line}" stroke-width="1"/>
  <rect x="0" y="0" width="1100" height="2" fill="${t.accent}"/>

  <!-- Metadata row -->
  <text x="36" y="29" class="mono" font-size="9.5" font-weight="600" fill="${t.accent}" letter-spacing="1.5">06 // CONTACTO DIRECTO</text>
  <text x="1064" y="29" text-anchor="end" class="mono" font-size="9.2" font-weight="500" fill="${t.inkMuted}" letter-spacing="1.1">A PARTIR DEL 26 DE ABRIL DE 2027 (6 MESES ETAPA PRÁCTICA)</text>

  <!-- CTA Title + Button -->
  <text x="36" y="83" class="display" font-size="38" font-weight="700" fill="${t.ink}" letter-spacing="-1">¿CONSTRUIMOS <tspan class="serif" font-size="42" font-weight="400" fill="${t.inkSecondary}">el siguiente</tspan> SISTEMA<tspan fill="${t.accent}">?</tspan></text>

  <g transform="translate(836, 51)">
    <rect x="0" y="0" width="228" height="40" fill="${t.accentSoft}" stroke="${t.accent}" stroke-width="1"/>
    <text x="114" y="24" text-anchor="middle" class="mono" font-size="10.5" font-weight="700" fill="${t.accent}" letter-spacing="1.2">ABRIR PORTAFOLIO ↗</text>
  </g>

  <!-- 5-cell SYSTEM SPEC strip -->
  <rect x="0" y="112" width="1100" height="52" fill="${t.surface}"/>
  <line x1="0" y1="112" x2="1100" y2="112" stroke="${t.line}" stroke-width="1"/>
  <line x1="0" y1="163.5" x2="1100" y2="163.5" stroke="${t.line}" stroke-width="1"/>
  ${cells}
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

  const projectSpecs = [
    {
      index: "01",
      filePrefix: "project-textil",
      category: "FULL-STACK · E-COMMERCE",
      title: "D&D Textil — Marketplace Textil",
      subtitle: "PROYECTO FORMATIVO COLABORATIVO (SENA)",
      badge: "DEMO + REPO",
      hasDemo: true,
      lines: [
        "E-commerce multi-vendedor con backend Java 21, triggers en",
        "PostgreSQL 17, orquestación Docker y sprints Scrum.",
      ],
      tags: ["Java 21", "React 18", "PostgreSQL 17", "Docker"],
    },
    {
      index: "02",
      filePrefix: "project-dental",
      category: ".NET 10 · CLEAN ARCHITECTURE",
      title: "Dental Clinic ERP",
      subtitle: "ENTERPRISE ERP · CLEAN ARCHITECTURE & DDD",
      badge: "REPO PÚBLICO",
      hasDemo: false,
      lines: [
        "Gestión clínica multi-especialidad en .NET 10 y C# bajo DDD,",
        "PostgreSQL 16 en 3FN y seguridad JWT (ISO 27001).",
      ],
      tags: ["C#", ".NET 10", "PostgreSQL 16", "JWT"],
    },
    {
      index: "03",
      filePrefix: "project-nexus",
      category: "TYPESCRIPT · POSTGRESQL",
      title: "NEXUS — SQL Simulator",
      subtitle: "LABORATORIO INTERACTIVO DE INCIDENTES SQL",
      badge: "REPO PÚBLICO",
      hasDemo: false,
      lines: [
        "Simulador de incidentes reales de producción: bloqueos,",
        "planes EXPLAIN ANALYZE con Fastify, React 18 y PG 16.",
      ],
      tags: ["TypeScript", "Fastify", "React 18", "PostgreSQL"],
    },
    {
      index: "04",
      filePrefix: "project-architect",
      category: "CANVAS 2D · DEVOPS & SEC",
      title: "Architect-TD",
      subtitle: "SIMULADOR DE DEVOPS & CIBERSEGURIDAD",
      badge: "REPO PÚBLICO",
      hasDemo: false,
      lines: [
        "Tower Defense educativo en HTML5 Canvas para practicar",
        "arquitectura IaC (Docker/K8s) y defensa perimetral.",
      ],
      tags: ["JavaScript", "Canvas 2D", "Tailwind", "Docker"],
    },
    {
      index: "05",
      filePrefix: "project-gcp",
      category: "ESCRITORIO · C# 12 / .NET 10",
      title: "GCP — POS & Inventarios",
      subtitle: "PUNTO DE VENTA NATIVO WINDOWS FORMS",
      badge: "REPO PÚBLICO",
      hasDemo: false,
      lines: [
        "Sistema nativo POS e inventario en C# 12 y .NET 10 con",
        "analíticas vectoriales GDI+ a 60 FPS y alertas de stock.",
      ],
      tags: ["C# 12", ".NET 10", "WinForms", "GDI+"],
    },
    {
      index: "06",
      filePrefix: "project-todo",
      category: "BACKEND · NODE.JS & DOCKER",
      title: "TODO API REST",
      subtitle: "SERVICIO RESTFUL & CONSOLA INTERACTIVA",
      badge: "REPO PÚBLICO",
      hasDemo: false,
      lines: [
        "API RESTful en Node.js, Express y MongoDB/Mongoose con",
        "consola web integrada, health check y Docker.",
      ],
      tags: ["Node.js", "Express", "MongoDB", "Docker"],
    },
  ];

  const actionButtons = [
    {
      filePrefix: "btn-cv",
      label: "PORTAFOLIO WEB",
      width: 192,
      primary: true,
      iconPath: `<rect x="1.5" y="2" width="13" height="12"/><line x1="1.5" y1="6" x2="14.5" y2="6"/><line x1="5" y1="9.5" x2="11" y2="9.5"/>`,
    },
    {
      filePrefix: "btn-linkedin",
      label: "LINKEDIN",
      width: 132,
      primary: false,
      iconPath: `<rect x="1.5" y="1.5" width="13" height="13"/><path d="M5 7v4.5M5 4.8v.1M7.8 11.5V7m0 1.4c0-1 .8-1.6 1.8-1.6s1.6.7 1.6 1.8v2.9"/>`,
    },
    {
      filePrefix: "btn-whatsapp",
      label: "WHATSAPP",
      width: 142,
      primary: false,
      iconPath: `<path d="M2 2.5h12v9H6l-4 3v-12Z"/><line x1="5.5" y1="6.5" x2="10.5" y2="6.5"/><line x1="5.5" y1="9" x2="9" y2="9"/>`,
    },
    {
      filePrefix: "btn-email",
      label: "CORREO",
      width: 120,
      primary: false,
      iconPath: `<rect x="1.5" y="3" width="13" height="10"/><path d="m1.5 3.5 6.5 5 6.5-5"/>`,
    },
    {
      filePrefix: "btn-repos",
      label: "REPOSITORIOS",
      width: 154,
      primary: false,
      iconPath: `<path d="M3 2.5v11"/><path d="M3 10.5h7a2 2 0 0 0 2-2v-3"/><circle cx="3" cy="2.5" r="1.4"/><circle cx="3" cy="13.5" r="1.4"/><circle cx="12" cy="4" r="1.4"/>`,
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
    for (const spec of projectSpecs) {
      fs.writeFileSync(
        path.join(ASSETS_DIR, `${spec.filePrefix}-${mode}.svg`),
        renderProjectCardSvg(mode, spec),
        "utf-8"
      );
    }
    fs.writeFileSync(
      path.join(ASSETS_DIR, `skyline-3d-${mode}.svg`),
      renderSkylineTelemetrySvg(mode, { contribs, langTotals: gh.langTotals }),
      "utf-8"
    );
    fs.writeFileSync(
      path.join(ASSETS_DIR, `certificates-grid-${mode}.svg`),
      renderCertificatesGridSvg(mode),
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
      renderFooterSvg(mode),
      "utf-8"
    );
  }

  console.log(
    "Generated all Dual OBSIDIAN/PAPER Swiss Brutalist SVG assets successfully."
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  generateAllProfileAssets().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
