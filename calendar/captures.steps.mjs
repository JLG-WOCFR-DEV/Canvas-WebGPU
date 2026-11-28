// Scénarios de captures (bench_chromium.mjs captures) : palette bureau et téléphone, popover +N, molette au focus clavier,
// focus clavier visible sur un événement, notification d'annulation. Chaque capture recopie d'abord le rendu WebGPU (texture COPY_SRC) dans un
// canvas 2D superposé (window.__snap), puisque la présentation d'un canvas WebGPU est contournée en headless.
export default async function ({ browser, openPage, shot }) {
  const settle = (page) => page.evaluate(async () => { await settle(); for (let i = 0; i < 12; i++) await new Promise((r) => requestAnimationFrame(r)); await new Promise((r) => setTimeout(r, 260)); });
  // ---- bureau 1440 × 900
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900 });
    await page.evaluate(() => { setCam(levelTarget("W", todayDay + 7, 8 * 60)); });
    await settle(page);
    await shot(page, "semaine-bureau");
    // palette ouverte au clavier (raccourci du déclencheur UI SDK) et saisie
    await page.keyboard.press("Control+k"); await page.waitForTimeout(150);
    await page.keyboard.type("déj avec Camille jeudi 12h30 1h", { delay: 5 }); await settle(page);
    await shot(page, "palette-bureau");
    await page.keyboard.press("Escape"); await settle(page);
    // recherche dans la palette (plusieurs options, surbrillance déplacée au clavier)
    await page.keyboard.press("Control+k"); await page.waitForTimeout(150); await page.keyboard.type("comi", { delay: 5 }); await page.keyboard.press("ArrowDown"); await settle(page);
    await shot(page, "palette-recherche-bureau");
    await page.keyboard.press("Escape"); await settle(page);
    // molette des jours au focus clavier : Tab depuis le bouton précédent, puis flèche
    await page.evaluate(() => { const b = document.querySelector('#levelSeg button[data-v="Y"]'); b.focus(); });
    await page.keyboard.press("Tab"); await page.keyboard.press("ArrowRight"); await settle(page);
    const wb = await page.evaluate(() => { const r = document.getElementById("wheels").getBoundingClientRect(); return { x: Math.max(0, r.left - 260), y: 0, width: Math.min(1440, r.width + 300), height: 60 }; });
    await shot(page, "molette-focus-clavier", wb);
    await shot(page, "molette-focus-clavier-plein");
    await page.keyboard.press("Shift+Tab"); await page.evaluate(() => { if (strip.on) exitStrip(); setCam(levelTarget("W", todayDay + 7, 8 * 60)); }); await settle(page);
    // focus clavier sur un événement : Tab entre dans la grille accessible, flèches ; l'anneau du moteur suit
    await page.evaluate(() => document.getElementById("btn24").focus());
    await page.keyboard.press("Tab"); await page.keyboard.press("ArrowDown"); await page.keyboard.press("ArrowRight"); await settle(page);
    const f = await page.evaluate(() => ({ ae: document.activeElement && document.activeElement.textContent, sel: sel.id }));
    console.log("focus :", f.ae, "| anneau :", f.sel);
    await shot(page, "focus-clavier-evenement");
    // Entrée ouvre le détail, Échap revient dans la grille
    await page.keyboard.press("Enter"); await settle(page); await shot(page, "detail-depuis-grille"); await page.keyboard.press("Escape"); await settle(page);
    // suppression → notification avec Annuler (UI SDK toast)
    await page.keyboard.press("Delete"); await settle(page);
    const rec = await page.evaluate(() => !!pendRec);
    if (rec) { await shot(page, "choix-recurrent"); await page.keyboard.press("Enter"); await settle(page); }
    await shot(page, "notification-annulation");
    // info-bulle au focus clavier d'un bloc réduit à sa barre (journée entière visible, 24 h)
    await page.evaluate(() => { if (pal.open) palClose(); setCam(levelTarget("W", todayDay + 14, 8 * 60)); }); await settle(page);
    await page.evaluate(() => hours24()); await settle(page);
    await page.evaluate(() => document.getElementById("btn24").focus()); await page.keyboard.press("Tab");
    await page.evaluate(() => { const it = lastItems.items.find((q) => q.kind === "t" && q.lod === 0 && q.u >= 0.999 && q.y0 > sceneRect()[1] + 40 && q.x0 > cam.W * 0.3); if (it) mirror.roving.focus(mirrorKeyOfOcc(it.o.id)); });
    await settle(page); console.log("info-bulle :", await page.evaluate(() => !document.getElementById("barTipDom").hidden));
    await shot(page, "infobulle-24h-clavier");
    await page.keyboard.press("Shift+Tab"); await page.evaluate(() => { if (strip.on) exitStrip(); }); await settle(page);
    // « +N » : bande de 14 jours sur un jour chargé, popover à ancre virtuelle
    const ok = await page.evaluate(async () => {
      for (let d = todayDay; d < todayDay + 200; d++) {
        setCam(levelTarget("W", d, 8 * 60)); enterStrip(); setDaysAt(14); await settle(); for (let i = 0; i < 6; i++) await new Promise((r) => requestAnimationFrame(r));
        const it = lastItems.items.find((q) => q.plusN > 0 && badgeRect(q) && q.y0 > sceneRect()[1] && q.y1 < cam.H - 100);
        if (it) { const b = badgeRect(it); openStack(it, b.x1, b.y0); return true; }
        exitStrip(); d += 6;
      }
      return false;
    });
    await page.waitForTimeout(300); if (ok) await shot(page, "popover-plusN"); else console.log("aucun +N trouvé");
    await page.keyboard.press("Escape"); await ctx.close();
  }
  // ---- sombre (bureau), palette
  {
    const { page, ctx } = await openPage(browser, { w: 1440, h: 900, scheme: "dark" });
    await page.evaluate(() => { setCam(levelTarget("W", todayDay + 7, 8 * 60)); }); await settle(page);
    await page.keyboard.press("Control+k"); await page.waitForTimeout(150); await page.keyboard.type("revue 3 mars 2027 15h", { delay: 5 }); await settle(page);
    await shot(page, "palette-sombre"); await ctx.close();
  }
  // ---- téléphone 390 × 844 dpr 3
  {
    const { page, ctx } = await openPage(browser, { w: 390, h: 844, dpr: 3, mobile: true });
    await settle(page); await shot(page, "telephone");
    await page.evaluate(() => document.getElementById("btnAdd").click()); await page.waitForTimeout(150);
    await page.keyboard.type("kiné demain 18h 1h", { delay: 5 }); await settle(page);
    await shot(page, "palette-telephone");
    await page.keyboard.press("Escape"); await settle(page);
    await page.evaluate(() => { const o = [...dayOccs(todayDay)].find((q) => !q.allDay && model.series.get(q.sid) && !model.series.get(q.sid).rr) || dayOccs(todayDay)[0]; if (o) { sel.id = o.id; sel.sid = o.sid; requestDelete(o); } });
    await settle(page); await shot(page, "notification-telephone"); await ctx.close();
  }
}
