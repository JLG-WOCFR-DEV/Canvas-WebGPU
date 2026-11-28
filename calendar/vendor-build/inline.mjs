import fs from "node:fs";
const [page, lib] = process.argv.slice(2);
let html = fs.readFileSync(page, "utf8"); const js = fs.readFileSync(lib, "utf8");
if (js.includes("</script")) throw new Error("le lot contient </script");
const ver = JSON.parse(fs.readFileSync(new URL("./node_modules/@ui-sdk/core/package.json", import.meta.url))).version;
const block = `<script>/*! UISDK:BEGIN — @ui-sdk/core + @ui-sdk/web ${ver} (Vercel Labs, https://github.com/vercel-labs/ui), lot esbuild réduit aux comportements
   utilisés (dialog, command, popover, alert-dialog, toast, tooltip, createParts, definePrimitive, createRovingFocus, announce, formatShortcut,
   ariaKeyshortcuts, number/stepFromKey, stepBy). Copyright 2026 Vercel, Inc. Licence Apache-2.0 : http://www.apache.org/licenses/LICENSE-2.0 —
   distribué « EN L'ÉTAT », sans garantie ; texte complet dans node_modules/@ui-sdk/core/LICENSE. */
${js}
/*! UISDK:END */</script>
`;
const re = /<script>\/\*! UISDK:BEGIN[\s\S]*?\/\*! UISDK:END \*\/<\/script>\n/;
if (re.test(html)) html = html.replace(re, () => block);
else { const i = html.indexOf("<script>"); if (i < 0) throw new Error("pas de <script>"); html = html.slice(0, i) + block + html.slice(i); }
fs.writeFileSync(page, html); console.log(`lot inliné : ${js.length} octets`);
