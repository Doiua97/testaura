from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import os

p = Path(__file__).parent
old_ids = ["whisper", "elements", "wraith", "guardian", "dunes", "nocturne"]
new_ids = [
    "abyss",
    "astral",
    "blood",
    "dragon",
    "ice",
    "time",
    "phoenix",
    "storm",
    "reaper",
    "grove",
    "rider",
]
pixel_ids = [f"p{i:02}" for i in range(1, 21)]

ROOT = p.parent
READY = "document.querySelector('#doiua-aura-lab')?.shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'"


def prepare(browser, errors, old=None, initial="abyss", settings=None):
    page = browser.new_page(viewport={"width": 1000, "height": 650})
    page.set_default_timeout(5000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)

    def reply(route):
        path = route.request.url.removeprefix("https://lab.invalid/")
        if not path:
            return route.fulfill(path=p / "client.html")
        base = old or ROOT
        file = (base / path).resolve()
        if file.is_relative_to(base.resolve()) and file.is_file():
            return route.fulfill(path=file)
        route.abort()

    page.route("**/*", reply)
    page.goto("https://lab.invalid/")
    page.add_script_tag(path=str(p / "client.js"))
    page.evaluate(
        "data=>Object.assign(saved,data)", {**(settings or {}), "id": initial}
    )
    if old and (old / "aura.hd.js").exists():
        page.evaluate(
            "window.GM_getResourceURL=n=>n==='auraAtlas'?'/art/auras.webp':'/art/names.webp'"
        )
        page.add_script_tag(path=str(old / "aura.hd.js"))
    else:
        page.evaluate(
            "s=>window.revision=s",
            json.loads(((old or ROOT) / "manifest.json").read_text())["revision"],
        )
    page.add_script_tag(path=str((old or ROOT) / "aura.user.js"))
    try:
        page.wait_for_function(READY)
    except Exception:
        print(errors, page.evaluate("requestLog"))
        raise
    return page


def compare(browser, errors, old):
    # Compare decoded RGBA on the same Chromium backend with identical animation clocks.
    for page_index, root in enumerate([old, None]):
        page = prepare(browser, errors, root)
        page.evaluate("()=>{window.clock=1000;performance.now=()=>window.clock}")
        hashes = {}
        for aura in old_ids + new_ids + pixel_ids:
            page.locator("#doiua-aura-lab #aura-select").select_option(aura)
            page.wait_for_function(READY)
            hashes[aura] = page.evaluate(
                """async (hd)=>{
    const slider=document.querySelector('#doiua-aura-lab').shadowRoot.querySelector('#aura-size');
    const data=[];
    for(const [t,size,z] of [[1050,65,0.8],[2630,100,1],[4180,145,1.3],[5970,100,1]]){
     window.clock=t;slider.value=hd?70:size;slider.dispatchEvent(new Event('input'));
     render(z);
     const rgba=document.querySelector('canvas').getContext('2d').getImageData(0,0,500,500).data;
     data.push(hd ? document.querySelector("canvas").toDataURL() : Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba))).join('.'));
    }
    return data;
   }""",
                aura not in pixel_ids,
            )
        page.close()
        if page_index == 0:
            baseline = hashes
    changes = {
        k: [i for i in range(len(hashes[k])) if hashes[k][i] != baseline[k][i]]
        for k in pixel_ids
        if hashes[k] != baseline[k]
    }
    assert not changes, (changes, errors)
    print("PASS 80 pixel RGBA hashes with", old.name)
    # Compare against 0.10.0 set to exactly 70% at the same map zoom and clock.
    import base64
    import io
    import numpy as np
    from PIL import Image

    def channels(url):
        with Image.open(io.BytesIO(base64.b64decode(url.split(",")[1]))) as img:
            rgba = np.asarray(img.convert("RGBA"), dtype=np.float32)
        rgba[:, :, :3] *= rgba[:, :, 3:] / 255
        return rgba

    diffs = []
    for aura in old_ids + new_ids:
        for i, (before, after) in enumerate(zip(baseline[aura], hashes[aura])):
            a, b = channels(before), channels(after)
            visible = (a[:, :, 3] + b[:, :, 3]) > 0
            error = np.abs(a[visible] - b[visible]).mean()
            alpha = abs(b[:, :, 3].sum() / a[:, :, 3].sum() - 1)
            diffs.append((float(error), float(alpha), aura, i))
    print(
        "HD error (premultiplied RGBA over visible pixels)",
        max(diffs),
        "max opacity deviation",
        max(d[1] for d in diffs),
    )
    # At native zoom the asset is already at its intended resolution. Non-native zoom
    # requires a second resampling. Check that separately and keep the opacity guard.
    native = [d[0] for d in diffs if d[3] in (1, 3)]
    print("Native HD mean / maximum error", sum(native) / len(native), max(native))
    assert len(diffs) == 68 and max(d[1] for d in diffs) < 0.02
    assert max(native) < 5
    assert max(d[0] for d in diffs if d[3] == 0) < 6
    assert max(d[0] for d in diffs if d[3] == 2) < 8
    print("PASS 68 HD comparisons with", old.name)


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            headless=True,
            args=["--disable-gpu", "--disable-dev-shm-usage"],
        )
        errors = []
        page = prepare(browser, errors)
        assert sorted(page.evaluate("requestLog")) == sorted(
            [
                "manifest.json",
                "dist/lab.js",
                "dist/hd.js",
                "assets/abyss/aura.webp",
                "assets/abyss/name.webp",
            ]
        )
        select = page.locator("#doiua-aura-lab").locator("#aura-select")
        assert select.locator("option").count() == 38
        groups = select.locator("optgroup").evaluate_all(
            "groups=>groups.map(g=>[g.label,Array.from(g.children,o=>o.value)])"
        )
        assert groups == [
            ["Aury HD", old_ids + new_ids],
            ["Aury pikselowe", pixel_ids],
        ], groups
        assert select.input_value() == "abyss"
        assert (
            json.loads((ROOT / "manifest.json").read_text())["version"]
            in page.locator("#doiua-aura-lab").locator(".head strong").inner_text()
        )
        scale = page.locator("#doiua-aura-lab").locator("#aura-size")
        stats = []
        for id in new_ids + pixel_ids + old_ids:
            select.select_option(id)
            page.wait_for_function(READY)
            hd = id not in pixel_ids
            assert scale.is_disabled() == hd and scale.is_hidden() == hd
            if hd:
                assert "70%" in page.locator("#doiua-aura-lab .size").inner_text()
            for s in [65, 100, 145]:
                scale.evaluate(
                    '(e,s)=>{e.value=s;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))}',
                    s,
                )
                assert int(scale.input_value()) == (70 if hd else s)
                for z in [0.8, 1, 1.3]:
                    info = page.evaluate("(z)=>render(z)", z)
                    assert info["layers"] == 3, (id, s, z, info, errors)
                    assert info["count"] > 900, (id, s, z, info)
                    stats.append(info)
            assert page.evaluate("saved.id") == id
        assert page.evaluate("saved.scale") == 145
        checkbox = page.get_by_label("Nick na mapie", exact=True)
        checkbox.uncheck()
        page.evaluate("requestLog.length=0")
        select.select_option("abyss")
        page.wait_for_function(READY)
        assert page.evaluate("render().layers") == 2
        assert page.evaluate("requestLog") == ["assets/abyss/aura.webp"]
        checkbox.check()
        page.wait_for_function("render().layers===3")
        assert page.evaluate("requestLog") == [
            "assets/abyss/aura.webp",
            "assets/abyss/name.webp",
        ]
        select.select_option("p20")
        assert page.evaluate("saved.id") == "p20"
        assert page.evaluate("render(1).layers") == 3
        page.evaluate("setBattle(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setBattle(false)")
        page.evaluate("setHidden(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setHidden(false)")
        assert page.evaluate("render(1,false).layers") == 0
        assert page.evaluate("render(1).layers") == 3
        select.select_option("rider")
        page.wait_for_function(
            "document.querySelector('#doiua-aura-lab').shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'"
        )
        page.evaluate("setBattle(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setBattle(false)")
        page.evaluate("setHidden(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setHidden(false)")
        assert page.evaluate("render(1,false).layers") == 0
        assert page.evaluate("render(1).layers") == 3
        page.evaluate("move(29)")
        assert page.evaluate("render(1).layers") == 3
        page.evaluate("move(0)")
        checks = page.locator("#doiua-aura-lab").locator("input[type=checkbox]")
        checks.nth(1).uncheck()
        assert page.evaluate("render(1).layers") == 2
        checks.nth(1).check()
        checks.nth(2).uncheck()
        assert page.evaluate("render(1).layers") == 3
        assert "doiua-aura-nick" in page.evaluate("tip")
        assert page.locator(".heroname .doiua-aura-nick").inner_text() == "Doiua (353p)"
        assert page.locator(".heroname").inner_text() == "Doiua (353p)"
        assert (
            page.locator(".heroname .doiua-aura-nick").evaluate(
                "e=>getComputedStyle(e).backgroundClip"
            )
            == "text"
        )
        for selector in [".hero-name-nick", ".hero-name-suffix"]:
            assert (
                page.locator(selector).evaluate("e=>getComputedStyle(e).backgroundClip")
                == "text"
            )
        page.evaluate("document.querySelector('.heroname').textContent='Doiua (354p)'")
        page.wait_for_function(
            "document.querySelector('.heroname .doiua-aura-nick')?.textContent==='Doiua (354p)'"
        )
        page.evaluate(
            """()=>{say();say(10,6,'Doiua');say(10,5);say(null,5);say(null,6);say(9,5,'Doiua','SYSTEM');say(9,5,'Doiua','COMMERCIAL');say(9,5,'Doiua','LOCAL',2);say(9,5,'Doiua','LOCAL',null,true);say(9,5,'Doiua','CLAN',null,false,{});say(9,5,'Doiua','PRIVATE')}"""
        )
        authors = page.locator("#chat-main .author-section")
        copies = page.locator("#chat-general .author-section")
        expected = [
            True,
            False,
            False,
            True,
            False,
            False,
            False,
            False,
            False,
            False,
            True,
        ]
        assert authors.count() == len(expected) == copies.count()

        def colors(rows):
            return rows.evaluate_all(
                "es=>es.map(e=>({marked:e.hasAttribute('data-doiua-aura-author'),color:getComputedStyle(e).color}))"
            )

        def verify_chat(active):
            for rows in [authors, copies]:
                assert colors(rows) == [
                    {"marked": m, "color": active if m else "rgb(180, 170, 160)"}
                    for m in expected
                ]

        verify_chat("rgb(55, 225, 217)")
        assert page.locator(".message-section").evaluate_all(
            "es=>es.every(e=>e.textContent==='Doiua: test wiadomości'&&getComputedStyle(e).color==='rgb(180, 170, 160)')"
        )
        assert page.locator(
            ".channel-section,.ts-section,.guest-section,.receiver-section"
        ).evaluate_all(
            "es=>es.every(e=>getComputedStyle(e).color==='rgb(180, 170, 160)')"
        )
        page.evaluate("rebuildChat()")
        verify_chat("rgb(55, 225, 217)")
        select.select_option("p01")
        verify_chat("rgb(255, 114, 48)")
        assert page.locator("html").get_attribute("data-doiua-aura-nick") == "p01"
        select.select_option("p20")
        verify_chat("rgb(255, 116, 140)")
        assert page.locator(".heroname .doiua-aura-nick").inner_text() == "Doiua (354p)"
        select.select_option("phoenix")
        verify_chat("rgb(255, 107, 34)")
        checks.nth(0).uncheck()
        verify_chat("rgb(180, 170, 160)")
        assert (
            page.locator(".heroname .doiua-aura-nick").evaluate(
                "e=>getComputedStyle(e).backgroundImage"
            )
            == "none"
        )
        checks.nth(0).check()
        verify_chat("rgb(255, 107, 34)")
        page.evaluate("Engine.hero.d.account=10")
        page.wait_for_function(
            "getComputedStyle(document.querySelector('#chat-main .author-section')).color==='rgb(180, 170, 160)'"
        )
        verify_chat("rgb(180, 170, 160)")
        page.evaluate("Engine.hero.d.account=9")
        page.wait_for_function(
            "getComputedStyle(document.querySelector('#chat-main .author-section')).color==='rgb(255, 107, 34)'"
        )
        select.select_option("rider")
        verify_chat("rgb(55, 225, 217)")
        page.wait_for_function(READY)
        close = page.locator("#doiua-aura-lab").locator(".close")
        close.click()
        assert page.evaluate("saved.open") == False
        assert page.evaluate("render(1).layers") == 3
        toggle = page.locator("#doiua-aura-lab").locator(".toggle")
        b = toggle.bounding_box()
        page.mouse.move(b["x"] + 8, b["y"] + 8)
        page.mouse.down()
        page.mouse.move(b["x"] + 170, b["y"] - 70, steps=6)
        page.mouse.up()
        assert page.evaluate("saved.pos.x") > 80
        toggle.click()
        assert page.evaluate("saved.open") == True
        page.evaluate("menus.get('Aura Lab: ukryj / pokaż przycisk')()")
        assert page.locator("#doiua-aura-lab").evaluate("(e)=>e.hidden")
        page.evaluate("menus.get('Aura Lab: przywróć pozycję')()")
        assert page.evaluate("saved.pos") is None
        select.select_option("none")
        assert page.evaluate("render(1).layers") == 0
        verify_chat("rgb(180, 170, 160)")
        page.evaluate("dispatchEvent(new Event('pagehide'))")
        assert page.evaluate(
            "Engine.chatController.addMessage===nativeChatAdd&&Engine.chatController.getChatMessageWrapper().appendMessageToMessageWrapper===nativeChatAppend"
        )
        assert page.locator("[data-doiua-aura-author]").count() == 0
        page.evaluate(
            "requestLog.length=0;saved.id='p20';saved.nick=true;saved.mapNick=true"
        )
        page.add_script_tag(path=str(p.parent / "aura.user.js"))
        page.wait_for_function(READY)
        assert page.evaluate("requestLog") == [
            "manifest.json",
            "dist/lab.js",
            "dist/pixel.js",
        ]
        assert select.input_value() == "p20"
        assert page.evaluate("render(1).layers") == 3

        lab = page.locator("#doiua-aura-lab")
        page.evaluate("showOthers(4)")
        assert page.evaluate("render().layers") == 3
        lab.get_by_text("Symulacja", exact=True).click()
        lab.locator("#simulate").check()
        lab.locator("#sim-mode").select_option("pixel")
        assert page.evaluate("render().layers") == 15
        assert (
            page.evaluate(
                """()=>{const before=allocations;for(let i=0;i<30;i++)render();return allocations-before}"""
            )
            == 0
        )
        page.evaluate("showOthers(215)")
        assert page.evaluate("render().layers") == 648
        page.evaluate(
            "extras[0].getCharacterLeft=()=>-400;extras[1].getCharacterTop=()=>-400"
        )
        assert page.evaluate("render().layers") == 642
        page.evaluate(
            "Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
        )
        assert page.evaluate("render().layers") == 0
        page.evaluate(
            "delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"
        )
        assert page.evaluate("render().layers") == 642
        page.evaluate("showOthers(35)")
        lab.locator("#limit").evaluate(
            "e=>{e.value=32;e.dispatchEvent(new Event('input'))}"
        )
        assert page.evaluate("render().layers") == 99
        # Force 30 distinct animation ticks. Outlines and animation layers must reuse their surfaces.
        extra = page.evaluate("""()=>{
     const start=allocations;let clock=performance.now();
     performance.now=()=>clock;
     for(let i=0;i<30;i++){clock+=40;render()}
     delete performance.now;
     return allocations-start;
     }""")
        assert extra == 0, extra
        assert page.evaluate("requestLog.length") == 3
        page.evaluate("showOthers(4)")
        lab.locator("#limit").evaluate(
            "e=>{e.value=2;e.dispatchEvent(new Event('input'))}"
        )
        assert page.evaluate("render().layers") == 9
        page.evaluate(
            "extras[0].isHide=()=>true;extras[1].imgLoaded=false;extras[2].isHide=()=>true"
        )
        assert page.evaluate("render().layers") == 6
        page.evaluate("showOthers(4)")
        lab.locator("#sim-mode").select_option("hd")
        page.wait_for_function("render().layers===9")
        lab.get_by_text("Diagnostyka", exact=True).click()
        assert lab.locator(".metric b").nth(2).inner_text() == "3 / 3"
        page.evaluate("setBattle(true)")
        assert page.evaluate("render().layers") == 0
        page.evaluate("setBattle(false)")
        lab.get_by_text("Symulacja", exact=True).click()
        lab.locator("#simulate").uncheck()
        assert page.evaluate("render().layers") == 3
        lab.locator(".tab").first.click()
        assert page.evaluate("!('others' in saved)&&!('mode' in saved)")
        page.evaluate(
            "window.corrupt='assets/rider/aura.webp';Engine.map.d={id:100};render()"
        )
        select.select_option("rider")
        retry = lab.get_by_text("Spróbuj ponownie", exact=True)
        retry.wait_for(state="visible")
        assert page.evaluate("render().layers") == 0
        page.evaluate("window.corrupt=null")
        retry.click()
        page.wait_for_function(READY)
        assert page.evaluate("render().layers") == 3
        requests_before = page.evaluate("requestLog.length")
        page.evaluate("Engine.map.d.id=101")
        assert page.evaluate("render().layers") == 3
        assert requests_before == page.evaluate("requestLog.length")
        # A second installation must never add another draw callback.
        page.add_script_tag(path=str(ROOT / "aura.user.js"))
        assert page.evaluate("callbacks.get('draw').size===1")
        page.evaluate("dispatchEvent(new Event('pagehide'))")
        assert page.evaluate("menus.size===0 && render().layers===0")
        assert not errors, errors
        print(
            "PASS",
            len(stats),
            "combinations, network, HUD, own chat, settings, visibility, simulation, buffers, diagnostics, integrity, retry, cleanup",
        )
        page.close()
        if os.getenv("BASELINE"):
            compare(browser, errors, Path(os.environ["BASELINE"]).resolve())
        assert not errors, errors
        browser.close()
