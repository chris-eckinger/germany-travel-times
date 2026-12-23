import fs from "node:fs"; import { fileURLToPath } from "node:url";
import { createRequire } from "node:module"; import vm from "node:vm"; const ROOT=new URL("../../",import.meta.url).pathname; { const f=ROOT+"docs/vendor/"; const n=fs.readdirSync(f).find(x=>/^h3.*js$/.test(x)); const s=fs.readFileSync(f+n,"utf8"); vm.runInThisContext(s,{filename:n}); }
globalThis.h3 ??= (await import(ROOT+"docs/vendor/" + fs.readdirSync(ROOT+"docs/vendor").find(f=>f.startsWith("h3")))).default ?? globalThis.h3;
globalThis.fetch = async (address) => { const path = fileURLToPath(new URL(address)); const b = fs.readFileSync(path); return new Response(b, { status: 200, headers: { "content-length": String(b.length) } }); };
