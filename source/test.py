from pathlib import Path
from playwright.sync_api import sync_playwright
import json
from PIL import Image, ImageDraw
p=Path(__file__).parent
old_ids=['whisper','elements','wraith','guardian','dunes','nocturne']; new_ids=['abyss','astral','blood','dragon','ice','time','phoenix','storm','reaper','grove','rider']
# Original six renderers remain pinned @require in the delivered installer. The harness
# verifies their selection and dispatch using a stub, not their remote image bytes.
bootstrap='''
window.unsafeWindow=window;window.saved={id:'abyss',scale:100,nick:true,mapNick:true,below:true,open:true};window.GM_getValue=(k,v)=>window.saved||v;window.GM_setValue=(k,v)=>window.saved=JSON.parse(JSON.stringify(v));window.GM_getResourceURL=n=>n;window.menus=new Map;window.GM_registerMenuCommand=(n,cb)=>(menus.set(n,cb),n);window.GM_unregisterMenuCommand=n=>menus.delete(n);window.called=[];
const origIds=['whisper','elements','wraith','guardian','dunes','nocturne'];let oldReady=false;
window.DoiuaAuraHD={presets:origIds.map(id=>({id,name:id,hd:true,c:'#ff9966',light:'#ffddbb',metal:'#efbb99',alt:'#ff9977'})),ready:()=>oldReady,load:async()=>{oldReady=true;},paint:(g,p,t,f)=>{called.push([p.id,f]);g.fillStyle=f?'#f00':'#0f0';g.fillRect(f?15:-25,-15,10,10)},drawName:(g,f)=>{called.push([f.p.id,'name']);g.fillStyle='#ff0';g.fillRect(f.x-10,f.y+20,20,6)}};
const callbacks=new Map;window.API={addCallbackToEvent:(n,f)=>{if(!callbacks.has(n))callbacks.set(n,new Set);callbacks.get(n).add(f);},removeCallbackFromEvent:(n,f)=>callbacks.get(n)?.delete(f)};
let list=[],hidden=false,battle=false,shift=0;const hero={d:{id:5,account:9,nick:'Doiua'},imgLoaded:true,fh:48,fw:32,rx:10,ry:10,getCharacterLeft:()=>144+shift,getCharacterTop:()=>116,getOrder:()=>10.5,getNick:()=>'Doiua',isHide:()=>hidden,updateTip(){const d={object:hero,text:'<div class="info-wrapper"><span class="nick">Doiua (353p)</span></div>'};for(const f of callbacks.get('tip')||[])f(d);window.tip=d.text;},draw(g){g.save();g.fillStyle='#18141c';g.fillRect(this.getCharacterLeft()+6,this.getCharacterTop()+2,20,44);g.fillStyle='#ad2735';g.fillRect(this.getCharacterLeft()+8,this.getCharacterTop()+8,16,5);g.restore();}};
window.Engine={allInit:true,hero,map:{getDrawable:()=>true},battle:{getShow:()=>battle},renderer:{add:(...args)=>list.push(...args),getList:()=>list,getHighestOrderWithoutSort:()=>20007},apiData:{CALL_DRAW_ADD_TO_RENDERER:'draw',AFTER_CHARACTER_TIP_UPDATE:'tip'}};
window.render=(z=1,heroPresent=true)=>{const c=document.querySelector('#GAME_CANVAS'),g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);list=heroPresent?[hero]:[];for(const f of callbacks.get('draw')||[])f();g.scale(z,z);for(const l of [...list].sort((a,b)=>a.getOrder()-b.getOrder()))l.draw(g);const a=g.getImageData(0,0,c.width,c.height).data;let count=0;for(let i=3;i<a.length;i+=4)count+=a[i]>0;return {layers:list.length-(heroPresent?1:0),count};};window.setHidden=v=>hidden=v;window.setBattle=v=>battle=v;window.move=v=>shift=v;
'''
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 page=browser.new_page(viewport={'width':1000,'height':650});errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.on('console',lambda e:errors.append(e.text) if e.type=='error' else None)
 page.set_content('<html><head></head><body style="background:#84918b"><canvas id="GAME_CANVAS" width="500" height="500"></canvas><div class="interface-layer"><div class="heroname">Doiua (353p)</div></div></body></html>');page.add_script_tag(content=bootstrap);page.add_script_tag(path=str(p.parent/'aura.user.js'))
 page.wait_for_function("document.querySelector('#doiua-aura-lab')?.shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'")
 select=page.locator('#doiua-aura-lab').locator('select'); assert select.locator('option').count()==18
 assert select.input_value()=='abyss'; assert '0.4.0' in page.locator('#doiua-aura-lab').locator('strong').inner_text()
 scale=page.locator('#doiua-aura-lab').locator('input[type=range]'); stats=[]; shots=[]
 for id in new_ids+old_ids:
  select.select_option(id);page.wait_for_function("document.querySelector('#doiua-aura-lab')?.shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'")
  for s in [65,100,145]:
   scale.evaluate('(e,s)=>{e.value=s;e.dispatchEvent(new Event("input"));e.dispatchEvent(new Event("change"))}',s)
   for z in [.8,1,1.3]:
    info=page.evaluate('(z)=>render(z)',z);assert info['layers']==3,(id,s,z,info,errors);assert info['count']>(900 if id in new_ids else 500),(id,s,z,info);stats.append(info)
   if s==100 and id in new_ids:
    page.evaluate('render(1)');shots.append((id,page.locator('#GAME_CANVAS').screenshot()))
  assert page.evaluate('saved.id')==id
 # All six original preset ids dispatched through the pinned-module interface.
 assert set(page.evaluate('called.map(x=>x[0])'))==set(old_ids)
 select.select_option('rider');page.wait_for_function("document.querySelector('#doiua-aura-lab').shadowRoot.querySelector('.status').textContent==='Podgląd aktywny.'")
 page.evaluate('setBattle(true)');assert page.evaluate('render(1).layers')==0;page.evaluate('setBattle(false)')
 page.evaluate('setHidden(true)');assert page.evaluate('render(1).layers')==0;page.evaluate('setHidden(false)')
 assert page.evaluate('render(1,false).layers')==0
 assert page.evaluate('render(1).layers')==3
 page.evaluate('move(29)');assert page.evaluate('render(1).layers')==3;page.evaluate('move(0)')
 checks=page.locator('#doiua-aura-lab').locator('input[type=checkbox]');checks.nth(1).uncheck();assert page.evaluate('render(1).layers')==2;checks.nth(1).check();checks.nth(2).uncheck();assert page.evaluate('render(1).layers')==3
 assert 'doiua-aura-nick' in page.evaluate('tip');assert page.locator('.heroname .doiua-aura-nick').inner_text()=='Doiua'
 close=page.locator('#doiua-aura-lab').locator('.close');close.click();assert page.evaluate('saved.open')==False;assert page.evaluate('render(1).layers')==3
 toggle=page.locator('#doiua-aura-lab').locator('.toggle');b=toggle.bounding_box();page.mouse.move(b['x']+8,b['y']+8);page.mouse.down();page.mouse.move(b['x']+170,b['y']-70,steps=6);page.mouse.up();assert page.evaluate('saved.pos.x')>80
 toggle.click();assert page.evaluate('saved.open')==True
 page.evaluate("menus.get('Aura Lab: ukryj / pokaż przycisk')()");assert page.locator('#doiua-aura-lab').evaluate('(e)=>e.hidden');page.evaluate("menus.get('Aura Lab: przywróć pozycję')()");assert page.evaluate('saved.pos') is None
 select.select_option('none');assert page.evaluate('render(1).layers')==0
 assert not errors,errors
 # Save actual renderer samples for inspection, not as the deliverable.
 import io
 sheet=Image.new('RGB',(800,600),'#b2b6ba');d=ImageDraw.Draw(sheet)
 for i,(id,b) in enumerate(shots):
  im=Image.open(io.BytesIO(b)).convert('RGB').crop((80,45,240,240));sheet.paste(im,(i%4*200+20,i//4*200));d.text((i%4*200+10,i//4*200+180),id,fill='black')
 sheet.save(p/'renderer-test.jpg',quality=92)
 print('PASS',len(new_ids),'real new HD renderers;',len(old_ids),'original renderer dispatch stubs;',len(stats),'scale/zoom combinations; battle, hidden, camera, nickname, panel drag/hide, selection and GM persistence; zero browser errors')
 browser.close()
