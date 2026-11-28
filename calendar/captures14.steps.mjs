// Passe 14 — captures à dpr 2 : téléphone (tiroir à mi-hauteur, suggestion « tous » visible) clair, sombre, choix d'une suggestion ; petit téléphone ;
// bureau : semaine où un événement « libre » est dans un créneau « tous » (assistant ouvert) + recadrage ; « Rencontrer » 11 personnes + même recadrage.
export default async function ({ browser, openPage, shot }) {
  const settle = (page) => page.evaluate(async () => { await settle(); for (let i = 0; i < 14; i++) await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => setTimeout(r, 450)); await settle(); });
  const phoneStart = (page) => page.evaluate(() => { asst.people = new Set(AGENDAS.map((a) => a.id)); asst.dur = 60; });
  // ---- téléphones
  for (const [w, h, scheme, name] of [[390, 844, "light", "p14-telephone-tiroir-clair"], [390, 844, "dark", "p14-telephone-tiroir-sombre"], [360, 640, "light", "p14-petit-telephone"]]) {
    const { page, ctx } = await openPage(browser, { w, h, dpr: 2, mobile: true, scheme });
    await settle(page); await phoneStart(page); await page.evaluate(() => asstOpen(true)); await settle(page);
    await shot(page, name);
    if (name === "p14-telephone-tiroir-clair") { await page.evaluate(() => { const b = document.querySelector('#asstSugg button[data-g="1"]'); if (b) b.click(); }); await settle(page); await shot(page, "p14-telephone-choix"); }
    if (name === "p14-petit-telephone") { await page.evaluate(() => { const b = document.querySelector('#asstSugg button[data-g="1"]'); if (b) b.click(); }); await settle(page); await shot(page, "p14-petit-telephone-choix"); }
    await ctx.close();
  }
  // ---- bureau : semaine de l'événement « libre » dans un créneau « tous »
  for (const scheme of ["light", "dark"]) {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, dpr: 2, scheme });
    const F = await page.evaluate(() => { const c = oCtx(cloneSeries()), parts = [-1, ...AGENDAS.map((a) => a.id)], F = oTransTousFixture(c, parts); asst.people = new Set(AGENDAS.map((a) => a.id)); asst.dur = 60;
      setCam(levelTarget("W", F.d, 12 * 60)); return { d: F.d, u0: F.o.u0, u1: F.o.u1 }; });
    await settle(page); await page.evaluate(() => asstOpen(true)); await settle(page);
    const clip = await page.evaluate((F) => { const v = lastView, k = dow(F.d), w = weekOf(F.d), cv = document.getElementById("gpu").getBoundingClientRect(), dpr = cam.dpr;
      const x0 = X(k, v) / dpr, x1 = X(k + 1, v) / dpr, y0 = Y(slotY(w, slotOfUtc(F.d, localToUtc(F.d, 14 * 60))), v) / dpr, y1 = Y(slotY(w, slotOfUtc(F.d, localToUtc(F.d, 17 * 60 + 15))), v) / dpr;
      return { x: cv.left + x0 - 0.35 * (x1 - x0), y: cv.top + y0, width: 1.7 * (x1 - x0), height: y1 - y0 }; }, F);
    const sfx = scheme === "dark" ? "-sombre" : "";
    await shot(page, "p14-bureau-libre" + sfx); await shot(page, "p14-bureau-libre-zoom" + sfx, clip);
    await page.evaluate(() => { asstOpen(false); for (const a of AGENDAS) setPerson(a.id, true); }); await settle(page);
    await shot(page, "p14-bureau-rencontrer-11" + sfx); await shot(page, "p14-bureau-rencontrer-11-zoom" + sfx, clip);
    await ctx.close();
  }
}
