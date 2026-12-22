from browser import prepare, ROOT, READY, contour_ids

if not set(["c07","c08","c09","c10","c11","c12"]).issubset(contour_ids):
    print("SKIP historical c07–c12 catalogue not installed")
    raise SystemExit(0)

from playwright.sync_api import sync_playwright
import os,json

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--disable-gpu'])
    errors=[]
    page=prepare(browser,errors,initial='c07')
    ui=page.locator('#doiua-aura-lab')
    choose=ui.locator('#aura-select')
    ev=page.evaluate
    assert ev('requestLog')==['manifest.json','dist/lab.js','dist/map.js']
    ev('say();window.heroTop=hero.getCharacterTop;hero.getCharacterTop=()=>205')
    # Real NI puts opaque terrain into the same sorted queue as the actors.
    # A successful draw can still be completely hidden under that terrain.
    ev("""()=>{
      Engine.map.getOrder=()=>0;
      const c=document.createElement('canvas');c.width=c.height=500;
      const ctx=c.getContext('2d',{willReadFrequently:true});
      const tile={getOrder:()=>0,draw(g){g.fillStyle='#809090';g.fillRect(0,0,500,500)}};
      window.inspectScene=()=>{
        list=[tile,hero];
        Engine.zoomManager={getActualZoom:()=>1};
        for(const callback of callbacks.get('draw')||[])callback();
        const sorted=[...list].sort((a,b)=>a.getOrder()-b.getOrder());
        for(const layer of sorted)layer.draw(ctx);
        const d=ctx.getImageData(0,0,500,500).data;
        let floor=0,sky=0;
        for(let i=0;i<d.length;i+=4){
          const x=i/4%500,y=Math.floor(i/2000);
          const change=Math.abs(d[i]-128)+Math.abs(d[i+1]-144)+Math.abs(d[i+2]-144);
          if(change>65&&Math.abs(x-160)>68&&Math.abs(x-160)<130&&Math.abs(y-251)<38)floor++;
          if(change>8&&x>416)sky++;
        }
        return [sorted[0]===tile,!!sorted[1].getAlwaysDraw?.(),sorted[2].getOrder()<.09,sorted[4]===hero,
          floor,sky,ctx.getImageData(160,226,1,1).data.slice(0,3).join()]
      }
    }""")
    orbits=ev("async()=> (await import('/src/auras/contours.js')).contours.filter(p=>p.effects?.orbit).map(p=>p.id)")
    for i in contour_ids:
        choose.select_option(i)
        page.wait_for_function(READY)
        assert not ui.locator('#aura-size').is_visible()
        for z in [1,.8,1.3]:
            ev('z=>Engine.zoomManager={getActualZoom:()=>z}',z)
            r=ev('(z)=>render(z)',z)
            assert r['layers']==3+(i in orbits) and r['count']>10000,(i,r,errors)
        scene=ev('inspectScene()')
        assert all(scene[:4]) and scene[4]>400 and scene[5]>5000 and scene[6]=='24,20,28',(i,scene)
        ev('render()')
        assert ev("getComputedStyle(document.querySelector('#chat-main .author-section')).animationName==='doiua-aura-contour'")
        assert ev("tip.includes('353p')&&tip.includes('doiua-aura-nick')")
        assert ev('list.filter(x=>x.getAlwaysDraw?.()).length===1')
    assert not errors,errors
    choose.select_option('c12')
    ui.locator('#aura-atmosphere').uncheck()
    assert ev('render().layers')==2
    ui.locator('#aura-ground').uncheck()
    assert ev('render().layers')==1
    ui.locator('#aura-silhouette').uncheck()
    assert ev('render().layers')==0
    ui.locator('#aura-atmosphere').check()
    assert ev('render().layers')==1
    ui.locator('#aura-silhouette').check()
    ui.locator('#aura-ground').check()
    page.get_by_label('Sam obrys postaci',exact=True).check()
    assert ev('render().layers')==1
    page.get_by_label('Sam obrys postaci',exact=True).uncheck()
    assert ev('setBattle(true);render().layers')==0
    assert ev('setBattle(false);setHidden(true);render().layers')==0
    assert ev('setHidden(false);move(2000);render().layers')==1
    assert ev('list.filter(x=>x.getAlwaysDraw?.()).length===1')
    assert ev('move(0);render().layers')==3
    assert ev('requestLog.length')==3
    choose.select_option('p01')
    page.wait_for_function(READY)
    assert ev('render().layers')==4
    assert ev('requestLog.at(-1)')=='dist/classic.js'
    assert not errors,errors
    print(f'PASS {len(contour_ids)} map presets, zoom, identity, layers, battle, hiding, lazy loading',flush=True)
    data=ev("""async()=>{
    const {createMapRenderer}=await import('/dist/map.js');
    const {contours}=await import('/src/auras/contours.js');
    const {createMapAdapter}=await import('/src/integration/map.js');
    const {walkingSheet}=await import('/src/lab/encounters.js');
    const sheet=walkingSheet(document);
    const c=document.createElement('canvas');c.width=1408;c.height=792;
    const g=c.getContext('2d'), r=createMapRenderer(),settings={scale:100};
    const runtime={renderer:()=>r,ready:()=>true,request(){},prune:r.prune,reset:r.reset};
    const actors=[],q=[],results=[];let clock=0,pose=0;
    const eng={map:{getDrawable:()=>true},others:{getById:id=>actors[id-1]},renderer:{getList:()=>actors,add:(...args)=>q.push(...args)}};
    const scene=createMapAdapter({settings,runtime,now:()=>clock,diagnosticsEnabled:true,resolve:h=>h.p,getCanvas:()=>c,onError(e){throw e}});
    const A=(ok,what)=>{if(!ok)throw Error(what)};
    function frame(){
     clock+=1000/60;pose=Math.floor(clock/150)%3;
     q.length=0;scene.draw(eng);
     for(const layer of q.sort((a,b)=>a.getOrder()-b.getOrder()))layer.draw(g);
    }
    const avg=a=>+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(3);
    for(const n of [1,50,100,200]){
     scene.reset();actors.length=0;
     for(let i=0;i<n;i++)actors.push({d:{id:i+1},p:contours[i%6],fw:32,fh:48,rx:i%20,ry:Math.floor(i/20),imgLoaded:true,
      getCharacterLeft(){return 64+this.rx*65+Math.round(7*Math.sin(clock/300))},
      getCharacterTop(){return 80+this.ry*65},getOrder(){return 100+this.ry},
      drawIcon(g){g.drawImage(sheet,32*pose,0,32,48,0,0,32,48)}});
     eng.hero=actors[0];
     let peak=0,draws=0,gens=0,alloc;
     const times=[];
     for(let j=0;j<156;j++){
      eng.hero.p=contours[Math.floor(j/6)%6];
      g.clearRect(0,0,c.width,c.height);
      const start=performance.now();frame();let dt=performance.now()-start;
      const m=scene.metrics;
      A(m.skies===1 && m.skyId===eng.hero.p.id,'priority');
      A(q.length===2*n+1&&m.painted===n&&m.generated<=2*m.groups,'sharing');
      A(g.globalAlpha===1&&g.getTransform().a===1,'state');
      if(j===59)alloc=allocations;
      if(j>=60){peak=Math.max(peak,r.bytes());times.push(dt);draws+=m.layerDraws;gens+=m.generated}
     }
     results.push({n,ms:avg(times),p95:times.sort((a,b)=>a-b)[91],peak,draws,gens,allocations:allocations-alloc});
     if(n>1){
      A(allocations===alloc,'new canvases after warm-up');
      eng.hero.p=null;frame();
      A(scene.metrics.skyId===null && !scene.metrics.skies && q.length===2*(n-1),'no borrowed sky');
      actors[1].imgLoaded=false;frame();
      A(!scene.metrics.skies && scene.metrics.painted===n-2,'hidden neighbour');
      eng.hero.p=contours[0];frame();
      A(scene.metrics.skyId===contours[0].id && scene.metrics.skies===1,'own sky restored');
      actors[1].p=contours[5];actors[1].imgLoaded=true;eng.hero.imgLoaded=false;frame();
      A(scene.metrics.skyId===contours[0].id && scene.metrics.painted===n-1,'outfit reload');
      eng.hero.imgLoaded=true;
      settings.atmosphere=false;frame();A(!scene.metrics.skies,'disabled');settings.atmosphere=true
     }
     scene.reset();A(r.bytes()===0&&r.geometryBytes()===0,'release')
    }
    sheet.close?.();return results
    }""")
    print(json.dumps(data))
    assert not errors,errors

    # The 0.6.1 loader only accepts the original two module paths.
    legacy=(ROOT/'aura.user.js').read_text().replace('splitEffects: true,','').replace('lab|pixel|classic|map','lab|pixel')
    ev("dispatchEvent(new Event('pagehide'));saved.id='c07';requestLog.length=0;move(0)")
    page.add_script_tag(content=legacy)
    page.wait_for_function(READY)
    assert ev('render().layers')==3
    choose.select_option('p01')
    page.wait_for_function(READY)
    assert ev('render().layers')==4
    assert ev('requestLog')==['manifest.json','dist/lab.js','dist/pixel.js']
    assert not errors,errors
    print('PASS legacy loader, single shared download')

    # Exercise switching the local theme with the packaged module and real lab controls.
    page=prepare(browser,errors,initial='p01')
    ui=page.locator('#doiua-aura-lab')
    ev=page.evaluate
    ev('showOthers(4)')
    ui.get_by_text('Symulacja',exact=True).click()
    ui.locator('#simulate').check()
    ui.locator('#sim-mode').select_option('contour')
    page.wait_for_function('render().layers-list.filter(l=>l.motionOverlay).length===12')
    assert ev('list.filter(x=>x.getAlwaysDraw?.()).length===1')
    ui.locator('.tab').first.click()
    choose=ui.locator('#aura-select')
    for key, layers, skies in [('none',8,0),('c09',11,1),('c12',11,1),('p01',12,1)]:
        choose.select_option(key)
        assert ev('render().layers-list.filter(l=>l.motionOverlay).length')==layers,key
        assert ev('list.filter(x=>x.getAlwaysDraw?.()).length')==skies,key
    assert not errors,errors
    print('PASS local atmosphere only with four simulated contour wearers',flush=True)

    # Advance only the test clock. Confirm that the series includes sky costs
    # exclusively during the three scenarios that request an atmosphere.
    page=prepare(browser,errors,initial='c07')
    ui=page.locator('#doiua-aura-lab')
    ev=page.evaluate
    ev("""()=>{
        showOthers(2);
        let t=1000;
        performance.now=()=>t+=.01;
        const g=document.querySelector('#GAME_CANVAS').getContext('2d');
        window.advance=()=>{
          for(let i=0;i<30;i++){
            t+=100;list=[hero,...extras];
            for(const f of callbacks.get('draw')||[])f();
            for(const l of list)l.draw(g);
          }
        };
    }""")
    ui.get_by_text('Diagnostyka',exact=True).click()
    ui.get_by_text('Test A/B',exact=True).click()
    assert 'podłoża' in ui.locator('.test-help').inner_text()
    ui.locator('#compare').click()
    for _ in range(90):
        ev('advance()')
        if ui.locator('#copy-result').is_visible():
            break
    report=ui.locator('.report').input_value()
    assert '6/6 pomiarów' in report and 'Grupa konturowa' in report,report
    assert report.count('atmosfera 0,01 ms')==3 and report.count('atmosfera 0,00 ms')==3,report
    assert not errors,errors
    print('PASS 6 contour A/B scenarios and separate atmosphere timing')
    ev("showOthers(0)")
    ui.locator('#compare').click()
    for _ in range(90):
        ev('advance()')
        if ui.locator('#copy-result').is_visible():
            break
    report=ui.locator('.report').input_value()
    assert '6/6 pomiarów' in report and report.count('Symulacja +9')==2,report
    assert report.count('Gracze z aurą  10 •')==2 and report.count('P99')>=6,report
    assert not errors,errors
    print('PASS 6 solo contour trials, including two simulated groups')
