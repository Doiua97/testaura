// ==UserScript==
// @name         Aura Lab — Margonem NI
// @namespace    https://github.com/Doiua97/testaura
// @version      0.3.0
// @description  Lokalny podgląd 16 animowanych aur i stylizowanych nicków.
// @author       Doiua
// @match        https://*.margonem.pl/*
// @match        https://*.margonem.com/*
// @exclude      https://www.margonem.pl/*
// @exclude      https://www.margonem.com/*
// @exclude      https://commons.margonem.pl/*
// @exclude      https://commons.margonem.com/*
// @run-at       document-idle
// @noframes
// @require      https://raw.githubusercontent.com/Doiua97/testaura/3aa1856558c04231d1b6a670380679c142daf3a8/aura.art.js
// @require      https://raw.githubusercontent.com/Doiua97/testaura/5cb509f112cf0389cda23f4da8aaa9a46870a00e/aura.hd.js
// @resource     auraAtlas https://raw.githubusercontent.com/Doiua97/testaura/5cb509f112cf0389cda23f4da8aaa9a46870a00e/art/auras.webp
// @resource     auraPlates https://raw.githubusercontent.com/Doiua97/testaura/5cb509f112cf0389cda23f4da8aaa9a46870a00e/art/names.webp
// @grant        GM_getResourceURL
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @updateURL    https://raw.githubusercontent.com/Doiua97/testaura/test-aury-hd/aura.user.js
// @downloadURL  https://raw.githubusercontent.com/Doiua97/testaura/test-aury-hd/aura.user.js
// ==/UserScript==

(() => {
    'use strict';
    const win=unsafeWindow,doc=win.document,art=globalThis.DoiuaAuraArt,hd=globalThis.DoiuaAuraHD;
    if(!art||win.__doiuaAuraLab)return;
    const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
    const presets=[...hd.presets,...art.presets],catalog=new Map(presets.map(p=>[p.id,p]));
    const saved=GM_getValue('aura-lab',{})||{};
    const state={
        id:saved.id==='none'||catalog.has(saved.id)?saved.id:'whisper',
        scale:clamp(Number(saved.scale)||100,65,145),
        nick:saved.nick!==false,mapNick:saved.mapNick!==false,below:saved.below!==false,
        open:saved.open===true,hidden:saved.hidden===true,
        pos:Number.isFinite(saved.pos?.x)&&Number.isFinite(saved.pos?.y)?{x:saved.pos.x,y:saved.pos.y}:null
    };
    const save=()=>{try{GM_setValue('aura-lab',{...state});}catch(error){console.warn('[Aura Lab] Zapis:',error);}};
    const palettes={
        ...Object.fromEntries(hd.presets.map(p=>[p.id,[p.c,p.light,p.metal,p.alt]])),
        abyss:['#af80f4','#f4e3ff','#9563eb','#c4c6e5'],
        astral:['#efbc4f','#fff9ca','#8eaeff','#f2d36e'],
        blood:['#ff6a62','#ffd4b1','#e83745','#ff9b83'],
        dragon:['#36dda0','#fff0ad','#55e3c3','#e6b951'],
        ice:['#79c8ff','#f1fdff','#5bb5ff','#bde9ff'],
        time:['#efca72','#e7fff5','#4de3d5','#e7c68c'],
        phoenix:['#ff9550','#fff5bd','#ffca62','#ff6942'],
        storm:['#9caaff','#f0f8ff','#8d80ff','#68c7ff'],
        reaper:['#bc91de','#ede4ff','#a996c8','#8e70b7'],
        grove:['#92e879','#efffc8','#80ce9a','#e7ca82']
    };
    const nickEnabled=()=>state.nick&&catalog.has(state.id);
    const heroNick=()=>String(engine?.hero?.getNick?.()||engine?.hero?.d?.nick||'');
    const ATTR='data-doiua-aura-nick',MARK='doiua-aura-nick';
    let engine=null,api=null,event=null,tipEvent=null,frame=null,timer=null,stopped=false,fault=false;
    let ui=null,panel=null,toggle=null,status=null,nickStyle=null,mapCheck=null,scaleInput=null,sizeText=null,select=null,nickCheck=null;
    const menus=[];
    let belowOption=null,textureError=false;
    const usesHD=()=>catalog.get(state.id)?.hd===true;
    function loadTextures(){
        if(!usesHD()||hd.ready())return;
        textureError=false;
        hd.load((...args)=>GM_getResourceURL(...args)).then(setStatus).catch(error=>{
            textureError=true;
            console.warn('[Aura Lab] Tekstury:',error);
            setStatus();
        });
    }

    function setStatus(){
        if(status)status.textContent=fault?'Błąd renderowania. Wybierz aurę ponownie.':!engine?'Oczekiwanie na klienta NI…':
            usesHD()&&!hd.ready()?(textureError?'Brak tekstur HD. Wybierz aurę ponownie lub zaktualizuj skrypt.':'Wczytywanie tekstur HD…'):state.id==='none'?'Aura wyłączona.':'Podgląd aktywny.';
    }
    function fail(error){if(fault)return;fault=true;frame=null;console.error('[Aura Lab]',error);setStatus();}
    function prepare(e){
        const h=e.hero,p=catalog.get(state.id),renderer=e.renderer;
        if(!p||(p.hd&&!hd.ready())||!h||!e.map?.getDrawable?.()||e.battle?.getShow?.()||!h.imgLoaded||h.isHide?.())return null;
        if(!renderer.getList().includes(h))return null;
        if(e.rajCharacterHide?.checkHideObject?.(h)||e.rajMassObjectHide?.checkMassObjectsHide?.(h)||e.rajCharacterImageChangerManager?.checkHideObject?.(h))return null;
        const x=h.getCharacterLeft()+h.fw/2,y=h.getCharacterTop()+h.fh-2,order=h.getOrder(),rx=h.rx,ry=h.ry;
        if(![x,y,order,rx,ry,h.fh].every(Number.isFinite)||h.fh<=0)return null;
        return {x:Math.round(x),y:Math.round(y),order,rx,ry,p,t:win.performance.now()/1000,scale:clamp(h.fh/48,.8,1.5)*state.scale/100,height:h.fh,nick:heroNick()};
    }
    const layer=front=>({rx:0,ry:0,order:0,getOrder(){return this.order;},draw(ctx){
        if(!frame||fault||stopped)return;
        ctx.save();try{ctx.translate(frame.x,frame.y);ctx.scale(frame.scale,frame.scale);(frame.p.hd?hd:art).paint(ctx,frame.p,frame.t,front,frame);}catch(error){fail(error);}finally{ctx.restore();}
    }});
    const back=layer(false),front=layer(true);
    const nameLayer={rx:0,ry:0,order:20007,getOrder(){return this.order;},draw(ctx){
        if(!frame||fault||stopped||!nickEnabled()||!state.mapNick||!frame.nick)return;
        const {x,y,t,p,scale,height,nick}=frame,colors=palettes[p.id];
        const yy=Math.round(y-Math.max(99*scale,height+12));
        ctx.save();try{
            if(p.hd){hd.drawName(ctx,frame,state.below);return;}
            ctx.font='bold 12px Arimo, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.lineJoin='round';
            const w=Math.min(180,Math.max(14,ctx.measureText(nick).width)),left=x-w/2,right=x+w/2;
            const phase=.16+((Math.sin(t*1.65)+1)/2)*.68,g=ctx.createLinearGradient(left,0,right,0);
            g.addColorStop(0,colors[0]);g.addColorStop(phase-.13,colors[2]);g.addColorStop(phase,colors[1]);g.addColorStop(phase+.13,colors[2]);g.addColorStop(1,colors[3]);
            ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.strokeStyle='#17121b';ctx.lineWidth=2.8;ctx.strokeText(nick,x,yy,180);ctx.fillStyle=g;ctx.fillText(nick,x,yy,180);
            for(const xx of [left-5,right+5]){ctx.beginPath();ctx.moveTo(xx,yy-9);ctx.lineTo(xx+2,yy-6);ctx.lineTo(xx,yy-3);ctx.lineTo(xx-2,yy-6);ctx.closePath();ctx.fillStyle=p.metal;ctx.fill();}
        }catch(error){console.warn('[Aura Lab] Nick:',error);}finally{ctx.restore();}
    }};
    function onDraw(){
        frame=null;
        if(stopped||fault||doc.hidden||win.Engine!==engine)return;
        try{
            frame=prepare(engine);if(!frame)return;
            back.rx=front.rx=frame.rx;back.ry=front.ry=frame.ry;back.order=frame.order-.01;front.order=frame.order+.01;
            engine.renderer.add(back,front);
            if(nickEnabled()&&state.mapNick&&frame.nick){
                nameLayer.rx=frame.rx;nameLayer.ry=frame.ry;
                nameLayer.order=engine.nightController?.getNightOpacity?.()===1?(engine.renderer.getFullBlackNightDataDrawerWithoutSort?.()??20001):(engine.renderer.getHighestOrderWithoutSort?.()??20007);
                engine.renderer.add(nameLayer);
            }
        }catch(error){fail(error);}
    }

    function mark(root,nick){
        if(!root||!nick||root.querySelector('.'+MARK))return false;
        const walker=doc.createTreeWalker(root,4);let text;
        while((text=walker.nextNode())){
            if(!text.data.startsWith(nick))continue;
            const rest=text.data.slice(nick.length);if(rest&&!/^[\s(]/.test(rest))continue;
            const span=doc.createElement('span');span.className=MARK;span.textContent=nick;
            text.parentNode.insertBefore(span,text);text.data=rest;if(!rest)text.remove();return true;
        }
        return false;
    }
    function onTip(data){
        if(!nickEnabled()||!data||data.object!==engine?.hero||typeof data.text!=='string')return;
        try{const tpl=doc.createElement('template');tpl.innerHTML=data.text;if(mark(tpl.content.querySelector('.info-wrapper .nick'),heroNick()))data.text=tpl.innerHTML;}catch(error){console.warn('[Aura Lab] Dymek:',error);}
    }
    function syncNick(){
        if(!engine)return;
        if(nickEnabled()){
            if(doc.documentElement.getAttribute(ATTR)!==state.id)doc.documentElement.setAttribute(ATTR,state.id);
            const hud=doc.querySelector('.interface-layer .heroname');if(hud)mark(hud,heroNick());
        }else doc.documentElement.removeAttribute(ATTR);
    }
    function removeNick(){
        doc.documentElement.removeAttribute(ATTR);
        for(const el of doc.querySelectorAll('.'+MARK))el.replaceWith(doc.createTextNode(el.textContent));
    }
    function refreshNick(){syncNick();try{engine?.hero?.updateTip?.();}catch(error){console.warn('[Aura Lab] Dymek:',error);}}
    function installNickStyle(){
        if(nickStyle?.isConnected)return;
        nickStyle=doc.createElement('style');nickStyle.id='doiua-aura-nick-style';
        const rules=Object.entries(palettes).map(([id,colors])=>'html['+ATTR+'="'+id+'"]{--al-nick-gradient:linear-gradient(105deg,'+colors.concat(colors[0]).join(',')+')}');
        const target='html['+ATTR+'] .'+MARK+',html['+ATTR+'] .interface-layer .hero-name-light-mode .hero-name-nick';
        rules.push(target+'{background-image:var(--al-nick-gradient)!important;background-color:transparent!important;background-repeat:repeat!important;background-size:250% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;filter:drop-shadow(0 1px 1px #110c18);animation:doiua-aura-nick-shine 2.8s linear infinite!important}',
            '@keyframes doiua-aura-nick-shine{from{background-position:0 0}to{background-position:250% 0}}','@media(prefers-reduced-motion:reduce){'+target+'{animation:none!important}}');
        nickStyle.textContent=rules.join('\n');(doc.head||doc.documentElement).append(nickStyle);
    }

    function el(tag,cls='',text=''){
        const e=doc.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;
    }
    function button(cls,text,title){const b=el('button',cls,text);b.type='button';b.title=title;return b;}
    function bounds(x,y,w,h,vw,vh){return {x:Math.round(clamp(x,0,Math.max(0,vw-w))),y:Math.round(clamp(y,0,Math.max(0,vh-h)))};}
    function layout(pos=state.pos){
        if(!ui?.isConnected||state.hidden)return;
        const r=toggle.getBoundingClientRect(),vw=win.innerWidth,vh=win.innerHeight;
        const p=bounds(pos?.x??14,pos?.y??Math.max(0,vh-r.height-94),r.width,r.height,vw,vh);
        ui.style.left=p.x+'px';ui.style.top=p.y+'px';
        if(state.open){
            panel.style.maxWidth=Math.max(80,vw-8)+'px';panel.style.maxHeight='none';
            const up=Math.max(0,p.y-7),down=Math.max(0,vh-p.y-r.height-7),above=up>=panel.scrollHeight||up>=down;
            panel.style.top=above?'auto':'calc(100% + 7px)';panel.style.bottom=above?'calc(100% + 7px)':'auto';
            panel.style.maxHeight=Math.max(0,above?up:down)+'px';
            panel.style.left=Math.min(0,vw-p.x-panel.getBoundingClientRect().width-4)+'px';
        }
        return p;
    }
    function setOpen(value,persist=true){
        state.open=Boolean(value);panel.hidden=!state.open;toggle.setAttribute('aria-expanded',String(state.open));layout();if(persist)save();
    }
    function setHidden(value){
        state.hidden=Boolean(value);ui.hidden=state.hidden;if(state.hidden)state.open=false;
        panel.hidden=!state.open;toggle.setAttribute('aria-expanded',String(state.open));layout();save();
    }
    function drag(handle){
        let session=null,moved=false;
        const finish=e=>{
            if(!session||session.id!==e.pointerId)return;
            if(moved){const r=toggle.getBoundingClientRect();state.pos={x:r.left,y:r.top};save();}
            session=null;if(handle.hasPointerCapture?.(e.pointerId))handle.releasePointerCapture(e.pointerId);
        };
        handle.addEventListener('pointerdown',e=>{
            moved=false;if(e.button!==0||e.isPrimary===false||(e.target.closest?.('button,input,select')&&e.target!==handle))return;
            const r=toggle.getBoundingClientRect();session={id:e.pointerId,x:e.clientX,y:e.clientY,left:r.left,top:r.top};handle.setPointerCapture?.(e.pointerId);
        });
        handle.addEventListener('pointermove',e=>{
            if(!session||session.id!==e.pointerId)return;
            const dx=e.clientX-session.x,dy=e.clientY-session.y;if(!moved&&Math.hypot(dx,dy)<5)return;
            moved=true;layout({x:session.left+dx,y:session.top+dy});e.preventDefault();
        });
        for(const ev of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(ev,finish);
        return ()=>{const was=moved;moved=false;return was;};
    }
    function setScale(v,persist=false){state.scale=clamp(Number(v)||100,65,145);sizeText.textContent='Wielkość: '+state.scale+'%';scaleInput.value=String(state.scale);if(persist)save();}
    function controls(){
        select.value=state.id;nickCheck.checked=state.nick;mapCheck.checked=state.mapNick;mapCheck.disabled=!nickEnabled();
        belowOption.label.hidden=!usesHD()||!nickEnabled()||!state.mapNick;
        belowOption.input.checked=state.below;
        loadTextures();
        ui.style.setProperty('--al-accent',catalog.get(state.id)?.c||'#a68a56');setStatus();
    }
    function resetPosition(){if(!ui)return;state.pos=null;setHidden(false);setOpen(true);layout();save();}
    function build(){
        if(ui?.isConnected)return;
        ui=el('div');ui.id='doiua-aura-lab';ui.style.cssText='position:fixed;left:0;top:0;z-index:2147482000;pointer-events:none;width:max-content;--al-accent:#a68a56;';
        const shadow=ui.attachShadow({mode:'open'}),style=el('style');
        style.textContent=[
            ':host{font:12px Arial,sans-serif;color:#f1e8d5}:host([hidden]){display:none!important}*{box-sizing:border-box}[hidden]{display:none!important}button,select,input{font:inherit}',
            '.toggle{pointer-events:auto;background:#20212a;color:#f5dc9c;border:1px solid var(--al-accent);border-radius:4px;padding:8px 13px;cursor:grab;touch-action:none;box-shadow:0 2px 6px #0009;white-space:nowrap}',
            '.panel{position:absolute;left:0;pointer-events:auto;width:244px;overflow:auto;overscroll-behavior:contain;background:#161820f2;border:1px solid #887449;border-radius:5px;padding:10px;box-shadow:0 3px 14px #000a;scrollbar-width:thin}',
            '.head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;cursor:grab;touch-action:none;user-select:none}.head:active,.toggle:active{cursor:grabbing}strong{color:#f5dc9c;font-size:13px}',
            '.close{border:0;background:none;color:#eee;font-size:18px;cursor:pointer;padding:0 4px}label{display:block;color:#d4c8ae;margin:8px 0 4px}',
            'select{width:100%;padding:6px;color:#f0e9da;background:#292b34;border:1px solid #777;border-radius:3px}input[type=range]{width:100%;accent-color:var(--al-accent);cursor:pointer}',
            '.check{display:flex;align-items:center;gap:6px;cursor:pointer}.check input{accent-color:var(--al-accent);cursor:pointer;margin:0}.check.sub{margin-left:17px}',
            '.size{display:flex;justify-content:space-between;align-items:center;margin-top:8px}.size label{margin:0}.reset{padding:0;background:none;border:0;color:#d6bd8b;cursor:pointer;font-size:10px;text-decoration:underline}',
            '.status{min-height:15px;color:#c6c2b9;font-size:11px;line-height:1.35;margin-top:8px}.note{color:#a7a5a0;font-size:10px;line-height:1.35;margin:5px 0 7px}',
            'button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #d6bd8b;outline-offset:1px}'
        ].join('');
        panel=el('section','panel');const head=el('div','head');head.title='Przeciągnij, aby przesunąć panel';
        const title=el('strong','','Aura Lab · 0.3.0'),close=button('close','×','Zamknij panel');close.setAttribute('aria-label','Zamknij panel');head.append(title,close);
        const label=el('label','','Aura');label.htmlFor='aura-select';select=el('select');select.id='aura-select';
        const off=el('option','','Brak aury');off.value='none';select.append(off);
        for(const [title,items] of [['Aury HD',hd.presets],['Aury klasyczne',art.presets]]){
            const group=el('optgroup');group.label=title;
            for(const p of items){const opt=el('option','',p.name);opt.value=p.id;group.append(opt);}
            select.append(group);
        }
        const sizeRow=el('div','size');sizeText=el('label');sizeText.htmlFor='aura-size';const scaleReset=button('reset','100%','Przywróć wielkość 100%');sizeRow.append(sizeText,scaleReset);
        scaleInput=el('input');scaleInput.type='range';scaleInput.id='aura-size';scaleInput.min='65';scaleInput.max='145';scaleInput.step='5';
        const check=(text,sub=false)=>{const label=el('label','check'+(sub?' sub':''));const input=el('input');input.type='checkbox';label.append(input,doc.createTextNode(text));return {label,input};};
        const nick=check('Animowany nick'),map=check('Nick na mapie',true);nickCheck=nick.input;mapCheck=map.input;
        belowOption=check('Ramka pod aurą',true);
        belowOption.input.addEventListener('change',()=>{state.below=belowOption.input.checked;save();});
        status=el('div','status');status.setAttribute('role','status');const note=el('div','note','Podgląd lokalny • wyłącznie Twoja postać');
        const reset=button('reset','Przywróć pozycję panelu','Przywróć pozycję panelu');
        toggle=button('toggle','✦ Aury','Kliknij, aby otworzyć lub zamknąć. Przeciągnij, aby przesunąć.');
        close.addEventListener('click',()=>setOpen(false));drag(head);const dragged=drag(toggle);
        toggle.addEventListener('click',e=>{if(e.detail!==0&&dragged())return;setOpen(!state.open);});
        reset.addEventListener('click',resetPosition);scaleReset.addEventListener('click',()=>setScale(100,true));
        select.addEventListener('change',()=>{state.id=catalog.has(select.value)?select.value:'none';fault=false;frame=null;save();controls();layout();refreshNick();});
        scaleInput.addEventListener('input',()=>setScale(scaleInput.value));scaleInput.addEventListener('change',save);
        nickCheck.addEventListener('change',()=>{state.nick=nickCheck.checked;save();controls();layout();refreshNick();});
        mapCheck.addEventListener('change',()=>{state.mapNick=mapCheck.checked;save();controls();layout();});
        for(const ev of ['click','pointerdown','pointermove','pointerup','pointercancel','mousedown','mouseup','dblclick','contextmenu','wheel','keydown','keyup'])shadow.addEventListener(ev,e=>e.stopPropagation());
        panel.append(head,label,select,sizeRow,scaleInput,nick.label,map.label,belowOption.label,status,note,reset);shadow.append(style,toggle,panel);doc.documentElement.append(ui);
        setScale(state.scale);controls();ui.hidden=state.hidden;setOpen(state.open&&!state.hidden,false);installNickStyle();layout();
    }

    function detach(){
        if(api&&event){try{api.removeCallbackFromEvent(event,onDraw);}catch(error){console.warn('[Aura Lab] Odłączenie renderera:',error);}}
        if(api&&tipEvent){try{api.removeCallbackFromEvent(tipEvent,onTip);}catch(error){console.warn('[Aura Lab] Odłączenie dymku:',error);}}
        const old=engine;api=null;event=null;tipEvent=null;engine=null;frame=null;removeNick();try{old?.hero?.updateTip?.();}catch{}
    }
    function connect(){
        const e=win.Engine,a=win.API;
        if(!e?.allInit||!e.hero?.d?.id||!e.renderer?.add||!e.renderer?.getList||!e.hero?.getCharacterLeft||!e.hero?.getCharacterTop||!e.apiData?.CALL_DRAW_ADD_TO_RENDERER||!a?.addCallbackToEvent||!a?.removeCallbackFromEvent)return;
        if(e===engine&&a===api)return;
        detach();engine=e;api=a;event=e.apiData.CALL_DRAW_ADD_TO_RENDERER;
        try{api.addCallbackToEvent(event,onDraw);tipEvent=e.apiData.AFTER_CHARACTER_TIP_UPDATE||null;if(tipEvent)api.addCallbackToEvent(tipEvent,onTip);fault=false;setStatus();refreshNick();}catch(error){detach();fail(error);}
    }
    function start(){if(stopped)return;if(doc.querySelector('#GAME_CANVAS')&&doc.body){build();connect();syncNick();}}
    function boot(){
        win.__doiuaAuraLab=true;
        if(typeof GM_registerMenuCommand==='function'){
            menus.push(GM_registerMenuCommand('Aura Lab: otwórz / zamknij panel',()=>{build();if(state.hidden){setHidden(false);setOpen(true);}else setOpen(!state.open);}));
            menus.push(GM_registerMenuCommand('Aura Lab: ukryj / pokaż przycisk',()=>{build();setHidden(!state.hidden);}));
            menus.push(GM_registerMenuCommand('Aura Lab: przywróć pozycję',()=>{build();resetPosition();}));
        }
        const resize=()=>layout();win.addEventListener('resize',resize);start();timer=win.setInterval(start,1000);
        win.addEventListener('pagehide',()=>{stopped=true;win.clearInterval(timer);win.removeEventListener('resize',resize);detach();nickStyle?.remove();ui?.remove();if(typeof GM_unregisterMenuCommand==='function')for(const id of menus)GM_unregisterMenuCommand(id);delete win.__doiuaAuraLab;},{once:true});
    }
    boot();
})();
