"""Optional local browser integration test. Run from repo root after npm run site."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from validate import validate

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width":1280,"height":850})
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url) if request.url.startswith("http") else None)
    page.set_default_timeout(4000)
    page.goto(Path("dist/index.html").resolve().as_uri())
    page.screenshot(path="dist/home.png")
    page.click("#demo")
    assert page.is_enabled("#save"), page.inner_text("#result")
    assert "Research · 2" in page.inner_text("#sections")
    page.locator("#checker").screenshot(path="dist/checker.png")
    with page.expect_download() as action:
        page.click("#save")
    assert not validate(action.value.path().read_bytes())
    original = page.input_value("#xml")
    for bad in ["<x>", "<!DOCTYPE test>"+original, original.replace("https://","javascript:"),
                original.replace("2024-02-29","2023-02-29"), original.replace("44</CountryDialing>","</CountryDialing>")]:
        page.fill("#xml",bad)
        assert page.is_disabled("#save")
        page.click("#check")
        assert page.is_disabled("#save")
    page.fill("#xml","~~~xml".replace("~",chr(96))+chr(10)+original+chr(10)+chr(96)*3)
    page.click("#check")
    assert page.is_enabled("#save")
    page.click("#clear")
    page.set_input_files("#file", "examples/full.xml")
    page.wait_for_selector("#save:enabled")
    page.click("text=Claude")
    assert "Claude" in page.inner_text("#tip")
    page.click("#copy")
    page.wait_for_selector("#copymsg:not(:empty)")
    page.set_viewport_size({"width":375,"height":770})
    page.screenshot(path="dist/phone.png")
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert not errors and not requests, (errors,requests)
    print("Browser checks passed")
    browser.close()
