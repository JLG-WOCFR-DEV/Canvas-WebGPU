// Banc local de la passerelle. Les attentes viennent de la scène source et de calculs géométriques indépendants.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const ref = "9a9a247ed0ce02c6ea07a3c30c11bf180cc1164c";
const origin = "https://perforation.local";
const fixed = process.argv[2] !== "--now" || process.argv[3] !== "reel";
const date = fixed ? "2026-11-30T09:00:00Z" : null;
const report = { date, reference: ref, parcours: {}, historique: {} };

async function context(browser, mobile = false, baseline = false) {
  const ctx = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 },
    hasTouch: mobile, isMobile: mobile, deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris"
  });
  ctx.on("page", page => page.on("pageerror", error => console.error(new URL(page.url()).pathname, error.message)));
  if (date) await ctx.addInitScript((ms) => {
    // Conserve le temps réel des animations et fige la date civile des deux versions.
    const DateLocale = Date;
    globalThis.Date = new Proxy(DateLocale, {
      construct(target, args, newTarget) { return Reflect.construct(target, args.length ? args : [ms], newTarget); },
      get(target, key, receiver) { return key === "now" ? () => ms : Reflect.get(target, key, receiver); }
    });
  }, Date.parse(date));
  await ctx.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin || !["/demos/perfo.html", "/demos/oxy.html"].includes(url.pathname)) return route.abort();
    const file = url.pathname.slice(1);
    const body = baseline ? execFileSync("git", ["show", ref + ":" + file], { cwd: root }) : fs.readFileSync(path.join(root, file));
    return route.fulfill({ contentType: "text/html; charset=utf-8", body });
  });
  return ctx;
}

async function readyStudio(page) {
  await page.waitForFunction(() => typeof tele !== "undefined" && tele.last && !stopped);
}
async function readyOxy(page) {
  await page.waitForFunction(() => typeof tele !== "undefined" && tele.last && !stopped && !ANA.pending &&
    !JOBS.applying && !JOBS.applyQ.length && JOBS.active.size === 0);
}
function sourceGeometry() {
  const select = document.querySelector("#inspectPanel");
  const p = panels[Number(select.value)];
  const cuts = [];
  for (let k = 0; k < p.r.length; k++) {
    if (p.r[k] > 0) cuts.push({ x: p.cx[k] - p.x0, y: p.cy[k] - p.y0, r: p.r[k], half: p.hl, k });
  }
  return { panel: select.selectedOptions[0].text, w: p.w, h: p.h, margin: Number(document.querySelector("#p_margeBord").value), cuts };
}
function receivedGeometry() {
  const E = E0();
  const cuts = Array.from({ length: E.n }, (_, i) => {
    const o = i * 6, circle = E.type[i] === T_CIRCLE;
    if (!E.alive[i] || E.layer[i] !== L_DECOUP || (!circle && E.type[i] !== T_OBLONG) || E.f[o + 4] !== 0) {
      throw new Error("Découpe inattendue");
    }
    return { x: E.f[o], y: E.f[o + 1], r: E.f[o + (circle ? 2 : 3)], half: circle ? 0 : E.f[o + 2] };
  });
  return { width: doc.pw, height: doc.ph, margin: doc.margin, panels: doc.nPanels, cuts, analyzed: ANA.nCut };
}
function compareGeometry(expected, got) {
  assert.deepEqual([got.width, got.height, got.margin, got.panels], [expected.w, expected.h, expected.margin, 1]);
  assert.equal(got.analyzed, expected.cuts.length);
  assert.equal(got.cuts.length, expected.cuts.length);
  let mismatch = 0;
  for (let i = 0; i < got.cuts.length; i++) {
    const { x, y, r, half } = got.cuts[i], e = expected.cuts[i];
    if (x !== e.x || y !== e.y || r !== e.r || half !== e.half) mismatch++;
  }
  return mismatch;
}
async function setRange(page, id, value) {
  await page.locator("#" + id).evaluate((el, value) => {
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
  await page.waitForFunction(() => pendingParams === null);
}
async function transfer(ctx, page, keyboard = false) {
  const button = page.getByRole("button", { name: "Inspecter ce panneau" });
  const opened = ctx.waitForEvent("page");
  if (keyboard) await button.press("Enter");
  else if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await button.tap();
  else await button.click();
  const oxy = await opened;
  await oxy.waitForURL(origin + "/demos/oxy.html#perforation");
  await readyOxy(oxy);
  return oxy;
}
async function overlayPage(page) {
  // Le pixel de contour est lu dans le véritable calque du studio, à la projection du panneau choisi.
  return page.evaluate(() => {
    const p = panels[Number(document.querySelector("#inspectPanel").value)];
    const x = Math.round(cam.W / 2 + ((p.x0 + p.w * 0.5) / 16000 - cam.cx) * cam.S);
    const y = Math.round(cam.H / 2 + (p.y0 / 16000 - cam.cy) * cam.S);
    const data = document.querySelector("#chrome").getContext("2d").getImageData(x - 1, y - 2, 3, 5).data;
    return data.some((r, i) => i % 4 === 0 && r === 23 && data[i + 1] === 71 && data[i + 2] === 214 && data[i + 3] === 255);
  });
}
async function comparePair(oxy, cuts, grown) {
  let closest = { gap: Infinity, id: -1 };
  const a = cuts[grown];
  for (let i = 0; i < cuts.length; i++) {
    if (i === grown) continue;
    const b = cuts[i], dx = Math.max(0, Math.abs(a.x - b.x) - a.half - b.half);
    const gap = Math.hypot(dx, a.y - b.y) - a.r - b.r;
    if (gap < closest.gap) closest = { gap, id: i };
  }
  const actual = await oxy.evaluate(([a, b]) => {
    for (let i = 0; i < ANA.nRec; i++) {
      if (ANA.I[i] === Math.min(a, b) && ANA.J[i] === Math.max(a, b)) return { gap: ANA.gap[i], cls: ANA.cls[i] };
    }
    return null;
  }, [grown, closest.id]);
  assert.ok(actual);
  assert.ok(Math.abs(actual.gap - closest.gap) < 1e-9);
  assert.ok(actual.cls >= 3);
  return { attendu: closest.gap, mesure: actual.gap };
}
async function capture(page, name, samples) {
  const img = await page.screenshot({ path: path.join(__dirname, "captures", "p16-" + name + ".png") });
  if (!samples) return;
  // Deux couleurs distinctes dans la capture autour d’une découpe, prélevées hors des ponts.
  const stats = await page.evaluate(async ({ image, samples }) => {
    const raw = Uint8Array.from(atob(image), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([raw], { type: "image/png" }));
    const cv = new OffscreenCanvas(bitmap.width, bitmap.height), cx = cv.getContext("2d");
    cx.drawImage(bitmap, 0, 0);
    const box = document.querySelector("#gpu").getBoundingClientRect(), scale = bitmap.width / innerWidth;
    const color = (x, y) => Array.from(cx.getImageData(
      Math.round(scale * (box.left + box.width / 2 + (x - cam.cx) * cam.S / cam.dpr)),
      Math.round(scale * (box.top + box.height / 2 + (y - cam.cy) * cam.S / cam.dpr)), 1, 1).data);
    return { vide: color(...samples.vide), acier: color(...samples.acier) };
  }, { image: img.toString("base64"), samples });
  const distance = stats.acier.slice(0, 3).reduce((sum, channel, i) => sum + Math.abs(channel - stats.vide[i]), 0);
  assert.ok(distance > 50, JSON.stringify(stats));
  return stats;
}

async function desktop(browser) {
  const ctx = await context(browser);
  try {
    const page = await ctx.newPage();
    await page.goto(origin + "/demos/perfo.html");
    await readyStudio(page);
    const index = await page.evaluate(() => panels.find(p => p.hl > 0 && p.holes > 500).idx);
    await page.getByLabel("Panneau", { exact: true }).selectOption(String(index));
    await page.waitForFunction(() => Number(document.querySelector("#inspectPanel").value) === inspectedPanel);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    assert.ok(await overlayPage(page));
    if (fixed) await capture(page, "studio");
    await setRange(page, "p_pas", "12");
    await setRange(page, "p_margeBord", "9");
    const initial = await page.evaluate(sourceGeometry);
    // Cadre une découpe assez entourée et utilise le vrai clic d'agrandissement du studio.
    const grown = initial.cuts.findIndex(h => h.x > 600 && h.x < 900 && h.y > 300 && h.y < 700 && h.r > 4.8);
    assert.ok(grown >= 0);
    const point = await page.locator("#gpu").evaluate((canvas, k) => {
      const p = panels[inspectedPanel];
      cam.cx = p.cx[k] / 16000;
      cam.cy = p.cy[k] / 16000;
      cam.S = 32000 * cam.dpr;
      const box = canvas.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }, initial.cuts[grown].k);
    await page.mouse.click(point.x, point.y);
    const expected = await page.evaluate(sourceGeometry);
    assert.equal(expected.cuts[grown].r, initial.cuts[grown].r + 0.35 * 12);

    const oxy = await transfer(ctx, page, true);
    assert.equal(await oxy.getByRole("tab", { name: "Analyse" }).getAttribute("aria-selected"), "true");
    assert.match(await oxy.locator("#inspectionSummary").textContent(), /marge importée 9 mm/i);
    const exact = compareGeometry(expected, await oxy.evaluate(receivedGeometry));
    assert.equal(exact, 0);
    const bridge = await comparePair(oxy, expected.cuts, grown);
    assert.equal(await page.evaluate(sourceGeometry).then(x => x.cuts[grown].r), expected.cuts[grown].r);
    let pixels;
    if (fixed) {
      await capture(oxy, "analyse");
      const hole = expected.cuts[grown];
      const samples = { vide: [hole.x, hole.y], acier: null };
      for (let dx = -18; dx <= 18 && !samples.acier; dx++) for (let dy = -18; dy <= 18; dy++) {
        const x = hole.x + dx, y = hole.y + dy;
        if (expected.cuts.every(h => Math.hypot(Math.max(0, Math.abs(x - h.x) - h.half), y - h.y) > h.r + 2)) {
          samples.acier = [x, y];
          break;
        }
      }
      assert.ok(samples.acier);
      await oxy.locator("#optBridges").uncheck();
      await oxy.evaluate(([x,y]) => setCamera(x, y, 12 * cam.dpr), samples.vide);
      await oxy.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await oxy.waitForFunction(() => isSettled());
      pixels = await capture(oxy, "decoupe", samples);
    }

    await oxy.reload();
    await readyOxy(oxy);
    assert.equal(compareGeometry(expected, await oxy.evaluate(receivedGeometry)), 0);
    await oxy.close();
    await page.bringToFront();
    await page.locator("#bugInspectRadius").check();
    const faulty = await transfer(ctx, page);
    const received = await faulty.evaluate(receivedGeometry);
    const differences = compareGeometry(expected, received);
    assert.equal(differences, 1);
    assert.equal(received.cuts[grown].r, initial.cuts[grown].r);
    await faulty.close();
    await page.bringToFront();

    await page.locator("#bugInspectRadius").uncheck();
    await page.getByRole("button", { name: "1 panneau", exact: true }).click();
    await page.waitForFunction(() => panels.length === 1);
    await setRange(page, "p_seuil", "0");
    const empty = await transfer(ctx, page);
    assert.equal(compareGeometry(await page.evaluate(sourceGeometry), await empty.evaluate(receivedGeometry)), 0);
    assert.equal(await empty.evaluate(() => E0().n), 0);
    report.parcours.bureau = { fentes: expected.cuts.length, marge: expected.margin, divergences: exact, defaut: differences, pont: bridge,
      rayonInitial: initial.cuts[grown].r, rayonTransfere: expected.cuts[grown].r, pixels, panneauVide: true, actualisation: true };
    console.log("Bureau", JSON.stringify(report.parcours.bureau));
  } finally { await ctx.close(); }
}

async function mobile(browser) {
  const ctx = await context(browser, true);
  try {
    const page = await ctx.newPage();
    await page.goto(origin + "/demos/perfo.html");
    await readyStudio(page);
    await page.getByRole("button", { name: "1 panneau", exact: true }).tap();
    await page.waitForFunction(() => panels.length === 1);
    const expected = await page.evaluate(sourceGeometry);
    const oxy = await transfer(ctx, page);
    assert.equal(compareGeometry(expected, await oxy.evaluate(receivedGeometry)), 0);
    await oxy.getByRole("button", { name: "Analyse", exact: true }).tap();
    assert.ok(await oxy.locator("#inspectionSummary").isVisible());
    assert.ok(await oxy.locator("#btnCloseDrawer").evaluate(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return document.elementFromPoint(x + width / 2, y + height / 2) === element;
    }));
    if (fixed) await capture(oxy, "telephone");
    await oxy.locator("#btnCloseDrawer").tap();
    assert.equal(await oxy.locator("#inspectionSummary").isVisible(), false);
    report.parcours.telephone = { cercles: expected.cuts.length, divergences: 0 };
    console.log("Téléphone", JSON.stringify(report.parcours.telephone));
  } finally { await ctx.close(); }
}

async function historical(browser, baseline) {
  const ctx = await context(browser, false, baseline);
  const out = report.historique[baseline ? "avant" : "apres"] = {};
  try {
    const p = await ctx.newPage();
    await p.goto(origin + "/demos/perfo.html");
    await readyStudio(p);
    for (const id of ["p1", "p2", "p3"]) {
      out[id] = await p.evaluate(async (id) => {
        const r = await runTest(id);
        return { conforme: r.pass, echecs: r.checks.filter(c => !c.pass).map(c => c.k), erreur: r.error };
      }, id);
      console.log(baseline ? "Avant" : "Après", id, JSON.stringify(out[id]));
    }
    await p.goto(origin + "/demos/oxy.html");
    await readyOxy(p);
    await p.waitForFunction(() => currentFixture !== null);
    assert.equal(await p.locator("#inspectionSummary").count() && await p.locator("#inspectionSummary").isVisible(), baseline ? 0 : false);
    for (const id of ["O5", "O8"]) {
      out[id] = await p.evaluate(async (id) => {
        const r = await runTest(id, "");
        return { conforme: r.pass, echecs: r.checks.filter(c => !c.ok).map(c => c.k), erreur: r.error };
      }, id);
      console.log(baseline ? "Avant" : "Après", id, JSON.stringify(out[id]));
    }
    if (!baseline) {
      await p.goto(origin + "/demos/oxy.html#perforation");
      await p.reload();
      await readyOxy(p);
      assert.match(await p.locator("#inspectionSummary").textContent(), /indisponible/i);
      assert.equal(await p.evaluate(() => E0().n), 0);
    }
  } finally { await ctx.close(); }
}

(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
  try {
    await desktop(browser);
    await mobile(browser);
    if (fixed) {
      await historical(browser, true);
      await historical(browser, false);
      assert.deepEqual(report.historique.apres, report.historique.avant);
    }
    const file = path.join(__dirname, "resultats_chromium.json");
    const results = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
    results[fixed ? "figee" : "reelle"] = report;
    fs.writeFileSync(file, JSON.stringify(results, null, 2) + "\n");
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
