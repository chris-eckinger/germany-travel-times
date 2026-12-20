"""Builds the runnable test page in ../site from the templates in this folder.

It embeds engine/engine.wasm into bench.js and fills the reference times shown on the page.
Run engine/build.sh first. The two data files in ../site are left untouched.
"""
import base64
import json
import pathlib

web_folder = pathlib.Path(__file__).resolve().parent
starter_folder = web_folder.parent
site_folder = starter_folder / "site"

# Times measured on 19 Dec 2026 in Chrome on the cloud test machine (two processor cores): unpacking, then the four calculations.
REFERENCE_UNPACK_SECONDS = 0.9
REFERENCE_RUN_SECONDS = [6.8, 5.7, 6.1, 6.4]

engine_base64 = base64.b64encode((starter_folder / "engine" / "engine.wasm").read_bytes()).decode()
bench_source = (web_folder / "bench.template.js").read_text(encoding="utf-8").replace("__ENGINE_WASM_BASE64__", engine_base64)
page_source = ((web_folder / "index.template.html").read_text(encoding="utf-8")
               .replace("__REFERENCE_UNPACK__", json.dumps(REFERENCE_UNPACK_SECONDS))
               .replace("__REFERENCE_RUNS__", json.dumps(REFERENCE_RUN_SECONDS)))

site_folder.mkdir(exist_ok=True)
(site_folder / "bench.js").write_text(bench_source, encoding="utf-8")
(site_folder / "index.html").write_text(page_source, encoding="utf-8")
(site_folder / "worker.js").write_text((web_folder / "worker.js").read_text(encoding="utf-8"), encoding="utf-8")
print("wrote", site_folder / "index.html", "and bench.js with", len(engine_base64), "characters of engine")
