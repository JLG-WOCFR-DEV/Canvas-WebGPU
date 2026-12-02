// Deux taps normaux fournissent les fiches de référence, lues dans le panneau.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

async function scenario(page, nom, format) {
  await page.goto("https://atelier.local/" + nom);
  await page.waitForFunction(() => document.getElementById("hzInfo").textContent.includes("Hz"));
  const cdp = await page.context().newCDPSession(page);
  const toucher = (type, p) => cdp.send("Input.dispatchTouchEvent", {type, touchPoints: p ? [{...p, id: 1}] : []});
  const points = await page.evaluate(nom => {
    // Le hit-test sert uniquement à repérer deux cibles dans la scène et un espace vide.
    const r = document.getElementById("gpu").getBoundingClientRect(), objets = new Map();
    let vide;
    for (let y = r.top + 10; y < r.bottom - 10; y += 7) for (let x = r.left + 10; x < r.right - 10; x += 7) {
      const id = nom === "graph" ? nodeAt(x, y) : instAt(x, y);
      if (id < 0) vide = {x,y};
      else if (nom !== "graph" || !hitPort(...clientToWorld(x,y))) objets.set(id, {x,y});
      if (vide && objets.size >= 2) return [...objets.values()].slice(0,2).concat(vide);
    }
    throw Error("Cibles introuvables");
  }, nom);
  const [a,b,vide] = points;
  const fiche = page.locator("#selInfo");
  const tap = async p => { await toucher("touchStart", p); await toucher("touchEnd"); return fiche.textContent(); };
  const B = await tap(b), A = await tap(a);
  assert.notEqual(A,B);
  const resultats = [];
  for (const defaut of [false,true]) {
    await page.locator("#bugCancelSelection").setChecked(defaut);
    await page.evaluate(() => window.scrollTo(0,0));
    for (const deplacement of [false,true]) {
      await tap(a);
      await toucher("touchStart", b);
      assert.equal(await fiche.textContent(), B);
      if (deplacement) await toucher("touchMove", {x:b.x+24,y:b.y+16});
      await toucher("touchCancel");
      assert.equal(await fiche.textContent(), defaut ? B : A);
      assert.equal(await tap(b), B);
    }
    const rectangle = async () => {
      await page.mouse.move(vide.x,vide.y);
      await page.mouse.down();
      await page.mouse.move(vide.x+5,vide.y);
    };
    await tap(a);
    await rectangle();
    await page.mouse.up();
    const validee = await fiche.textContent();
    const initiale = await tap(validee === A ? b : a);
    assert.notEqual(initiale,validee);
    await rectangle();
    // Le système annule la sélection rectangulaire avant le relâchement physique.
    await page.locator("#gpu").evaluate((el,p) => el.dispatchEvent(new PointerEvent("pointercancel",
      {pointerId:1, pointerType:"mouse", clientX:p.x+5, clientY:p.y, bubbles:true})), vide);
    await page.mouse.up();
    assert.equal(await fiche.textContent(), defaut ? validee : initiale);
    resultats.push({defaut, interruptionAppui:true, interruptionDeplacement:true, tapSuivant:true});
  }
  await page.locator("#bugCancelSelection").uncheck();
  await page.evaluate(() => window.scrollTo(0,0));
  await tap(a);
  const avant = await fiche.screenshot();
  await page.evaluate(() => window.scrollTo(0,0));
  await toucher("touchStart",b);
  await toucher("touchCancel");
  const apres = await fiche.screenshot({path:path.join(__dirname,"captures",`p20-${format}-${nom}.png`)});
  assert.deepEqual(apres,avant);
  return {resultats, ficheIdentiqueEnPixels:true};
}

(async () => {
  const navigateur = await chromium.launch({channel:"chrome", headless:true, args:["--enable-unsafe-webgpu","--ignore-gpu-blocklist"]});
  const rapport = {};
  try {
    for (const mobile of [false,true]) {
      const format = mobile ? "telephone" : "bureau";
      const contexte = await navigateur.newContext({viewport: mobile ? {width:390,height:844} : {width:1440,height:905},
        hasTouch:true,isMobile:mobile,deviceScaleFactor:2});
      for (const nom of ["graph","design","plan"]) {
        const page = await contexte.newPage();
        await page.route("https://atelier.local/**", route => route.fulfill({contentType:"text/html; charset=utf-8",
          path:path.join(__dirname,"../demos",nom+".html")}));
        rapport[format+"-"+nom] = await scenario(page,nom,format);
        console.log(format,nom,"OK");
        await page.close();
      }
      await contexte.close();
    }
    await fs.writeFile(path.join(__dirname,"resultats_chromium_p20.json"),JSON.stringify(rapport,null,2)+"\n");
  } finally { await navigateur.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
