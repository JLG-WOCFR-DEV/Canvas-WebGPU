// Passe 12 — captures à dpr 2 : recherche (Année, Semaine), assistant « Trouver un créneau » (bureau, téléphone, sombre), téléphone vue Jour
// avec cascade, bande de 3 jours après défilement, dialogue de portée d'une modification récurrente.
export default async function ({ browser, openPage, shot }) {
  const settle = (page) => page.evaluate(async () => { await settle(); for (let i = 0; i < 14; i++) await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => setTimeout(r, 300)); });
  const type = async (page, sel, text) => { await page.click(sel); await page.fill(sel, ""); await page.type(sel, text, { delay: 5 }); };
  // ---- bureau 1440 × 900, dpr 2
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, dpr: 2 });
    await page.evaluate(() => { setCam(levelTarget("Y", todayDay)); }); await settle(page);
    await type(page, "#search", "comite"); await settle(page);
    await shot(page, "p12-recherche-annee");
    await page.evaluate(() => { setCam(levelTarget("W", todayDay + 7 - dow(todayDay) + 7, 8 * 60)); }); await settle(page);
    await page.fill("#search", ""); await type(page, "#search", "revue"); await settle(page);
    await shot(page, "p12-recherche-semaine");
    await page.press("#search", "Enter"); await page.waitForTimeout(1500); await settle(page);
    await shot(page, "p12-recherche-entree");
    await page.press("#search", "Escape"); await settle(page);
    // assistant
    await page.evaluate(() => { setCam(levelTarget("W", todayDay + 7 - dow(todayDay), 8 * 60)); }); await settle(page);
    await page.click("#btnAsst"); await settle(page);
    await page.evaluate(() => { const s = document.getElementById("asst"); s.scrollIntoView({ block: "start" }); }); await settle(page);
    await shot(page, "p12-assistant-bureau");
    await page.focus("#twDur .tw-track"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("ArrowRight"); await settle(page);
    await page.click("#asstSugg button"); await page.waitForTimeout(900); await settle(page);
    await shot(page, "p12-assistant-suggestion");
    await page.keyboard.press("Escape"); await page.click("#btnAsstClose"); await settle(page);
    // dialogue de portée (récurrent)
    await page.evaluate(() => { const s = [...model.series.values()].find((x) => x.title === "Revue produit" && x.rr && x.rr.until > todayDay + 30); let o = null; for (let d = todayDay + 7; d < todayDay + 60 && !o; d++) o = dayOccs(d).find((q) => q.sid === s.id); setCam(levelTarget("W", o.day, 9 * 60)); sel.id = o.id; sel.sid = o.sid; renderDetail(); }); await settle(page);
    await page.selectOption("#detCal", "2"); await settle(page);
    await shot(page, "p12-dialogue-portee");
    await page.keyboard.press("Escape"); await settle(page);
    // Rencontrer : 4 personnes, top 3 des créneaux, bandes interrompues sur les blocs
    await page.evaluate(() => { for (const p of [0, 2, 3, 5]) setPerson(p, true); setCam(levelTarget("W", todayDay + 7 - dow(todayDay), 8 * 60)); }); await settle(page);
    await shot(page, "p12-rencontrer");
    // bande 3 jours après défilement d'une page et demie
    await page.evaluate(() => { for (const p of [0, 2, 3, 5]) setPerson(p, false); setCam(levelTarget("W", todayDay + 7 - dow(todayDay), 8 * 60)); enterStrip(); setDaysAt(3); snapDays(3); }); await settle(page);
    await page.evaluate(async () => { for (let i = 0; i < 30; i++) { HANDLERS.wheel({ deltaY: 25 * cam.Sy * 1.5 / 30 / cam.dpr, deltaX: 0, deltaMode: 0, clientX: 600, clientY: 400, synthetic: true, preventDefault() {} }); await new Promise((r) => requestAnimationFrame(r)); } });
    await shot(page, "p12-bande3-defilement");
    await settle(page); await shot(page, "p12-bande3-repos");
    await ctx.close();
  }
  // ---- sombre, assistant
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, dpr: 2, scheme: "dark" });
    await page.evaluate(() => { setCam(levelTarget("W", todayDay + 7 - dow(todayDay), 8 * 60)); }); await settle(page);
    await page.click("#btnAsst"); await page.evaluate(() => document.getElementById("asst").scrollIntoView({ block: "start" })); await settle(page);
    await shot(page, "p12-assistant-sombre");
    await page.fill("#search", ""); await type(page, "#search", "salle didot"); await settle(page);
    await shot(page, "p12-recherche-sombre");
    await ctx.close();
  }
  // ---- téléphone 390 × 844, dpr 2
  {
    const { page, ctx } = await openPage(browser, { w: 390, h: 844, dpr: 2, mobile: true });
    await settle(page); await shot(page, "p12-telephone-depart");
    await page.evaluate(() => { const { D } = c11Fixture(); strip.on = false; setCam(levelTarget("D", D, 8 * 60)); }); await settle(page);
    await shot(page, "p12-telephone-jour-cascade");
    await page.evaluate(() => { setCam(levelTarget("D", todayDay + 7 - dow(todayDay) + 1, 8 * 60, 3)); enterStrip(); }); await settle(page);
    await page.evaluate(() => asstOpen(true)); await settle(page);
    await shot(page, "p12-assistant-telephone");
    await ctx.close();
  }
}
