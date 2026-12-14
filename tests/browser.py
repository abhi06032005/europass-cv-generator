"""Optional local browser integration test. Run from repo root after npm run site."""
from pathlib import Path
import sys
import os
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from validate import validate

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROMIUM_EXECUTABLE"]) if "CHROMIUM_EXECUTABLE" in os.environ else p.chromium.launch()
    page = browser.new_page(viewport={"width":1280,"height":850})
    errors, requests = [], []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url) if request.url.startswith("http") else None)
    page.set_default_timeout(4000)
    page.goto(Path("dist/index.html").resolve().as_uri())
    page.screenshot(path="dist/home.png")
    with page.expect_download() as guide:
        page.click("a.primary")
    assert guide.value.suggested_filename == "EUROPASS-AI.txt"
    assert guide.value.path().read_text(encoding="utf-8") == Path("EUROPASS-AI.txt").read_text(encoding="utf-8")
    page.click("#demo")
    assert page.is_enabled("#save"), page.inner_text("#result")
    assert "Research · 2" in page.inner_text("#sections")
    page.locator("#checker").screenshot(path="dist/checker.png")
    with page.expect_download() as action:
        page.click("#save")
    assert not validate(action.value.path().read_bytes())
    original = page.input_value("#xml")
    correct = original.replace("<Publication>","<Publication><hr:FormattedPublicationDescription>&lt;p&gt;Fictional preprint.&lt;/p&gt;</hr:FormattedPublicationDescription>",1)
    bad = correct.replace("hr:FormattedPublicationDescription","FormattedPublicationDescription")
    page.fill("#xml",bad)
    page.click("#check")
    assert page.is_disabled("#save")
    assert "Wrong namespace" in page.inner_text("#result")
    page.click("#repair")
    assert page.is_enabled("#save"), page.inner_text("#result")
    assert page.input_value("#xml") == bad
    with page.expect_download() as repaired:
        page.click("#save")
    repaired_bytes = repaired.value.path().read_bytes()
    assert not validate(repaired_bytes), validate(repaired_bytes)
    from lxml import etree
    assert etree.tostring(etree.fromstring(repaired_bytes), method="c14n") == etree.tostring(etree.fromstring(correct.encode()), method="c14n")
    ambiguous = bad.replace("<FormattedPublicationDescription>",'<FormattedPublicationDescription xmlns="urn:fictional-extension">',1)
    page.fill("#xml",ambiguous)
    page.click("#repair")
    assert page.is_disabled("#save")
    page.fill("#xml",Path("examples/erasmus.json").read_text(encoding="utf8"))
    page.click("#check")
    assert page.is_enabled("#save"), page.inner_text("#result")
    with page.expect_download() as generated:
        page.click("#save")
    import subprocess
    expected = subprocess.check_output(["node","tools/build-cv.mjs","examples/erasmus.json"]).strip()
    assert generated.value.path().read_bytes() == expected
    assert not validate(expected)
    page.fill("#xml",'{"person":{"givenName":"Test","familyName":"User"},"unsupported":true}')
    page.click("#check")
    assert page.is_disabled("#save")
    for bad in [original.replace("<Title>Delta survey", "<Title>Hidden</Title><Title>Delta survey"),
                original.replace("CEF-Understanding-Reading","Unknown"), original.replace("2023-08","2023-04"),
                original.replace("<Year>2024","<Year>2024-05"), original.replace("<Ongoing>false","<Ongoing>true"),
                original.replace("<hr:CurrentIndicator>false","<hr:CurrentIndicator>true"),
                original.replace(">C1<",">C3<"),
                "<x>", "<!DOCTYPE test>"+original, original.replace("https://","javascript:"),
                original.replace("2024-02-29","2023-02-29"), original.replace("44</CountryDialing>","</CountryDialing>"),
                original.replace("Template1","Template999"), original.replace("<Title>Research","<Title> Research")]:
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
    for viewport in [{"width":1280,"height":850}, {"width":375,"height":770}]:
        page.set_viewport_size(viewport)
        page.goto(Path("website/europass-checker.html").resolve().as_uri())
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        with page.expect_download() as standalone:
            page.click("a.primary")
        assert standalone.value.path().read_bytes() == Path("EUROPASS-AI.txt").read_bytes()
        page.click("#demo")
        assert page.is_enabled("#save"), page.inner_text("#result")
        with page.expect_download() as standalone_xml:
            page.click("#save")
        assert not validate(standalone_xml.value.path().read_bytes())
    assert not errors and not requests, (errors,requests)
    print("Browser checks passed")
    browser.close()
