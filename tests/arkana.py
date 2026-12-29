"""All living presets through the userscript, including NI's recycled tooltip."""
import os
from playwright.sync_api import sync_playwright
from browser import prepare

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors, initial="p42")
    page.evaluate("""() => {
      say(); say(41, 12, 'Doiua');
      document.body.insertAdjacentHTML('beforeend',
        '<div class="tip-wrapper" id="own"><div class="content"></div></div>' +
        '<div class="tip-wrapper" id="foreign"><div class="content"><div class="info-wrapper"><div class="nick">Doiua</div></div></div></div>');
    }""")
    lab = page.locator('#doiua-aura-lab')
    choose = lab.locator('#aura-select')
    keys = page.evaluate("""async () => (await import('/src/catalog.js')).presets.filter(p=>p.art).map(p=>p.id)""")
    assert keys == ['p' + str(i) for i in range(42,52)]
    images = set()
    for key in keys:
        choose.select_option(key)
        info = page.evaluate("""async id => {
          const p = (await import('/src/catalog.js')).presets.find(p=>p.id===id);
          const css = s => getComputedStyle(document.querySelector(s));
          const own = document.querySelector('#own .content');
          hero.updateTip(); own.innerHTML = tip;
          const el = document.createElement('span');el.style.color = p.c;document.body.appendChild(el);
          const color = getComputedStyle(el).color;el.remove();
          const targets = ['.heroname .doiua-aura-nick','.hero-name-nick','.hero-name-suffix',
              '#own .nick .doiua-aura-nick','#chat-main .author-section','#chat-general .author-section'];
          if(!targets.every(s=>css(s).animationName==='doiua-aura-nick-shine'))
            throw Error(id+' missing animation');
          const gradients = targets.map(s=>css(s).backgroundImage);
          if(!gradients.every(x=>x===gradients[0]&&x.includes(color))) throw Error(id+' gradient '+gradients);
          if(!css('#own').boxShadow.includes(color)||css('#foreign').boxShadow!=='none')
            throw Error(id+' frame');
          if(getComputedStyle(document.querySelectorAll('#chat-main .author-section')[1]).backgroundImage!=='none')
            throw Error('foreign chat');
          own.innerHTML = 'Loot';
          if(css('#own').boxShadow!=='none') throw Error('reused tooltip');
          own.innerHTML = tip;
          const hashes=[];
          for(const d of [0,1,3,2]){
            hero.dir=d;hero.rx+=[0,-.125,.125,0][d];hero.ry+=[.125,0,0,-.125][d];
            if(render().layers!==4)throw Error('layers '+id);
            const c=document.querySelector('#GAME_CANVAS'),g=c.getContext('2d');
            let hash=0;
            for(const x of new Uint32Array(g.getImageData(104,84,112,102).data.buffer))
              hash=Math.imul(hash^x,16777619);
            hashes.push(hash);
          }
          return hashes
        }""", key)
        images.add(tuple(info))
    assert len(images)==len(keys)
    page.get_by_label("Animowany nick, poziom i profesja").uncheck()
    assert page.evaluate("""()=>getComputedStyle(document.querySelector('#own')).boxShadow==='none' &&
        getComputedStyle(document.querySelector('#chat-main .author-section')).backgroundImage==='none'""")
    assert not errors, errors
    print('PASS 10 living auras, 4 directions, HUD, tooltips, chat, identity cleanup')
    browser.close()
