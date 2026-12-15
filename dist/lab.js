function Ve(e){return e?e.width*e.height*4:0}function Te(e){let t=new Map,i=0;return{get(a){let h=t.get(a);if(!h){let c=e(a);i+=Ve(c),t.set(a,h={canvas:c,used:null})}return h.used=null,h.canvas},prune(a){for(let[h,c]of t)c.used??=a,a-c.used>3200&&(i-=Ve(c.canvas),t.delete(h))},bytes:()=>i,clear(){t.clear(),i=0}}}function Ee(e,t=100){return e.kind==="hd"?70:t}function Ye(e,t,i){return{width:e,art:Math.round(e*70/100),cap:t,centre:112,name:t*2+112,height:i}}var ve={pieces:Ye(110,24,26),layers:Ye(118,28,30)};var jn=ve.pieces.width,Fe=Math.PI*2,{sin:ze,cos:Xe,PI:Me}=Math;function nn(e,t){let i=document.createElement("canvas");return i.width=e,i.height=t,i}function rn(e){let t=nn(96,96),i=t.getContext("2d"),a=i.createRadialGradient(48,48,0,48,48,48);for(let[h,c]of[[0,"ff"],[.11,"da"],[.34,"7b"],[.66,"23"],[1,"00"]])a.addColorStop(h,e+c);return i.fillStyle=a,i.fillRect(0,0,96,96),t}var Sn=Te(rn);var $e={id:"whisper",name:"Szept Otchłani",c:"#b153ff",light:"#fdeaff",metal:"#dfb1ff",alt:"#943aff",kind:"hd",order:0,style:"pieces",x:258,y:418,index:0,pieces:[[32,151,72,133,7,.9,1,"M30 159 L84 159 99 225 90 283 30 283Z"],[74,54,90,153,9,1.3,0,"M72 52H164L156 104 144 153 126 210 95 202 74 144Z"],[148,164,45,79,10,1.65,2],[317,168,41,70,8,1.3,4],[369,108,87,180,8,1.2,3,"M390 110L455 138 453 196 420 288 385 288 369 192Z"],[440,196,45,81,10,1.52,5,"M461 196L485 203V277H443L440 258Z"]],skyline:"M0 238L90 236L175 228L258 261L325 304L380 295L430 287L482 274L512 295"};var Qe={id:"elements",name:"Korona Żywiołów",c:"#ffa62b",light:"#fffaca",metal:"#ffe294",alt:"#57ceff",kind:"hd",order:1,style:"pieces",x:252,y:418,index:1,pieces:[[147,2,210,134,9,1.9,0,"M148 2H357V86L321 132H185L151 92Z"]],dustPalette:[["#46bdff","#b8f622"],["#ff8b15","#65ceff"]]};var He={id:"wraith",name:"Widmowy Rycerz",c:"#69baff",light:"#f4ffff",metal:"#caebff",alt:"#479aff",kind:"hd",order:2,style:"pieces",x:256,y:416,index:2,skyline:"M0 280L83 293L97 254L120 227L170 241L202 305L282 329L342 301L365 188L419 144L437 227L470 220L512 226"};var et={id:"guardian",name:"Złoty Strażnik",c:"#ffb326",light:"#fffce1",metal:"#ffec9b",alt:"#ff8b16",kind:"hd",order:3,style:"pieces",x:259,y:394,index:3,skyline:"M0 137L68 177L88 208L135 175L171 196L205 210L228 308L317 268L332 184L411 184L434 125L512 118",dustStretch:2.1};var tt={id:"dunes",name:"Kryształowa Pustynia",c:"#ff98d5",light:"#fff2fc",metal:"#ffdfab",alt:"#c885ff",kind:"hd",order:4,style:"pieces",x:252,y:395,index:4,pieces:[[12,103,54,92,8,1.7,1],[51,45,34,61,8,1.4,0],[23,194,39,68,10,1.5,2],[360,51,41,69,9,1.45,3],[413,95,38,64,7,1.2,1],[419,145,67,113,9,1.6,4,"M454 145L485 173V255H426L421 175Z"]],skyline:"M0 206L77 189L132 197L187 191L282 185L368 196L439 235L512 314"};var nt={id:"nocturne",name:"Nocny Władca",c:"#ff384d",light:"#fff1de",metal:"#ffab9b",alt:"#de1b36",kind:"hd",order:5,style:"pieces",x:256,y:395,index:5,skyline:"M0 280L45 268L66 262L85 323L94 306L102 254L145 267L198 247L254 241L345 245L391 240L399 276L418 317L433 286L455 267L512 293"};var Kn=ve.layers.width,Be=Math.PI*2,{sin:se,cos:Ze,PI:he}=Math;function on(e,t){let i=document.createElement("canvas");return i.width=Math.max(1,e),i.height=Math.max(1,t),i}var Jn=Te(e=>{let t=on(64,64),i=t.getContext("2d"),a=i.createRadialGradient(32,32,0,32,32,32);return a.addColorStop(0,e+"df"),a.addColorStop(.24,e+"7a"),a.addColorStop(.65,e+"24"),a.addColorStop(1,e+"00"),i.fillStyle=a,i.fillRect(0,0,64,64),t});var rt={id:"abyss",name:"Relikwiarz Otchłani",c:"#b25bff",light:"#f4e3ff",metal:"#c6b6ed",alt:"#9554d8",kind:"hd",order:6,style:"layers",top:7,cut:235,index:0};var ot={id:"astral",name:"Astralna Korona",c:"#eebc42",light:"#fff9ca",metal:"#e9c879",alt:"#549bff",kind:"hd",order:7,style:"layers",top:12,cut:208,index:1,bob:10};var at={id:"blood",name:"Krwawy Księżyc",c:"#ff3548",light:"#ffded2",metal:"#ffa1a0",alt:"#d71638",kind:"hd",order:8,style:"layers",top:11,cut:226,index:2};var it={id:"dragon",name:"Smocza Pieczęć",c:"#30d990",light:"#fff3ba",metal:"#ddba65",alt:"#4adfbb",kind:"hd",order:9,style:"layers",top:8,cut:217,index:3};var lt={id:"ice",name:"Lodowy Władca",c:"#65bcff",light:"#f2fdff",metal:"#c5e9ff",alt:"#438bff",kind:"hd",order:10,style:"layers",top:7,cut:213,index:4};var ct={id:"time",name:"Zegar Wieczności",c:"#f2bf57",light:"#fff4c8",metal:"#eac06b",alt:"#51e8d9",kind:"hd",order:11,style:"layers",top:5,cut:245,index:5};var ft={id:"phoenix",name:"Feniks Odrodzenia",c:"#ff6b22",light:"#fff1b3",metal:"#ffc54f",alt:"#f54420",kind:"hd",order:12,style:"layers",top:35,cut:240,index:6};var dt={id:"storm",name:"Serce Burzy",c:"#628cff",light:"#e5f6ff",metal:"#b3c9ff",alt:"#9f85ff",kind:"hd",order:13,style:"layers",top:30,cut:235,index:7};var ut={id:"reaper",name:"Żniwiarz Cieni",c:"#b975ff",light:"#f4e0ff",metal:"#bfa9eb",alt:"#8356d8",kind:"hd",order:14,style:"layers",top:60,cut:250,index:8};var pt={id:"grove",name:"Pradawny Gaj",c:"#9cde37",light:"#f5ffd2",metal:"#d2d775",alt:"#4cc874",kind:"hd",order:15,style:"layers",top:100,cut:235,index:9};var mt={id:"rider",name:"Widmowy Jeździec",c:"#37e1d9",light:"#dcffff",metal:"#8ce9e4",alt:"#119eae",kind:"hd",order:16,style:"layers",top:30,cut:250,index:10};var{PI:X,sin:J,cos:$,sqrt:xr,round:ht,floor:bt,max:wr,min:ln,abs:Re,pow:Ae}=Math,Se=X*2;var re=e=>e-bt(e),cn=e=>re(J(211*e+5.88)*71087.74),gr=Array.from({length:128},(e,t)=>cn(t));var yt={id:"p01",name:"Dziewięć ogonów",c:"#ff7230",light:"#ffef96",metal:"#ffef96",alt:"#ff7230",dark:"#a4233c",above:78,below:11,kind:"pixel",order:0},zr=Array.from({length:26},(e,t)=>{let i=t/25;return{f:i,width:.6+5.1*Ae(J(i*X),.9)}});var xt={id:"p02",name:"Taniec karpi",c:"#40deec",light:"#ffe9a7",metal:"#ffe9a7",alt:"#40deec",dark:"#1755bd",above:50,below:16,kind:"pixel",order:1};var wt={id:"p03",name:"Jeleń Gromu",c:"#65eaff",light:"#edffff",metal:"#edffff",alt:"#65eaff",dark:"#3564dc",above:79,below:9,kind:"pixel",order:2},fn={};for(let e of[-1,1]){let t=[e*6,-39,e*15,-44,e*23,-44,e*31,-54,e*33,-69],i=[t,[e*14,-44,e*15,-55,e*11,-63],[e*15,-50,e*22,-56,e*21,-64],[e*29,-52,e*42,-54,e*48,-64],[e*32,-58,e*39,-62,e*41,-72],[e*24,-46,e*36,-44,e*41,-47]];fn[e]=i}var gt={id:"p04",name:"Papierowe żurawie",c:"#eda7ac",light:"#fffbe1",metal:"#fffbe1",alt:"#eda7ac",dark:"#9d3555",above:66,below:10,kind:"pixel",order:3};var kt={id:"p05",name:"Horyzont zdarzeń",c:"#ad68ff",light:"#fff3c4",metal:"#fff3c4",alt:"#ad68ff",dark:"#5c25b4",above:63,below:12,kind:"pixel",order:4};var vt={id:"p06",name:"Kartograf nieba",c:"#4ea8ff",light:"#fff1a6",metal:"#fff1a6",alt:"#4ea8ff",dark:"#264993",above:73,below:19,kind:"pixel",order:5};var zt={id:"p07",name:"Lustrzany rozłam",c:"#73f6ed",light:"#f7ffff",metal:"#f7ffff",alt:"#73f6ed",dark:"#715fe1",above:86,below:38,kind:"pixel",order:6};var Mt={id:"p08",name:"Deszcz komet",c:"#fc804a",light:"#fff3bf",metal:"#fff3bf",alt:"#fc804a",dark:"#b73d73",above:91,below:15,kind:"pixel",order:7};var Lt={id:"p09",name:"Ćma księżycowa",c:"#81e4b7",light:"#fff7ac",metal:"#fff7ac",alt:"#81e4b7",dark:"#287577",above:67,below:15,kind:"pixel",order:8};var At={id:"p10",name:"Grzybowy dwór",c:"#ff614f",light:"#ffe3a1",metal:"#ffe3a1",alt:"#ff614f",dark:"#9c2935",above:47,below:11,kind:"pixel",order:9};var Pt={id:"p11",name:"Strażnicy lampionów",c:"#ffb343",light:"#fff6b0",metal:"#fff6b0",alt:"#ffb343",dark:"#ac2932",above:85,below:12,kind:"pixel",order:10};var jt={id:"p12",name:"Różany urok",c:"#fb5782",light:"#ffbeb6",metal:"#ffbeb6",alt:"#fb5782",dark:"#9b1449",above:65,below:8,kind:"pixel",order:11};var St={id:"p13",name:"Osiem pieczęci",c:"#ef565e",light:"#ffffce",metal:"#ffffce",alt:"#ef565e",dark:"#8f2049",above:72,below:22,kind:"pixel",order:12};var Tt={id:"p14",name:"Chór kryształów",c:"#bc7bff",light:"#ffcafa",metal:"#ffcafa",alt:"#bc7bff",dark:"#5739bd",above:69,below:9,kind:"pixel",order:13};var Et={id:"p15",name:"Szept głębin",c:"#33ddc3",light:"#9effef",metal:"#9effef",alt:"#33ddc3",dark:"#3343ae",above:65,below:12,kind:"pixel",order:14};var It={id:"p16",name:"Rubinowa talia",c:"#ff4064",light:"#fff0cd",metal:"#fff0cd",alt:"#ff4064",dark:"#90214e",above:79,below:10,kind:"pixel",order:15};var Nt={id:"p17",name:"Widmowa flota",c:"#49dccc",light:"#e1ffd9",metal:"#e1ffd9",alt:"#49dccc",dark:"#3268ba",above:53,below:18,kind:"pixel",order:16};var Bt={id:"p18",name:"Kuźnia olbrzymów",c:"#ff9033",light:"#fff4ad",metal:"#fff4ad",alt:"#ff9033",dark:"#b54423",above:83,below:14,kind:"pixel",order:17};var Rt={id:"p19",name:"Skarabeusz słońca",c:"#f6b741",light:"#fff3be",metal:"#fff3be",alt:"#f6b741",dark:"#995124",above:77,below:13,kind:"pixel",order:18};var Dt={id:"p20",name:"Brama snów",c:"#ff748c",light:"#ffe6bf",metal:"#ffe6bf",alt:"#ff748c",dark:"#c12c48",above:76,below:16,kind:"pixel",order:19};var Ce=[$e,Qe,He,et,tt,nt,rt,ot,at,it,lt,ct,ft,dt,ut,pt,mt,yt,xt,wt,gt,kt,vt,zt,Mt,Lt,At,Pt,jt,St,Tt,Et,It,Nt,Bt,Rt,Dt];function Ct({loadModule:e,loadPair:t,notify:i=()=>{}}){let a=new Map,h=new Map,c=new Map,s=new Map,d=new Map,b=!0,m=!1,f=!1,g=new Map,v=!1,P=o=>!!o&&h.has(o.kind)&&(o.kind==="pixel"||c.has(o.id)),k=o=>h.get(o.kind),z=o=>o.kind==="pixel"||!!c.get(o.id)?.name;function l(o){if(!a.has(o)){let p=Promise.resolve().then(()=>e(o)).then(A=>{v||h.set(o,A.createRenderer(c))}).catch(A=>{throw a.delete(o),A});a.set(o,p)}return a.get(o)}function u(){if(m)return;let o=0;for(let p of[...c.keys()].reverse())!g.has(p)&&++o>3&&c.delete(p)}function y(){if(!v)for(let[o,p]of g){if(P(p)&&(!b||z(p))||s.has(o)||d.has(o))continue;if(s.size>=3)break;let A=new AbortController;s.set(o,A);let{signal:j}=A;Promise.resolve().then(async()=>{if(j.aborted)return;if(p.kind==="pixel"){await l(p.kind);return}let n=b,[,x]=await Promise.all([l(p.kind),t(p,j,n,c.get(o))]);if(!x?.art||n&&!x.name)throw Error("Niekompletna grafika HD");j.aborted||c.set(o,x)}).catch(n=>{j.aborted||(A.abort(),d.set(o,n),console.warn("[Aura Lab]",o,n))}).finally(()=>{s.get(o)===A&&(s.delete(o),u(),y(),i())})}}function M(o,p=b){if(v)return;let A=b!==p;if(b=p,A&&!b)for(let n of d.keys())c.has(n)&&d.delete(n);if(!A&&o.length===g.size){let n=0;for(let x of g.values()){if(x!==o[n])break;n++}if(n===o.length)return}let j=new Map(o.filter(Boolean).map(n=>[n.id,n]));if(!(!A&&j.size===g.size&&[...j.keys()].every(n=>g.has(n)))){g=j;for(let[n,x]of s)g.has(n)||(s.delete(n),x.abort());for(let n of d.keys())g.has(n)||d.delete(n);for(let n of g.keys())if(c.has(n)){let x=c.get(n);c.delete(n),c.set(n,x)}u(),y()}}function T(o){m=f=!1,M(o?[o]:[]);for(let p of c.keys())p!==o?.id&&c.delete(p);for(let p of h.values())p.reset()}function I(o){let p=o&&c.get(o.id);T(),p&&c.set(o.id,p)}function L(){T(),v=!0,h.clear(),a.clear()}function r(o){for(let p of h.values())p.prune?.(o)}function E(o){m=o,f=!o;for(let p of h.values())p.reset()}function S(){let o=0,p=0;for(let[A,{art:j,name:n}]of c){let x=4*j.width*j.height,N=n?4*n.width*n.height:0;o+=x+N,g.has(A)&&(p+=x+(b?N:0))}return{activeDecoded:p,textures:c.size,hdBytes:h.get("hd")?.bytes?.()??0,pixelBytes:h.get("pixel")?.bytes?.()??0,decoded:o,loading:s.size,errors:d.size,buffers:[...h.values()].reduce((A,j)=>A+j.layers(),0)}}return{request(o,p){M(o,p),f&&(f=!1,u())},setTrial:E,loading:()=>s.size,ready:P,nameReady:z,renderer:k,reset:T,suspend:I,dispose:L,stats:S,hasErrors:()=>d.size>0,prune:r,failed:o=>d.has(o),retry(){d.clear(),y(),i()}}}function ue(){let e=[],t=0,i=0,a=0,h=0,c=0;function s(m,f){m>0&&(e.push(m),t+=m,m>=50&&c++,f&&(i+=f.hd,a+=f.pixel,h+=f.scene))}function d(){let m=e.length,f=m||1;return e.sort((g,v)=>g-v),{frames:m,seconds:t/1e3,fps:t?1e3*m/t:0,p95:e[Math.ceil(m*.95)-1]||0,worst:e[m-1]||0,stalls:c,hdMs:i/f,pixelMs:a/f,sceneMs:h/f,ms:(i+a+h)/f}}function b(){e.length=0,t=i=a=h=c=0}return{add:s,summary:d,reset:b}}function Ot(){let e=new Map,t=0,i=0,a=null,h=0,c=6*1024*1024;function s(m,f,g,v,P){if(v.a<=0||v.a>2||v.d!==v.a||v.b||v.c)return!1;let k=v.a;if(a!==k&&(a!==null&&(b(),h=f.labelFrame+9),a=k),f.labelFrame<h)return!1;let z=f.hero.d?.id??f.hero.getId?.();if(!z)return!1;let l=e.get(z);if(!l||l.zoom!==k||l.nick!==f.nick||l.p!==f.p){l&&(t-=l.bytes,e.delete(z));let y="bold 12px Arimo, Arial, sans-serif";m.font=y;let M=Math.max(41,Math.min(180,m.measureText(f.nick).width)/2+30),T=2*Math.ceil(k*M),I=2*Math.ceil(17*k),L=T*I*4;if(t+L>c||e.size>=256)return!1;let r=document.createElement("canvas");r.width=T,r.height=I;let E=r.getContext("2d");E.setTransform(k,0,0,k,T/2,I/2),l={canvas:r,g:E,zoom:k,nick:f.nick,p:f.p,bytes:L,phase:i++%6,tick:-1},t+=L,e.set(z,l)}l.used=!0;let u=Math.floor((f.labelFrame+l.phase)/6);if(u!==l.tick){let{g:y,canvas:M}=l;y.save();try{y.clearRect(-M.width/k,-M.height/k,2*M.width/k,2*M.height/k),P(y,f,0,0)}finally{y.restore()}l.tick=u}return m.setTransform(1,0,0,1,0,0),m.globalAlpha=1,m.globalCompositeOperation="source-over",m.drawImage(l.canvas,Math.round(f.x*k+v.e)-l.canvas.width/2,Math.round(g*k+v.f)-l.canvas.height/2),!0}function d(){for(let[m,f]of e)f.used?f.used=!1:(e.delete(m),t-=f.bytes)}function b(){e.clear(),t=i=h=0,a=null}return{paint:s,prune:d,clear:b,size:()=>t}}var dn=[[2,3,4],[3,4,6],[4,6,8]];function Wt(){let e=new Map,t=[],i=0,a=0,h=0,c=!1,s=0;function d(){e.clear(),t.length=0,a=h=i=0,c=!1,s=0}function b(v,P,k=0){v<48||P>6||k>32?(s=0,a=Math.min(2,a+1),h=0):v>=55&&P<4&&k<=23?(c&&!a&&P>0&&(s=Math.min(3,s+1)),++h>=3&&(a=Math.max(0,a-1),h=0)):(h=0,(s<3||P>5||v<52||k>26)&&(s=0))}function m(){for(let v of t)v.painted=!1,v.closest=1/0,v.reference=null;t.length=0}function f(v,P,k,z){let l=e.get(v.id);if(l||(l={p:v,phase:i++,closest:1/0,band:1,time:0,period:2},e.set(v.id,l)),l.closest===1/0&&(l.reference=null,t.push(l)),z){let u=z.height/(48*z.scale),y=l.reference;(!y||(v.kind==="pixel"?k:u>l.head+1e-8)||Math.abs(u-l.head)<1e-8&&(k||!y.self&&z.scale>y.scale))&&(l.reference=z,l.head=u)}return l.closest=Math.min(l.closest,k?-1:P),l}function g(v,P){!c&&(t.length>=12||P>=40)&&(c=!0),c&&t.length<=8&&P<=28&&(c=!1),c||(s=0);let k=Math.max(a,c&&s<3?1:0),z=Math.floor(v*.06);for(let l of t){let u=l.closest;u<=3?l.band=0:u>6.5||u>6&&l.band===2?l.band=2:(u>3.5||l.band!==0)&&(l.band=1);let y=u<0||!k&&t.length<=4?2:dn[k][l.band];if(l.period=y,u<0)l.time=v/1e3;else{let M=Math.max(0,z-(z+l.phase)%y);l.time=Math.max(l.time,(M+.001)/60)}}return k}return{begin:m,add:f,schedule:g,active:t,feedback:b,reset:d}}function un(e,t){return!!t?.imgLoaded&&!t.isHide?.()&&!e.rajCharacterHide?.checkHideObject?.(t)&&!e.rajMassObjectHide?.checkMassObjectsHide?.(t)&&!e.rajCharacterImageChangerManager?.checkHideObject?.(t)}function Ft(e,t){let i=e.fw,a=e.fh,h=e.getCharacterLeft?.(),c=e.getCharacterTop?.();if((!Number.isFinite(h)||!Number.isFinite(c)||!Number.isFinite(i)||!Number.isFinite(a))&&typeof e.drawIcon=="function"){let s=0;e.drawIcon({globalAlpha:1,save(){},restore(){},fillRect(){},strokeRect(){},fillText(){},drawImage(d,b,m,f,g,v,P,k,z){arguments.length===9&&g>s&&(s=g,h=v,c=P,i=k,a=z)}},!0)}return i>0&&a>0?(t.x=Math.round(h+i/2),t.y=Math.round(c+a-2),t.height=a,t.order=e.getOrder?.(),t.rx=e.rx,t.ry=e.ry,Number.isFinite(t.x)&&Number.isFinite(t.y)&&Number.isFinite(t.order)&&Number.isFinite(t.rx)&&Number.isFinite(t.ry)):!1}function pn(e,t,i){let a=t?.d?.id??t?.getId?.();return!a||!e.others?!1:typeof e.others.getById=="function"?e.others.getById(a)===t:i?.[a]===t||i?.get?.(a)===t||Array.isArray(i)&&i.includes(t)}function _t({runtime:e,now:t,resolve:i,settings:a,onError:h,comparison:c,getCanvas:s=()=>null,maxOthers:d=()=>1/0}){let b=null,m=null,f=null,g=[],v=[],P=new Set,k=new Set,z={},l=Wt(),u=Ot(),y=ue(),M={scene:0,hd:0,pixel:0},T=0,I=!1,L=null,r={...y.summary(),layerDraws:0,generated:0,painted:0,paintedGroups:0,paintedSignature:0,own:0,paintedHD:0,selfDrawn:!1,names:0,hd:0,pixel:0,signature:0,labelBytes:0,visible:0,drawn:0,groups:0,level:0,skipped:0};function E(){let n={hero:null},x=N=>({getOrder(){return this.order},draw(w){if(!n.hero||k.has(n.p.id))return;let B=t();w.save();try{N==="name"?(n.renderer.drawName(w,n,a.below),n.labels&&(r.labelBytes=u.size())):(w.translate(n.x,n.y),w.scale(n.scale,n.scale),n.opacity<1&&(w.globalAlpha*=n.opacity),n.renderer.paint(w,n.p,n.t,N==="front",n)&&r.generated++,r.layerDraws++,n.painted||(n.painted=!0,r.painted++,n.group.painted||(n.group.painted=!0,r.paintedGroups++,r.paintedSignature=r.paintedSignature+Math.imul(n.group.phase+1,n.group.phase+1)|0),n.self&&(r.own=1),n.p.kind==="hd"&&r.paintedHD++))}catch(R){k.add(n.p.id),h(R,n.p)}finally{w.restore();let R=t()-B;n.p.kind==="hd"?M.hd+=R:M.pixel+=R}}});return{f:n,back:x("back"),front:x("front"),name:x("name")}}function S(){for(let n=0;n<r.drawn;n++)g[n].f.hero=null;r.paintedGroups=r.paintedSignature=r.painted=r.paintedHD=r.own=0,r.layerDraws=r.generated=0,r.names=0,r.selfDrawn=!1,r.hd=r.pixel=r.signature=r.visible=r.drawn=r.groups=r.skipped=0,P.clear(),v.length=0,l.begin()}function o(){y.reset(),f=m=null,Object.assign(r,y.summary()),r.level=0,M.scene=M.hd=M.pixel=0,l.reset(),u.clear(),r.labelBytes=0,T=0,I=!1}function p(n){c?.cancel("Zmieniono mapę lub postać. Powtórz test."),S(),o(),g.length=0,k.clear(),L=null,e.reset(n),b=null}function A(n){c?.cancel("Ukryto kartę. Powtórz test."),S(),o(),L=null,g.length=0,e.suspend(n?i(n,!0):void 0)}function j(n,x){let N=n.map?.d?.id??n.map;if(b!==null&&N!==b&&p(i(n.hero,!0)),b=N,!n.map?.getDrawable?.()||n.battle?.getShow?.()){c?.cancel("Mapa jest niedostępna lub trwa walka."),L&&(L=null,e.setTrial(!1),o());let _=i(n.hero,!0);S(),_&&v.push(_),e.request(v),(f!==null||r.fps)&&o();return}let w=s(),B=n.zoomManager?.getActualZoom?.()||1,R=!0;c?.state.running?(R=c.next(x,n,w,r,M,B),R&&x>=T&&(u.prune(),e.prune?.(x),T=x+800),m=f=null,y.reset()):(m!==null&&(x<m||x-m>2500)&&o(),m!==null&&y.add(x-m,M),m=x,f??=x,x-f>=800&&(u.prune(),e.prune?.(x),Object.assign(r,y.summary()),l.feedback(r.fps,r.ms,r.p95),y.reset(),f=x)),M.scene=M.hd=M.pixel=0,S();let V=c?.profile??null;if(V!==L&&(L=V,e.setTrial(!!L),o()),!R)return;let K=L??a,ne=L?.resolve??i,Z=ne(n.hero,!0);Z&&v.push(Z);let pe=L?L.crowd?1/0:0:d();if(!Z&&!pe){e.request(v),u.clear(),r.labelBytes=0;return}let me=n.renderer.getList(),We=me.length,O=n.hero&&me.includes(n.hero)&&Ft(n.hero,z),C=w?.width/B||1/0,F=w?.height/B||1/0,U=K.nick&&K.mapNick,D=(_,q)=>{if(!un(n,_))return!1;let ee=g[r.drawn]??(g[r.drawn]=E()),W=ee.f;if(q)Object.assign(W,z);else if(!Ft(_,W))return!1;let ie=Math.max(.8,Math.min(1.5,W.height/48)),we=Math.max(136,Math.ceil(126*ie*Math.max(70,K.scale??100)/100)+20);if(W.x+we<0||W.x-we>C||W.y+we<0||W.y-Math.max(we,W.height+60)>F)return r.skipped++,!1;let Y=q?Z:ne(_,!1);if(!Y||k.has(Y.id))return!1;W.scale=ie*Ee(Y,K.scale)/100;let ce=O?Math.sqrt((W.x-z.x)**2+(W.y-z.y)**2)/32:0;return W.self=q,W.group=l.add(Y,ce,q,W),r.visible++,e.ready(Y)&&(W.painted=!1,W.p=Y,W.renderer=e.renderer(Y),W.hero=_,W.opacity=!q&&G&&ce<1.25?.48+.52*ce/1.25:1,W.nick=U&&e.nameReady?.(Y)!==!1?String(_.getNick?.()||_.d?.nick||""):"",W.nick&&r.names++,r.drawn++,Y.kind==="hd"?r.hd++:r.pixel++),!0},G=!1;if(Z&&O&&(D(n.hero,!0),r.selfDrawn=G=r.drawn>0),pe>0&&n.others){let _=typeof n.others.getById=="function"?null:n.others.getAll?.(),q=0;for(let ee=0;ee<We&&q<pe;ee++){let W=me[ee];if(!(W===n.hero||P.has(W)))try{if(!pn(n,W,_))continue;P.add(W),D(W,!1)&&q++}catch{continue}}}r.groups=l.active.length,r.level=l.schedule(x,r.visible);for(let _ of l.active)_.p!==Z&&v.push(_.p),r.signature=r.signature+Math.imul(_.phase+1,_.phase+1)|0;e.request(v,U),I=U&&r.drawn>=(I?6:8),!I&&u.size()&&u.clear(),r.labelBytes=u.size();let ae=U?n.nightController?.getNightOpacity?.()===1?n.renderer.getFullBlackNightDataDrawerWithoutSort?.()??20001:n.renderer.getHighestOrderWithoutSort?.()??20007:0;for(let _=0;_<r.drawn;_++){let{f:q,back:ee,front:W,name:ie}=g[_];q.t=q.group.time,q.labels=I&&q.hero!==n.hero?u:null,q.labelFrame=Math.floor(x*.06),ee.rx=W.rx=ie.rx=q.rx,ee.ry=W.ry=ie.ry=q.ry,ee.order=q.order-.01,W.order=q.order+.01,ie.order=ae,n.renderer.add(ee,W),q.nick&&q.hero!==n.hero&&n.renderer.add(ie)}G&&g[0].f.nick&&n.renderer.add(g[0].name)}return{draw(n){let x=t();try{j(n,x)}finally{M.scene=t()-x}},clear:S,pause:A,reset:p,metrics:r,retry(){k.clear(),e.retry()}}}function qt({win:e,doc:t,getEngine:i,state:a,catalog:h}){let c=null,s=Object.fromEntries([...h.values()].map(o=>[o.id,[o.c,o.light,o.metal,o.alt]])),d=()=>a.nick&&h.has(a.id),b=()=>String(i()?.hero?.getNick?.()||i()?.hero?.d?.nick||""),m="data-doiua-aura-nick",f="doiua-aura-nick",g="data-doiua-aura-author",v=new Set(["GENERAL","GLOBAL","LOCAL","TRADE","GROUP","CLAN","PRIVATE"]),P=null,k="";function z(o,p,A=!1){if(!o||!p||o.querySelector("."+f))return!1;let j=t.createTreeWalker(o,4),n;for(;n=j.nextNode();){if(!n.data.startsWith(p))continue;let x=n.data.slice(p.length);if(x&&!/^[\s(]/.test(x))continue;let N=A?n.data:p,w=t.createElement("span");return w.className=f,w.textContent=N,n.parentNode.insertBefore(w,n),n.data=n.data.slice(N.length),n.data||n.remove(),!0}return!1}function l(o){if(!(!d()||!o||o.object!==i()?.hero||typeof o.text!="string"))try{let p=t.createElement("template");p.innerHTML=o.text,z(p.content.querySelector(".info-wrapper .nick"),b())&&(o.text=p.innerHTML)}catch(p){console.warn("[Aura Lab] Dymek:",p)}}function u(o){return/^[1-9]\d{0,19}$/.test(String(o??""))?String(o):""}function y(o,p){if(!p||!v.has(p.channel)||p.style||p.town||p.systemRelatedBusinessCard)return null;let A=o.hero?.d,j=p.authorBusinessCard,n=u(A?.account);if(!n||!j)return null;let x=j.getAcc?.(),N=u(x),w=j.getNick?.();if(typeof w!="string"||!w)return null;if(N){if(N!==n)return null}else{if(x!=null&&x!==0&&x!=="0"&&x!=="")return null;let B=u(j.getId?.());if(!B||B!==u(A?.id))return null}return{account:n,channel:p.channel,nick:w}}function M(){P?.stop(),P=null}function T(o){let p=o?.chatController,A=p?.getChatMessageWrapper?.();if(P&&P.controller===p&&P.wrapper===A&&P.client===o)return;M();let j=p?.addMessage,n=A?.appendMessageToMessageWrapper;if(typeof j!="function"||typeof n!="function")return;let x=null,N=!0;function w(R,...V){let K=x;if(x=null,N)try{x=y(o,R)}catch{}try{return j.call(this,R,...V)}finally{x=K}}function B(R,V,K,...ne){if(N&&x&&x.channel===R&&x.nick===V)try{let Z=K?.[0]??K;Z?.matches?.(".new-chat-message")&&Z.querySelector(".information-part .author-section")?.setAttribute(g,x.account)}catch{}return n.call(this,R,V,K,...ne)}p.addMessage=w,A.appendMessageToMessageWrapper=B,P={client:o,controller:p,wrapper:A,stop(){N=!1,p.addMessage===w&&(p.addMessage=j),A.appendMessageToMessageWrapper===B&&(A.appendMessageToMessageWrapper=n)}}}function I(){if(!i()||i()!==e.Engine){t.documentElement.removeAttribute(m);return}if(E(),d()){t.documentElement.getAttribute(m)!==a.id&&t.documentElement.setAttribute(m,a.id);for(let o of t.querySelectorAll(".interface-layer .heroname"))z(o,b(),!0)}else t.documentElement.removeAttribute(m)}function L(){t.documentElement.removeAttribute(m);for(let o of t.querySelectorAll("."+f))o.replaceWith(t.createTextNode(o.textContent))}function r(){I();try{i()?.hero?.updateTip?.()}catch(o){console.warn("[Aura Lab] Dymek:",o)}}function E(){let o=u(i()?.hero?.d?.account);if(c?.isConnected&&k===o)return;c?.isConnected||(c=t.createElement("style"),c.id="doiua-aura-nick-style",(t.head||t.documentElement).append(c)),k=o;let p=Object.entries(s).map(([x,N])=>"html["+m+'="'+x+'"]{--al-chat-color:'+N[0]+";--al-nick-gradient:linear-gradient(105deg,"+N.concat(N[0]).join(",")+")}"),A="html["+m+"] ",j=A+".interface-layer .hero-name-light-mode ",n=[A+"."+f,j+".hero-name-nick",j+".hero-name-suffix"].join(",");p.push(n+"{background-image:var(--al-nick-gradient)!important;background-color:transparent!important;background-repeat:repeat!important;background-size:250% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;filter:drop-shadow(0 1px 1px #110c18);animation:doiua-aura-nick-shine 2.8s linear infinite!important}","@keyframes doiua-aura-nick-shine{from{background-position:0 0}to{background-position:250% 0}}","@media(prefers-reduced-motion:reduce){"+n+"{animation:none!important}}"),o&&p.push(A+".new-chat-message .information-part .author-section["+g+'="'+o+'"]{color:var(--al-chat-color)!important;-webkit-text-fill-color:currentColor!important}'),c.textContent=p.join(`
`)}function S(){M(),L();for(let o of t.querySelectorAll("["+g+"]"))o.removeAttribute(g);c?.remove()}return{onTip:l,refreshNick:r,syncNick:I,removeNick:L,connectChat:T,disconnectChat:M,installNickStyle:E,dispose:S}}var Ut=`:host {
  font:
    12px Arial,
    sans-serif;
  color: #f1e8d5;
}
:host([hidden]) {
  display: none !important;
}
* {
  box-sizing: border-box;
}
[hidden] {
  display: none !important;
}
button,
select,
input {
  font: inherit;
}
.toggle {
  pointer-events: auto;
  background: #20212a;
  color: #f5dc9c;
  border: 1px solid var(--al-accent);
  border-radius: 4px;
  padding: 8px 13px;
  cursor: grab;
  touch-action: none;
  box-shadow: 0 2px 6px #0009;
  white-space: nowrap;
}
.panel {
  position: absolute;
  left: 0;
  pointer-events: auto;
  width: 260px;
  overflow: auto;
  overscroll-behavior: contain;
  background: #161820f2;
  border: 1px solid #887449;
  border-radius: 5px;
  padding: 10px;
  box-shadow: 0 3px 14px #000a;
  scrollbar-width: thin;
}
.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.head:active,
.toggle:active {
  cursor: grabbing;
}
strong {
  color: #f5dc9c;
  font-size: 13px;
}
.close {
  border: 0;
  background: none;
  color: #eee;
  font-size: 18px;
  cursor: pointer;
  padding: 0 4px;
}
label {
  display: block;
  color: #d4c8ae;
  margin: 8px 0 4px;
}
select {
  width: 100%;
  padding: 6px;
  color: #f0e9da;
  background: #292b34;
  border: 1px solid #777;
  border-radius: 3px;
}
input[type='range'] {
  width: 100%;
  accent-color: var(--al-accent);
  cursor: pointer;
}
.check {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}
.check input {
  accent-color: var(--al-accent);
  cursor: pointer;
  margin: 0;
}
.check.sub {
  margin-left: 17px;
}
.size {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
.size label {
  margin: 0;
}
.reset {
  padding: 0;
  background: none;
  border: 0;
  color: #d6bd8b;
  cursor: pointer;
  font-size: 10px;
  text-decoration: underline;
}
.status {
  min-height: 15px;
  color: #c6c2b9;
  font-size: 11px;
  line-height: 1.35;
  margin-top: 8px;
}
.note {
  color: #a7a5a0;
  font-size: 10px;
  line-height: 1.35;
  margin: 5px 0 7px;
}
button:focus-visible,
select:focus-visible,
input:focus-visible {
  outline: 2px solid #d6bd8b;
  outline-offset: 1px;
}
`;var Zt=`.tabs {
  display: flex;
  gap: 3px;
  margin: 6px 0 10px;
}
.tab,
.action {
  background: #252732;
  border: 1px solid #494958;
  color: #e3ddcf;
  cursor: pointer;
  border-radius: 4px;
  padding: 6px 4px;
  white-space: nowrap;
  font-size: 11px;
}
.tab {
  flex: 1;
}
.tab[aria-pressed='true'] {
  color: #fff3d4;
  background: #393745;
  border-color: var(--al-accent);
}
.action {
  margin: 6px 0 0;
  width: 100%;
}
button:disabled,
fieldset:disabled {
  opacity: 0.55;
  cursor: default;
}
.sim-controls {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}
.metric {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  padding: 4px 0;
  border-bottom: 1px solid #363640;
  color: #c7c7d1;
}
.metric b {
  color: #f5dc9c;
  font-variant-numeric: tabular-nums;
}
.diagnostic-nav {
  display: flex;
  padding: 2px;
  background: #101117;
  border-radius: 5px;
  margin-bottom: 5px;
}
.section-button {
  cursor: pointer;
  background: transparent;
  color: #bdbcc8;
  border: none;
  flex: 1;
  font-size: 11px;
  padding: 5px 0;
  border-radius: 4px;
}
.section-button[aria-pressed='true'],
.section-button:hover,
.action:enabled:hover {
  background: #393745;
  color: #ffe4a3;
}
.test-help,
.test-info,
.results,
.report {
  font-size: 11px;
  color: #d5d5df;
  line-height: 1.45;
  padding: 5px 0;
}
.test-info {
  font-weight: bold;
  color: #f5dc9c;
  text-align: center;
}
.progress {
  width: 100%;
  accent-color: #e4c384;
  height: 8px;
}
.primary {
  color: #ffe5a4;
  border-color: #9c8450;
  background: #39342b;
}
.test-help > div {
  padding-top: 5px;
}
.test-help strong {
  font-size: 12px;
}
.phase {
  font-size: 11px;
  color: #ded9cc;
  text-align: center;
  margin: 2px 0 7px;
}
.results {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto auto;
  column-gap: 4px;
  font-variant-numeric: tabular-nums;
  line-height: 1.28;
}
.results > * {
  padding: 3px 0;
  border-bottom: 1px solid #363640;
}
.results b {
  font-weight: normal;
  color: #f5dc9c;
  text-align: right;
  white-space: nowrap;
}
.results > *:nth-child(-n + 4) {
  color: #c1becc;
  font-size: 10px;
}
.metric b.warning {
  color: #ffa392;
}
.report {
  width: 100%;
  resize: none;
  margin-top: 5px;
  padding: 4px;
  background: #101117;
  border: 1px solid #484550;
}
.population {
  font-size: 11px;
  text-align: center;
  color: #e9d8bb;
  padding-bottom: 5px;
  font-variant-numeric: tabular-nums;
}
.results span {
  overflow-wrap: anywhere;
}
`;var bn=["pełne","zrównoważone","oszczędne"],H=(e,t=1)=>e.toFixed(t).replace(".",","),Q=e=>H(e,2)+" ms",oe=e=>H(e/1048576,2)+" MiB",Oe=(e,t=0)=>e.min===e.max?String(e.min-t):e.min-t+"–"+(e.max-t),yn=e=>{let t=Math.round((e.on.fps-e.off.fps)*10)/10;return(t>0?"+":"")+H(t)};function xn(e,t){let i=(c,s)=>c+"  "+H(s.fps)+" FPS • P95 "+Q(s.p95)+" • max "+Q(s.worst)+" • ≥50 ms  "+s.stalls+" • "+s.frames+" kl. / "+H(s.seconds)+" s",a=(c,{on:s,off:d})=>{let b=m=>m.frames?H(m.fps)+" FPS ("+m.frames+" kl.)":"–";return c+"  bez aur "+b(d)+" • z aurami "+b(s)+" • JS "+(s.frames?Q(s.ms):"–")},h=["Aura Lab "+t+" • seria A/B • "+e.rows.filter(c=>c.result).length+"/"+e.total+" pomiarów",e.reason||"Wyniki z jednej mapy, bez aur i z aurami."];for(let{number:c,title:s,result:d,skipped:b}of e.rows){if(h.push("",c+". "+s),!d){h.push("Pominięto • "+b);continue}let m=d.context,f=d.on;h.push(m.hero+" • skala "+(m.mixed?"HD "+70+"% i pikselowe 100%":m.scale+"%")+" • mapa "+Math.round(d.zoom*100)+"% • ramki "+(m.mapLabels?"wł. ("+m.frames+")":"wył."),"Start  HD "+d.hd+" • pikselowe "+d.pixel+" • wzory "+d.groups+" • tempo "+bn[d.level],"Gracze z aurą  "+Oe(d)+" • średnio "+H(d.average)+" • Ty 1 • pozostali "+Oe(d,1),"Różne wzory w pomiarze  "+Oe(d.patterns)+" • średnio "+H(d.patterns.average,2),i("Bez aur",d.off),i("Z aurami",f),a("Ruch",d.moving),a("Bez zmiany pozycji",d.still),"Różnica  "+yn(d)+" FPS • JS / klatkę "+Q(f.ms)+" • HD "+Q(f.hdMs)+" • pikselowe "+Q(f.pixelMs)+" • scena "+Q(f.sceneMs),"Warstwy aur  rysowania "+d.layers.draws+" • wygenerowane "+d.layers.generated+" • użyte ponownie "+d.layers.reused+(d.layers.draws?" ("+H(100*d.layers.reused/d.layers.draws)+"%)":""),"Pamięć na starcie (szacunek)  "+oe(m.total)+" • zestawy "+m.buffers+" • ramki "+oe(m.labelBytes),"Aktywne grafiki i bufory  średnio "+oe(d.memory.average)+" • maks. "+oe(d.memory.peak)+" • maks. z zapasem grafik "+oe(d.memory.cachedPeak)),d.changed&&h.push("* Zmienił się skład lub tempo aur. Wynik orientacyjny.")}return h.push("","Czas JS nie obejmuje pracy GPU."),h.join(`
`)}function Gt({el:e,button:t,layout:i,comparison:a,version:h,win:c,setStatus:s,test:d}){let b=a.state,m=e("div","test-help");m.append(e("strong","","8 automatycznych prób"),e("div","","1–3   HD "+70+"% bez ramki i z ramką, potem pikselowa 100%"),e("div","","4–5   Wszyscy gracze z aurami HD, potem pikselowymi"),e("div","","6–8   Aury mieszane, identyczne i mieszane z ramkami"),e("div","note","Możesz chodzić po tej samej mapie. Zostaw panel otwarty na ok. 3 min 25 s. Symulacja włączy się sama."));let f=e("div","test-info");f.setAttribute("role","status");let g=e("div","phase"),v=e("div","population"),P=e("progress","progress");P.max=1,P.setAttribute("aria-label","Postęp serii");let k=t("action primary","Rozpocznij test","Uruchom lub zatrzymaj serię");k.id="compare";let z=e("div","results"),l=e("div","note"),u=t("action","Kopiuj raport","Skopiuj wyniki wszystkich prób bez danych graczy");u.id="copy-result";let y=e("textarea","report");y.setAttribute("aria-label","Wyniki do skopiowania"),y.readOnly=!0,y.rows=5,y.hidden=!0,d.append(m,f,g,v,P,u,y,z,l,k);let M=null;function T(){let I=(r,E,S,o)=>{z.append(e("span","",r),e("b","",E),e("b","",S),e("b","",o))};z.replaceChildren(),I("Próba","Osób","FPS bez → z","JS (ms)");let L=new Set;for(let{number:r,title:E,result:S,skipped:o}of b.rows){let p=r+". "+E;S?(I(p+(S.changed?" *":""),Oe(S),H(S.off.fps)+" → "+H(S.on.fps),H(S.on.ms,2)),S.changed&&L.add("* Zmiana składu lub tempa aur.")):(I(p,"–","pominięto","–"),L.add(o))}l.textContent=[...L].join(" "),y.value=xn(b,h),y.hidden=!0,u.textContent="Kopiuj raport",M=b.rows}return k.addEventListener("click",()=>{b.running?a.cancel():(y.hidden=!0,a.begin()),s(),i()}),u.addEventListener("click",async()=>{let I=M;try{await c.navigator.clipboard.writeText(y.value),I===M&&!b.running&&(u.textContent="Skopiowano")}catch{if(I!==M||b.running)return;y.hidden=!1,u.textContent="Zaznaczono · skopiuj Ctrl+C",i(),y.select()}}),function(L){let r=b.running,E=!r&&b.rows.length>0;m.hidden=r||E,P.hidden=g.hidden=v.hidden=!r,z.hidden=u.hidden=l.hidden=!E,k.disabled=!r&&(!L.connected||L.fault),k.textContent=r?"Przerwij test":E?"Powtórz test":"Rozpocznij test",f.hidden=!r&&!E&&!b.reason&&!k.disabled,r?(f.textContent="Próba "+(b.rows.length+1)+" / "+b.total+" · "+b.title,g.textContent=b.phase,v.textContent=b.people===null?"Wykrywanie postaci…":"Ostatnio z aurą  "+b.people+"  ·  Ty "+b.own+"  ·  Inni "+(b.people-b.own)+" · Wzory "+b.patterns,P.value=b.progress):E?(f.textContent=b.reason||"Ukończone próby  "+b.rows.filter(S=>S.result).length+" / "+b.total,M!==b.rows&&T()):f.textContent=b.reason||(L.fault?"Sprawdź błąd renderowania.":"Oczekiwanie na mapę.")}}var wn=["Pełne","Zrównoważone","Oszczędne"];function Kt({root:e,el:t,button:i,layout:a,stats:h,comparison:c,version:s,win:d,setStatus:b}){let m=c.state,f=[t("div"),t("div"),t("div")],[g,v,P]=f,k={};function z(r,E){for(let[S,o]of Object.entries(E)){let p=t("div","metric"),A=t("b","","—");A.dataset.metric=S,p.append(t("span","",o),A),r.append(p),k[S]=A}}z(g,{fps:"Klatki klienta / s",ms:"Obsługa aur / klatkę",drawn:"Rysowane / wybrane",people:"Z aurą · Ty + inni",level:"Tempo innych aur",groups:"Różne aury",hdMs:"HD",pixelMs:"Pikselowe",sceneMs:"Obsługa sceny",p95:"Czas klatki P95",worst:"Najdłuższa klatka",stalls:"Klatki ≥50 ms",skipped:"Poza ekranem"}),g.append(t("div","note","P95 oznacza czas, w którym mieści się 95% klatek klienta. Pomiary JS nie obejmują pracy GPU.")),z(v,{total:"Łącznie · szacunek",decoded:"Grafiki HD",hdBytes:"Bufory HD",pixelBytes:"Pikselowe i obrysy",labelBytes:"Ramki nicków",textures:"Wzory HD w pamięci",buffers:"Zestawy buforów",loading:"Wczytywane",errors:"Błędy zasobów"}),v.append(t("div","note","Szacunek obejmuje zdekodowane grafiki i zachowane bufory Canvas. Nie uwzględnia kopii przeglądarki ani GPU."));let l=Gt({el:t,button:i,layout:a,comparison:c,version:s,win:d,setStatus:b,test:P});function u(r){return r.decoded+r.hdBytes+r.pixelBytes+r.labelBytes}let y=0;function M(){if(e.hidden||e.closest(".panel")?.hidden)return;let r=h();if(y===2){l(r);return}let E=y===0?{fps:H(r.fps),ms:Q(r.ms),drawn:r.painted+" / "+r.visible,people:r.painted+" ("+r.own+" + "+(r.painted-r.own)+")",groups:r.paintedGroups,level:wn[r.level],skipped:r.skipped,hdMs:Q(r.hdMs),pixelMs:Q(r.pixelMs),sceneMs:Q(r.sceneMs),p95:Q(r.p95),worst:Q(r.worst),stalls:r.stalls}:{total:oe(u(r)),decoded:oe(r.decoded),hdBytes:oe(r.hdBytes),pixelBytes:oe(r.pixelBytes),labelBytes:oe(r.labelBytes),textures:r.textures,buffers:r.buffers,loading:r.loading,errors:r.errors};y===0&&(k.hdMs.previousElementSibling.textContent="HD ("+r.paintedHD+")",k.pixelMs.previousElementSibling.textContent="Pikselowe ("+(r.painted-r.paintedHD)+")",k.level.classList.toggle("warning",r.level===2),k.stalls.classList.toggle("warning",r.stalls>0));for(let[S,o]of Object.entries(E))k[S].textContent!==String(o)&&(k[S].textContent=o)}let T=t("div","diagnostic-nav"),I=["Na żywo","Pamięć","Test A/B"].map((r,E)=>{let S=i("section-button",r,r);return S.addEventListener("click",()=>{E!==2&&m.running&&(c.cancel(),b()),L(E),M(),a()}),T.append(S),S});function L(r){y=r,f.forEach((E,S)=>{E.hidden=S!==y,I[S].setAttribute("aria-pressed",String(S===y))})}return e.append(T,...f),L(0),M}function Jt({panel:e,el:t,button:i,head:a,fields:h,foot:c,state:s,layout:d,shuffle:b,change:m,stats:f,comparison:g,version:v,win:P,setStatus:k}){let z=t("div","tabs"),l=t("div"),u=t("div"),y=t("div");l.append(...h);let M=t("input");M.type="checkbox",M.id="simulate";let T=t("label","check");T.htmlFor=M.id,T.append(M,t("span","","Symuluj aury innych graczy"));let I=t("fieldset","sim-controls"),L=t("input");L.type="range",L.min="1",L.max="201",L.value=L.max,L.id="limit";let r=t("label");r.htmlFor=L.id;let E=t("select");E.id="sim-mode";let S=t("label","","Dobór aur");S.htmlFor=E.id;for(let[w,B]of[["mixed","Losowe • wszystkie"],["pixel","Losowe • pikselowe"],["hd","Losowe • HD"],["same","Taka jak moja"]]){let R=t("option","",B);R.value=w,E.append(R)}let o=i("action","Losuj ponownie","Zmień lokalne przypisania"),p=()=>{let w=L.value===L.max;s.others=M.checked?w?1/0:Number(L.value):0,s.mode=E.value,I.disabled=!M.checked,r.textContent=w?"Wszyscy widoczni gracze":"Limit innych graczy: "+L.value,L.setAttribute("aria-valuetext",r.textContent),o.disabled=s.mode==="same"},A=()=>{p(),m()};M.addEventListener("change",A),L.addEventListener("input",A),E.addEventListener("change",A),o.addEventListener("click",()=>{b(),m()}),I.append(S,E,r,L,o),u.append(T,I,t("div","note","Tylko na Twoim ekranie. Po odświeżeniu gry symulacja jest wyłączona.")),p();let j=Kt({root:y,el:t,button:i,layout:d,stats:f,comparison:g,version:v,win:P,setStatus:k}),n=[l,u,y],x=["Aury","Symulacja","Diagnostyka"].map((w,B)=>{let R=i("tab",w,w);return R.addEventListener("click",()=>{N(B),d()}),z.append(R),R});function N(w){w!==2&&g.state.running&&(g.cancel(),k()),n.forEach((B,R)=>{B.hidden=R!==w,x[R].setAttribute("aria-pressed",String(R===w))}),j()}return e.append(a,z,...n,...c),N(0),j}function Vt({win:e,doc:t,version:i,state:a,save:h,groups:c,catalog:s,refreshNick:d,change:b,resetError:m,shuffle:f,stats:g,comparison:v,readStatus:P}){let k=(O,C,F)=>Math.max(C,Math.min(F,O)),z=()=>a.nick&&s.has(a.id),l,u,y,M,T,I,L,r,E,S,o,p,A,j;function n(){if(!M)return;let{text:O,error:C}=P();M.textContent=O,A&&(A.hidden=!C),j?.()}function x(O,C="",F=""){let U=t.createElement(O);return C&&(U.className=C),F&&(U.textContent=F),U}function N(O,C,F){let U=x("button",O,C);return U.type="button",U.title=F,U}function w(O,C,F,U,D,G){return{x:Math.round(k(O,0,Math.max(0,D-F))),y:Math.round(k(C,0,Math.max(0,G-U)))}}function B(O=a.pos){if(!l?.isConnected||a.hidden)return;let C=y.getBoundingClientRect(),F=e.innerWidth,U=e.innerHeight,D=w(O?.x??14,O?.y??Math.max(0,U-C.height-94),C.width,C.height,F,U);if(l.style.left=D.x+"px",l.style.top=D.y+"px",a.open){u.style.maxWidth=Math.max(80,F-8)+"px",u.style.maxHeight="none";let G=Math.max(0,D.y-7),ae=Math.max(0,U-D.y-C.height-7),_=G>=u.scrollHeight||G>=ae;u.style.top=_?"auto":"calc(100% + 7px)",u.style.bottom=_?"calc(100% + 7px)":"auto",u.style.maxHeight=Math.max(0,_?G:ae)+"px",u.style.left=Math.min(0,F-D.x-u.getBoundingClientRect().width-4)+"px"}return D}function R(O,C=!0){O||v.cancel(),a.open=!!O,u.hidden=!a.open,y.setAttribute("aria-expanded",String(a.open)),a.open&&n(),B(),C&&h()}function V(O){O&&v.cancel(),a.hidden=!!O,l.hidden=a.hidden,a.hidden&&(a.open=!1),u.hidden=!a.open,y.setAttribute("aria-expanded",String(a.open)),B(),h()}function K(O){let C=null,F=!1,U=D=>{if(!(!C||C.id!==D.pointerId)){if(F){let G=y.getBoundingClientRect();a.pos={x:G.left,y:G.top},h()}C=null,O.hasPointerCapture?.(D.pointerId)&&O.releasePointerCapture(D.pointerId)}};O.addEventListener("pointerdown",D=>{if(F=!1,D.button!==0||D.isPrimary===!1||D.target.closest?.("button,input,select")&&D.target!==O)return;let G=y.getBoundingClientRect();C={id:D.pointerId,x:D.clientX,y:D.clientY,left:G.left,top:G.top},O.setPointerCapture?.(D.pointerId)}),O.addEventListener("pointermove",D=>{if(!C||C.id!==D.pointerId)return;let G=D.clientX-C.x,ae=D.clientY-C.y;!F&&Math.hypot(G,ae)<5||(F=!0,B({x:C.left+G,y:C.top+ae}),D.preventDefault())});for(let D of["pointerup","pointercancel","lostpointercapture"])O.addEventListener(D,U);return()=>{let D=F;return F=!1,D}}function ne(O,C=!1){let F=s.get(a.id)?.kind==="hd";if(I.hidden=!s.has(a.id),r.hidden=r.disabled=L.hidden=L.disabled=F||I.hidden,F){E.textContent="Stała wielkość HD · "+70+"%",r.value=String(70);return}I.hidden||(a.scale=k(Number(O)||100,65,145),E.textContent="Wielkość: "+a.scale+"%",r.value=String(a.scale),C&&h())}function Z(){S.value=a.id,ne(a.scale),o.checked=a.nick,T.checked=a.mapNick,T.disabled=!z(),p.label.hidden=!z()||!a.mapNick,p.input.checked=a.below,b(),l.style.setProperty("--al-accent",s.get(a.id)?.c||"#a68a56"),n()}function pe(){l&&(a.pos=null,V(!1),R(!0),B(),h())}function me(){if(l?.isConnected)return;l=x("div"),l.id="doiua-aura-lab",l.style.cssText="position:fixed;left:0;top:0;z-index:2147482000;pointer-events:none;width:max-content;--al-accent:#a68a56;";let O=l.attachShadow({mode:"open"}),C=x("style");C.textContent=Ut+Zt,u=x("section","panel");let F=x("div","head");F.title="Przeciągnij, aby przesunąć panel";let U=x("strong","","Aura Lab · "+i),D=N("close","×","Zamknij panel");D.setAttribute("aria-label","Zamknij panel"),F.append(U,D);let G=x("label","","Aura");G.htmlFor="aura-select",S=x("select"),S.id="aura-select";let ae=x("option","","Brak aury");ae.value="none",S.append(ae);for(let[Y,ce]of c){let ge=x("optgroup");ge.label=Y;for(let ke of ce){let Je=x("option","",ke.name);Je.value=ke.id,ge.append(Je)}S.append(ge)}I=x("div","size"),E=x("label"),E.htmlFor="aura-size",L=N("reset","100%","Przywróć wielkość 100%"),I.append(E,L),r=x("input"),r.type="range",r.id="aura-size",r.min="65",r.max="145",r.step="5";let _=(Y,ce=!1)=>{let ge=x("label","check"+(ce?" sub":"")),ke=x("input");return ke.type="checkbox",ge.append(ke,t.createTextNode(Y)),{label:ge,input:ke}},q=_("Animowany nick"),ee=_("Nick na mapie",!0);o=q.input,T=ee.input,p=_("Ramka pod aurą",!0),p.input.addEventListener("change",()=>{a.below=p.input.checked,h()}),M=x("div","status"),M.setAttribute("role","status");let W=x("div","note","Podgląd lokalny • bez zmian na serwerze"),ie=N("reset","Przywróć pozycję panelu","Przywróć pozycję panelu");y=N("toggle","✦ Aury","Kliknij, aby otworzyć lub zamknąć. Przeciągnij, aby przesunąć."),D.addEventListener("click",()=>R(!1)),K(F);let we=K(y);y.addEventListener("click",Y=>{Y.detail!==0&&we()||R(!a.open)}),ie.addEventListener("click",pe),L.addEventListener("click",()=>ne(100,!0)),S.addEventListener("change",()=>{a.id=s.has(S.value)?S.value:"none",m(),h(),Z(),B(),d()}),r.addEventListener("input",()=>ne(r.value)),r.addEventListener("change",h),o.addEventListener("change",()=>{a.nick=o.checked,h(),Z(),B(),d()}),T.addEventListener("change",()=>{a.mapNick=T.checked,h(),Z(),B()});for(let Y of["click","pointerdown","pointermove","pointerup","pointercancel","mousedown","mouseup","dblclick","contextmenu","wheel","keydown","keyup"])O.addEventListener(Y,ce=>ce.stopPropagation());A=N("action","Spróbuj ponownie","Ponów wczytywanie efektu"),A.addEventListener("click",()=>{m(),b(),n()}),j=Jt({panel:u,el:x,button:N,head:F,fields:[G,S,I,r,q.label,ee.label,p.label],foot:[M,A,W,ie],state:a,layout:B,shuffle:f,change:b,stats:g,comparison:v,version:i,win:e,setStatus:n}),O.append(C,y,u),t.documentElement.append(l),Z(),l.hidden=a.hidden,R(a.open&&!a.hidden,!1),B()}function We(){me(),a.hidden?(V(!1),R(!0)):R(!a.open)}return{build:me,openMenu:We,toggleHidden(){me(),V(!a.hidden)},reset(){me(),pe()},layout:()=>B(),setStatus:n,dispose(){l?.remove()}}}function Yt(e){async function t(i,a,h,c,s){let d=await e("assets/"+i+"/"+a+".webp",s);s.throwIfAborted();let b=URL.createObjectURL(new Blob([d],{type:"image/webp"}));try{let m=new Image;if(m.src=b,await m.decode(),s.throwIfAborted(),m.naturalWidth!==h||m.naturalHeight!==c)throw Error("Nieprawidłowy rozmiar WebP");return m}finally{URL.revokeObjectURL(b)}}return async(i,a,h=!0,c)=>{let s=ve[i.style],[d,b]=await Promise.all([c?.art??t(i.id,"aura",s.art,s.art,a),c?.name??(h?t(i.id,"name",s.name,s.height,a):null)]);return{art:d,name:b}}}var Ke=[!1,!0,!0,!1],Xt=6e3,gn=1e3;function $t(e,t){let i={running:!1,reason:"",result:null},a,h,c,s,d,b,m,f=[ue(),ue()],g=[ue(),ue()];function v(u="Przerwano test."){i.running&&(i.running=!1,i.reason=u,a=null,d=b=null)}function P(u={},y=e()){i.context=u,a=null,c=null,s=m=0,h=y;for(let M of[...f,...g])M.reset();d=ue(),b=ue(),Object.assign(i,{running:!0,result:null,reason:"",step:1,on:!1,progress:0})}function k(u=e()){i.running&&(u<h||u-h>2500)&&v("Przerwa w rysowaniu mapy. Powtórz test.")}function z(u,y,M,T,I,L){if(k(u),!i.running)return!0;let r=y.hero,E=r?.rx??r?.d?.x,S=r?.ry??r?.d?.y,o=T.paintedGroups??T.groups,p=T.paintedSignature??T.signature,A=T.painted??T.drawn,j=T.paintedHD??T.hd;if(!a)return!A||!i.context.crowd&&T.drawn!==T.visible?(v("Poczekaj na wczytanie efektów."),!0):(a={hero:r?.d?.id,x:E,y:S,width:M?.width,height:M?.height,zoom:L,min:1/0,max:0,total:0,memoryTotal:0,memoryPeak:0,cachedPeak:0,draws:0,generated:0,groups:o,groupMin:1/0,groupMax:0,groupTotal:0,hd:j,pixel:A-j,level:T.level,signature:p,changed:A!==T.visible},c=h=u,!1);let n=a;if(r?.d?.id!==n.hero||n.zoom!==L||M?.width!==n.width||M?.height!==n.height)return v("Zmieniono postać lub widok mapy."),!0;let x=Number.isFinite(E)&&Number.isFinite(S)&&Number.isFinite(n.x)&&Number.isFinite(n.y)&&(n.x!==E||n.y!==S);if(n.x=E,n.y=S,i.on){if(!A||!i.context.crowd&&T.drawn!==T.visible)return v("Zmieniła się dostępność aur. Poczekaj na wczytanie efektów."),!0;(A!==T.visible||n.groups!==o||n.hd!==j||n.pixel!==A-j||n.signature!==p||n.level!==T.level)&&(n.changed=!0)}if(h-c>=gn&&u>h){if(i.on&&(n.min=Math.min(n.min,A),n.max=Math.max(n.max,A),n.total+=A,n.groupMin=Math.min(n.groupMin,o),n.groupMax=Math.max(n.groupMax,o),n.groupTotal+=o,n.draws+=T.layerDraws??0,n.generated+=T.generated??0,t)){let{total:N,cached:w}=t(T);n.memoryTotal+=N,n.memoryPeak=Math.max(n.memoryPeak,N),n.cachedPeak=Math.max(n.cachedPeak,w)}(x?f:g)[Number(i.on)].add(u-h,i.on?I:null),(i.on?d:b).add(u-h,i.on?I:null),m++}if(h=u,u-c>=Xt){if(m<10)return v("Za mało klatek do porównania. Powtórz test."),!0;if(c=u,m=0,++s===Ke.length){let{min:N,max:w,groups:B,hd:R,pixel:V,level:K,changed:ne}=n,Z=d.summary();return i.result={context:i.context,zoom:n.zoom,signature:n.signature,off:b.summary(),on:Z,average:n.total/Z.frames,layers:{draws:n.draws,generated:n.generated,reused:n.draws-n.generated},memory:t?{average:n.memoryTotal/Z.frames,peak:n.memoryPeak,cachedPeak:n.cachedPeak}:null,patterns:{min:n.groupMin,max:n.groupMax,average:n.groupTotal/Z.frames},moving:{off:f[0].summary(),on:f[1].summary()},still:{off:g[0].summary(),on:g[1].summary()},min:N,max:w,groups:B,hd:R,pixel:V,level:K,changed:ne},i.running=!1,a=d=b=null,!0}i.step=s+1,i.on=Ke[s]}return i.progress=(s+(u-c)/Xt)/Ke.length,i.on}function l(u){let y=i.result;y&&(y.hd!==u.hd||y.pixel!==u.pixel||y.groups!==u.groups||y.signature!==u.signature||u.drawn!==u.visible)&&(y.changed=!0)}return{state:i,begin:P,next:z,cancel:v,check:k,confirm:l}}var Ht=[["HD "+70+"%","hd",70],["HD z ramką","hd",70,!1,!0],["Pikselowa 100%","pixel",100],["Grupa HD","hd",70,!0],["Grupa pikselowa","pixel",100,!0],["Mieszane","mixed",100,!0],["Ta sama HD","same",70,!0],["Mix z ramkami","mixed",100,!0,!0]];function kn(e,t){let i=e.get(t),a=i?.kind==="hd"?i:e.get("abyss"),h=i?.kind==="pixel"?i:e.get("p01");function c(z){let l=[...e.values()].filter(u=>u.kind===z.kind&&u!==z);for(let u=l.length-1;u>0;u--){let y=Math.floor(Math.random()*(u+1));[l[u],l[y]]=[l[y],l[u]]}return[z,...l]}let s=c(a),d=c(h),b=Math.min(s.length,d.length);function m(){let z=new Map;return l=>{let u=l.d?.id??l.getId?.()??l;return z.has(u)||z.set(u,z.size+1),z.get(u)}}let f=m(),g=m(),v=z=>s[f(z)%b],P=z=>d[f(z)%b];function k(z){let l=g(z);return l%2?d[(l-1)/2%d.length]:s[l/2%s.length]}return Ht.map(([z,l,u,y=!1,M=!1],T)=>{let I=l==="pixel"?h:a,L=l==="mixed"?k:l==="hd"?v:P;return{number:T+1,title:z,hero:I,mode:l,scale:u,crowd:y,nick:M,mapNick:M,resolve(r,E){return E||l==="same"?I:y?L(r,!1):void 0}}})}function vn(e,t,i){return[e.hero?.d?.id,t?.width,t?.height,i]}function Qt(e,t){return t.selfDrawn?e.crowd&&t.drawn<2?"Brak innych widocznych graczy.":e.mode==="mixed"&&(!t.hd||!t.pixel)?"W grupie brakuje jednego rodzaju aury.":e.mapNick&&!t.names?"Brak ramek nicków.":"":"Brak widocznej własnej postaci."}function en({now:e,catalog:t,settings:i,runtime:a}){function h(o){let p=a.stats(),A=p.pixelBytes+p.hdBytes+o.labelBytes;return{total:p.activeDecoded+A,cached:(p.decoded??p.activeDecoded)+A,buffers:p.buffers}}let c=$t(e,h),s={running:!1,rows:[],reason:"",progress:0,total:Ht.length},d,b,m,f,g,v,P,k,z,l,u;function y(o="Przerwano serię."){s.running&&(c.cancel(),s.running=!1,s.reason=o,f=m=g=z=null)}function M(o=!1){d=b=null,P=k=u=null,z=null,o||(l=0),s.progress=s.rows.length/s.total,f=m[s.rows.length],s.title=f.title,s.people=null,s.patterns=0,s.phase=o?"Ponowne przygotowanie":"Przygotowanie",s.measuring=!1}function T(){s.running||(m=kn(t,i.id),g=null,v=e(),Object.assign(s,{running:!0,reason:"",rows:[]}),M())}function I(o){s.rows.push({number:f.number,title:f.title,...o}),s.rows.length===s.total?(y(""),s.progress=1):M()}function L(o){return c.cancel(),I({skipped:o}),!0}function r(o=e()){s.running&&(o<v||o-v>2500)&&y("Przerwa w rysowaniu mapy. Seria zatrzymana.")}function E(o,p,A,j,n,x){if(r(o),!s.running)return!0;if(v=o,!g)g=vn(p,A,x);else if(p.hero?.d?.id!==g[0]||A?.width!==g[1]||A?.height!==g[2]||x!==g[3])return y("Zmieniono postać lub powiększenie albo rozmiar mapy. Seria zatrzymana."),!0;if(P===null)return P=o,!0;let N=j.painted??j.drawn,w=j.own??Number(j.selfDrawn);if((!s.measuring||c.state.on)&&(s.people=N,s.patterns=j.paintedGroups??j.groups,s.own=w),a.hasErrors())return L("Nie udało się wczytać grafik.");if(s.measuring){if(c.state.on&&!w)return c.cancel(),l++===0?(M(!0),!0):L("Brak widocznej własnej postaci.")}else{if(o-P>3e4)return L("Przekroczono czas przygotowania.");let R=w?f.crowd&&N<2?"Brak innych widocznych graczy.":Qt(f,j):"Brak widocznej własnej postaci.";d&&(j.signature!==d.signature||j.visible!==d.visible)&&(b=o),d={signature:j.signature,visible:j.visible};let V=f.crowd&&!R&&o-P>=4500&&b!==null&&o-b<2e3;if((j.drawn!==j.visible||a.loading())&&!V)return s.phase="Wczytywanie grafik",k=u=null,!0;if(R)return k=null,u??=o,o-u>=3e3?L(R):(s.phase=f.crowd?"Oczekiwanie na graczy":"Oczekiwanie na postać",!0);if(u=null,k??=o,s.phase="Rozgrzewanie buforów",o-k<1200)return!0;let K=h(j);c.begin({crowd:f.crowd,scale:Ee(f.hero,f.scale),mixed:f.mode==="mixed",mapLabels:f.mapNick,frames:j.names,hero:f.hero.name,buffers:K.buffers,total:K.total,labelBytes:j.labelBytes},o),s.measuring=!0}let B=c.next(o,p,A,j,n,x);if(c.state.running)s.phase="Etap "+c.state.step+" / 4 · "+(c.state.on?"z aurami":"bez aur")+" · "+Math.ceil(24*(1-c.state.progress))+" s",s.progress=(s.rows.length+c.state.progress)/s.total;else if(c.state.result)z=c.state.result;else return L(c.state.reason);return B}function S(o){if(z){if(f.crowd&&z.max<2){L("Brak innych widocznych graczy podczas pomiaru.");return}c.confirm(o),Qt(f,o)&&(z.changed=!0),I({result:z})}}return{state:s,begin:T,next:E,check:r,cancel:y,confirm:S,get profile(){return f}}}function tn(e,t){let i=1,a=new WeakMap,h=[...e.values()],c={mixed:h,pixel:h.filter(d=>d.kind==="pixel"),hd:h.filter(d=>d.kind==="hd")};function s(d,b){if(b||t.mode==="same")return e.get(t.id);if(!t.others)return;let m=c[t.mode]||h,f=d.d?.id??d.getId?.(),g=a.get(d);if(g&&g.key===f&&g.seed===i&&g.choices===m)return g.p;let v=String(f??""),P=i;for(let z of v)P=Math.imul(P^z.charCodeAt(0),16777619);let k=m[(P>>>0)%m.length];return a.set(d,{key:f,choices:m,seed:i,p:k}),k}return{resolve:s,shuffle(){i=Math.random()*4294967295>>>0}}}var zn="0.11.0";function Na(e){let t=e.client,i=t.document;if(t.__doiuaAuraLab)return;let a=new Map(Ce.map(w=>[w.id,w])),h=[["Aury HD",Ce.filter(w=>w.kind==="hd")],["Aury pikselowe",Ce.filter(w=>w.kind==="pixel")]],c=(w,B,R)=>Math.max(B,Math.min(R,w)),s=e.load()||{},d={id:s.id==="none"||a.has(s.id)?s.id:"whisper",scale:c(Number(s.scale)||100,65,145),nick:s.nick!==!1,mapNick:s.mapNick!==!1,below:s.below!==!1,open:s.open===!0,hidden:s.hidden===!0,pos:Number.isFinite(s.pos?.x)&&Number.isFinite(s.pos?.y)?{x:s.pos.x,y:s.pos.y}:null},b=()=>{try{let{id:w,scale:B,nick:R,mapNick:V,below:K,open:ne,hidden:Z,pos:pe}=d;e.save({id:w,scale:B,nick:R,mapNick:V,below:K,open:ne,hidden:Z,pos:pe})}catch(w){console.warn("[Aura Lab] Zapis:",w)}};d.others=0,d.mode="mixed";let m=null,f=null,g=null,v=null,P=null,k=!1,z=!1,l,u,y=[],M=qt({win:t,doc:i,state:d,catalog:a,getEngine:()=>f}),T=tn(a,d),I=Ct({loadModule:e.loadModule,loadPair:e.loadPair??Yt(e.read),notify:()=>l?.setStatus()}),L=en({now:()=>t.performance.now(),catalog:a,settings:d,runtime:I}),r=_t({comparison:L,runtime:I,now:()=>t.performance.now(),resolve:T.resolve,maxOthers:()=>d.others,getCanvas:()=>m,settings:d,onError:E});function E(w,B){L.cancel("Błąd renderowania. Sprawdź zasoby."),z||console.error("[Aura Lab]",B?.id,w),z=!0,l.setStatus()}function S(){let w=a.get(d.id);return z?{error:!0,text:"Błąd renderowania efektu."}:L.state.running?{text:"Trwa porównanie wydajności."}:f?I.hasErrors()?{error:!0,text:"Nie udało się wczytać części efektów."}:w?!I.ready(w)||d.nick&&d.mapNick&&!I.nameReady(w)?{text:"Wczytywanie aury…"}:{text:d.others?"Podgląd i symulacja aktywne.":"Podgląd aktywny."}:{text:d.others?"Symulacja aktywna.":"Aura wyłączona."}:{text:"Oczekiwanie na klienta NI…"}}function o(){L.cancel("Zmieniono ustawienia. Uruchom test ponownie."),r.clear(),!i.hidden&&f&&I.request([a.get(d.id)],d.nick&&d.mapNick),l?.setStatus()}l=Vt({win:t,doc:i,version:zn,state:d,save:b,groups:h,catalog:a,refreshNick:M.refreshNick,change:o,resetError:()=>{z=!1,r.retry()},shuffle:T.shuffle,comparison:L,stats:()=>({...r.metrics,...I.stats(),fault:z,connected:!!f}),readStatus:S});function p(){if(k||i.hidden||t.Engine!==f){r.clear();return}try{let w=L.state.running;r.draw(f),w&&L.confirm(r.metrics)}catch(w){r.clear(),E(w)}}function A(){try{g&&v&&g.removeCallbackFromEvent(v,p)}catch{}try{g&&P&&g.removeCallbackFromEvent(P,M.onTip)}catch{}let w=f;g=v=P=f=null,M.disconnectChat(),M.removeNick(),r.reset();try{w?.hero?.updateTip?.()}catch{}}function j(){let w=t.Engine,B=t.API;if(f&&(w!==f||B!==g)&&A(),!(!w?.allInit||!w.hero?.d?.id||!w.renderer?.add||!w.renderer?.getList||!w.apiData?.CALL_DRAW_ADD_TO_RENDERER||!B?.addCallbackToEvent||!B?.removeCallbackFromEvent)&&!(w===f&&B===g)){f=w,g=B,v=w.apiData.CALL_DRAW_ADD_TO_RENDERER;try{g.addCallbackToEvent(v,p),P=w.apiData.AFTER_CHARACTER_TIP_UPDATE||null,P&&g.addCallbackToEvent(P,M.onTip),z=!1,o(),M.refreshNick()}catch(R){A(),E(R)}}}function n(){i.hidden?r.pause(f?.hero):x()}function x(){if(!(k||i.hidden)){if(L.check(),m=i.querySelector("#GAME_CANVAS"),!m||!i.body){f&&A();return}if(l.build(),j(),f)try{M.connectChat(f)}catch(w){console.warn("[Aura Lab] Czat:",w)}M.syncNick(),l.setStatus()}}function N(){if(!k){k=!0,t.clearInterval(u),i.removeEventListener("visibilitychange",n),t.removeEventListener("resize",l.layout),t.removeEventListener("pagehide",N),A(),I.dispose(),M.dispose(),l.dispose();for(let w of y)e.unmenu?.(w);delete t.__doiuaAuraLab}}t.__doiuaAuraLab=!0;try{return e.menu&&(y.push(e.menu("Aura Lab: otwórz / zamknij panel",l.openMenu)),y.push(e.menu("Aura Lab: ukryj / pokaż przycisk",l.toggleHidden)),y.push(e.menu("Aura Lab: przywróć pozycję",l.reset))),i.addEventListener("visibilitychange",n),t.addEventListener("resize",l.layout),t.addEventListener("pagehide",N,{once:!0}),x(),u=t.setInterval(x,1e3),N}catch(w){throw N(),w}}export{Na as start,zn as version};
