import json, sys, asyncio
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8765/index.html"
HARNESS = open("tests/harness.js").read()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        ctx = await b.new_context(viewport={"width": 375, "height": 812}, timezone_id="America/New_York",
                                  is_mobile=True, has_touch=True, service_workers="block")
        await ctx.route("**/*", lambda r: r.abort() if not r.request.url.startswith("http://localhost") else r.continue_())
        page = await ctx.new_page()
        console_errs = []
        page.on("pageerror", lambda e: console_errs.append("pageerror: " + str(e)))
        page.on("console", lambda m: console_errs.append("console: " + m.text) if m.type == "error" else None)
        await page.add_init_script("window.__errs=[]; window.addEventListener('error',e=>window.__errs.push(String(e.message)+' @'+e.lineno)); window.addEventListener('unhandledrejection',e=>window.__errs.push('promise: '+String(e.reason)));")
        await page.goto(URL)
        await page.wait_for_timeout(1500)
        res = await page.evaluate(HARNESS)
        res["page_console"] = [c for c in console_errs if "net::ERR" not in c and "Failed to load resource" not in c][:10]
        fails = [c for c in res["checks"] if not c["ok"]]
        print(json.dumps({"failed": len(fails), "passed": len(res["checks"]) - len(fails), "fails": fails,
                          "console": res["page_console"], "people": res["people"]}, indent=1, ensure_ascii=False))
        await b.close()

asyncio.run(main())
