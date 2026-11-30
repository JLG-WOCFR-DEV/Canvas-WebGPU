// Banc local du tableur. L'oracle du parcours observe les entrées de la feuille et les pixels du calque.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const base = "9a9a247ed0ce02c6ea07a3c30c11bf180cc1164c";
const origin = "https://tableur.local";
const date = process.argv[2] === "--now" && process.argv[3] === "reel" ? null : "2026-11-30T09:00:00Z";
const results = { date, reference: base, moteur: {}, parcours: {} };
const reference = execFileSync("git", ["show", base + ":demos/grid.html"], { cwd: root });

async function context(browser, options = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "fr-FR", timezoneId: "Europe/Paris", ...options });
  await ctx.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === "/reference") return route.fulfill({ contentType: "text/html; charset=utf-8", body: reference });
    const file = url.pathname === "/" ? "index.html" : "demos/grid.html";
    return route.fulfill({ contentType: "text/html; charset=utf-8", path: path.join(root, file) });
  });
  return ctx;
}
async function pageIn(ctx) {
  const page = await ctx.newPage();
  if (date) await page.clock.setFixedTime(new Date(date));
  return page;
}
async function ready(page) {
  await page.waitForFunction(() => typeof tele !== "undefined" && tele.last, null, { timeout: 60000 });
}
async function previousTests(browser, version) {
  const ctx = await context(browser);
  try {
    const page = await pageIn(ctx);
    await page.goto(origin + (version === "avant" ? "/reference" : "/demos/grid.html"));
    await ready(page);
    const out = results.moteur[version] = {};
    for (const [id, fault] of [["S1", ""], ["S1", "direct"], ["S2", ""], ["S3", ""]]) {
      const result = await page.evaluate(async ([id, fault]) => {
        const r = await runTest(id, fault);
        return { conforme: r.pass, echecs: r.checks.filter(c => !c.ok).map(c => c.k) };
      }, [id, fault]);
      out[id + (fault && "-" + fault)] = result;
      console.log(version, id, fault, JSON.stringify(result));
    }
  } finally { await ctx.close(); }
}

// Coordonnées à partir du layout et de la caméra, sans emprunter le picking ou les rectangles du moteur.
function sourcePoint() {
  const box = document.querySelector("#gpu").getBoundingClientRect();
  const row = Math.floor(grid.source / grid.C), col = grid.source % grid.C;
  const left = grid.colW.slice(0, col).reduce((a, b) => a + b, 0);
  return {
    x: box.left + box.width / 2 + ((left + grid.colW[col] / 2) / grid.wscale - cam.cx) * cam.S * box.width / cam.W,
    y: box.top + box.height / 2 + ((row * 20 + 10) / grid.wscale - cam.cy) * cam.S * box.height / cam.H
  };
}
function observe() {
  const { N, C, op, kc, source, vals } = grid;
  const mask = new Uint8Array(N), expected = new Float64Array(N);
  let missingValues = 0, total = 0;
  for (let i = 0; i < N; i++) {
    if (!op[i]) { expected[i] = vals[i]; continue; }
    const l = expected[i - 1], u = expected[i - C];
    const raw = op[i] === 3 ? (l + u) / 2 + kc[i] : ((l + (op[i] === 2 ? 2 : 1) * u + kc[i]) % 999983 + 999983) % 999983;
    expected[i] = Math.round(raw * 100) / 100;
    if (expected[i] !== vals[i]) missingValues++;
    if (i - 1 === source || i - C === source || mask[i - 1] || mask[i - C]) { mask[i] = 1; total++; }
  }
  const cv = document.querySelector("#chrome");
  const { data } = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height);
  let missingPixels = 0, extraPixels = 0, blue = 0, sourceMarked = false, unpaired = 0;
  const unit = cam.S / grid.wscale;
  for (let r = 0; r < grid.R; r++) {
    const y = Math.floor((r * 20 + 10) * unit - cam.cy * cam.S + cv.height / 2);
    if (y < 0 || y >= cv.height) continue;
    let left = 0;
    for (let c = 0; c < C; c++) {
      const edge = left * unit - cam.cx * cam.S + cv.width / 2;
      const x = Math.floor(edge + grid.colW[c] / 2 * unit);
      left += grid.colW[c];
      if (x < 0 || x >= cv.width) continue;
      const p = 4 * (y * cv.width + x);
      const lit = data[p + 2] > 180 && data[p + 2] > 2 * data[p] && data[p + 3] > 32;
      const cell = r * C + c, bx = Math.floor(edge + cam.dpr);
      if (bx >= 0 && bx < cv.width) {
        const b = 4 * (y * cv.width + bx);
        const stripe = data[b] === 24 && data[b + 1] === 74 && data[b + 2] === 179;
        if (stripe !== lit) unpaired++;
        if (cell === source) sourceMarked = data[b] === 23 && data[b + 1] === 46 && data[b + 2] === 129;
      }
      if (lit) blue++;
      if (mask[r * C + c] && !lit) missingPixels++;
      if (!mask[r * C + c] && lit) extraPixels++;
    }
  }
  return { source: vals[source], total, valeursDivergentes: missingValues, cellulesBleuesVisibles: blue,
    surlignagesManquants: missingPixels, surlignagesEnTrop: extraPixels, traitsIncoherents: unpaired,
    sourceEncadree: sourceMarked, bilan: document.querySelector("#guideStatus").textContent };
}
async function painted(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function journey(browser, mobile) {
  const name = mobile ? "telephone" : "bureau";
  const ctx = await context(browser, { viewport: mobile ? { width: 360, height: 640 } : { width: 1200, height: 760 }, deviceScaleFactor: 2, hasTouch: mobile, isMobile: mobile });
  const out = results.parcours[name] = {};
  try {
    const page = await pageIn(ctx);
    await page.goto(origin);
    for (const theme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: theme });
      const ratio = await page.locator(".lede").evaluate(el => {
        const luminance = rgb => rgb.match(/\d+/g).slice(0, 3).reduce((sum, channel, i) => {
          const s = Number(channel) / 255;
          return sum + [0.2126, 0.7152, 0.0722][i] * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
        }, 0);
        const a = luminance(getComputedStyle(el).color), b = luminance(getComputedStyle(document.body).backgroundColor);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      assert.ok(ratio >= 4.5, "Contraste du texte secondaire de l'accueil en thème " + theme);
    }
    await page.emulateMedia({ colorScheme: "light" });
    await page.getByRole("link", { name: /Suivre une formule/ }).click();
    await ready(page);
    assert.ok(page.url().endsWith("#formule"));
    const before = await page.evaluate(() => grid.vals[grid.source]);
    const initial = await page.evaluate(observe);
    assert.ok(initial.sourceEncadree && initial.cellulesBleuesVisibles === 0);
    const point = await page.evaluate(sourcePoint);
    assert.ok(await page.evaluate(({x,y}) => document.elementFromPoint(x,y)?.id === "gpu", point));
    if (mobile) await page.touchscreen.tap(point.x, point.y); else await page.mouse.click(point.x, point.y);
    const checkbox = page.locator("#bugGuideDirect");
    const grab = async (state, faulty) => {
      await painted(page);
      const r = out[state] = await page.evaluate(observe);
      assert.equal(r.source, Math.round((before * 2 + 1) * 100) / 100);
      assert.ok(r.cellulesBleuesVisibles > 0);
      assert.ok(r.sourceEncadree);
      assert.equal(r.traitsIncoherents, 0);
      assert.equal(r.surlignagesEnTrop, 0);
      assert.equal(r.valeursDivergentes > 0, faulty);
      assert.equal(r.surlignagesManquants > 0, faulty);
      const direct = await page.evaluate(() => {
        const i = grid.source;
        return Number(i % grid.C + 1 < grid.C && !!grid.op[i + 1]) + Number(i + grid.C < grid.N && !!grid.op[i + grid.C]);
      });
      assert.ok(r.bilan.includes((faulty ? direct : r.total).toLocaleString("fr-FR") + " formule"));
      if (faulty) assert.ok(r.bilan.includes((r.total - direct).toLocaleString("fr-FR") + " ignorées"));
      if (state !== "reprise" && date) await page.screenshot({ path: path.join(__dirname, "captures", "p15-" + name + "-" + state + ".png") });
    };
    await grab("complet", false);
    await checkbox.focus();
    await page.keyboard.press("Space");
    await grab("defaut", true);
    await checkbox.uncheck();
    await grab("reprise", false);
    // Le repère de la source et le bilan restent lisibles après la fin du surlignage.
    await page.waitForTimeout(2500);
    const end = await page.evaluate(observe);
    assert.ok(end.sourceEncadree && end.cellulesBleuesVisibles === 0 && end.bilan === out.reprise.bilan);
    await checkbox.check();
    await page.locator("#btnHome").click();
    assert.equal((await page.evaluate(observe)).valeursDivergentes, 0);
    await page.locator('[data-tier="s"]').click();
    await page.locator("#guideAction").click();
    await page.locator("#guideAction").press("Enter");
    await painted(page);
    const small = await page.evaluate(observe);
    assert.equal(small.valeursDivergentes + small.surlignagesManquants + small.surlignagesEnTrop, 0);
    assert.ok(small.cellulesBleuesVisibles > 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    out.petitPalier = small.total;
    console.log(name, "conforme", out.complet.total, "dépendants");
  } finally { await ctx.close(); }
}
(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
  try {
    if (date) {
      for (const v of ["avant", "apres"]) await previousTests(browser, v);
      assert.deepEqual(results.moteur.apres, results.moteur.avant);
      for (const id of ["S1", "S2", "S3"]) assert.ok(results.moteur.apres[id].conforme);
      assert.deepEqual(results.moteur.apres["S1-direct"].echecs, ["a", "b", "c"]);
    }
    for (const mobile of [false, true]) await journey(browser, mobile);
    const file = path.join(__dirname, "resultats_chromium.json");
    const report = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    const campaign = { figee: report.figee, reelle: report.reelle };
    campaign[date ? "figee" : "reelle"] = { ...results, execution: new Date().toISOString() };
    fs.writeFileSync(file, JSON.stringify(campaign, null, 2) + "\n");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
