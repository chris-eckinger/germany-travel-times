import sys, time
from playwright.sync_api import sync_playwright
url, shot, block_worker = sys.argv[1], sys.argv[2], sys.argv[3] == "block"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True)
    context = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    page = context.new_page(); problems = []
    page.on("console", lambda m: problems.append("console " + m.type + ": " + m.text) if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: problems.append("pageerror: " + str(e)))
    if block_worker: page.route("**/worker.js", lambda route: route.abort())
    page.goto(url); page.wait_for_load_state("networkidle")
    print("at rest:", page.inner_text("#status"), "| page scroll width", page.evaluate("document.documentElement.scrollWidth"))
    started = time.time(); page.click("#runButton")
    page.wait_for_function("document.getElementById('copyButton').disabled === false", timeout=300000)
    print(f"whole test took {time.time() - started:.1f} s wall clock")
    print("status:", page.inner_text("#status")); print(page.inner_text("#summary"))
    for cell in ("downloadValue", "unpackValue", "firstValue", "secondValue", "memoryValue", "check0", "check1", "check2", "check3", "check4"):
        print(f"  {cell}: {page.inner_text('#' + cell)} [{page.get_attribute('#' + cell, 'class')}]")
    if shot != "-": page.screenshot(path=shot, full_page=True)
    print("problems:", problems or "none"); browser.close()
