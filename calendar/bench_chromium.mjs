// Banc Chromium (Playwright + SwiftShader) pour canvas-gpu-calendar.html — remplace le banc Node/Dawn perdu.
// Usage :
//   node bench_chromium.mjs tests   [--label avant|apres] [--only C1,C5] [--bugs none|all|plusPrev,utc] [--file page.html]
//   node bench_chromium.mjs perf    [--label avant|apres] [--file page.html]   (pan 52 semaines + zoom Mois → Semaine, temps JS par frame)
//   node bench_chromium.mjs captures [--file page.html]                        (captures/ : palette, +N, molette, focus, notification)
//   node bench_chromium.mjs axe      [--file page.html]                        (axe-core 1440×900 et 390×844, instantanés a11y, scroll horizontal)
// passe 14 : --now AAAA-MM-JJ[THH:MM] (date figée, heure de Paris ; défaut 2026-11-30T10:00) ou --now reel (date réelle). Injectée dans le script
// d'initialisation, comme l'horloge virtuelle : Date.now() et new Date() sans argument partent de cet instant et avancent au rythme de performance.now().
// Résultats fusionnés dans resultats_chromium.json sous la clé --label (défaut : apres).
// Un seul Chromium à la fois (machine à 2 cœurs). La page est emballée dans un squelette HTML à la volée (jamais écrit dans le fichier).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(import.meta.url);
// Playwright : installation locale (npm i -D playwright) en priorité, sinon l'installation globale du conteneur d'origine.
const { chromium } = (() => { for (const m of ["playwright", "/opt/npm-tools/node_modules/playwright"]) { try { return require(m); } catch {} } throw new Error("Playwright introuvable : npm i -D playwright && npx playwright install chromium"); })();

const DIR = path.dirname(new URL(import.meta.url).pathname);
const VB = path.join(DIR, "vendor-build/node_modules");
const args = process.argv.slice(2), mode = args[0] || "tests";
const opt = (k, d) => { const i = args.indexOf("--" + k); return i >= 0 ? args[i + 1] : d; };
const FILE = path.resolve(DIR, opt("file", "canvas-gpu-calendar.html"));
const LABEL = opt("label", "apres");
const OUT = path.join(DIR, "resultats_chromium.json");
const CAP = path.join(DIR, "captures");
const TEST_TIMEOUT = +opt("timeout", 20 * 60e3);

// défaut → test (placement des cases dans la page ; fixedOffset est dans la rangée C8, la table de runTest le rattache à C3 : on joue les deux)
const BUG_TEST = {
  plusPrev: ["C1"], yearJump: ["C1"], overlapFade: ["C1"], noLayoutCache: ["C1"], noEvict: ["C1"], noScissor: ["C1"], staticChrome: ["C1"], ghostLabels: ["C1"], blurText: ["C1"],
  srcPack: ["C2"], lateHost: ["C2"], utc: ["C3"], isoPinch: ["C4"], ghostUnpacked: ["C5"], jeudiPasse: ["C5"], groupPanelStale: ["C6"], groupPartialUndo: ["C6"],
  meetOverlay: ["C7"], freeOffByDst: ["C7"], fixedOffset: ["C8", "C3"], dropRecurrenceId: ["C8"],
  anchorDrift: ["C9"], stripReflow: ["C9"], hourAnchorDrift: ["C9"], dstBandShift: ["C9"], slotNotWall: ["C9"],
  mirrorStale: ["C10"], focusLost: ["C10"], ringDesync: ["C10"],
  // passe 12
  ghostInPlusN: ["C5"], cascadeBleed: ["C11"], bandWeekJump: ["C12"], recurScopeAll: ["C13"], slotNoise: ["C7"], bandOverlap: ["C7"],
  searchStaleMask: ["C14"], searchAccent: ["C14"], searchRetile: ["C14"], slotTzIgnored: ["C15"], slotHeatStale: ["C15"], slotOffByOne: ["C15"],
  // passe 13
  heatFlat: ["C15"], heatAllMissing: ["C15"], heatLegendMismatch: ["C15"], bandsUnmerged: ["C16"], bandCountWrong: ["C16"], icsDropsOverride: ["C8"],
  // passe 14
  outlineOverEvent: ["C17"], allOutlineFragmented: ["C17"], drawerHidesSlot: ["C18"], demoWeekNoAll: ["C19"],
};
// passe 12 : tests écrits pour le téléphone (session tactile de C4 : « à 390 × 844 dpr 3 » dans la spécification ; cascade de C11) — joués dans
// un contexte 390 × 844, dpr 3, tactile (le banc d'origine les jouait à 1440 × 900 : Mois sans cellules étroites → C4 (a) en échec, artefact)
// passe 14 : un test peut être joué dans plusieurs contextes (C18 : téléphone 390 × 844 et petit téléphone 360 × 640)
const TEST_CTX = { C4: "phone", C11: "phone", C18: ["phone", "phoneS"] };
const CTX_OPT = { desk: (dpr) => ({ dpr }), phone: () => ({ w: 390, h: 844, dpr: 3, mobile: true }), phoneS: () => ({ w: 360, h: 640, dpr: 2, mobile: true }) };
// passe 14 : date figée (défaut) ou réelle ; instant UTC calculé pour Europe/Paris (décalage lu par Intl à cette date)
const NOW_OPT = opt("now", "2026-11-30T10:00");
const NOW_MS = (() => { if (NOW_OPT === "reel" || NOW_OPT === "real") return null; const m = NOW_OPT.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/); if (!m) throw new Error("--now AAAA-MM-JJ[THH:MM] ou reel");
  const [y, mo, d, h = "10", mi = "00"] = m.slice(1), guess = Date.UTC(+y, +mo - 1, +d, +h, +mi);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
  return guess - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - guess); })();

const SKELETON = (body) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light}body{margin:0;font:14px system-ui}[hidden]{display:none!important}</style></head><body>${body}</body></html>`;
const FONT_CSS = [["IBM Plex Sans Condensed", "ibm-plex-sans-condensed", [300, 400, 500, 600]], ["IBM Plex Mono", "ibm-plex-mono", [400, 500]]]
  .flatMap(([fam, pkg, ws]) => ws.map((w) => `@font-face{font-family:"${fam}";font-style:normal;font-weight:${w};font-display:block;src:url(https://cal.local/fonts/${pkg}/${w}.woff2) format("woff2")}`)).join("\n");

// Contexte WebGPU de remplacement : rend dans une texture COPY_SRC (la présentation d'un canvas WebGPU fait tomber le GPU headless) ;
// __snap() relit chaque texture et la recopie dans un canvas 2D superposé, juste avant une capture d'écran.
const INIT = `(() => {
  window.__gpuErrors = []; window.__shimCtx = [];
  // passe 14 : date figée (--now) : Date.now() / new Date() partent de NOW_MS et avancent avec performance.now() (horloge virtuelle comprise)
  if (${NOW_MS !== null}) { const RD = Date, T0 = ${NOW_MS}, p0 = performance.now(), pn = () => performance.now() - p0;
    const FD = function (...a) { if (!new.target) return RD(); return a.length ? new RD(...a) : new RD(T0 + pn()); };
    FD.prototype = RD.prototype; FD.now = () => Math.floor(T0 + pn()); FD.UTC = RD.UTC; FD.parse = RD.parse; Object.defineProperty(FD, "name", { value: "Date" }); window.Date = FD; window.__nowFixed = T0; }
  // le banc Node d'origine exposait les écouteurs d'un élément (el.listeners[type]) : C6 les appelle ; on les enregistre ici à l'identique
  const ael = EventTarget.prototype.addEventListener;
  EventTarget.prototype.addEventListener = function (type, fn, o) { if (this instanceof Element && typeof fn === "function") { if (!Object.prototype.hasOwnProperty.call(this, "listeners")) Object.defineProperty(this, "listeners", { value: {}, enumerable: false }); (this.listeners[type] ||= []).push(fn); } return ael.call(this, type, fn, o); };
  // l'ancien banc posait le canvas à l'origine : les gestes des tests (ev()) donnent des coordonnées relatives au canvas. Dans la page réelle
  // il est sous la barre d'outils ; pendant un test (testBusy), son rect est donc ramené à l'origine (option --origin 0 pour désactiver)
  if (${opt("origin", "1") === "1"}) document.addEventListener("DOMContentLoaded", () => { const cv = document.getElementById("gpu"); if (!cv) return; const g = cv.getBoundingClientRect.bind(cv);
    cv.getBoundingClientRect = () => { const r = g(); try { if (testBusy) return new DOMRect(0, 0, r.width, r.height); } catch (e) { /* page sans testBusy */ } return r; }; });
  // la page n'a pas de verdict #vC9 (C9 partage la rangée de C8) : showTest y écrirait dans null ; conteneur ajouté s'il manque
  document.addEventListener("DOMContentLoaded", () => { if (!document.getElementById("vC9") && document.getElementById("vC8")) { const d = document.createElement("div"); d.className = "verdict"; d.id = "vC9"; d.dataset.bench = "1"; document.getElementById("vC8").after(d); } });
  if (!navigator.gpu) return;
  const rd = GPUAdapter.prototype.requestDevice;
  GPUAdapter.prototype.requestDevice = async function (...a) { const d = await rd.apply(this, a); window.__device = d;
    d.addEventListener("uncapturederror", (e) => window.__gpuErrors.push(String(e.error && e.error.message || e.error)));
    d.lost.then((i) => window.__gpuErrors.push("device lost: " + i.reason + " " + i.message)); return d; };
  // contre-pression : sans présentation, rien ne freine rAF et la file GPU (SwiftShader) s'allonge sans fin ; on retient les rappels
  // rAF tant que plus de MAXQ soumissions ne sont pas terminées (ce que ferait la chaîne d'échange d'un vrai canvas)
  let inflight = 0; const MAXQ = ${+opt("maxq", 1)}, sb = GPUQueue.prototype.submit;
  GPUQueue.prototype.submit = function (cbs) { const r = sb.call(this, cbs); inflight++; this.onSubmittedWorkDone().then(() => inflight--, () => inflight--); window.__inflight = () => inflight; return r; };
  // un seul lot par frame native (sinon la boucle du moteur, inscrite la première, affame les autres rappels)
  const raf = window.requestAnimationFrame.bind(window); let q = new Map(), qid = 0, armed = false;
  // horloge virtuelle (--vclock 1, défaut) : chaque frame avance de 16,67 ms quelle que soit la durée réelle sous SwiftShader, comme un écran
  // à 60 Hz ; à l'intérieur d'une frame, performance.now() avance au temps réel (les durées JS restent mesurées), sans jamais reculer
  const VCLOCK = ${opt("vclock", "1") === "1"}, pnow = performance.now.bind(performance); let vBase = pnow(), rBase = pnow(), vLast = vBase;
  if (VCLOCK) performance.now = () => { const t = Math.max(vLast, vBase + (pnow() - rBase)); vLast = t; return t; };
  const tick = () => { if (!VCLOCK) return pnow(); vBase = Math.max(vBase + 1000 / 60, vLast + 0.01); rBase = pnow(); vLast = vBase; return vBase; };
  const pump = () => { armed = false; if (inflight > MAXQ) { arm(); return; } const ts = tick(), L = q; q = new Map(); for (const cb of L.values()) { try { cb(ts); } catch (e) { setTimeout(() => { throw e; }); } } };
  const arm = () => { if (!armed) { armed = true; raf(pump); } };
  window.requestAnimationFrame = (cb) => { const id = ++qid; q.set(id, cb); arm(); return id; };
  window.cancelAnimationFrame = (id) => { q.delete(id); };
  const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, o) {
    if (type !== "webgpu" || !${opt("shim", "1") === "1"}) return gc.call(this, type, o);
    const canvas = this; let cfg = null, tex = null;
    const c = { canvas, configure(x) { cfg = x; if (tex) { tex.destroy(); tex = null; } }, unconfigure() { cfg = null; },
      getConfiguration() { return cfg; },
      getCurrentTexture() {
        if (!tex || tex.width !== canvas.width || tex.height !== canvas.height) { if (tex) tex.destroy();
          tex = cfg.device.createTexture({ size: [canvas.width, canvas.height], format: cfg.format, usage: (cfg.usage || 16) | GPUTextureUsage.COPY_SRC | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING }); }
        return tex; } };
    window.__shimCtx.push({ canvas, get tex() { return tex; }, get cfg() { return cfg; } });
    return c;
  };
  window.__snap = async () => {
    for (const o of document.querySelectorAll(".__snapov")) o.remove();
    for (const s of window.__shimCtx) {
      const t = s.tex, cv = s.canvas; if (!t || !cv.isConnected || !cv.offsetWidth) continue;
      const d = s.cfg.device, W = t.width, H = t.height, bpr = Math.ceil(W * 4 / 256) * 256;
      const buf = d.createBuffer({ size: bpr * H, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      const e = d.createCommandEncoder(); e.copyTextureToBuffer({ texture: t }, { buffer: buf, bytesPerRow: bpr }, [W, H]); d.queue.submit([e.finish()]);
      await buf.mapAsync(GPUMapMode.READ); const src = new Uint8Array(buf.getMappedRange()), img = new ImageData(W, H), bgra = String(t.format).startsWith("bgra");
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * bpr + 4 * x, j = 4 * (y * W + x); img.data[j] = src[i + (bgra ? 2 : 0)]; img.data[j + 1] = src[i + 1]; img.data[j + 2] = src[i + (bgra ? 0 : 2)]; img.data[j + 3] = 255; }
      buf.unmap(); buf.destroy();
      const ov = document.createElement("canvas"); ov.className = "__snapov"; ov.width = W; ov.height = H; ov.setAttribute("aria-hidden", "true");
      ov.style.cssText = "position:absolute;left:" + cv.offsetLeft + "px;top:" + cv.offsetTop + "px;width:" + cv.offsetWidth + "px;height:" + cv.offsetHeight + "px;pointer-events:none";
      ov.getContext("2d").putImageData(img, 0, 0); cv.after(ov);
    }
  };
  window.__unsnap = () => { for (const o of document.querySelectorAll(".__snapov")) o.remove(); };
})();`;

async function launch() {
  const ICD = "/opt/pw-browsers/chromium-1243/chrome-linux64/vk_swiftshader_icd.json";
  return chromium.launch({
    headless: true,
    env: { ...process.env, VK_ICD_FILENAMES: ICD },
    args: ["--enable-unsafe-webgpu", "--enable-features=Vulkan", "--use-vulkan=swiftshader", "--use-webgpu-adapter=swiftshader", "--disable-vulkan-surface", "--use-angle=swiftshader", "--ignore-gpu-blocklist"],
  });
}
async function openPage(browser, { w = 1440, h = 900, dpr = 1, mobile = false, hash = "", scheme = "light" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, hasTouch: mobile, colorScheme: scheme, locale: "fr-FR", timezoneId: "Europe/Paris" });
  const page = await ctx.newPage();
  const log = { console: [], pageErrors: [] };
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") log.console.push(`[${m.type()}] ${m.text()}`.slice(0, 400)); });
  page.on("pageerror", (e) => log.pageErrors.push(String(e && e.stack || e).slice(0, 600)));
  await page.addInitScript(INIT);
  const html = fs.readFileSync(FILE, "utf8");
  await page.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith("https://cal.local/fonts/")) { const [, pkg, w] = u.match(/fonts\/([^/]+)\/(\d+)\.woff2/); return route.fulfill({ status: 200, contentType: "font/woff2", body: fs.readFileSync(path.join(VB, "@fontsource", pkg, "files", `${pkg}-latin-${w}-normal.woff2`)) }); }
    if (u.startsWith("https://cal.local/")) return route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: SKELETON(html) });
    if (u.includes("fonts.googleapis.com")) return route.fulfill({ status: 200, contentType: "text/css", body: FONT_CSS });
    return route.abort();
  });
  await page.goto("https://cal.local/index.html" + hash, { waitUntil: "load" });
  if (opt("nowait", "0") !== "1") await page.waitForFunction(() => typeof lastInfo !== "undefined" && lastInfo, null, { timeout: 120e3 });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page, log };
}
const gpuErrors = (page) => page.evaluate(() => window.__gpuErrors.slice());
function merge(key, obj) {
  let all = {}; try { all = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (_) { /* nouveau fichier */ }
  all[LABEL] = all[LABEL] || {}; all[LABEL][key] = obj; all[LABEL].fichier = path.basename(FILE); all[LABEL].date = new Date().toISOString(); all[LABEL].maintenant = NOW_MS === null ? "réelle" : new Date(NOW_MS).toISOString();
  fs.writeFileSync(OUT, JSON.stringify(all, null, 1));
}
// passe 12 : textes complets dans resultats_chromium.json (seule la console est abrégée)
const summarize = (r) => ({ test: r.test, pass: r.pass, checks: (r.checks || []).map((c) => c.id + (c.pass ? "✓" : "✗")).join(" "), failed: (r.checks || []).filter((c) => !c.pass).map((c) => `(${c.id}) ${c.label} : ${String(c.detail)}`), details: Object.fromEntries((r.checks || []).map((c) => [c.id, String(c.detail)])), error: r.error ? String(r.error) : undefined, ms: Math.round(r.totalMs || 0) });

async function runOne(page, name) {
  return page.evaluate(async (n) => { try { const r = await runTest(n); return { test: r.test, pass: r.pass, checks: r.checks.map((c) => ({ id: c.id, label: c.label, pass: c.pass, detail: String(c.detail) })), error: r.error, totalMs: r.totalMs }; } catch (e) { return { test: n, pass: false, checks: [], error: "runTest : " + String(e && e.stack || e) }; } }, name)
    .then(summarize).catch((e) => summarize({ test: name, pass: false, checks: [], error: "banc : " + String(e).slice(0, 400) }));
}
async function runOne0(page, name) {
  return page.evaluate(async (n) => { const r = await runTest(n); return { test: r.test, pass: r.pass, checks: r.checks.map((c) => ({ id: c.id, label: c.label, pass: c.pass, detail: String(c.detail) })), error: r.error, totalMs: r.totalMs }; }, name)
    .then(summarize);
}
async function setBug(page, b, on) { await page.evaluate(([b, on]) => { const e = document.getElementById("bug" + b); e.checked = on; e.dispatchEvent(new Event("change", { bubbles: true })); }, [b, on]); }

async function modeTests() {
  const browser = await launch(); const t0 = Date.now();
  const only = opt("only", null), bugSel = opt("bugs", "all"), DPR = +opt("dpr", 1), ctxMode = opt("ctx", "auto");   // --ctx desk : tout à 1440 × 900 (ancien banc)
  const out = { clean: [], bugs: [], console: [], pageErrors: [], gpuErrors: [], dpr: DPR, contextes: {} };
  try {
    // noms des tests et défauts de la page (contexte bureau)
    let names, pageBugs;
    { const { ctx, page } = await openPage(browser, CTX_OPT.desk(DPR)); names = await page.evaluate(() => ALL_TESTS.slice()); pageBugs = await page.evaluate(() => Object.keys(bugs)); await ctx.close(); }
    out.tests = names;
    const list = (only ? only.split(",") : names).filter((n) => names.includes(n));
    const ctxOf = (n) => (ctxMode === "desk" ? ["desk"] : [].concat(TEST_CTX[n] || "desk"));
    const sel = bugSel === "none" ? [] : bugSel === "all" ? pageBugs : bugSel.split(",");
    for (const b of sel) if (!pageBugs.includes(b)) out.bugs.push({ bug: b, absent: true });
    out.now = NOW_MS === null ? "réelle" : new Date(NOW_MS).toISOString();
    for (const cname of ["desk", "phone", "phoneS"]) {
      const tl = list.filter((n) => ctxOf(n).includes(cname)); if (!tl.length) continue;
      const { ctx, page, log } = await openPage(browser, CTX_OPT[cname](DPR)); page.setDefaultTimeout(TEST_TIMEOUT);
      out.contextes[cname] = tl;
      for (const n of tl) { const r = await runOne(page, n); r.ctx = cname; out.clean.push(r); console.log(`${n} sans défaut [${cname}] : ${r.pass ? "conforme" : "NON CONFORME"} ${r.checks} (${r.ms} ms)${r.error ? " ERREUR " + r.error.slice(0, 300) : ""}`); for (const f of r.failed) console.log("   ✗ " + f.slice(0, 600)); }
      for (const b of sel) {
        if (!pageBugs.includes(b)) continue;
        for (const n of (BUG_TEST[b] || []).filter((t) => tl.includes(t))) {
          await setBug(page, b, true); let r; try { r = await runOne(page, n); } finally { await setBug(page, b, false); }
          const cl = out.clean.find((c) => c.test === n && c.ctx === cname), okClean = new Set(cl ? cl.checks.split(" ").filter((c) => c.endsWith("✓")).map((c) => c.slice(0, -1)) : []);
          const newly = r.checks.split(" ").filter((c) => c.endsWith("✗") && okClean.has(c.slice(0, -1))).map((c) => c.slice(0, -1));
          out.bugs.push({ bug: b, test: n, ctx: cname, detected: !r.pass, strict: newly.length > 0 || (!!r.error && !(cl && cl.error)), newlyFailed: newly, checks: r.checks, failed: r.failed, error: r.error, ms: r.ms });
          console.log(`défaut ${b} → ${n}${cname === "desk" ? "" : " [" + cname + "]"} : ${!r.pass ? "détecté" : "NON DÉTECTÉ"}${!r.pass ? (out.bugs[out.bugs.length - 1].strict ? " (strict : " + (newly.join(",") || "erreur") + ")" : " (NON strict : seuls des checks déjà en échec)") : ""} ${r.checks}`);
        }
      }
      out.gpuErrors.push(...(await gpuErrors(page)).map((e) => cname + " : " + e)); out.console.push(...log.console.map((e) => cname + " : " + e)); out.pageErrors.push(...log.pageErrors.map((e) => cname + " : " + e));
      await ctx.close();
    }
    out.bugsSansTest = pageBugs.filter((b) => !BUG_TEST[b]);
  } finally { await browser.close(); }
  out.dureeS = Math.round((Date.now() - t0) / 1000);
  merge(opt("key", "tests"), out);
  console.log(`erreurs GPU : ${out.gpuErrors.length}, console : ${out.console.length}, page : ${out.pageErrors.length}, durée ${out.dureeS} s`);
}

// ------------------------------------------------------------ temps JS par frame : pan de 52 semaines et zoom Mois → Semaine (scénario identique avant/après)
async function modePerf() {
  const browser = await launch(); const out = {};
  try {
    const { page, log } = await openPage(browser);
    out.mesures = await page.evaluate(async () => {
      const nf = () => new Promise((r) => requestAnimationFrame(r)), res = {};
      const stat = (a) => { const s = a.slice().sort((x, y) => x - y); return { frames: s.length, p50: +s[Math.floor(0.5 * (s.length - 1))].toFixed(2), p95: +s[Math.floor(0.95 * (s.length - 1))].toFixed(2), max: +s[s.length - 1].toFixed(2), moy: +(s.reduce((x, y) => x + y, 0) / s.length).toFixed(2) }; };
      const rec = async (setup, step, n) => {
        freshModel(); setup(); for (let i = 0; i < 30; i++) await nf(); await settle();
        const cpus = [], dts = []; let last = performance.now();
        testGesture = true;
        try { for (let f = 1; f <= n; f++) { step(f / n); await nf(); const now = performance.now(); dts.push(now - last); last = now; if (tele.last && tele.last.cpu != null) cpus.push(tele.last.cpu); } } finally { testGesture = false; }
        await settle(); return { jsParFrameMs: stat(cpus), intervalleMs: stat(dts) };
      };
      const td = todayDay;
      const A = levelTarget("W", td, 8 * 60), y0 = A.cy;
      res.pan52 = await rec(() => setCam(A), (k) => setCam({ ...A, cy: y0 + 52 * k * (oRowTop(weekOf(td) + 1) - oRowTop(weekOf(td))) }), 240);
      const M = levelTarget("M", td), W = levelTarget("W", td, 8 * 60);
      res.zoomMoisSemaine = await rec(() => setCam(M), (k) => setCam({ S: Math.exp(lerp(Math.log(M.S), Math.log(W.S), k)), Sy: Math.exp(lerp(Math.log(M.Sy), Math.log(W.Sy), k)), cx: lerp(M.cx, W.cx, k), cy: lerp(M.cy, W.cy, k) }), 120);
      return res;
    });
    out.avertissement = "SwiftShader (rendu logiciel, 2 cœurs) : ordre de grandeur relatif avant/après seulement, non représentatif d'un vrai GPU.";
    out.gpuErrors = await gpuErrors(page); out.pageErrors = log.pageErrors;
  } finally { await browser.close(); }
  merge("perf", out); console.log(JSON.stringify(out, null, 1));
}

// ------------------------------------------------------------ captures (regardées à l'œil) ; scénarios dans captures.steps.mjs si présent, sinon base
async function shot(page, name, clip) { await page.evaluate(() => window.__snap()); fs.mkdirSync(CAP, { recursive: true }); await page.screenshot({ path: path.join(CAP, name + ".png"), clip }); await page.evaluate(() => window.__unsnap()); console.log("capture " + name); }
async function modeCaptures() {
  const browser = await launch();
  try {
    const sf = opt("steps", "captures.steps.mjs"), steps = fs.existsSync(path.join(DIR, sf)) ? (await import(path.join(DIR, sf))).default : null;   // passe 12 : --steps captures12.steps.mjs
    if (steps) await steps({ browser, openPage, shot, CAP });
    else { const { page } = await openPage(browser); await page.waitForTimeout(800); await shot(page, "base-1440"); }
  } finally { await browser.close(); }
}

// ------------------------------------------------------------ axe-core, instantanés d'accessibilité, scroll horizontal
async function modeAxe() {
  const browser = await launch(); const out = { audits: [], scroll: [] };
  const axeSrc = fs.readFileSync(path.join(VB, "axe-core/axe.min.js"), "utf8");
  try {
    for (const [w, h, dpr, mobile, tag] of [[1440, 900, 1, false, "bureau"], [390, 844, 3, true, "telephone"]]) {
      const { page, ctx } = await openPage(browser, { w, h, dpr, mobile });
      await page.waitForTimeout(600);
      out.scroll.push({ tag, w, ...(await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, bodyScrollW: document.body.scrollWidth }))) });
      await page.addScriptTag({ content: axeSrc });
      const scenes = [["Semaine", () => setLevel && setLevel("W")], ["Mois", null]];
      void scenes;
      for (const lvl of ["W", "M", "A"]) {   // passe 14 : « A » = Semaine (ou bande) avec l'assistant « Trouver un créneau » ouvert
        if (lvl === "A") await page.evaluate(() => { if (typeof asstOpen === "function") asstOpen(true); }).catch(() => {});
        else await page.evaluate((l) => { if (typeof animateLevel === "function") animateLevel(l); else if (typeof goLevel === "function") goLevel(l); }, lvl).catch(() => {});
        await page.waitForTimeout(1200);
        await page.evaluate(async () => { for (let i = 0; i < 60; i++) { if (typeof mirror === "undefined" || (!camAnim && !mirror.timer && mirror.key === mirrorKeyOf(mirrorView()))) break; await new Promise((r) => setTimeout(r, 100)); } }).catch(() => {});   // arbre à jour (page modifiée)
        const r = await page.evaluate(async () => { const r = await axe.run(document, { resultTypes: ["violations"] }); return r.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.slice(0, 8).map((n) => n.target.join(" ")) , n: v.nodes.length })); });
        out.audits.push({ tag, niveau: lvl, violations: r, serieuses: r.filter((v) => v.impact === "serious" || v.impact === "critical").length });
        console.log(`axe ${tag} ${lvl} : ${r.length} règles en violation (${r.filter((v) => v.impact === "serious" || v.impact === "critical").length} sérieuses/critiques)`);
        for (const v of r) console.log(`   ${v.impact} ${v.id} ×${v.n} : ${v.nodes.slice(0, 3).join(" | ")}`);
        if (tag === "bureau" && LABEL !== "avant" && lvl !== "A") {
          const snap = await page.locator("#a11yTree").ariaSnapshot().catch((e) => "(arbre #a11yTree absent : " + e.message.split("\n")[0] + ")");
          fs.writeFileSync(path.join(DIR, lvl === "W" ? "a11y_semaine.txt" : "a11y_mois.txt"), snap + "\n");
        }
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  merge("axe", out); console.log(JSON.stringify(out.scroll));
}

// ------------------------------------------------------------ diagnostic : évalue un fichier JS (corps de fonction async) dans la page
async function modeEval() {
  const browser = await launch();
  try {
    const { page, log } = await openPage(browser, { w: +opt("w", 1440), h: +opt("h", 900), dpr: +opt("dpr", 1), mobile: opt("mobile", "0") === "1" });
    page.on("console", (m) => { if (m.type() === "log" || m.type() === "info") console.log("page> " + m.text().slice(0, 500)); });
    page.setDefaultTimeout(TEST_TIMEOUT);
    const src = fs.readFileSync(path.resolve(opt("js")), "utf8");
    const r = await page.evaluate(`(async () => { ${src} })()`);
    console.log(typeof r === "string" ? r : JSON.stringify(r, null, 1));
    if (opt("shot")) { await page.evaluate(() => window.__snap()); await page.screenshot({ path: opt("shot") }); }
    console.log("erreurs page :", log.pageErrors.slice(0, 5), "GPU :", (await gpuErrors(page)).slice(0, 5), "console :", log.console.slice(0, 8));
  } finally { await browser.close(); }
}

const MODES = { eval: modeEval, tests: modeTests, perf: modePerf, captures: modeCaptures, axe: modeAxe };
if (!MODES[mode]) { console.error("mode inconnu : " + mode); process.exit(2); }
MODES[mode]().catch((e) => { console.error(e); process.exit(1); });
export { launch, openPage, shot };
