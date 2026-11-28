// Passe 13 — captures à dpr 2 : carte de chaleur de l'assistant (bureau clair et sombre, téléphone), légende, Semaine avec 11 personnes
// (bande agrégée) et popover ouvert, Semaine avec 3 personnes (bandes individuelles par rang).
export default async function ({ browser, openPage, shot }) {
  const settle = (page) => page.evaluate(async () => { await settle(); for (let i = 0; i < 14; i++) await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => setTimeout(r, 300)); });
  const week = (page, m = 8 * 60) => page.evaluate((mm) => { setCam(levelTarget("W", todayDay + 7 - dow(todayDay), mm)); }, m);
  // ---- bureau clair
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, dpr: 2 });
    await week(page, 9 * 60); await settle(page);
    await page.click("#btnAsst"); await page.evaluate(() => document.getElementById("asst").scrollIntoView({ block: "start" })); await settle(page);
    await shot(page, "p13-assistant-bureau");
    const r = await page.evaluate(() => { const b = document.getElementById("asstLeg").getBoundingClientRect(); return { x: b.left - 12, y: b.top - 10, width: b.width + 24, height: b.height + 20 }; });
    await shot(page, "p13-legende", r);
    await page.click("#btnAsstClose"); await settle(page);
    // Rencontrer : 11 personnes → bande agrégée ; popover ouvert au clic sur un segment
    await page.evaluate(() => { for (const a of AGENDAS) setPerson(a.id, true); }); await week(page, 8 * 60); await settle(page);
    await page.evaluate(() => document.getElementById("people").scrollIntoView({ block: "center" })); await settle(page);
    await shot(page, "p13-semaine-11-personnes");
    const pt = await page.evaluate(() => { const R = aggBandRects(lastView).filter((q) => dow(q.d) < 5 && q.y1 - q.y0 > 16 * cam.dpr && q.y0 > 200).sort((a, b) => b.who.length - a.who.length)[0]; const c = document.getElementById("gpu").getBoundingClientRect(); return R ? { x: c.left + (R.x0 + R.x1) / 2 / cam.dpr, y: c.top + (R.y0 + R.y1) / 2 / cam.dpr } : null; });
    if (pt) { await page.mouse.move(pt.x, pt.y); await settle(page); await shot(page, "p13-bande-survol"); await page.mouse.click(pt.x, pt.y); await page.waitForTimeout(400); await settle(page); await shot(page, "p13-bande-popover"); await page.keyboard.press("Escape"); }
    await page.mouse.move(5, 5);
    // 3 personnes (identifiants 0, 5, 9) : bandes individuelles par rang
    await page.evaluate(() => { for (const a of AGENDAS) setPerson(a.id, [0, 5, 9].includes(a.id)); }); await settle(page);
    await shot(page, "p13-semaine-3-personnes");
    await ctx.close();
  }
  // ---- sombre
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, dpr: 2, scheme: "dark" });
    await week(page, 9 * 60); await settle(page);
    await page.click("#btnAsst"); await page.evaluate(() => document.getElementById("asst").scrollIntoView({ block: "start" })); await settle(page);
    await shot(page, "p13-assistant-sombre");
    await page.click("#btnAsstClose"); await page.evaluate(() => { for (const a of AGENDAS) setPerson(a.id, true); }); await week(page, 8 * 60); await settle(page);
    await shot(page, "p13-semaine-11-personnes-sombre");
    await ctx.close();
  }
  // ---- téléphone 390 × 844 : bande de 3 jours à partir du lundi, assistant dans le tiroir
  {
    const { page, ctx } = await openPage(browser, { w: 390, h: 844, dpr: 2, mobile: true });
    await page.evaluate(() => { if (strip.on) exitStrip(); setCam(levelTarget("D", todayDay + 7 - dow(todayDay) + 1, 13 * 60, 3)); enterStrip(); }); await settle(page);
    await page.evaluate(() => asstOpen(true)); await settle(page);
    await shot(page, "p13-assistant-telephone");
    await ctx.close();
  }
}
