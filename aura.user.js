// ==UserScript==
// @name         Aura Lab — Margonem NI
// @namespace    https://github.com/Doiua97/testaura
// @version      0.1.0
// @description  Lokalny podgląd sześciu animowanych aur.
// @author       Doiua
// @match        https://*.margonem.pl/*
// @match        https://*.margonem.com/*
// @exclude      https://www.margonem.pl/*
// @exclude      https://www.margonem.com/*
// @exclude      https://commons.margonem.pl/*
// @exclude      https://commons.margonem.com/*
// @run-at       document-idle
// @noframes
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @updateURL    https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js
// @downloadURL  https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js
// ==/UserScript==

(() => {
    'use strict';

    const win = unsafeWindow;
    const doc = win.document;
    const TAU = Math.PI * 2;
    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    const rgba = (hex, a) => {
        const n = parseInt(hex.slice(1), 16);
        return 'rgba(' + (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + clamp(a, 0, 1) + ')';
    };
    const presets = [
        { id: 'abyss', name: 'Relikwiarz Otchłani', c: '#9552ef', light: '#e5c4ff', metal: '#a5a9c1', dark: '#28153f' },
        { id: 'astral', name: 'Astralna Korona', c: '#dca23c', light: '#fff3ae', metal: '#e9c267', dark: '#273f98' },
        { id: 'blood', name: 'Krwawy Księżyc', c: '#ef3838', light: '#ffb083', metal: '#ca4b35', dark: '#450913' },
        { id: 'dragon', name: 'Smocza Pieczęć', c: '#19bc8a', light: '#c2ffd8', metal: '#e8b44d', dark: '#0d594d' },
        { id: 'ice', name: 'Lodowy Władca', c: '#4cafff', light: '#d9faff', metal: '#9bdaff', dark: '#174d96' },
        { id: 'time', name: 'Zegar Wieczności', c: '#38d6cd', light: '#dbfff6', metal: '#dcb15b', dark: '#4b3521' }
    ];
    const catalog = new Map(presets.map(p => [p.id, p]));
    const saved = GM_getValue('aura-lab', {});
    const state = {
        id: saved?.id === 'none' || catalog.has(saved?.id) ? saved.id : 'abyss',
        scale: clamp(Number(saved?.scale) || 100, 65, 145),
        open: true
    };
    const save = () => {
        try { GM_setValue('aura-lab', { id: state.id, scale: state.scale }); }
        catch (error) { console.warn('[Aura Lab] Nie udało się zapisać ustawień.', error); }
    };

    function polygon(ctx, pts, fill, stroke, width = 1) {
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
    }

    function ellipse(ctx, x, y, rx, ry, color, width = 1, start = 0, end = TAU) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, start, end);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
    }

    function line(ctx, x1, y1, x2, y2, color, width = 1) {
        ctx.beginPath();
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
        ctx.lineWidth = width; ctx.strokeStyle = color; ctx.stroke();
    }

    function glow(ctx, x, y, rx, ry, color, alpha) {
        ctx.save();
        ctx.translate(x, y); ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, rgba(color, alpha));
        g.addColorStop(.38, rgba(color, alpha * .5));
        g.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = g;
        ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
        ctx.restore();
    }

    function star(ctx, x, y, r, color, light) {
        ctx.save(); ctx.translate(Math.round(x), Math.round(y));
        polygon(ctx, [[0,-r],[1,-1],[r*.75,0],[1,1],[0,r],[-1,1],[-r*.75,0],[-1,-1]], color);
        ctx.fillStyle = light; ctx.fillRect(-.65,-.65,1.3,1.3);
        ctx.restore();
    }

    function rune(ctx, x, y, a, type, color, scale = 1) {
        ctx.save(); ctx.translate(x,y); ctx.rotate(a); ctx.scale(scale,scale);
        ctx.beginPath(); ctx.moveTo(-2,2); ctx.lineTo(0,-2); ctx.lineTo(2,2);
        if (type % 3 === 0) { ctx.moveTo(-1,0); ctx.lineTo(1,0); }
        if (type % 3 === 1) { ctx.moveTo(-2,-2); ctx.lineTo(2,2); }
        if (type % 3 === 2) { ctx.moveTo(0,-2); ctx.lineTo(0,3); }
        ctx.strokeStyle = color; ctx.lineWidth = .8; ctx.stroke(); ctx.restore();
    }

    function seal(ctx, p, t, front, style = 0) {
        const a = front ? 0 : Math.PI;
        const b = front ? Math.PI : TAU;
        const phase = t * .24;
        if (!front) glow(ctx,0,1,45,17,p.c,.38);
        ellipse(ctx,0,0,39,12,rgba(p.dark,.95),4,a,b);
        ellipse(ctx,0,0,39,12,p.metal,1.6,a,b);
        ellipse(ctx,0,0,35,10,rgba(p.c,.95),1.2,a,b);
        ellipse(ctx,0,0,29,8,rgba(p.light,.75),.7,a,b);
        for (let i=0;i<16;i++) {
            const v = phase + i*TAU/16, sy = Math.sin(v);
            if ((sy >= 0) !== front) continue;
            const x = 33*Math.cos(v), y = 9.5*sy;
            rune(ctx,x,y,v+Math.PI/2,i+style,p.light,.8);
        }
        for (let i=0;i<8;i++) {
            const v=i*TAU/8, sy=Math.sin(v);
            if ((sy >= 0) !== front) continue;
            const x=Math.cos(v), y=sy;
            polygon(ctx,[[x*34,y*10],[x*38-2*y,y*12+x],[x*(i%2?44:47),y*15],[x*38+2*y,y*12-x]],p.metal,p.dark,.6);
            star(ctx,x*39,y*12,2+Math.sin(t*2+i)*.7,p.c,p.light);
        }
        if (front) {
            star(ctx,0,13,4+Math.sin(t*2)*.7,p.metal,p.light);
            ellipse(ctx,0,0,42+Math.sin(t*1.6)*2,14+Math.sin(t*1.6),rgba(p.c,.28),.75,0,Math.PI);
        }
    }

    function particles(ctx, p, t, front, style) {
        for(let i=0;i<26;i++) {
            const seed=i+style*31, phase=(hash(seed)*1+t*(.14+hash(seed+55)*.12))%1;
            const a=hash(seed+11)*TAU+t*(.25+hash(seed+22)*.42);
            if ((Math.sin(a)>0)!==front) continue;
            const x=Math.cos(a)*(23+hash(seed+33)*20)*(1-phase*.19);
            const y=-phase*78+Math.sin(a)*8;
            const fade=Math.sin(phase*Math.PI)*(.45+hash(seed+7)*.5);
            ctx.globalAlpha=fade*(front?.82:1);
            if (i%7===0) star(ctx,x,y,1.6+hash(seed)*1.3,p.c,p.light);
            else { ctx.fillStyle=i%3?p.c:p.light; ctx.fillRect(Math.round(x),Math.round(y),i%4===0?2:1,i%4===0?2:1); }
        }
        ctx.globalAlpha=1;
    }

    function crystal(ctx,x,y,h,w,a,p,ice=false) {
        ctx.save(); ctx.translate(x,y); ctx.rotate(a);
        const pts=[[0,-h],[w*.58,-h*.43],[w*.45,-h*.08],[0,2],[-w*.52,-h*.17],[-w*.62,-h*.47]];
        polygon(ctx,pts,p.dark,ice?p.light:p.metal,.8);
        polygon(ctx,[[0,-h],[w*.58,-h*.43],[0,-h*.24]],p.light);
        polygon(ctx,[[0,-h],[-w*.62,-h*.47],[0,-h*.24]],p.c);
        polygon(ctx,[[0,-h*.24],[w*.58,-h*.43],[w*.45,-h*.08],[0,2]],p.c);
        polygon(ctx,[[0,-h*.24],[-w*.62,-h*.47],[-w*.52,-h*.17],[0,2]],p.dark);
        line(ctx,0,-h,0,2,rgba(p.light,.75),.6);
        if (!ice) line(ctx,-w*.45,-h*.45,0,-h*.24,p.metal,.7);
        ctx.restore();
    }

    function arch(ctx,p,t,rx,ry) {
        ellipse(ctx,0,-37,rx,ry,rgba(p.dark,.9),4);
        ellipse(ctx,0,-37,rx,ry,p.metal,1.6);
        ellipse(ctx,0,-37,rx-4,ry-4,p.c,.8);
        for(let i=0;i<10;i++) {
            const a=i*TAU/10+t*.13;
            rune(ctx,Math.cos(a)*(rx-2),-37+Math.sin(a)*(ry-2),a,i,p.light,.8);
        }
    }

    function orbit(ctx,p,t,front,rx=36,ry=13) {
        const a=front?0:Math.PI,b=front?Math.PI:TAU;
        ctx.save(); ctx.translate(0,-32); ctx.rotate(-.27);
        ellipse(ctx,0,0,rx,ry,rgba(p.c,.22),5,a,b);
        ellipse(ctx,0,0,rx,ry,p.c,1.2,a,b);
        ellipse(ctx,0,0,rx-3,ry-2,rgba(p.light,.75),.8,a,b);
        for(let i=0;i<3;i++) {
            const v=t*.9+i*TAU/3;
            if ((Math.sin(v)>=0)!==front) continue;
            const x=Math.cos(v)*rx,y=Math.sin(v)*ry;
            glow(ctx,x,y,6,6,p.c,.4); star(ctx,x,y,3.8,p.metal,p.light);
        }
        ctx.restore();
    }

    function crown(ctx,p,t,y=-72) {
        ctx.save();ctx.translate(0,y+Math.sin(t*1.7)*1.6);
        glow(ctx,0,0,22,12,p.c,.35);
        polygon(ctx,[[-15,-4],[-11,7],[11,7],[15,-4],[7,1],[4,-9],[0,-3],[-4,-9],[-7,1]],p.metal,p.dark,1);
        polygon(ctx,[[-11,4],[11,4],[9,7],[-9,7]],p.dark,p.light,.7);
        for(let i=-1;i<=1;i++) {
            const x=i*7;
            polygon(ctx,[[x,0],[x+2,2],[x,4],[x-2,2]],i===0?p.c:p.light,p.dark,.5);
        }
        star(ctx,0,-10,4,p.metal,p.light);
        ctx.restore();
    }

    function abyss(ctx,p,t,front) {
        if (!front) {
            glow(ctx,0,-35,38,47,p.c,.3);
            arch(ctx,p,t,32,36);
            ellipse(ctx,0,-37,24,30,rgba(p.c,.46),1);
            crystal(ctx,0,-65,15,12,Math.PI,p);
            for(let i=0;i<6;i++) {
                const a=t*.3+i*TAU/6;
                if(Math.sin(a)>0)continue;
                crystal(ctx,Math.cos(a)*37,-32+Math.sin(a)*17,12+i%3*3,8,Math.cos(a)*.5,p);
            }
        } else {
            for(let i=0;i<6;i++){
                const a=t*.3+i*TAU/6;
                if(Math.sin(a)<0)continue;
                const x=Math.cos(a)*37;
                if(Math.abs(x)<20)continue;
                crystal(ctx,x,-21+Math.sin(a)*12,12+i%3*3,8,Math.cos(a)*.5,p);
            }
            star(ctx,0,8,5,p.c,p.light);
        }
    }

    function astral(ctx,p,t,front) {
        if(!front){
            glow(ctx,0,-37,36,45,p.dark,.48);
            ellipse(ctx,0,-39,33,34,rgba(p.metal,.72),.8);
            for(let i=0;i<11;i++){
                const a=i*TAU/11;
                const x=Math.cos(a)*32,y=-39+Math.sin(a)*32;
                const nx=Math.cos(a+TAU/11)*32,ny=-39+Math.sin(a+TAU/11)*32;
                line(ctx,x,y,nx,ny,rgba(p.metal,.35),.6);
                star(ctx,x,y,i%3===0?3.5:1.6,p.metal,p.light);
            }
            crown(ctx,p,t);
        }
        orbit(ctx,p,t,front,38,15);
        if(front)star(ctx,0,13,5.5,p.metal,p.light);
    }

    function moon(ctx,p,t) {
        const x=0,y=-61,r=19+Math.sin(t*.8)*.5;
        glow(ctx,x,y,31,31,p.c,.46);
        const g=ctx.createRadialGradient(x-7,y-8,1,x,y,r);
        g.addColorStop(0,'#ffb18b');g.addColorStop(.35,'#f34b43');g.addColorStop(.76,'#ad1526');g.addColorStop(1,'#570d1c');
        ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fillStyle=g;ctx.fill();
        ctx.save();ctx.beginPath();ctx.arc(x,y,r-1,0,TAU);ctx.clip();
        for(let i=0;i<28;i++){
            const a=hash(i+210)*TAU,d=hash(i+430)*r;
            const cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d,rr=1+hash(i+900)*4;
            ctx.fillStyle=i%3===0?'#f56c57':'#7b1023';ctx.globalAlpha=.27+hash(i+9)*.26;
            ctx.beginPath();ctx.arc(Math.round(cx),Math.round(cy),rr,0,TAU);ctx.fill();
        }
        ctx.restore();ctx.globalAlpha=1;
        ellipse(ctx,x,y,r,r,'#ff8264',1.1,Math.PI*.78,Math.PI*1.95);
    }

    function blood(ctx,p,t,front) {
        if(!front){
            moon(ctx,p,t);
            glow(ctx,0,-18,41,33,p.c,.25);
            for(let i=0;i<5;i++){
                const a=(i/4)*Math.PI;
                const x=Math.cos(a)*40,y=-38-Math.sin(a)*15;
                ctx.save();ctx.translate(x,y);ctx.rotate(a-.5+t*.12);
                ctx.beginPath();ctx.arc(0,0,6,-Math.PI/2,Math.PI/2);
                ctx.quadraticCurveTo(-3,0,0,-6);ctx.fillStyle=p.c;ctx.fill();ctx.restore();
            }
        }
        for(let i=0;i<7;i++){
            const a=i*TAU/7+t*.28;
            if((Math.sin(a)>=0)!==front)continue;
            const x=Math.cos(a)*34, y=Math.sin(a)*9;
            if(front&&Math.abs(x)<19)continue;
            const h=14+Math.sin(t*2+i)*6;
            polygon(ctx,[[x,y],[x+Math.sin(a)*6,y-h*.45],[x-3,y-h],[x+3,y-h*.25]],rgba(p.c,.8),rgba(p.light,.55),.6);
        }
    }

    function dragonHead(ctx,p,x,y,a) {
        ctx.save();ctx.translate(x,y);ctx.rotate(a);
        polygon(ctx,[[-10,1],[-7,-6],[0,-9],[9,-4],[15,-2],[13,3],[6,4],[3,8],[-5,7]],'#16886c',p.dark,1.1);
        polygon(ctx,[[-8,-5],[-10,-16],[-1,-9],[1,-15],[6,-8],[9,-4],[1,-5]],p.metal,p.dark,.7);
        polygon(ctx,[[-6,1],[0,-5],[9,-3],[15,-2],[6,1],[2,5]],'#6ee7a0');
        polygon(ctx,[[5,1],[14,2],[11,6],[4,5]],p.metal,p.dark,.7);
        polygon(ctx,[[6,0],[12,1],[9,3],[5,2]],'#241a22');
        polygon(ctx,[[8,1],[9,3],[10,1]],'#fff4bb');
        ctx.fillStyle='#ffdb67';ctx.fillRect(2,-4,3,2);ctx.fillStyle='#1b1721';ctx.fillRect(4,-4,1,2);
        line(ctx,-9,-5,-16,-11,p.metal,1);line(ctx,-9,5,-16,10,p.metal,1);
        ctx.restore();
    }

    function dragon(ctx,p,t,front) {
        if(!front)glow(ctx,0,-35,42,45,p.c,.25);
        const n=40, phase=t*.65;
        const point = q => {
            const a=q*TAU*1.45+phase*.28-1.6;
            const r=31+4*Math.sin(q*5+phase);
            return [Math.cos(a)*r,-6-q*61+Math.sin(a)*7,Math.sin(a)];
        };
        for(let i=0;i<n;i++){
            const q=i/n, a=point(q),b=point((i+1)/n);
            if((a[2]>0)!==front || (front && Math.abs(a[0])<17 && q>.12 && q<.88)) continue;
            const w=2+5*Math.sin(q*Math.PI*.85);
            line(ctx,a[0],a[1],b[0],b[1],p.dark,w+2.5);
            line(ctx,a[0],a[1],b[0],b[1],i%2?'#128d71':'#20b18b',w);
            line(ctx,a[0]-.5,a[1]+w*.34,b[0]-.5,b[1]+w*.34,p.metal,1);
            if(i%3===0){
                const ax=b[0]-a[0],ay=b[1]-a[1],len=Math.hypot(ax,ay)||1;
                polygon(ctx,[[a[0],a[1]],[a[0]+ay/len*(w+2),a[1]-ax/len*(w+2)],[b[0],b[1]]],p.metal,p.dark,.5);
                line(ctx,a[0]-ay/len*w*.32,a[1]+ax/len*w*.32,a[0]+ay/len*w*.32,a[1]-ax/len*w*.32,rgba(p.light,.65),.7);
            }
        }
        if(!front){
            const h=point(1), prev=point(.96);
            dragonHead(ctx,p,h[0],h[1],clamp(Math.atan2(h[1]-prev[1],h[0]-prev[0]),-.65,.65));
            star(ctx,h[0]+13,h[1]+1,3,p.metal,p.light);
        }
    }

    function ice(ctx,p,t,front) {
        if(!front){
            glow(ctx,0,-30,42,43,p.c,.3);
            arch(ctx,p,t,26,34);
            for(let i=0;i<6;i++){
                const side=i<3?-1:1, j=i%3;
                crystal(ctx,side*(15+j*6),-1-j*5,38+j*7,10+j*1.8,side*(.29+j*.18),p,true);
            }
            ctx.save();ctx.translate(0,-74+Math.sin(t*1.6)*1.5);
            for(let i=0;i<6;i++){
                ctx.rotate(TAU/6);line(ctx,0,0,0,-10,p.light,1.2);
                line(ctx,0,-6,-3,-9,p.c,.9);line(ctx,0,-6,3,-9,p.c,.9);
            }
            star(ctx,0,0,3,p.c,p.light);ctx.restore();
        }else{
            for(let i=0;i<4;i++){
                const side=i<2?-1:1,j=i%2;
                crystal(ctx,side*(23+j*9),2+j*2,12+j*4,7,side*(.7+j*.2),p,true);
            }
            star(ctx,0,10,5,p.c,p.light);
        }
    }

    function gear(ctx,x,y,r,t,p) {
        ctx.save();ctx.translate(x,y);ctx.rotate(t);
        const pts=[];
        for(let i=0;i<32;i++){
            const a=i*TAU/32,d=(i%4===0||i%4===3)?r*.82:r;
            pts.push([Math.cos(a)*d,Math.sin(a)*d]);
        }
        polygon(ctx,pts,p.metal,p.dark,.7);
        ctx.beginPath();ctx.arc(0,0,r*.57,0,TAU);ctx.fillStyle=p.dark;ctx.fill();
        ellipse(ctx,0,0,r*.56,r*.56,p.c,.7);
        for(let i=0;i<4;i++){const a=i*TAU/4;line(ctx,0,0,Math.cos(a)*r*.58,Math.sin(a)*r*.58,p.metal,1.2);}
        star(ctx,0,0,2,p.metal,p.light);ctx.restore();
    }

    function time(ctx,p,t,front) {
        if(!front){
            glow(ctx,0,-38,37,43,p.c,.25);
            const y=-38;
            ellipse(ctx,0,y,35,35,p.dark,5);
            ellipse(ctx,0,y,35,35,p.metal,2);
            ellipse(ctx,0,y,30,30,p.metal,.8);
            for(let i=0;i<48;i++){
                const a=i*TAU/48, r=i%4===0?29:32;
                line(ctx,Math.cos(a)*r,y+Math.sin(a)*r,Math.cos(a)*34,y+Math.sin(a)*34,i%4===0?p.light:p.metal,.8);
            }
            ctx.font='bold 6px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=p.light;
            for(const [x,yy,txt] of [[0,y-26,'XII'],[27,y,'III'],[0,y+26,'VI'],[-27,y,'IX']])ctx.fillText(txt,x,yy);
            const a=t*.5,b=t*.09;
            line(ctx,0,y,Math.sin(a)*25,y-Math.cos(a)*25,p.c,1.4);
            line(ctx,0,y,Math.sin(b)*18,y-Math.cos(b)*18,p.metal,2.1);
            gear(ctx,-35,-25,9,t*.5,p);gear(ctx,34,-53,7,-t*.7,p);
            ctx.save();ctx.translate(34,-23);
            polygon(ctx,[[-5,-8],[5,-8],[2,-3],[0,0],[2,3],[5,8],[-5,8],[-2,3],[0,0],[-2,-3]],rgba(p.c,.2),p.metal,.85);
            polygon(ctx,[[-3,-6],[3,-6],[0,-1]],p.c);
            polygon(ctx,[[-3,6],[3,6],[0,1]],p.light);
            line(ctx,-6,-9,6,-9,p.metal,2);line(ctx,-6,9,6,9,p.metal,2);ctx.restore();
        }
        orbit(ctx,{...p,metal:p.c},t,front,39,13);
    }

    const effects={abyss,astral,blood,dragon,ice,time};

    function paint(ctx,p,t,front) {
        ctx.save();
        try {
            ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.lineCap='round';ctx.lineJoin='round';
            ctx.imageSmoothingEnabled=false;
            seal(ctx,p,t,front,presets.indexOf(p));
            effects[p.id](ctx,p,t,front);
            particles(ctx,p,t,front,presets.indexOf(p));
        } finally {ctx.restore();}
    }

    let engine=null,api=null,event=null,timer=null,ui=null,status=null,select=null,scaleInput=null;
    let frame=null,fault=false,stopped=false;
    const layer = front => ({
        rx:0,ry:0,order:0,
        getOrder(){return this.order;},
        draw(ctx){
            if(!frame||fault||stopped)return;
            ctx.save();
            try{
                ctx.translate(frame.x,frame.y);
                ctx.scale(frame.scale,frame.scale);
                paint(ctx,frame.p,frame.t,front);
            }catch(error){fail(error);}
            finally{ctx.restore();}
        }
    });
    const back=layer(false),front=layer(true);

    function fail(error){
        if(fault)return;
        fault=true;frame=null;
        console.error('[Aura Lab]',error);
        if(status)status.textContent='Błąd renderowania. Zmień aurę lub odśwież grę.';
    }

    function prepare(e){
        const h=e.hero,p=catalog.get(state.id),renderer=e.renderer;
        if(!p||!h||!e.map?.getDrawable?.()||e.battle?.getShow?.()||!h.imgLoaded||h.isHide?.())return null;
        if(!renderer.getList().includes(h))return null;
        if(e.rajCharacterHide?.checkHideObject?.(h)||e.rajMassObjectHide?.checkMassObjectsHide?.(h)||e.rajCharacterImageChangerManager?.checkHideObject?.(h))return null;
        const x=h.getCharacterLeft()+h.fw/2,y=h.getCharacterTop()+h.fh-2;
        const order=h.getOrder(),rx=h.rx,ry=h.ry;
        if(![x,y,order,rx,ry,h.fh].every(Number.isFinite)||h.fh<=0)return null;
        return {x:Math.round(x),y:Math.round(y),order,rx,ry,p,t:win.performance.now()/1000,scale:clamp(h.fh/48,.8,1.5)*state.scale/100};
    }

    function onDraw(){
        frame=null;
        if(stopped||fault||doc.hidden||win.Engine!==engine)return;
        try{
            frame=prepare(engine);
            if(!frame)return;
            back.rx=front.rx=frame.rx;back.ry=front.ry=frame.ry;
            back.order=frame.order-.01;front.order=frame.order+.01;
            engine.renderer.add(back,front);
        }catch(error){fail(error);}
    }

    function setStatus(text){if(status)status.textContent=text;}

    function build(){
        if(ui?.isConnected)return;
        ui=doc.createElement('div');ui.id='doiua-aura-lab';
        ui.style.cssText='position:fixed;left:14px;bottom:94px;z-index:2147482000;pointer-events:none;';
        const shadow=ui.attachShadow({mode:'open'});
        const style=doc.createElement('style');
        style.textContent=[
            ':host{font:12px Arial,sans-serif;color:#f1e8d5}',
            '*{box-sizing:border-box}',
            'button,select,input{font:inherit}',
            '.toggle{pointer-events:auto;background:#20212a;color:#f5dc9c;border:1px solid #a68a56;border-radius:4px;padding:8px 13px;cursor:pointer;box-shadow:0 2px 6px #0009}',
            '.panel{pointer-events:auto;margin-bottom:7px;width:244px;max-width:calc(100vw - 28px);background:#161820f2;border:1px solid #887449;border-radius:5px;padding:10px;box-shadow:0 3px 14px #000a}',
            '[hidden]{display:none!important}',
            '.head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}',
            'strong{color:#f5dc9c;font-size:13px}',
            '.close{border:0;background:none;color:#eee;font-size:18px;cursor:pointer;padding:0 4px}',
            'label{display:block;color:#d4c8ae;margin:8px 0 4px}',
            'select{width:100%;padding:6px;color:#f0e9da;background:#292b34;border:1px solid #777;border-radius:3px}',
            'input{width:100%;accent-color:#caa66a;cursor:pointer}',
            '.status{min-height:28px;color:#c6c2b9;font-size:11px;line-height:1.35;margin-top:8px}',
            '.note{color:#a7a5a0;font-size:10px;line-height:1.35;margin-top:5px}'
        ].join('');
        const panel=doc.createElement('section');panel.className='panel';
        const head=doc.createElement('div');head.className='head';
        const title=doc.createElement('strong');title.textContent='Aura Lab · 0.1.0';
        const close=doc.createElement('button');close.type='button';close.className='close';close.textContent='×';close.title='Zwiń';
        head.append(title,close);
        const label=doc.createElement('label');label.textContent='Aura';label.htmlFor='aura-select';
        select=doc.createElement('select');select.id='aura-select';
        for(const [id,name] of [['none','Brak aury'],...presets.map(p=>[p.id,p.name])]){
            const option=doc.createElement('option');option.value=id;option.textContent=name;select.append(option);
        }
        select.value=state.id;
        const sizeLabel=doc.createElement('label');sizeLabel.htmlFor='aura-size';sizeLabel.textContent='Wielkość: '+state.scale+'%';
        scaleInput=doc.createElement('input');scaleInput.id='aura-size';scaleInput.type='range';scaleInput.min='65';scaleInput.max='145';scaleInput.step='5';scaleInput.value=String(state.scale);
        status=doc.createElement('div');status.className='status';status.setAttribute('role','status');
        const note=doc.createElement('div');note.className='note';note.textContent='Podgląd lokalny • wyłącznie Twoja postać';
        const toggle=doc.createElement('button');toggle.type='button';toggle.className='toggle';toggle.textContent='✦ Aury';
        const setOpen=v=>{state.open=v;panel.hidden=!v;toggle.setAttribute('aria-expanded',String(v));};
        close.addEventListener('click',()=>setOpen(false));toggle.addEventListener('click',()=>setOpen(!state.open));
        select.addEventListener('change',()=>{
            state.id=catalog.has(select.value)?select.value:'none';fault=false;frame=null;save();
            setStatus(engine?(state.id==='none'?'Aura wyłączona.':'Podgląd aktywny.'):'Oczekiwanie na klienta NI…');
        });
        scaleInput.addEventListener('input',()=>{state.scale=Number(scaleInput.value);sizeLabel.textContent='Wielkość: '+state.scale+'%';});
        scaleInput.addEventListener('change',save);
        for(const ev of ['click','pointerdown','pointerup','mousedown','mouseup','dblclick','contextmenu','wheel','keydown','keyup']){
            shadow.addEventListener(ev,e=>e.stopPropagation());
        }
        panel.append(head,label,select,sizeLabel,scaleInput,status,note);shadow.append(style,panel,toggle);doc.body.append(ui);
        setOpen(state.open);setStatus('Oczekiwanie na klienta NI…');
    }

    function detach(){
        if(api&&event){try{api.removeCallbackFromEvent(event,onDraw);}catch(error){console.warn('[Aura Lab] Odłączenie renderera:',error);}}
        api=null;event=null;engine=null;frame=null;
    }

    function connect(){
        const e=win.Engine,a=win.API;
        if(!e?.allInit||!e.hero?.d?.id||!e.renderer?.add||!e.renderer?.getList||!e.hero?.getCharacterLeft||
            !e.hero?.getCharacterTop||!e.apiData?.CALL_DRAW_ADD_TO_RENDERER||!a?.addCallbackToEvent||!a?.removeCallbackFromEvent)return;
        if(e===engine&&a===api)return;
        detach();engine=e;api=a;event=e.apiData.CALL_DRAW_ADD_TO_RENDERER;
        try{api.addCallbackToEvent(event,onDraw);fault=false;setStatus(state.id==='none'?'Aura wyłączona.':'Podgląd aktywny.');}
        catch(error){detach();fail(error);}
    }

    function boot(){
        if(win.__doiuaAuraLab)return;
        win.__doiuaAuraLab=true;
        const start=()=>{
            if(stopped)return;
            if(doc.querySelector('#GAME_CANVAS')&&doc.body){build();connect();}
        };
        start();timer=win.setInterval(start,1000);
        win.addEventListener('pagehide',()=>{
            stopped=true;win.clearInterval(timer);detach();ui?.remove();delete win.__doiuaAuraLab;
        },{once:true});
    }

    boot();
})();
