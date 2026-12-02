// Exerce les commandes publiques dans un seul Chrome, sur deux tailles d’écran.
const { chromium } = require("playwright");
const fs = require("node:fs/promises");
const path = require("node:path");
const root = path.join(__dirname, "..");
const demos = ["incidents", "timeline", "plan", "graph", "design", "cad"];

function indicesConformes(indices) {
  return indices.join(",") === "n° 256,n° 257,n° 256";
}

async function inspecter(page, nom, injecter, taille) {
  const erreurs = [];
  page.on("pageerror", e => erreurs.push(e.message));
  await page.goto("https://atelier.local/demos/" + nom + ".html");
  await page.waitForFunction(() => {
    const hz = document.querySelector("#hzInfo");
    return !document.querySelector("#fatal").hidden || (hz ? hz.textContent.includes("Hz") :
      document.querySelector("#feed button") && document.querySelector("canvas").width > 300);
  });
  const fatal = page.locator("#fatal");
  if (await fatal.isVisible()) throw new Error(await fatal.innerText());
  const tiroir = page.locator("#drawerBtn");
  if (await tiroir.isVisible()) await tiroir.click();
  const oracle = page.locator("#btnOracle");
  const section = oracle.locator("xpath=ancestor::details[1]");
  if (await section.count() && !await section.evaluate(el => el.open)) await section.locator("summary").click();
  await oracle.click();
  const verdict = await page.locator("#oracleVerdict:is(.ok,.bad)").textContent();
  const resultat = { verdict, erreurs };

  if (nom === "timeline") {
    const piano = page.locator('[data-view="pr"]');
    if (injecter) await page.locator("#bugSpaceControl").check();
    await piano.focus();
    await page.keyboard.press("Space");
    await page.waitForFunction(() => document.querySelector('[data-view="pr"]').getAttribute("aria-pressed") === "true"
      || document.querySelector("#btnPlay").textContent === "Pause");
    resultat.espaceSurPiano = { pianoActif: await piano.getAttribute("aria-pressed"),
      transport: await page.locator("#btnPlay").textContent() };
  }
  if (nom === "incidents") {
    await page.locator('[data-v="replay"]').click();
    if (injecter) await page.locator("#bugReplaySkip").check();
    // La rafale du palier réduit commence ici par les incidents 256 et 257.
    await page.locator("#scrub").fill("5723");
    const indices = [];
    for (const id of ["btnNext", "btnNext", "btnPrev"]) {
      await page.locator("#" + id).click();
      indices.push(await page.locator("#detInfo").textContent());
    }
    resultat.relecture = indices;
  }
  if (nom === "timeline" || nom === "incidents") {
    const conforme = nom === "timeline"
      ? resultat.espaceSurPiano.pianoActif === "true" && resultat.espaceSurPiano.transport === "Lecture"
      : indicesConformes(resultat.relecture);
    if (conforme === injecter) throw new Error("Verdict inattendu : " + JSON.stringify(resultat));
    if (!injecter) {
      const cible = page.locator(nom === "timeline" ? "#viewSeg" : "#detail");
      await cible.screenshot({path: path.join(__dirname, "captures", `p19-${taille}-${nom}.png`)});
    }
  }
  if (!verdict.startsWith("Conforme") || erreurs.length) throw new Error(JSON.stringify(resultat));
  return resultat;
}

(async () => {
  const navigateur = await chromium.launch({ channel: "chrome", headless: true,
    args: ["--enable-unsafe-webgpu", "--ignore-gpu-blocklist"] });
  const rapport = {};
  try {
    for (const mobile of [false, true]) {
      const taille = mobile ? "telephone" : "bureau";
      const contexte = await navigateur.newContext({ viewport: mobile ? { width: 390, height: 844 } :
        { width: 1440, height: 905 }, deviceScaleFactor: 2, isMobile: mobile, hasTouch: mobile });
      await contexte.route("https://atelier.local/demos/*.html", route => route.fulfill({
        path: path.join(root, "demos", path.basename(new URL(route.request().url()).pathname)),
        contentType: "text/html; charset=utf-8" }));
      rapport[taille] = {};
      for (const demo of [...demos, "incidents-defaut", "timeline-defaut"]) {
        const page = await contexte.newPage();
        try { rapport[taille][demo] = await inspecter(page, demo.split("-")[0], demo.endsWith("-defaut"), taille); }
        catch (err) { rapport[taille][demo] = { erreurBanc: err.message }; process.exitCode = 1; }
        finally { await page.close(); }
        console.log(taille, demo, JSON.stringify(rapport[taille][demo]));
      }
      await contexte.close();
    }
    await fs.writeFile(path.join(__dirname, "resultats_chromium.json"), JSON.stringify(rapport, null, 2) + "\n");
  } finally { await navigateur.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
