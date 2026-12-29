from pathlib import Path
from playwright.sync_api import sync_playwright
import json
import os

p = Path(__file__).parent
pixel_ids = [f.stem for f in (p.parent/'src/auras/pixel').glob('*.js')]
contour_ids = sorted((f.stem for f in (p.parent/'src/auras/contour').glob('*.js')), key=lambda key:int(key[1:]))

catalog_size = len(pixel_ids) + len(contour_ids)
ROOT = p.parent
READY = "document.querySelector('#doiua-aura-lab')?.shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'"


def prepare(browser, errors, old=None, initial="p01", settings=None):
    page = browser.new_page(viewport={"width": 1000, "height": 650})
    page.set_default_timeout(5000)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda e: errors.append(e.text) if e.type == "error" else None)

    def reply(route):
        if route.request.url.startswith('https://raw.githubusercontent.com/Doiua97/testaura/'):
            headers={'Access-Control-Allow-Origin':'*'}
            ref=os.getenv('REFERENCE21')
            if ref and route.request.url.endswith('/dffab2adcb971a57086da56148f573fbf518d551/dist/pixel.js'):
                return route.fulfill(path=Path(ref)/'dist/pixel.js',headers=headers)
            return route.fulfill(body="invalid reference",headers=headers)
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
    page.evaluate("s=>window.revision=s",json.loads(((old or ROOT) / "manifest.json").read_text())["revision"])
    page.add_script_tag(path=str((old or ROOT) / "aura.user.js"))
    try:
        page.wait_for_function(READY)
    except Exception:
        print(errors, page.evaluate("requestLog"))
        raise
    return page


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            headless=True,
            args=["--disable-gpu", "--disable-dev-shm-usage"],
        )
        errors = []
        page = prepare(browser, errors, initial="p22", settings={"scale": 85, "collection": 37})
        assert sorted(page.evaluate("requestLog")) == sorted(
            [
                "manifest.json",
                "dist/lab.js",
                "dist/classic.js",
            ]
        )
        select = page.locator("#doiua-aura-lab").locator("#aura-select")
        assert select.locator("option").count() == 1 + len(pixel_ids) + len(contour_ids)
        groups = select.locator("optgroup").evaluate_all(
            "groups=>groups.map(g=>[g.label,Array.from(g.children,o=>o.value)])"
        )
        expected = page.evaluate("async () => (await import('/src/catalog.js')).presets.map(p=>p.id)")
        assert sorted(expected) == sorted(pixel_ids)
        assert groups == [
            ["Aury pikselowe", expected],
        ] + ([["Aury konturowe", contour_ids]] if contour_ids else []), groups
        assert select.input_value() == "p01"
        assert (
            json.loads((ROOT / "manifest.json").read_text())["version"]
            in page.locator("#doiua-aura-lab").locator(".head strong").inner_text()
        )
        scale = page.locator("#doiua-aura-lab").locator("#aura-size")
        assert scale.input_value() == "100"
        size = page.locator('#doiua-aura-lab').locator('.size')
        assert 'baza 85%' in size.inner_text()
        scale.press("ArrowRight")
        assert page.evaluate("saved.relativeScale && saved.scale === 105")
        select.select_option("p42")
        assert scale.input_value() == "105" and 'baza 100%' in size.inner_text()
        size.locator('.reset').click()
        assert scale.input_value() == "100" and page.evaluate("saved.scale === 100")
        stats = []
        for id in expected:
            select.select_option(id)
            page.wait_for_function(READY)
            assert scale.is_enabled() and scale.is_visible()
            for s in [65, 85, 100, 145]:
                scale.evaluate(
                    '(e,s)=>{e.value=s;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))}',
                    s,
                )
                assert int(scale.input_value()) == s
                for z in [0.8, 1, 1.3]:
                    info = page.evaluate("(z)=>render(z)", z)
                    assert info["layers"] == 4, (id, s, z, info, errors)
                    assert info["count"] > 900, (id, s, z, info)
                    stats.append(info)
            assert page.evaluate("saved.id") == id
        assert page.evaluate("saved.scale") == 145
        assert page.get_by_label("Nick na mapie", exact=True).count()==0
        checkbox = page.get_by_label("Sam obrys postaci", exact=True)
        checkbox.check()
        assert scale.is_hidden()
        assert page.evaluate("render().layers") == 1
        assert page.evaluate("""()=>{
          const original=hero.drawIcon, draw=hero.draw;
          const sheet=document.createElement('canvas');sheet.width=64;sheet.height=48;
          const g=sheet.getContext('2d');
          g.fillRect(6,2,20,44);g.fillRect(32+10,1,16,47);
          hero.draw=()=>{};
          const ctx=document.querySelector('#GAME_CANVAS').getContext('2d');
          try{
            for(const step of [0,1,0]){
              const x=step?10:6,y=step?1:2,w=step?16:20,h=step?47:44;
              hero.drawIcon=(c)=>c.drawImage(sheet,step*32,0,32,48,144,116,32,48);
              const result=render();
              const a=(dx,dy)=>ctx.getImageData(144+dx,116+dy,1,1).data[3];
              if(result.count<=4*(w+h)||!a(x-1,y)||!a(x,y-1)||!a(x+w,y)||!a(x,y+h)||a(x,y)||a(16,24)||a(x-8,y-2))return false;
              const columns=[];
              for(let d=1;d<=7;d++){
                columns.push(Array.from({length:24},(_,j)=>a(x-d,y+8+j)).filter(Boolean));
              }
              const [inner,main,mid]=columns;
              const outer=columns.slice(4).flat();
              if(columns.some(c=>c.length!==24||c.some(alpha=>alpha!==c[0])))return false;
              if(mid[0]!==columns[3][0]||outer.some(alpha=>alpha!==outer[0]))return false;
              if(!(inner[0]>main[0]&&main[0]>mid[0]&&mid[0]>outer[0])||a(x-8,y+12))return false;
            }
            delete hero.drawIcon;
            return render().count===0;
          }finally{hero.drawIcon=original;hero.draw=draw;}
        }""")
        checkbox.uncheck()
        assert scale.input_value()=="145"
        assert not page.evaluate("requestLog.some(p=>p.endsWith('.webp'))")
        select.select_option("p01")
        assert page.evaluate("saved.id") == "p01"
        assert page.evaluate("render(1).layers") == 4
        page.evaluate("setBattle(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setBattle(false)")
        page.evaluate("setHidden(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setHidden(false)")
        assert page.evaluate("render(1,false).layers") == 1
        assert page.evaluate("render(1).layers") == 4
        select.select_option("p01")
        page.wait_for_function(
            "document.querySelector('#doiua-aura-lab').shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'"
        )
        page.evaluate("setBattle(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setBattle(false)")
        page.evaluate("setHidden(true)")
        assert page.evaluate("render(1).layers") == 0
        page.evaluate("setHidden(false)")
        assert page.evaluate("render(1,false).layers") == 1
        assert page.evaluate("render(1).layers") == 4
        page.evaluate("move(29)")
        assert page.evaluate("render(1).layers") == 4
        page.evaluate("move(0)")
        checks = page.get_by_label("Animowany nick, poziom i profesja")
        checks.uncheck()
        assert page.evaluate("render(1).layers") == 4
        checks.check()
        assert page.evaluate("render(1).layers") == 4
        assert 'class="doiua-aura-nick">Doiua (353p)</span>' in page.evaluate("tip")
        assert page.evaluate("""()=>{
          const get=hero.getNick;hero.getNick=()=>'Damar';
          try{
            for(const title of ['<div class="nick">Damar (83w)</div>', '<span class="nick">Damar <b>(83w)</b></span>', '<span class="nick">Damar</span> <span>(83<b>w</b>)</span>']){
              const d={object:hero,text:'<div class="info-wrapper">'+title+'<div class="clan">Rebellii</div><div>Loot 57–120</div></div>'};
              for(const f of callbacks.get('tip')){f(d);f(d)}
              const t=document.createElement('template');t.innerHTML=d.text;
              if([...t.content.querySelectorAll('.doiua-aura-nick')].map(e=>e.textContent).join('').replaceAll(' ','')!=='Damar(83w)'||t.content.querySelector('.clan').innerHTML!=='Rebellii')return false;
            }
            return true;
          }finally{hero.getNick=get;}
        }""")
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

        verify_chat("rgb(255, 114, 48)")
        assert page.locator(".message-section").evaluate_all(
            "es=>es.every(e=>e.textContent==='Doiua: test wiadomości'&&getComputedStyle(e).color==='rgb(180, 170, 160)')"
        )
        assert page.locator(
            ".channel-section,.ts-section,.guest-section,.receiver-section"
        ).evaluate_all(
            "es=>es.every(e=>getComputedStyle(e).color==='rgb(180, 170, 160)')"
        )
        page.evaluate("rebuildChat()")
        verify_chat("rgb(255, 114, 48)")
        select.select_option("p01")
        verify_chat("rgb(255, 114, 48)")
        assert page.locator("html").get_attribute("data-doiua-aura-nick") == "p01"
        select.select_option("p42")
        page.wait_for_function(READY)
        page.evaluate("render()")
        verify_chat("rgba(0, 0, 0, 0)")
        assert "rgb(255, 179, 42)" in authors.first.evaluate("e=>getComputedStyle(e).backgroundImage")
        assert page.locator(".heroname .doiua-aura-nick").inner_text() == "Doiua (354p)"
        select.select_option("p01")
        verify_chat("rgb(255, 114, 48)")
        checks.uncheck()
        verify_chat("rgb(180, 170, 160)")
        assert (
            page.locator(".heroname .doiua-aura-nick").evaluate(
                "e=>getComputedStyle(e).backgroundImage"
            )
            == "none"
        )
        checks.check()
        verify_chat("rgb(255, 114, 48)")
        page.evaluate("Engine.hero.d.account=10")
        page.wait_for_function(
            "getComputedStyle(document.querySelector('#chat-main .author-section')).color==='rgb(180, 170, 160)'"
        )
        verify_chat("rgb(180, 170, 160)")
        page.evaluate("Engine.hero.d.account=9")
        page.wait_for_function(
            "getComputedStyle(document.querySelector('#chat-main .author-section')).color==='rgb(255, 114, 48)'"
        )
        select.select_option("p42")
        page.wait_for_function(READY)
        page.evaluate("render()")
        verify_chat("rgba(0, 0, 0, 0)")
        assert "rgb(255, 179, 42)" in authors.first.evaluate("e=>getComputedStyle(e).backgroundImage")
        page.wait_for_function(READY)
        close = page.locator("#doiua-aura-lab").locator(".close")
        close.click()
        assert page.evaluate("saved.open") == False
        assert page.evaluate("render(1).layers") == 4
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
            "dist/classic.js",
        ]
        assert select.input_value() == "p01"
        assert page.evaluate("render(1).layers") == 4

        lab = page.locator("#doiua-aura-lab")
        page.evaluate("showOthers(4)")
        assert page.evaluate("render().layers") == 4
        lab.get_by_text("Symulacja", exact=True).click()
        lab.locator("#simulate").check()
        lab.locator("#sim-mode").select_option("pixel")
        assert page.evaluate("render().layers") == 16
        assert (
            page.evaluate(
                """()=>{const before=allocations;for(let i=0;i<30;i++)render();return allocations-before}"""
            )
            == 0
        )
        page.evaluate("showOthers(215)")
        assert page.evaluate("render().layers") == 649
        page.evaluate(
            "extras[0].getCharacterLeft=()=>-400;extras[1].getCharacterTop=()=>-400"
        )
        assert page.evaluate("render().layers") == 643
        page.evaluate(
            "Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'))"
        )
        assert page.evaluate("render().layers") == 0
        page.evaluate(
            "delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))"
        )
        assert page.evaluate("render().layers") == 643
        page.evaluate("showOthers(35)")
        lab.locator("#limit").evaluate(
            "e=>{e.value=32;e.dispatchEvent(new Event('input'))}"
        )
        assert page.evaluate("render().layers") == 100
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
        assert page.evaluate("render().layers") == 10
        page.evaluate(
            "extras[0].isHide=()=>true;extras[1].imgLoaded=false;extras[2].isHide=()=>true"
        )
        assert page.evaluate("render().layers") == 7
        page.evaluate("showOthers(4)")
        lab.locator("#sim-mode").select_option("same")
        page.wait_for_function("render().layers===10")
        lab.get_by_text("Diagnostyka", exact=True).click()
        assert lab.locator(".metric b").nth(2).inner_text() == "3 / 3"
        page.evaluate("setBattle(true)")
        assert page.evaluate("render().layers") == 0
        page.evaluate("setBattle(false)")
        lab.get_by_text("Symulacja", exact=True).click()
        lab.locator("#simulate").uncheck()
        assert page.evaluate("render().layers") == 4
        lab.locator(".tab").first.click()
        assert page.evaluate("!('others' in saved)&&!('mode' in saved)")
        page.evaluate("dispatchEvent(new Event('pagehide'));window.corrupt='dist/classic.js';Engine.map.d={id:100}")
        page.add_script_tag(path=str(ROOT / "aura.user.js"))
        retry = lab.get_by_text("Spróbuj ponownie", exact=True)
        retry.wait_for(state="visible")
        assert page.evaluate("render().layers") == 0
        page.evaluate("window.corrupt=null")
        retry.click()
        page.wait_for_function(READY)
        assert page.evaluate("render().layers") == 4
        requests_before = page.evaluate("requestLog.length")
        page.evaluate("Engine.map.d.id=101")
        assert page.evaluate("render().layers") == 4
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
        assert not errors, errors
        browser.close()
