"""Run both engine diagnostics through the loader. REAL=1 uses a wall clock for the memory run."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare, pixel_ids, contour_ids, catalog_size


def check(browser, real):
    errors = []
    page = prepare(
        browser, errors, initial="p01", settings={"scale": 135}
    )
    page.set_viewport_size(dict(width=920, height=555))
    lab = page.locator("#doiua-aura-lab")
    page.evaluate(
        """real=>{
    showOthers(14);
    window.before=JSON.stringify(saved);
    window.real=real;
    window.time=1000;
    if(!real)performance.now=()=>time;
    const g=document.querySelector('#GAME_CANVAS').getContext('2d');
    window.step=(dt=17)=>{
      time+=dt;shift=(time/50)%80;
      list=[hero,...extras];
      for(const f of callbacks.get('draw')||[])f();
      for(const l of list)l.draw(g);
    };
    window.ui=document.querySelector('#doiua-aura-lab').shadowRoot;
    window.running=()=>!ui.querySelector('#bench-stop').hidden;
    window.report=()=>ui.querySelector('.bench-report').value;
   }""",
        real,
    )
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Silnik", exact=True).click()

    def begin(id):
        lab.locator("#" + id).click()
        assert page.evaluate("running()")

    if real:
        begin("memory-test")
        page.evaluate("""()=>{window.handle=setInterval(()=>step(34),34)}""")
        page.wait_for_function("!running()", timeout=100000)
        page.evaluate("clearInterval(handle)")
        result = page.evaluate("report()")
        print(result, flush=True)
        assert result.count("stabilna scena tak") == 3
    else:
        begin("profile-auras")
        page.evaluate("step()")
        lab.get_by_text("Na żywo", exact=True).click()
        lab.get_by_text("Silnik", exact=True).click()
        assert not page.evaluate("running()")
        begin("profile-auras")
        for _ in range(160):
            page.evaluate("""()=>{for(let n=0;n<65&&running();n++)step()}""")
            if not page.evaluate("running()"):
                break
            page.wait_for_timeout(12)
        result = page.evaluate("report()")
        assert (
            f"{catalog_size}/{catalog_size}" in result
            and result.count("(pikselowa)") == len(pixel_ids) and result.count("(konturowa)") == len(contour_ids)
        ), (result, errors)
        print(f"PASS {catalog_size}/{catalog_size} profiles with warm-up and both layers")
        begin("memory-test")
        for i in range(460):
            if i == 47:
                page.evaluate("Engine.map.d={id:7};showOthers(2)")
            if i == 150:
                page.evaluate("showOthers(23)")
            page.evaluate("step(200)")
            if not page.evaluate("running()"):
                break
            page.wait_for_timeout(7)
        result = page.evaluate("report()")
        print(result.split("Pamięć •")[-1], flush=True)
        assert (
            f"{catalog_size}/{catalog_size}" in result
            and "zmiany mapy 1" in result
            and result.count("stabilna scena tak") == 3
        )
        assert f"maks. graczy {catalog_size}" in result
        page.evaluate(
            """()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}}})}"""
        )
        lab.locator("#bench-copy").click()
        assert page.evaluate("copied===report()")
        page.evaluate(
            "()=>{navigator.clipboard.writeText=async()=>{throw Error('disabled')}}"
        )
        lab.locator("#bench-copy").click()
        assert lab.locator(".bench-report").is_visible()
        begin("memory-test")
        page.evaluate("step();battle=true;step();battle=false")
        assert not page.evaluate("running()")
        begin("profile-auras")
        page.evaluate(
            """()=>{step();Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));}"""
        )
        assert not page.evaluate("running()")
        page.evaluate(
            """()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));}"""
        )
    assert all(
        k not in result for k in ["Doiua", "Tester", "undefined", "NaN", "Infinity"]
    )
    # Hero, own sky, ground, back and front. Other players have no auras.
    page.wait_for_function("()=>{step();return list.length===extras.length+5}")
    assert page.evaluate("""()=>{
      const initial=JSON.parse(before);
      const current={...saved};
      for(const obj of [initial,current]){
        delete obj.mapNick;delete obj.below;delete obj.benchmark;
      }
      return JSON.stringify(initial)===JSON.stringify(current);
    }""")
    assert not errors, errors
    page.close()
    print("PASS restored configuration, no actor data or errors")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"]
        )
        check(browser, bool(os.environ.get("REAL")))
        browser.close()
