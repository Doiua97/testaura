(function (root) {
    'use strict';

    // Coordinates in a 512 px cell, measured from the centre of the summoning ring.
    const CELL = 512, WIDTH = 110, TAU = Math.PI * 2;
    const { sin, cos, PI } = Math;
    const presets = [
        ['whisper', 'Szept Otchłani',      258, 418, 198, '#b153ff', '#fdeaff', '#dfb1ff', '#943aff', voidFX],
        ['elements','Korona Żywiołów',     252, 418, 440, '#ffa62b', '#fffaca', '#ffe294', '#57ceff', crownFX],
        ['wraith',  'Widmowy Rycerz',      256, 416, 676, '#69baff', '#f4ffff', '#caebff', '#479aff', knightFX],
        ['guardian','Złoty Strażnik',      259, 394, 910, '#ffb326', '#fffce1', '#ffec9b', '#ff8b16', lionFX],
        ['dunes',   'Kryształowa Pustynia',252, 395,1147, '#ff98d5', '#fff2fc', '#ffdfab', '#c885ff', sandFX],
        ['nocturne','Nocny Władca',        256, 395,1381, '#ff384d', '#fff1de', '#ffab9b', '#de1b36', nightFX]
    ].map(([id,name,x,y,plate,c,light,metal,alt,animate],index) =>
        Object.freeze({id,name,x,y,plate,c,light,metal,alt,animate,index,hd:true}));

    let atlas, plates, pending, active;
    const ready = () => Boolean(atlas && plates);
    function bitmap(url) {
        return new Promise((resolve,reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error('Nie można odczytać tekstury.'));
            img.src = url;
        });
    }
    function load(resource) {
        if (ready()) return Promise.resolve();
        if (!pending) {
            const get = async name => bitmap(resource(name)).catch(() => bitmap(resource(name,false)));
            pending = Promise.all([get('auraAtlas'),get('auraPlates')]).then(([a,b]) => {
                if (a.width !== CELL*3 || a.height !== CELL*2 || b.width !== 512 || b.height !== 768)
                    throw new Error('Nieprawidłowy rozmiar tekstur.');
                atlas = a;
                plates = b;
            }).finally(() => { pending = null; });
        }
        return pending;
    }
    function surface(w,h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        return c;
    }

    // Isolate only free-floating ornaments. Their shadows and highlights travel with them.
    const pieces = {
        whisper: [
            [32,151,72,133, 7,.9,1, 'M30 159 L84 159 99 225 90 283 30 283Z'],
            [74,54,90,153, 9,1.3,0, 'M72 52H164L156 104 144 153 126 210 95 202 74 144Z'],
            [148,164,45,79, 10,1.65,2], [317,168,41,70, 8,1.3,4],
            [369,108,87,180, 8,1.2,3, 'M390 110L455 138 453 196 420 288 385 288 369 192Z'],
            [440,196,45,81, 10,1.52,5, 'M461 196L485 203V277H443L440 258Z']
        ],
        elements: [[147,2,210,134, 9,1.9,0, 'M148 2H357V86L321 132H185L151 92Z']],
        dunes: [
            [12,103,54,92, 8,1.7,1], [51,45,34,61, 8,1.4,0],
            [23,194,39,68, 10,1.5,2], [360,51,41,69, 9,1.45,3],
            [413,95,38,64, 7,1.2,1], [419,145,67,113, 9,1.6,4, 'M454 145L485 173V255H426L421 175Z']
        ]
    };
    // At small sizes, lift the upper motif away from the head, keeping the ring fixed at the feet.
    const skyline = {
        whisper: 'M0 238L90 236L175 228L258 261L325 304L380 295L430 287L482 274L512 295',
        wraith: 'M0 280L83 293L97 254L120 227L170 241L202 305L282 329L342 301L365 188L419 144L437 227L470 220L512 226',
        guardian: 'M0 137L68 177L88 208L135 175L171 196L205 210L228 308L317 268L332 184L411 184L434 125L512 118',
        dunes: 'M0 206L77 189L132 197L187 191L282 185L368 196L439 235L512 314',
        nocturne: 'M0 280L45 268L66 262L85 323L94 306L102 254L145 267L198 247L254 241L345 245L391 240L399 276L418 317L433 286L455 267L512 293'
    };
    function clearance(scale,height) {
        return Math.max(0, .84*height/48-scale)*80;
    }
    function makeArt(p,px,lift) {
        const source = surface(CELL,CELL), original = source.getContext('2d');
        original.drawImage(atlas, -(p.index%3)*CELL, -Math.floor(p.index/3)*CELL);
        const ratio = px/CELL;
        const parts = (pieces[p.id] || []).map(([x,y,w,h,amp,speed,phase,d]) => {
            const mask = new Path2D(d || ('M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z'));
            const tile = surface(Math.ceil(w*ratio)+2,Math.ceil(h*ratio)+2);
            const g = tile.getContext('2d');
            g.imageSmoothingQuality = 'high';
            g.setTransform(ratio,0,0,ratio,1-x*ratio,1-y*ratio);
            g.clip(mask);
            g.drawImage(source,0,0);
            original.globalCompositeOperation = 'destination-out';
            original.fill(mask);
            return {tile, x:x-p.x-1/ratio, y:y-p.y-1/ratio, amp,speed,phase};
        });
        let sky;
        if(lift && skyline[p.id]) {
            const mask=new Path2D(skyline[p.id]+'V-70H0Z');
            // Feather the joint in the smoke and mane, where the crown of the aura meets the base.
            const matte=surface(CELL,CELL), a=matte.getContext('2d');
            a.filter='blur(12px)';
            a.fill(mask);
            sky=surface(px,px);
            const top=sky.getContext('2d');
            top.scale(ratio,ratio);
            top.imageSmoothingQuality='high';
            top.drawImage(source,0,0);
            top.globalCompositeOperation='destination-in';
            top.drawImage(matte,0,0);
            original.globalCompositeOperation='destination-out';
            original.drawImage(matte,0,0);
        }
        const base = surface(px,px), b = base.getContext('2d');
        b.imageSmoothingQuality = 'high';
        b.drawImage(source,0,0,px,px);
        return {base,parts,sky};
    }
    function pigment(c) {
        const canvas = surface(96,96), a = canvas.getContext('2d');
        const fade = a.createRadialGradient(48,48,0,48,48,48);
        for (const [pos,alpha] of [[0,'ff'],[.11,'da'],[.34,'7b'],[.66,'23'],[1,'00']])
            fade.addColorStop(pos,c+alpha);
        a.fillStyle = fade;
        a.fillRect(0,0,96,96);
        return canvas;
    }
    const lights = new Map();
    function glow(g,x,y,w,h,c,alpha) {
        if (alpha <= 0) return;
        if (!lights.has(c)) lights.set(c,pigment(c));
        const old = g.globalAlpha;
        g.globalAlpha *= Math.min(1,alpha);
        g.drawImage(lights.get(c),x-w,y-h,w*2,h*2);
        g.globalAlpha = old;
    }
    function star(g,x,y,s,c,alpha=1) {
        if (alpha <= .015) return;
        glow(g,x,y,s*2.7,s*2.7,c,alpha*.9);
        g.save();
        g.globalAlpha *= alpha;
        g.translate(x,y);
        g.scale(s,s);
        g.beginPath();
        g.moveTo(0,-1.23);
        g.quadraticCurveTo(.12,-.14,1,0);
        g.quadraticCurveTo(.12,.14,0,1.23);
        g.quadraticCurveTo(-.12,.14,-1,0);
        g.quadraticCurveTo(-.12,-.14,0,-1.23);
        g.fillStyle = '#fffefa';
        g.fill();
        g.restore();
    }
    const fract = x => x-Math.floor(x);
    const rand = n => fract(sin(n*134.41+4.1)*47531.4);
    const pulse = a => .5+.5*cos(a);
    function line(g,points,color,width,alpha) {
        const old = g.globalAlpha;
        g.globalAlpha *= alpha;
        g.strokeStyle = color;
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(points[0],points[1]);
        for(let i=2;i<points.length;i+=2) g.lineTo(points[i],points[i+1]);
        g.stroke();
        g.globalAlpha = old;
    }
    function comet(g,path,phase,color,r=10,tail=.21,alpha=1) {
        const u = fract(phase), a = alpha*Math.min(1,7*u,7*(1-u));
        const [x,y] = path(u);
        let last = [x,y];
        for(let j=1;j<=9;j++) {
            const next = path(Math.max(0,u-j*tail/9));
            line(g,[...last,...next],color,1+r*(10-j)/24,a*(10-j)*.095);
            last = next;
        }
        star(g,x,y,r,color,a);
    }
    function ground(g,p,t,front) {
        if (!front) {
            glow(g,0,-147,301,309,'#090415',.88);
            glow(g,0,4,264,71,'#090515',.86);
            glow(g,0,-125,253,233,p.c,.26+.1*sin(t*2.1));
            glow(g,0,-2,225,47,p.c,.53+.11*sin(t*3));
            return;
        }
        // The rear half stays behind the boots. Only the leading edge and its glints pass in front.
        for (let j=0;j<2;j++) {
            const u=fract(t*.36+j*.5);
            const path = q => [161*cos(q*PI), 3+40*sin(q*PI)];
            comet(g,path,u,j?p.metal:p.c,12,.14,.95);
        }
        star(g,0,p.index<3?40:38,10+10*pulse(t*2.6),p.c,.55+.44*pulse(t*2.6));
    }
    function dust(g,p,t,front) {
        const count=front ? 9 : 26;
        for(let i=0;i<count;i++) {
            const seed=i*9+p.index*10+(front?1001:10);
            const u=fract(t*(.14+.26*rand(seed))+rand(seed+1));
            const a=sin(PI*u);
            const side=i%2 ? -1 : 1;
            const x=side*(78+rand(seed+3)*156+18*sin(6*u+seed));
            const y=20-rand(seed+4)*72-u*(front ? 114 : 353);
            const color=p.id==='elements' ? (side<0?(y<-155?'#46bdff':'#b8f622'):(y<-155?'#ff8b15':'#65ceff')) : i%3?p.c:p.metal;
            const s=2.3+rand(seed+5)*3.2;
            if (i%5===1) star(g,x,y,s*2.1,color,a*pulse(seed+u*10));
            else {
                glow(g,x,y,s*3,s*3,color,a*.86);
                g.globalAlpha=a*.98;
                g.fillStyle=i%3===0 ? '#fffde2' : p.light;
                g.fillRect(x-s/2,y-s/2,s,s*(p.id==='guardian'?2.1:1));
                g.globalAlpha=1;
            }
        }
    }

    function voidFX(g,p,t,front) {
        if (front) return;
        const cx=5, cy=-322;
        glow(g,cx,cy,134,134,p.c,.38+.16*sin(t*2.2));
        for(let j=0;j<3;j++) {
            const pts=[];
            for(let k=0;k<=18;k++) {
                const a=t*1.25+j*TAU/3+.087*k;
                const r=46+6*sin(3*a-t*4)+3*sin(7*a+j+t*3.1)+k*.82;
                pts.push(cx+cos(a)*r,cy+sin(a)*r);
            }
            line(g,pts,'#aa26ff',9,.46);
            line(g,pts,'#ffbaff',2.6,.89);
            star(g,pts[0],pts[1],11,'#e16eff');
        }
        for(const s of [-1,1]) {
            const path=u=>[s*(103+68*sin(u*PI*1.37)), -36-u*285+21*sin(u*PI*2)];
            comet(g,path,.45*t+(s>0?.5:0),p.c,11,.17);
        }
    }
    function crownFX(g,p,t,front) {
        if (front) return;
        const dy=9*sin(1.9*t);
        glow(g,0,-355+dy,93,74,'#ffb428',.32);
        star(g,0,-375+dy,11+6*sin(3*t),'#42c9ff');
        g.translate(0,active.lift/active.k);
        for (const [sx,sy,col,phase] of [[-1,-1,'#36caff',0],[1,-1,'#ff6a0a',.25],[-1,1,'#a4e530',.5],[1,1,'#56ccff',.75]]) {
            const path=u=>[sx*(48+129*sin(PI*u)+31*u),-185+sy*(165*u-7)];
            comet(g,path,t*.61+phase,col,14,.32);
            const a=PI*fract(t*.61+phase);
            glow(g,sx*(48+129*sin(a)+31*a/PI),-185+sy*(165*a/PI-7),57,53,col,.4*sin(a));
        }
    }
    function knightFX(g,p,t,front) {
        if(front) return;
        const flare=pulse(t*2.3);
        glow(g,3,-341,53,22,'#43acff',.42+.5*flare);
        line(g,[-20,-348,2,-339,25,-344],p.light,3,.4+.5*flare);
        g.translate(0,active.lift/active.k);
        for(const [x,y,dy,drift,offset] of [[-131,-119,113,7,.1],[133,-213,139,-2,.53],[193,-118,73,-3,.82]]) {
            const u=fract(t*.53+offset);
            star(g,x+u*drift,y+dy*u,15,p.c,sin(PI*u));
            glow(g,x,y,28,66,p.c,.52*pulse(u*TAU));
        }
        for(let i=0;i<3;i++) {
            const s=i===0?-1:1, u=fract(.34*t+i/3), pts=[];
            for(let k=0;k<23;k++){
                const v=k/22;
                pts.push(s*(165+33*sin(8*v+u*6+i)-43*v),-10-u*96-(154+34*i)*v);
            }
            line(g,pts,p.c,9,.21*sin(PI*u));
            line(g,pts,'#c9eeff',2.8,.78*sin(PI*u));
        }
    }
    function lionFX(g,p,t,front) {
        if(front) return;
        const strength=pulse(t*2.7)**3;
        glow(g,112,-310,74,45,'#ff9b0c',.48);
        star(g,112,-310,11+12*strength,'#ffba18');
        line(g,[80,-310,154,-310],p.light,2.4,.74*strength);
        g.translate(0,active.lift/active.k);
        for(const s of [-1,1]){
            glow(g,s*130,-104,46,68,'#ff9f0e',.52*pulse(t*3));
            star(g,s*133,-51,12,'#ffc549',pulse(3*t+s));
        }
        g.translate(0,-active.lift/active.k);
        for(let i=0;i<4;i++){
            const path=u=>[91-305*u,-340+38*i-36*sin(PI*u)+79*u*u];
            comet(g,path,t*(.51+i*.063)+i*.25,i%2?p.c:p.metal,9,.19,.92);
        }
    }
    function sandFX(g,p,t,front) {
        if(!front) {
            glow(g,0,-287,76,45,p.c,.54*pulse(t*2.6));
            comet(g,u=>[153*(u*2-1),-212-59*sin(PI*u)],t*.43,'#ffb55e',11,.26);
            g.translate(0,active.lift/active.k);
        }
        // An inclined spiral. Split at the sides so the central strand crosses below the face.
        for(let i=0;i<44;i++) {
            const u=fract(t*.29+i/44), angle=TAU*(u*1.34+.08);
            if((sin(angle)>0)!==front) continue;
            const x=185*cos(angle), y=-12-150*u+39*sin(angle)-.26*x;
            const size=2+5*rand(i);
            glow(g,x,y,size*2,size*2,'#ffae46',.78*sin(PI*u));
            g.globalAlpha=sin(PI*u);
            g.fillStyle=i%3?'#fff2bb':'#ffb341';
            g.fillRect(x,y,size,size*.8);
            g.globalAlpha=1;
        }
        if(front) for(const s of [-1,1]) star(g,s*147,-35,15,p.c,pulse(t*2+s));
    }
    function bat(g,x,y,d,size,phase) {
        const lift=sin(phase)*.7;
        g.save();
        g.translate(x,y);
        g.rotate(.22*d);
        g.scale(size,size);
        g.beginPath();
        for(const s of [-1,1]){
            g.moveTo(0,1);
            g.quadraticCurveTo(s*5,-7+lift*6,s*14,-6+lift*13);
            g.quadraticCurveTo(s*10,-3+lift*9,s*10,1+lift*9);
            g.quadraticCurveTo(s*6,-1+lift*6,s*5,4+lift*5);
            g.lineTo(0,5);
        }
        g.fillStyle='#28071c';g.strokeStyle='#ff4152';g.lineWidth=1.1;
        g.fill();g.stroke();
        g.restore();
    }
    function nightFX(g,p,t,front) {
        if(front) return;
        glow(g,-15,-278,116,105,'#ff283c',.21+.18*sin(2*t));
        for(const [x,y,j] of [[-29,-218,0],[32,-265,1],[-51,-242,2],[9,-230,3]]) {
            const a=pulse(3*t+j*4);
            glow(g,x,y,19,25,'#ff2812',a);
            line(g,[x,y-4,x,y+4],'#ffcc7e',3.3,a);
        }
        for(let i=0;i<3;i++){
            const d=i%2?-1:1, u=fract(t*(.18+i*.033)+i*.34);
            bat(g,d*(u*426-213),-285-39*sin(PI*u)-Math.cos(u*8+i*2)*28,d,(.83+.18*i)*Math.min(1,9*u,9-9*u),t*16+i*4);
        }
        for(const s of [-1,1]){
            const path=u=>[s*(35+193*u),-155-138*sin(PI*.82*u)+50*u*u];
            comet(g,path,.54*t+.2,'#ff1636',9,.23);
        }
    }

    function setup(p,px,lift) {
        const k=px/CELL;
        const x=Math.ceil(315*k), y=Math.ceil(453*k)+lift;
        const layers=[0,1].map(() => {
            const canvas=surface(2*x,y+Math.ceil(122*k));
            return {canvas, g:canvas.getContext('2d'), tick:-1};
        });
        return {p,px,k,x,y,layers,lift,...makeArt(p,px,lift)};
    }
    function renderFrame(layer,t,front) {
        const {k,x,y,p,base,parts,lift,sky}=active, {canvas,g}=layer;
        g.setTransform(1,0,0,1,0,0);
        g.clearRect(0,0,canvas.width,canvas.height);
        g.setTransform(k,0,0,k,x,y);
        g.lineCap='round';
        g.lineJoin='round';
        ground(g,p,t,front);
        if(!front) {
            g.setTransform(1,0,0,1,x,y);
            g.drawImage(base,-Math.round(p.x*k),-Math.round(p.y*k));
            if(sky) g.drawImage(sky,-Math.round(p.x*k),-Math.round(p.y*k)-lift);
            for (const piece of parts) {
                const {tile,x,y,amp,speed,phase}=piece;
                g.drawImage(tile,x*k,(y+amp*sin(t*speed+phase))*k-lift);
            }
            g.setTransform(k,0,0,k,x,y-lift);
            if(lift) {
                for(const s of [-1,1]) {
                    const u=lift/k;
                    glow(g,s*144,-157+u/2,104,140,p.c,.58);
                    comet(g,v=>[s*(157-31*sin(PI*v)),-65+u-(167+u)*v],t*.54+s*.2,p.c,9,.24);
                }
            }
        }
        p.animate(g,p,t,front);
        g.setTransform(k,0,0,k,x,y);
        dust(g,p,t,front);
    }
    function paint(ctx,p,t,front,frame) {
        if(!ready()) return;
        // Rasterize once at the client's effective zoom. Snap the ring centre after the map transform.
        const m=ctx.getTransform(), zoom=Math.hypot(m.a,m.b);
        if(!zoom) return;
        const px=Math.max(40,Math.min(CELL,Math.round(WIDTH*zoom)));
        const lift=frame?Math.round(clearance(frame.scale,frame.height)*px/(WIDTH*frame.scale)):0;
        if(active?.p!==p || active.px!==px || active.lift!==lift) active=setup(p,px,lift);
        const layer=active.layers[Number(front)], tick=Math.floor(t*30);
        if(layer.tick!==tick) {
            renderFrame(layer,tick/30,front);
            layer.tick=tick;
        }
        ctx.save();
        ctx.scale(1/zoom,1/zoom);
        ctx.translate(Math.round(m.e)-m.e,Math.round(m.f)-m.f);
        ctx.imageSmoothingEnabled=false;
        ctx.drawImage(layer.canvas,-active.x,-active.y);
        ctx.restore();
    }

    // Three slices keep the wing, crystal, laurel, lion and rose finials the same size for long names.
    function drawName(ctx,frame,below) {
        const {p,nick,x,y,t,height,scale}=frame;
        const m=ctx.getTransform();
        const top=y-Math.max(p.y*WIDTH/CELL*scale+clearance(scale,height),height)-15;
        const bottom=y+(CELL-p.y)*WIDTH/CELL*scale+11;
        const fitsBottom=m.d*(bottom+14)+m.f<=ctx.canvas.height;
        const fitsTop=m.d*(top-14)+m.f>=0;
        const cy=Math.round((below && fitsBottom) || !fitsTop ? bottom : top);
        ctx.globalAlpha=1;
        ctx.globalCompositeOperation='source-over';
        ctx.font='bold 12px Arimo, Arial, sans-serif';
        ctx.textBaseline='middle';
        ctx.textAlign='center';
        ctx.lineJoin='round';
        const w=Math.min(180,Math.ceil(ctx.measureText(nick).width));
        const half=Math.max(39,Math.ceil(w/2)+24);
        const left=x-half, sy=Math.round(p.plate/2)-55;
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(plates,16,sy,128,110,left,cy-13,24,26);
        ctx.drawImage(plates,144,sy,224,110,left+24,cy-13,2*half-48,26);
        ctx.drawImage(plates,368,sy,128,110,x+half-24,cy-13,24,26);
        const g=ctx.createLinearGradient(x-half+22,0,x+half-22,0);
        const u=.18+.64*pulse(2*t);
        g.addColorStop(0,p.metal);
        g.addColorStop(u-.17,p.light);
        g.addColorStop(u,'#ffffff');
        g.addColorStop(u+.17,p.light);
        g.addColorStop(1,p.metal);
        ctx.strokeStyle='#130616';
        ctx.lineWidth=2;
        ctx.strokeText(nick,x,cy,180);
        ctx.fillStyle=g;
        ctx.fillText(nick,x,cy,180);
        for(const s of [-1,1]) star(ctx,x+s*(half-12),cy-4,2.7,p.c,pulse(t*2.35+s*1.52)**3);
    }
    root.DoiuaAuraHD=Object.freeze({presets:Object.freeze(presets),load,ready,paint,drawName});
})(globalThis);
