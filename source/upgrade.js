(function(root){
'use strict';
const C=512,W=118,TAU=Math.PI*2,{sin,cos,PI}=Math;
const data=/*__TEXTURES__*/null;
const defs=[
 ['abyss','Relikwiarz Otchłani','#b25bff','#f4e3ff','#c6b6ed','#9554d8',7,235],
 ['astral','Astralna Korona','#eebc42','#fff9ca','#e9c879','#549bff',12,208],
 ['blood','Krwawy Księżyc','#ff3548','#ffded2','#ffa1a0','#d71638',11,226],
 ['dragon','Smocza Pieczęć','#30d990','#fff3ba','#ddba65','#4adfbb',8,217],
 ['ice','Lodowy Władca','#65bcff','#f2fdff','#c5e9ff','#438bff',7,213],
 ['time','Zegar Wieczności','#f2bf57','#fff4c8','#eac06b','#51e8d9',5,245],
 ['phoenix','Feniks Odrodzenia','#ff6b22','#fff1b3','#ffc54f','#f54420',35,240],
 ['storm','Serce Burzy','#628cff','#e5f6ff','#b3c9ff','#9f85ff',30,235],
 ['reaper','Żniwiarz Cieni','#b975ff','#f4e0ff','#bfa9eb','#8356d8',60,250],
 ['grove','Pradawny Gaj','#9cde37','#f5ffd2','#d2d775','#4cc874',100,235],
 ['rider','Widmowy Jeździec','#37e1d9','#dcffff','#8ce9e4','#119eae',30,250]
];
const presets=Object.freeze(defs.map(([id,name,c,light,metal,alt,top,cut],index)=>Object.freeze({id,name,c,light,metal,alt,top,cut,index,hd:true,upgrade:true})));
const images=new Map(),pending=new Map();let active;
function surface(w,h){const c=document.createElement('canvas');c.width=Math.max(1,w);c.height=Math.max(1,h);return c;}
function bitmap(url){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=()=>no(Error('Nie można odczytać tekstury HD.'));img.src=url;});}
function ready(p){return images.has(p.id);}
function load(p){if(ready(p))return Promise.resolve();if(!pending.has(p.id))pending.set(p.id,Promise.all(data[p.id].map(bitmap)).then(([art,name])=>{if(art.width!==C||art.height!==C||name.width!==C||name.height!==128)throw Error('Nieprawidłowy rozmiar tekstury.');images.set(p.id,{art,name});}).finally(()=>pending.delete(p.id)));return pending.get(p.id);}
const fract=x=>x-Math.floor(x),rnd=n=>fract(sin(n*134.41+4.1)*47531.4),pulse=x=>.5+.5*cos(x);
const glows=new Map();
function glow(g,x,y,w,h,c,a){if(a<=0||w<=0||h<=0)return;let img=glows.get(c);if(!img){img=surface(64,64);const h=img.getContext('2d'),v=h.createRadialGradient(32,32,0,32,32,32);v.addColorStop(0,c+'df');v.addColorStop(.24,c+'7a');v.addColorStop(.65,c+'24');v.addColorStop(1,c+'00');h.fillStyle=v;h.fillRect(0,0,64,64);glows.set(c,img);}const old=g.globalAlpha;g.globalAlpha*=Math.min(1,a);g.drawImage(img,x-w,y-h,w*2,h*2);g.globalAlpha=old;}
function star(g,x,y,r,c,a=1){if(r<=0||a<=.01)return;glow(g,x,y,r*3,r*3,c,a);g.save();g.globalAlpha*=a;g.fillStyle='#fffef5';g.beginPath();g.moveTo(x,y-r*1.35);g.quadraticCurveTo(x+r*.16,y-r*.16,x+r,y);g.quadraticCurveTo(x+r*.16,y+r*.16,x,y+r*1.35);g.quadraticCurveTo(x-r*.16,y+r*.16,x-r,y);g.quadraticCurveTo(x-r*.16,y-r*.16,x,y-r*1.35);g.fill();g.restore();}
function line(g,points,c,w,a){if(a<=0)return;g.save();g.globalAlpha*=Math.min(1,a);g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);g.stroke();g.restore();}
function comet(g,path,phase,c,r=9,len=.2){const u=fract(phase),a=Math.min(1,u*7,(1-u)*7);let last=path(u);const head=last;for(let i=1;i<=9;i++){const next=path(Math.max(0,u-len*i/9));line(g,[...last,...next],c,1.8+r*(10-i)/15,a*(10-i)/12);last=next;}star(g,...head,r,c,a);}
function dust(g,p,t,front){for(let i=0;i<(front?7:22);i++){const seed=p.index*53+i*9+(front?923:1),u=fract(t*(.14+.24*rnd(seed))+rnd(seed+1)),a=sin(PI*u),s=i%2?-1:1,x=s*(76+rnd(seed+2)*150+17*sin(u*8+seed)),y=28-rnd(seed+3)*47-u*(front?94:315),r=2+rnd(seed+4)*3,c=i%3?p.c:p.metal;if(i%5===0)star(g,x,y,r*1.9,c,a*pulse(seed+u*7));else{glow(g,x,y,r*3,r*3,c,a*.8);g.save();g.globalAlpha=a*.85;g.fillStyle=p.light;g.fillRect(x-r/2,y-r/2,r,r);g.restore();}}}
function arcs(g,p,t,front){for(let i=0;i<2;i++)comet(g,u=>[165*cos(PI*u),4+(front?1:-1)*36*sin(PI*u)],t*.35+i*.5,i?p.metal:p.c,8,.18);if(front)star(g,0,44,7+7*pulse(t*2.9),p.c,.55+.44*pulse(t*2.9));}
function bolt(g,x,y,dx,dy,p,phase){const a=Math.max(0,1-phase/.18);if(!a)return;const pts=[x,y];for(let j=1;j<=7;j++){const u=j/7;pts.push(x+dx*u+(j===7?0:(rnd(j+Math.floor(phase*10))*2-1)*23),y+dy*u);}line(g,pts,p.c,17,a*.35);line(g,pts,p.light,4,a*.92);}
function animate(g,p,t,front,lift){if(front){arcs(g,p,t,true);dust(g,p,t,true);return;}arcs(g,p,t,false);g.save();g.translate(0,-lift);const side=[-1,1];switch(p.id){
case 'abyss':for(const s of side){comet(g,u=>[s*(106+83*sin(PI*u)),-50-u*299],t*.45+s*.29,p.c,11);star(g,s*154,-250,10,p.c,pulse(t*2+s)**3);}glow(g,0,-346,62,70,p.c,.45*pulse(t*2.2));break;
case 'astral':for(let i=0;i<3;i++){comet(g,u=>[209*cos(TAU*u),-184+77*sin(TAU*u)-.42*209*cos(TAU*u)],t*.32+i/3,i%2?p.c:p.alt,10,.23);}star(g,0,-356,12,p.alt,pulse(2*t));break;
case 'blood':glow(g,0,-310,97,96,p.c,.39+.20*pulse(t*2));for(const s of side){comet(g,u=>[s*(131+40*sin(PI*u)),-245+202*u],t*.45+s*.3,p.c,9,.16);star(g,s*155,-163,8,p.c,pulse(t*3+s));}break;
case 'dragon':star(g,116,-300,12,p.metal,pulse(3*t)**2);for(let i=0;i<4;i++)comet(g,u=>[196*sin(PI*2*u+i*.2),-315+u*279],t*.38+i*.25,i%2?p.c:p.metal,9,.16);break;
case 'ice':for(let i=0;i<10;i++){const u=fract(t*.16+rnd(i)),x=(i%2?1:-1)*(65+150*rnd(i+12))+sin(u*9+i)*16,y=-350+300*u,r=4+3*rnd(i+3);g.save();g.globalAlpha=sin(PI*u)*.8;for(let j=0;j<3;j++){const a=j*PI/3;line(g,[x-r*cos(a),y-r*sin(a),x+r*cos(a),y+r*sin(a)],p.light,2.4,1);}g.restore();}star(g,0,-300,13,p.c,pulse(t*2));break;
case 'time':{const cy=-273,a=t*.9;line(g,[0,cy,81*sin(a),cy-81*cos(a)],p.metal,5,.9);star(g,81*sin(a),cy-81*cos(a),8,p.alt,.9);for(let i=0;i<3;i++)comet(g,u=>[185*cos(TAU*u),-132+55*sin(TAU*u)],t*.42+i/3,i%2?p.alt:p.c,10,.2);break;}
case 'phoenix':glow(g,40,-268,100,66,p.c,.30+.2*pulse(t*3));for(const s of side)for(let i=0;i<3;i++)comet(g,u=>[s*(40+u*167),-42-u*259+33*sin(PI*u)],t*.55+s*.2+i/3,i%2?p.metal:p.c,11,.17);break;
case 'storm':{const ph=fract(t*.67);glow(g,0,-245,141,54,p.c,.28+.3*pulse(t*4));bolt(g,-76,-253,-78,212,p,ph);bolt(g,79,-249,74,193,p,fract(ph+.48));bolt(g,0,-273,26,183,p,fract(ph+.79));break;}
case 'reaper':for(const s of side){glow(g,s*145,-188,32,50,p.c,.5*pulse(t*2.4+s));comet(g,u=>[s*(120+63*sin(PI*u)),-8-u*245],t*.42+s*.2,p.c,10,.26);}star(g,125,-269,11,p.light,pulse(t*2.2)**4);break;
case 'grove':for(let i=0;i<13;i++){const u=fract(t*.16+rnd(i)),x=(i%2?-1:1)*(88+113*rnd(i+1))+24*sin(u*10+i),y=-290+270*u;g.save();g.translate(x,y);g.rotate(u*TAU+i);g.globalAlpha=sin(PI*u)*.85;g.fillStyle=i%2?p.c:p.metal;g.beginPath();g.ellipse(0,0,6,2.8,0,0,TAU);g.fill();g.restore();if(i%3===0)star(g,x,y,6,p.c,sin(PI*u));}glow(g,0,-260,143,50,p.c,.28*pulse(t*2));break;
case 'rider':glow(g,-65,-242,76,45,p.c,.31+.22*pulse(t*2.7));for(const s of side){comet(g,u=>[s*(91+100*sin(PI*u)),-28-u*240+30*sin(u*TAU)],t*.39+s*.2,p.c,12,.29);glow(g,s*166,-96,37,48,p.c,.36+.26*pulse(t*2+s));}star(g,-74,-237,10,p.light,pulse(t*2.8)**2);break;
}g.restore();dust(g,p,t,false);}
function liftFor(p,frame){if(!frame)return 0;const top=(418-p.top)*W/C*frame.scale;return Math.max(0,frame.height+12-top);}
function setup(p,px,lift){const k=px/C,x=Math.ceil(315*k)+2,y=Math.ceil(454*k)+lift+5;const source=images.get(p.id).art,base=surface(px,px),upper=surface(px,px),mask=surface(px,px),a=mask.getContext('2d'),v=a.createLinearGradient(0,(p.cut-23)*k,0,(p.cut+34)*k);v.addColorStop(0,'#000');v.addColorStop(1,'#0000');a.fillStyle=v;a.fillRect(0,0,px,px);for(const [img,op] of [[base,'destination-out'],[upper,'destination-in']]){const g=img.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(source,0,0,px,px);g.globalCompositeOperation=op;g.drawImage(mask,0,0);g.globalCompositeOperation='source-over';}const layers=[false,true].map(()=>{const canvas=surface(2*x,y+Math.ceil(126*k));return {canvas,g:canvas.getContext('2d'),tick:-1};});return {p,px,k,x,y,lift,base,upper,layers};}
function drawLayer(a,l,t,front){const {p,k,x,y,lift,base,upper}=a,g=l.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,l.canvas.width,l.canvas.height);g.setTransform(k,0,0,k,x,y);g.lineCap='round';g.lineJoin='round';if(!front){glow(g,0,-113,265,231,'#090719',.43);glow(g,0,3,226,57,p.c,.42+.14*pulse(t*2.7));glow(g,0,-120,186,164,p.c,.21+.06*pulse(t*2));g.setTransform(1,0,0,1,x,y);g.drawImage(base,-Math.round(256*k),-Math.round(418*k));const bob=(p.id==='astral'?10:4)*sin(t*1.75+p.index)*k;g.drawImage(upper,-Math.round(256*k),-Math.round(418*k)-lift+bob);g.setTransform(k,0,0,k,x,y);if(lift>0){for(const s of [-1,1])glow(g,s*128,-176-lift/(2*k),60,100,p.c,.27);}}
 animate(g,p,t,front,lift/k);}
function paint(ctx,p,t,front,frame){if(!ready(p))return;const m=ctx.getTransform(),zoom=Math.hypot(m.a,m.b);if(!(zoom>0))return;const px=Math.max(40,Math.min(C,Math.round(W*zoom))),lift=Math.min(128,Math.round(liftFor(p,frame)*px/(W*(frame?.scale||1))));if(active?.p!==p||active.px!==px||active.lift!==lift)active=setup(p,px,lift);const l=active.layers[Number(front)],tick=Math.floor(t*30);if(l.tick!==tick){drawLayer(active,l,tick/30,front);l.tick=tick;}ctx.save();ctx.scale(1/zoom,1/zoom);ctx.translate(Math.round(m.e)-m.e,Math.round(m.f)-m.f);ctx.imageSmoothingEnabled=false;ctx.drawImage(l.canvas,-active.x,-active.y);ctx.restore();}
function drawName(ctx,frame,below){const {p,x,y,nick,t,height,scale}=frame;if(!ready(p)||!nick)return;const img=images.get(p.id).name,m=ctx.getTransform(),top=y-Math.max((418-p.top)*W/C*scale+liftFor(p,frame),height)-17,bottom=y+94*W/C*scale+12;const fitsBottom=m.d*(bottom+14)+m.f<=ctx.canvas.height,fitsTop=m.d*(top-14)+m.f>=0,cy=Math.round((below&&fitsBottom)||!fitsTop?bottom:top);ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';ctx.font='bold 12px Arimo, Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';const half=Math.max(39,Math.ceil(Math.min(180,ctx.measureText(nick).width)/2)+24),left=x-half;ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,144,128,left,cy-15,28,30);ctx.drawImage(img,144,0,224,128,left+28,cy-15,half*2-56,30);ctx.drawImage(img,368,0,144,128,x+half-28,cy-15,28,30);const g=ctx.createLinearGradient(x-half+22,0,x+half-22,0),u=.18+.64*pulse(t*2);g.addColorStop(0,p.metal);g.addColorStop(u-.17,p.light);g.addColorStop(u,'#ffffff');g.addColorStop(u+.17,p.light);g.addColorStop(1,p.metal);ctx.strokeStyle='#130616';ctx.lineWidth=2;ctx.strokeText(nick,x,cy,180);ctx.fillStyle=g;ctx.fillText(nick,x,cy,180);ctx.restore();}
root.DoiuaAuraUpgrade=Object.freeze({presets,ready,load,paint,drawName});
})(globalThis);
