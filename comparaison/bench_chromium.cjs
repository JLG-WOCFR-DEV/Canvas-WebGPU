// L’oracle lit le rendu WebGPU présenté. Les zones attendues sont relevées sur les révisions du plan.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const origin = "https://comparaison.local";
const fixed = !process.argv.includes("reel");
const date = fixed ? "2026-11-30T09:00:00Z" : null;
const report = { date, contextes: {} };
const regions = [
  [354, 137, 479, 420], // Cloisons aux x 360 et 410, y 145–414 et battant de 66 cm.
  [496, 331, 670, 420], // Ouvertures 500–578 et 590–668, battant de 78 cm.
  [552, 83, 789, 154]  // Deux cotes et ouverture nord de 160 puis 220 cm.
];

async function createContext(browser, mobile) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 905 },
    deviceScaleFactor: 2, locale: "fr-FR", timezoneId: "Europe/Paris", isMobile: mobile, hasTouch: mobile
  });
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.fulfill({ contentType: "text/css", body: "" });
    const local = url.pathname === "/" ? "index.html" : "demos/compare.html";
    return route.fulfill({ contentType: "text/html; charset=utf-8", path: path.join(root, local) });
  });
  return context;
}

async function auditPixels(page, boxes) {
  return page.evaluate(async boxes => {
    // La séparation attendue est la ligne visible. Les images à ses extrémités servent de référence au composite.
    const viewer = document.querySelector("#stage"), marker = document.querySelector("#divider");
    const slider = document.querySelector("#split"), start = slider.value;
    const read = async value => {
      slider.value = value;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      return window.__comparateur.pixels();
    };
    const before = await read(100), after = await read(0);
    const diff = boxes.map(() => 0);
    const samples = [];
    let outside = 0, mixture = 0;
    for (let row = 0; row < before.h; row++) {
      const y = before.view.y + (row + .5 - before.h / 2) / before.view.scale;
      for (let col = 0; col < before.w; col++) {
        const o = row * before.pitch + col * 4;
        if (before.bytes[o] === after.bytes[o] && before.bytes[o + 1] === after.bytes[o + 1] &&
            before.bytes[o + 2] === after.bytes[o + 2] && before.bytes[o + 3] === after.bytes[o + 3]) continue;
        const x = before.view.x + (col + .5 - before.w / 2) / before.view.scale;
        const i = boxes.findIndex(([x1,y1,x2,y2]) => x >= x1 && x <= x2 && y >= y1 && y <= y2);
        if (i === -1) {
          outside++;
          if (samples.length < 4) samples.push({ x, y, before: [...before.bytes.slice(o, o + 4)], after: [...after.bytes.slice(o, o + 4)] });
        } else diff[i]++;
      }
    }
    for (const value of [24, 50, 76]) {
      const image = await read(value);
      const edge = marker.getBoundingClientRect(), stage = viewer.getBoundingClientRect();
      const cut = Math.round((edge.left + edge.width / 2 - stage.left) * image.w / viewer.clientWidth);
      for (let row = 0; row < image.h; row++) for (let col = 0; col < image.w; col++) {
        const reference = col < cut ? before.bytes : after.bytes;
        const o = row * image.pitch + col * 4;
        for (let c = 0; c < 4; c++) if (image.bytes[o + c] !== reference[o + c]) { mixture++; break; }
      }
    }
    const end = await read(start);
    return { divergencesHorsZones: outside, pixelsModifies: diff, erreursDeComposite: mixture, rerasterisations: end.uploads - before.uploads, samples };
  }, boxes);
}
async function drag(page, context, mobile) {
  const slider = page.getByRole("slider");
  const b = await slider.boundingBox(), y = b.y + b.height / 2;
  if (mobile) {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + b.width / 2, y }] });
    for (const portion of [.56, .65, .74]) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: b.x + b.width * portion, y }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(b.x + b.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(b.x + b.width * .74, y, { steps: 6 });
    await page.mouse.up();
  }
  assert.ok(Number(await slider.inputValue()) > 65);
}
async function capture(page, filename, pass = "p17") {
  const target = path.join(__dirname, "captures", pass + "-" + filename + ".png");
  if (fixed && (pass === "p18" || !fs.existsSync(target))) await page.screenshot({ path: target });
}
async function frames(page) {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
const svgFile = (name, attributes, contents) => ({
  name, mimeType: "image/svg+xml",
  buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${contents}</svg>`)
});
async function sampleSvgPixels(page, points) {
  return page.evaluate(async points => {
    const slider = document.querySelector("#split"), saved = slider.value;
    const pixels = [];
    for (const v of [100, 0, 50]) {
      slider.value = v;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
      const image = await window.__comparateur.pixels();
      pixels.push(points.map(([x, y]) => {
        const col = Math.floor(image.w / 2 + (x - image.view.x) * image.view.scale);
        const row = Math.floor(image.h / 2 + (y - image.view.y) * image.view.scale);
        const offset = row * image.pitch + col * 4;
        return Array.from(image.bytes.subarray(offset, offset + 3));
      }));
    }
    slider.value = saved;
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    return pixels;
  }, points);
}
async function testSvgImport(page, context, mobile, name) {
  const external = [];
  context.on("request", request => { if (request.url().startsWith("https://svg-ressource.invalid/")) external.push(request.url()); });
  const outline = '<path d="M-28,-12 H340 V196 H-28 Z" fill="none" stroke="#23394b" stroke-width="6"/>' +
    '<path d="M-28,115 H340 M235,-12 V115 M235,145 V196" fill="none" stroke="#23394b" stroke-width="5"/>' +
    '<g fill="#23394b" font-family="sans-serif" font-size="12"><text x="16" y="148">ENTRÉE</text><text x="15" y="34">BUREAU</text>' +
    '<text x="258" y="36">CUISINE</text><text x="245" y="163">SÉJOUR</text></g>' +
    '<rect x="24" y="45" width="35" height="26" fill="#e4e7dc" stroke="#738685" stroke-width="2"/>';
  const before = svgFile("maison-avant.svg", 'width="2400" height="1500" viewBox="-100 -80 500 350"', outline +
    '<rect x="100" y="-10" width="18" height="125" fill="#a82929"/>');
  const after = svgFile("maison-après.svg", 'width="600mm" height="200mm" viewBox="-45 -40 420 260"', outline +
    '<rect x="160" y="-10" width="18" height="125" fill="#2459a8"/>' +
    '<script>globalThis.svgImportProbe = true;</script><image href="https://svg-ressource.invalid/pixel.png" width="9" height="9"/>');
  const beforeInput = page.getByLabel("Plan avant", { exact: true });
  const afterInput = page.getByLabel("Plan après", { exact: true });
  const submit = page.getByRole("button", { name: "Comparer les SVG" });
  const status = page.locator("#importStatus");
  const paper = [246, 245, 237], ink = [35, 57, 75], red = [168, 41, 41], blue = [36, 89, 168];
  const points = [[-28, 28], [109, 65], [169, 65]];
  const expected = [[ink, red, paper], [ink, paper, blue], [ink, red, blue]];
  await page.getByText("Importer deux SVG", { exact: true }).click();
  assert.ok(await submit.isDisabled());
  await beforeInput.setInputFiles(before);
  assert.ok(await submit.isDisabled());
  await afterInput.setInputFiles(after);
  if (mobile) await submit.tap(); else await submit.press("Enter");
  await page.waitForFunction(() => document.querySelector("#importStatus").textContent.includes("sont chargés"));
  assert.ok(await page.getByRole("heading", { name: "Plans comparés" }).isVisible());
  assert.equal(await page.locator("#svgBeforeName").textContent(), before.name);
  assert.equal(await page.locator("#svgAfterName").textContent(), after.name);
  assert.deepEqual(await sampleSvgPixels(page, points), expected);
  const view = await page.evaluate(async () => (await window.__comparateur.pixels()).view);
  assert.equal(view.x, 150);
  assert.equal(view.y, 95);
  assert.deepEqual(external, []);
  assert.equal(await page.evaluate(() => globalThis.svgImportProbe), undefined);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  if (mobile) await page.evaluate(() => window.scrollTo(0, 0));
  await frames(page);
  await capture(page, name, "p18");

  await page.getByText("Diagnostic du rendu").click();
  await page.locator("#bugSvgOrigin").check();
  const displaced = await sampleSvgPixels(page, points);
  const references = expected.flat();
  const mismatches = displaced.flat().filter((pixel, i) => !pixel.every((c, j) => c === references[i][j])).length;
  assert.ok(mismatches > 0);
  await page.locator("#bugSvgOrigin").uncheck();
  assert.deepEqual(await sampleSvgPixels(page, points), expected);
  await page.getByText("Diagnostic du rendu").click();

  const malformed = { name: "invalide.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg") };
  await afterInput.setInputFiles(malformed);
  await submit.click();
  await page.waitForFunction(() => document.querySelector("#importStatus").dataset.error === "true");
  assert.match(await status.textContent(), /invalide\.svg.*SVG valide/);
  assert.equal(await page.locator("#svgAfterName").textContent(), after.name);
  assert.deepEqual(await sampleSvgPixels(page, points), expected);
  await page.getByRole("button", { name: "Zoomer", exact: true }).click();
  assert.notEqual(await page.locator("#zoomValue").textContent(), "×1");
  await page.getByRole("button", { name: "Recadrer" }).click();
  assert.deepEqual(await sampleSvgPixels(page, points), expected);

  // Fichiers sans viewBox, dimensions physiques et unités CSS équivalentes.
  const physical = svgFile("cotes-mm.svg", 'width="50.8mm" height="25.4mm"', '<rect x="20" y="10" width="30" height="40" fill="#2459a8"/>');
  const logical = svgFile("cotes-px.svg", 'width="192px" height="96"', '<rect x="20" y="10" width="30" height="40" fill="#2459a8"/>');
  await page.evaluate(() => {
    const read = File.prototype.text;
    File.prototype.text = async function () {
      if (this.name === "lecture-lente.svg") await new Promise(resolve => { globalThis.resumeImportRead = resolve; });
      return read.call(this);
    };
  });
  await afterInput.setInputFiles({ ...after, name: "lecture-lente.svg" });
  await submit.click();
  await page.waitForFunction(() => typeof globalThis.resumeImportRead === "function");
  await beforeInput.setInputFiles(physical);
  await afterInput.setInputFiles(logical);
  await submit.click();
  await page.waitForFunction(() => document.querySelector("#svgAfterName").textContent === "cotes-px.svg");
  await page.evaluate(() => globalThis.resumeImportRead());
  assert.deepEqual(await sampleSvgPixels(page, [[35, 32]]), [[blue], [blue], [blue]]);
  assert.equal(await page.locator("#svgAfterName").textContent(), "cotes-px.svg");
  await page.getByRole("button", { name: "Revenir à l’exemple" }).click();
  await page.getByRole("heading", { name: "Modifications" }).waitFor();
  assert.ok(await submit.isDisabled());
  assert.ok(await page.getByRole("button", { name: "Baie du séjour", exact: false }).isVisible());
  return { echantillonsConformes: 9, divergencesAvecDefaut: mismatches, dernierImportPrioritaire: true,
    erreurSansPerte: true, dimensionsAbsolues: true, reseau: external.length };
}
async function campaign(browser, mobile) {
  const context = await createContext(browser, mobile);
  const name = mobile ? "telephone" : "bureau";
  try {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", msg => { if (msg.type() === "error" || /WebGPU.*invalid/i.test(msg.text())) errors.push(msg.text()); });
    if (date) await page.clock.setFixedTime(new Date(date));
    await page.goto(origin);
    await page.getByRole("link", { name: /Comparateur de plans/ }).click();
    await page.waitForFunction(() => window.__comparateur || !document.querySelector("#gpuStatus").textContent.includes("Chargement"));
    assert.ok(await page.evaluate(() => !!window.__comparateur), await page.locator("#gpuStatus").textContent());
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await capture(page, name);

    const normal = await auditPixels(page, regions);
    assert.equal(normal.divergencesHorsZones, 0, JSON.stringify(normal));
    assert.ok(normal.pixelsModifies.every(count => count > 100));
    assert.equal(normal.erreursDeComposite, 0);
    assert.equal(normal.rerasterisations, 0);
    await page.getByText("Diagnostic du rendu").click();
    await page.locator("#bugPlanRegistration").check();
    const faulty = await auditPixels(page, regions);
    assert.ok(faulty.divergencesHorsZones > 0);
    await page.locator("#bugPlanRegistration").uncheck();
    await page.getByText("Diagnostic du rendu").click();

    await page.getByRole("button", { name: "Après", exact: true }).click();
    const slider = page.getByRole("slider");
    assert.equal(await slider.inputValue(), "0");
    await slider.press("End");
    assert.equal(await slider.inputValue(), "100");
    await page.locator("#afterLabel").waitFor({ state: "hidden" });
    await slider.press("ArrowLeft");
    assert.equal(await slider.inputValue(), "99");
    await page.getByRole("button", { name: "Comparaison", exact: true }).click();
    await drag(page, context, mobile);

    for (const [key, name] of [["wall", "Cloison du bureau"], ["door", "Porte du séjour"], ["window", "Baie du séjour"]]) {
      const control = page.getByRole("button", { name: new RegExp(name) });
      if (mobile) await control.tap(); else await control.press("Enter");
      assert.equal(await control.getAttribute("aria-pressed"), "true");
      assert.equal(await slider.inputValue(), "50");
      assert.equal(await page.locator("#selection").textContent(), name);
      await frames(page);
      const rect = await page.locator("#highlight").boundingBox(), canvas = await page.locator("#gpu").boundingBox();
      assert.ok(rect.width > 20 && rect.height > 20);
      assert.ok(rect.x >= canvas.x && rect.x + rect.width <= canvas.x + canvas.width);
      assert.ok(rect.y >= canvas.y && rect.y + rect.height <= canvas.y + canvas.height);
      if (!mobile && key === "door") await capture(page, "porte");
    }
    const zoom = await page.locator("#zoomValue").textContent();
    await page.getByRole("button", { name: "Zoomer", exact: true }).click();
    assert.notEqual(await page.locator("#zoomValue").textContent(), zoom);
    if (!mobile) {
      const before = await page.evaluate(async () => (await window.__comparateur.pixels()).view);
      const b = await page.locator("#gpu").boundingBox();
      await page.mouse.move(b.x + b.width * .28, b.y + b.height * .28);
      await page.mouse.down();
      await page.mouse.move(b.x + b.width * .34, b.y + b.height * .31, { steps: 3 });
      await page.mouse.up();
      const after = await page.evaluate(async () => (await window.__comparateur.pixels()).view);
      assert.ok(after.x < before.x && after.y < before.y);
    }
    await page.getByRole("button", { name: "Recadrer" }).click();
    assert.equal(await page.locator("#zoomValue").textContent(), "×1");
    await page.locator("#highlight").waitFor({ state: "hidden" });
    const importSvg = await testSvgImport(page, context, mobile, name);
    assert.deepEqual(errors, []);
    report.contextes[name] = { normal, defaut: faulty, zonesCadrees: 3, clavier: true, glissement: true, importSvg };
    console.log(`${name} conforme · exemple ${normal.divergencesHorsZones} pixel hors zones · SVG ${importSvg.echantillonsConformes} échantillons conformes, ${importSvg.divergencesAvecDefaut} divergents avec défaut`);
  } finally { await context.close(); }
}

(async () => {
  const browser = await chromium.launch({ headless: true, channel: "chrome", args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
  try {
    for (const mobile of [false, true]) await campaign(browser, mobile);
  } finally { await browser.close(); }
  const file = path.join(__dirname, "resultats_chromium_p18.json");
  const all = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  all[fixed ? "figee" : "reelle"] = { ...report, execution: new Date().toISOString() };
  fs.writeFileSync(file, JSON.stringify(all, null, 2) + "\n");
})().catch(error => { console.error(error); process.exitCode = 1; });
