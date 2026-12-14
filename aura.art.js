(function(root){
'use strict';
const TAU=Math.PI*2, W=144,H=144,X=72,Y=112;
const P=[
['abyss','Relikwiarz Otchłani','#a356f4','#f3d9ff','#aab0c9','#272039','#53446e','#7659a1'],
['astral','Astralna Korona','#e8b64e','#fff4ba','#e3c272','#192b58','#79613a','#869ed7'],
['blood','Krwawy Księżyc','#e7444e','#ffb29c','#b85c50','#380f20','#702332','#c44946'],
['dragon','Smocza Pieczęć','#32c996','#e7ffc1','#ebbc67','#123b35','#236f55','#8dbb75'],
['ice','Lodowy Władca','#64bfff','#e8fcff','#a7dafa','#163852','#326e9c','#498bdf'],
['time','Zegar Wieczności','#4be1d2','#eaffea','#d8ae68','#302b33','#8b683f','#6ab3a4'],
['phoenix','Feniks Odrodzenia','#ff8534','#fff0b0','#edb852','#4d1f24','#9f4128','#dc5841'],
['storm','Serce Burzy','#7189ff','#e1eaff','#a3b8ff','#22244e','#40559d','#8a59dc'],
['reaper','Żniwiarz Cieni','#b06ae4','#e3d4ff','#a1a0b7','#191521','#4d3e64','#715497'],
['grove','Pradawny Gaj','#86d66f','#e9ffc0','#d3c485','#243c2b','#54783c','#a8b768']
].map(([id,name,c,light,metal,dark,mid,alt])=>({id,name,c,light,metal,dark,mid,alt}));
const presets=Object.freeze(P.map(Object.freeze));
const hash=n=>{let f=Math.sin(n*127.1+311.7)*43758.5453;return f-Math.floor(f);};
const mix=(a,b,t)=>a+(b-a)*t;
const rgba=(hex,a)=>{let n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${n>>8&255},${n&255},${Math.max(0,Math.min(1,a))})`;};
function path(g,points,closed=false){g.beginPath();g.moveTo(points[0][0],points[0][1]);for(let i=1;i<points.length;i++)g.lineTo(points[i][0],points[i][1]);if(closed)g.closePath();}
function poly(g,pts,fill,stroke,width=1){path(g,pts,true);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke();}}
function lines(g,pts,col,w=1){path(g,pts);g.strokeStyle=col;g.lineWidth=w;g.stroke();}
function arc(g,x,y,rx,ry,col,w=1,a=0,b=TAU){g.beginPath();g.ellipse(x,y,rx,ry,0,a,b);g.strokeStyle=col;g.lineWidth=w;g.stroke();}
function disk(g,x,y,rx,ry,col){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fillStyle=col;g.fill();}
function px(g,x,y,col,w=1,h=w){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),w,h);}
function glow(g,x,y,rx,ry,col,alpha=.3){g.save();g.translate(x,y);g.scale(1,ry/rx);let grad=g.createRadialGradient(0,0,0,0,0,rx);grad.addColorStop(0,rgba(col,alpha));grad.addColorStop(.45,rgba(col,alpha*.5));grad.addColorStop(1,rgba(col,0));g.fillStyle=grad;g.fillRect(-rx,-rx,2*rx,2*rx);g.restore();}
function gem(g,x,y,r,p){poly(g,[[x,y-r],[x+r*.65,y],[x,y+r],[x-r*.65,y]],p.dark,p.metal,.7);poly(g,[[x,y-r],[x+r*.65,y],[x,y]],p.light);poly(g,[[x,y-r],[x-r*.65,y],[x,y]],p.c);poly(g,[[x,y],[x+r*.65,y],[x,y+r]],p.mid);px(g,x,y-1,p.light);}
function spark(g,x,y,r,p,alpha=1){g.save();g.globalAlpha=alpha;poly(g,[[x,y-r],[x+1,y-1],[x+r*.7,y],[x+1,y+1],[x,y+r],[x-1,y+1],[x-r*.7,y],[x-1,y-1]],p.c);px(g,x,y,p.light);g.restore();}
function glyph(g,x,y,a,k,p){g.save();g.translate(x,y);g.rotate(a);const list=[[[-2,2],[0,-3],[2,2],[-2,2]],[[-2,-3],[2,0],[-2,3],[-2,-3]],[[0,-3],[0,3]],[[-2,-2],[2,-2],[0,3],[-2,-2]]];lines(g,list[k%4],p.light,.7);if(k%2===0)lines(g,[[-2,0],[2,0]],p.light,.7);g.restore();}
function filigree(g,pts,p,w=4){lines(g,pts,p.dark,w+2.6);lines(g,pts,p.mid,w);lines(g,pts,p.metal,w*.55);lines(g,pts.map(([x,y])=>[x-.6,y-.7]),p.light,.65);}
function crystal(g,x,y,h,w,a,p){g.save();g.translate(x,y);g.rotate(a);let pts=[[0,-h],[w*.58,-h*.46],[w*.44,-h*.08],[0,2],[-w*.52,-h*.1],[-w*.63,-h*.48]];poly(g,pts,p.dark,p.dark,1.8);poly(g,[[0,-h],[w*.58,-h*.46],[1,-h*.3]],p.light);poly(g,[[0,-h],[-w*.63,-h*.48],[1,-h*.3]],p.c);poly(g,[[1,-h*.3],[w*.58,-h*.46],[w*.44,-h*.08],[0,2]],p.mid);poly(g,[[1,-h*.3],[-w*.63,-h*.48],[-w*.52,-h*.1],[0,2]],p.alt);lines(g,[[0,-h],[1,-h*.3],[0,2]],p.light,.8);lines(g,[[-w*.55,-h*.45],[-w*.29,-h*.32]],p.metal,.7);for(let i=0;i<5;i++){let f=hash(i+Math.round(h)*5);px(g,Math.round((hash(i+40)-.5)*w*.55),-h*(.15+.6*f),rgba(p.light,.38));}g.restore();}
function ring(g,p,t,front,rx,ry,kind='arcane'){
 let a=front?0:Math.PI,b=a+Math.PI;if(!front)glow(g,0,1,rx+7,ry+8,p.c,.28);
 arc(g,0,0,rx,ry,p.dark,5,a,b);arc(g,0,0,rx,ry,p.mid,3,a,b);arc(g,0,-.7,rx,ry,p.metal,1.1,a,b);arc(g,0,0,rx-5,ry-2,p.c,1,a,b);
 for(let i=0;i<16;i++){let q=i*TAU/16+t*.16,s=Math.sin(q);if((s>=0)!==front)continue;let x=Math.cos(q)*(rx-2),y=s*(ry-.9);if(i%4===0)gem(g,x,y,2.4,p);else glyph(g,x,y,q+Math.PI/2,i,p);}
 if(kind==='stars')for(let i=0;i<6;i++){let q=i*TAU/6,s=Math.sin(q);if((s>=0)!==front)continue;spark(g,Math.cos(q)*(rx+3),s*(ry+1),2.6,p);}
 if(front)gem(g,0,ry+1,4,p);
}
function ground(g,p,t,front,style){
 let a=front?0:Math.PI,b=a+Math.PI;
 if(style==='arcane'||style==='stars'||style==='clock')return ring(g,p,t,front,style==='clock'?37:36,style==='clock'?11:10,style);
 if(!front)glow(g,0,1,44,16,p.c,.34);
 for(let i=0;i<12;i++){let q=i*TAU/12+t*.13,s=Math.sin(q);if((s>=0)!==front)continue;let x=Math.cos(q)*35,y=s*10;
  if(style==='ice'){crystal(g,x,y,5+hash(i+15)*5,3,Math.cos(q)*.7,p);}
  else if(style==='vine'){poly(g,[[x-4,y],[x,y-3],[x+5,y],[x+1,y+2]],p.mid,p.dark,.6);lines(g,[[x-3,y],[x+4,y]],p.light,.5);}
  else if(style==='storm'){lines(g,[[x-4,y+1],[x-1,y-1],[x+1,y+2],[x+5,y]],p.c,1.4);}
  else if(style==='blood'){poly(g,[[x-4,y],[x,y-3],[x+5,y],[x,y+2]],p.dark,p.mid,.6);px(g,x,y,p.c,2,1);}
  else if(style==='shadow'){poly(g,[[x-5,y],[x+1,y-4],[x+6,y-1],[x,y+1]],p.dark,p.mid,.65);}
  else{let h=4+hash(i+9)*5+Math.sin(t*5+i)*2;poly(g,[[x-3,y],[x-1,y-h*.5],[x+1,y-h],[x+3,y-1],[x+2,y+2]],p.mid,p.dark,.6);lines(g,[[x,y+1],[x+1,y-h*.5]],p.c,1);}
 }
 arc(g,0,0,34,10,rgba(p.c,.7),1,a,b);arc(g,0,0,40,13,rgba(p.c,.2),.75,a,b);
}
function motes(g,p,t,front,kind,count=22){
 let seed=presets.indexOf(p)*101;
 for(let i=0;i<count;i++){let k=i+seed,age=(hash(k)+t*(.13+hash(k+23)*.16))%1,q=hash(k+9)*TAU+t*(.24+hash(k+61)*.27);if((Math.sin(q)>0)!==front)continue;let x=Math.cos(q)*(24+hash(k+33)*18)*(1-age*.19),y=-age*79+Math.sin(q)*8;let alpha=Math.sin(age*Math.PI)*(.45+hash(k+7)*.5);if(front&&Math.abs(x)<15&&y>-46&&y<-5)continue;
 g.save();g.globalAlpha=alpha;if(kind==='stars'||i%8===0)spark(g,x,y,1.5+hash(k)*1.5,p);else if(kind==='ice')poly(g,[[x,y-2],[x+1.5,y],[x,y+2],[x-1,y]],p.light);else if(kind==='vine')poly(g,[[x,y],[x+3,y-2],[x+2,y+1]],p.c);else{px(g,x,y,i%3?p.c:p.light,i%5?1:2);if(kind==='fire'&&i%3===0)px(g,x-.5,y+2,rgba(p.alt,.6));}g.restore();}
}
function relic(g,p,t,front){
 ground(g,p,t,front,'arcane');
 if(!front){glow(g,0,-39,40,47,p.c,.27);let pts=[[-25,-8],[-32,-24],[-32,-49],[-23,-65],[-10,-76],[0,-82],[10,-76],[23,-65],[32,-49],[32,-24],[25,-8]];filigree(g,pts,p,5);lines(g,pts.map(([x,y])=>[x*.85,(y+40)*.87-40]),rgba(p.c,.9),1.2);for(let s of [-1,1]){for(let i=0;i<4;i++){let y=-19-i*12,x=s*(i===3?25:32);poly(g,[[x-s*2,y+4],[x+s*7,y-3],[x+s*2,y-9],[x-s*3,y-4]],p.mid,p.dark,.8);lines(g,[[x-s*2,y+3],[x+s*5,y-3]],p.metal,1);glyph(g,s*28,-22-i*11,s*.15,i,p);}}
  gem(g,0,-81+Math.sin(t*1.6),7,p);for(let i=0;i<7;i++){let q=i*TAU/7+t*.18,x=40*Math.cos(q),y=-39+Math.sin(q)*23;if(Math.sin(q)<0)crystal(g,x,y,10+i%3*3,7,Math.cos(q)*.75,p);}}
 else{for(let i=0;i<7;i++){let q=i*TAU/7+t*.18,x=40*Math.cos(q);if(Math.sin(q)>=0&&Math.abs(x)>19)crystal(g,x,-24+Math.sin(q)*13,10+i%3*3,7,Math.cos(q)*.75,p);}for(let s of [-1,1]){gem(g,s*29,3,4,p);lines(g,[[s*30,2],[s*22,8],[s*16,6]],p.metal,1);}}
 motes(g,p,t,front,'arcane');
}
function crown(g,p,t){let y=-75+Math.sin(t*1.4)*1.2;g.save();g.translate(0,y);glow(g,0,0,24,11,p.c,.31);let pts=[[-16,-3],[-12,8],[12,8],[16,-3],[8,1],[5,-9],[0,-3],[-5,-9],[-8,1]];poly(g,pts,p.mid,p.dark,1.8);poly(g,pts.map(([x,y])=>[x*.94,y*.83]),p.metal);poly(g,[[-12,4],[12,4],[10,7],[-10,7]],p.mid,p.light,.65);for(let i=-1;i<=1;i++)gem(g,i*7,1,3,p);lines(g,[[-13,-1],[-8,3],[-5,-6],[0,-1],[5,-6],[8,3],[13,-1]],p.light,.8);spark(g,0,-8,3.8,p);g.restore();}
function orbit(g,p,t,front,rx=36,ry=12,y=-32){g.save();g.translate(0,y);g.rotate(-.25);let a=front?0:Math.PI;arc(g,0,0,rx,ry,rgba(p.c,.26),3.7,a,a+Math.PI);arc(g,0,0,rx,ry,p.metal,1,a,a+Math.PI);for(let i=0;i<3;i++){let q=t*.8+i*TAU/3;if((Math.sin(q)>=0)!==front)continue;spark(g,Math.cos(q)*rx,Math.sin(q)*ry,3.3,p);}g.restore();}
function astral(g,p,t,front){ground(g,p,t,front,'stars');if(!front){glow(g,0,-39,38,43,p.alt,.23);arc(g,0,-40,34,34,p.mid,2.5);arc(g,0,-40,34,34,p.metal,.8);for(let i=0;i<12;i++){let q=i*TAU/12+t*.045,x=Math.cos(q)*34,y=-40+Math.sin(q)*34;let z=q+TAU/12;lines(g,[[x,y],[Math.cos(z)*34,-40+Math.sin(z)*34]],rgba(p.metal,.32),.6);spark(g,x,y,i%3?1.8:3.3,p);}
 for(let s of [-1,1]){filigree(g,[[s*13,-54],[s*27,-61],[s*41,-49],[s*35,-35],[s*27,-30]],p,2);gem(g,s*41,-49,3,p);}crown(g,p,t);}
 orbit(g,p,t,front,39,13);motes(g,p,t,front,'stars');}
function blood(g,p,t,front){ground(g,p,t,front,'blood');if(!front){let y=-62,r=21;glow(g,0,y,31,31,p.c,.43);disk(g,0,y,r+1,r+1,p.dark);let grad=g.createRadialGradient(-7,y-8,1,0,y,r);grad.addColorStop(0,'#ffb598');grad.addColorStop(.43,'#e54a50');grad.addColorStop(.78,'#ae2537');grad.addColorStop(1,'#651629');disk(g,0,y,r,r,grad);g.save();g.beginPath();g.arc(0,y,r-1,0,TAU);g.clip();for(let i=0;i<240;i++){let q=hash(i+100)*TAU,d=hash(i+200)*r;px(g,Math.cos(q)*d,y+Math.sin(q)*d,rgba(i%3?'#5c1529':'#ffb196',.19+hash(i+300)*.24),i%8?1:2);}for(let i=0;i<9;i++){let q=hash(i+321)*TAU,d=hash(i+641)*15;disk(g,Math.cos(q)*d,y+Math.sin(q)*d,2+hash(i)*3,1+hash(i)*2,rgba('#6d1a2e',.27));}g.restore();arc(g,0,y,r,r,p.light,.85,Math.PI*.83,Math.PI*1.9);for(let s of [-1,1]){let pts=[[s*25,-63],[s*36,-58],[s*40,-44],[s*34,-31],[s*22,-24],[s*30,-38],[s*29,-49]];poly(g,pts,p.dark,p.mid,1);lines(g,pts.slice(0,5),p.c,1.5);lines(g,[[s*34,-56],[s*37,-44],[s*31,-34]],p.light,.7);} }
 for(let i=0;i<7;i++){let q=i*TAU/7+t*.4,x=Math.cos(q)*35,y=Math.sin(q)*9;if((Math.sin(q)>=0)!==front||front&&Math.abs(x)<17)continue;let h=15+Math.sin(t*4+i)*4;poly(g,[[x-3,y],[x+4,y-8],[x-1,y-h],[x+1,y-5],[x+3,y]],p.dark,p.mid,.65);lines(g,[[x-1,y],[x+3,y-7],[x-1,y-h]],p.c,1.5);}
 motes(g,p,t,front,'fire',27);}
function serpentPoint(q,t){let a=q*TAU*1.25+t*.24-1.6,r=29+3*Math.sin(q*7+t*.6);return [Math.cos(a)*r,-6-q*63+Math.sin(a)*8,Math.sin(a)];}
function dragonHead(g,x,y,dir,p,t){g.save();g.translate(x,y);g.scale(dir,1);let pts=[[-12,1],[-9,-8],[-1,-12],[7,-7],[10,-4],[17,-3],[15,3],[8,5],[5,10],[-6,9]];poly(g,pts,p.dark,p.dark,2);poly(g,[[-10,1],[-8,-7],[-1,-10],[7,-6],[10,-3],[16,-2],[13,2],[6,2],[3,7],[-5,7]],p.mid);poly(g,[[-7,-6],[-9,-16],[-2,-11],[0,-17],[5,-11],[7,-6]],p.metal,p.dark,1);poly(g,[[-7,1],[-1,-6],[8,-4],[15,-2],[7,0],[1,4]],p.c);poly(g,[[4,2],[15,2],[12,6],[5,7]],p.metal,p.dark,.6);lines(g,[[6,2],[13,3],[8,4]],p.dark,1);px(g,2,-5,p.light,3,2);px(g,4,-5,p.dark,1,2);px(g,12,-2,p.dark);lines(g,[[-9,-4],[-14,-8],[-19,-10]],p.metal,.85);lines(g,[[-10,6],[-16,11],[-20,10+Math.sin(t)*2]],p.metal,.85);g.restore();}
function dragon(g,p,t,front){ground(g,p,t,front,'vine');if(!front)glow(g,0,-30,42,46,p.c,.25);const n=60,segments=[];for(let i=0;i<n;i++){let q=i/n,a=serpentPoint(q,t),b=serpentPoint((i+1)/n,t);if((a[2]>=0)!==front||front&&Math.abs(a[0])<15&&q>.12&&q<.92)continue;let w=2.2+6.6*Math.sin(q*Math.PI*.85);segments.push({i,q,a,b,w});}
 for(let z of segments)lines(g,[z.a,z.b],p.dark,z.w+2.7);
 for(let z of segments)lines(g,[z.a,z.b],p.mid,z.w);
 for(let {i,q,a,b,w} of segments){let dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1,nx=dy/len,ny=-dx/len;lines(g,[[a[0]+nx*w*.28,a[1]+ny*w*.28],[b[0]+nx*w*.28,b[1]+ny*w*.28]],p.metal,1.3);lines(g,[[a[0]-nx*w*.15,a[1]-ny*w*.15],[b[0]-nx*w*.15,b[1]-ny*w*.15]],p.c,w*.29);if(i%3===0){poly(g,[[a[0],a[1]],[a[0]-nx*(w*.64+1),a[1]-ny*(w*.64+1)],[b[0],b[1]]],p.metal,p.dark,.5);lines(g,[[a[0]-nx*w*.12,a[1]-ny*w*.12],[a[0]+nx*w*.26,a[1]+ny*w*.26]],p.light,.65);}}
 let h=serpentPoint(1,t);if(!front)dragonHead(g,h[0],h[1],h[0]>0?1:-1,p,t);motes(g,p,t,front,'vine');}
function ice(g,p,t,front){ground(g,p,t,front,'ice');if(!front){glow(g,0,-36,43,47,p.c,.3);for(let s of [-1,1]){let cluster=[[17,1,40,10,.16],[25,-3,57,13,.37],[33,-3,48,11,.59],[39,1,29,9,.78],[19,-27,21,6,.45]];for(let [x,y,h,w,a] of cluster)crystal(g,s*x,y,h,w,s*a,p);}arc(g,0,-37,29,32,rgba(p.c,.65),.9);let y=-75+Math.sin(t*1.5);for(let i=0;i<6;i++){let q=i*TAU/6,dx=Math.cos(q),dy=Math.sin(q);lines(g,[[0,y],[dx*10,y+dy*10]],p.light,1.1);for(let s of [-1,1]){let a=q+s*.7;lines(g,[[dx*6,y+dy*6],[dx*6+Math.cos(a)*5,y+dy*6+Math.sin(a)*5]],p.c,.8);}}gem(g,0,y,3.7,p);}else for(let s of [-1,1]){crystal(g,s*24,3,13,7,s*.75,p);crystal(g,s*34,5,9,5,s*1.1,p);}motes(g,p,t,front,'ice',28);}
function gear(g,x,y,r,t,p){g.save();g.translate(x,y);g.rotate(t);let pts=[];for(let i=0;i<48;i++){let q=i*TAU/48,d=i%4===0||i%4===3?r*.83:r;pts.push([Math.cos(q)*d,Math.sin(q)*d]);}poly(g,pts,p.mid,p.dark,1.5);arc(g,0,0,r*.78,r*.78,p.metal,1);disk(g,0,0,r*.56,r*.56,p.dark);for(let i=0;i<6;i++){let q=i*TAU/6;lines(g,[[0,0],[Math.cos(q)*r*.58,Math.sin(q)*r*.58]],p.metal,1.3);}gem(g,0,0,2.4,p);g.restore();}
function clock(g,p,t,front){ground(g,p,t,front,'clock');if(!front){glow(g,0,-39,42,44,p.c,.24);let y=-42;disk(g,0,y,34,34,rgba(p.dark,.5));arc(g,0,y,35,35,p.dark,6);arc(g,0,y,35,35,p.mid,3.8);arc(g,0,y,36,36,p.metal,1);arc(g,0,y,32,32,p.light,.65);arc(g,0,y,28,28,p.mid,.8);for(let i=0;i<48;i++){let q=i*TAU/48,r=i%4?31:28;lines(g,[[Math.cos(q)*r,y+Math.sin(q)*r],[Math.cos(q)*34,y+Math.sin(q)*34]],i%4?p.metal:p.light,.7);}g.font='bold 6px serif';g.fillStyle=p.light;g.textAlign='center';g.textBaseline='middle';for(let [x,dy,txt] of [[0,-24,'XII'],[24,0,'III'],[0,24,'VI'],[-24,0,'IX']])g.fillText(txt,x,y+dy);for(let [q,len,w,c] of [[t*.53,24,1.6,p.c],[t*.087,17,2.4,p.metal]]){lines(g,[[0,y],[Math.sin(q)*len,y-Math.cos(q)*len]],c,w);gem(g,Math.sin(q)*len,y-Math.cos(q)*len,1.8,p);}gear(g,-35,-25,10,t*.55,p);gear(g,35,-55,8,-t*.7,p);gem(g,0,-78,5,p);}else{let x=34,y=-24;poly(g,[[x-5,y-8],[x+5,y-8],[x+2,y-3],[x,y],[x+2,y+3],[x+5,y+8],[x-5,y+8],[x-2,y+3],[x,y],[x-2,y-3]],rgba(p.c,.23),p.metal,1);poly(g,[[x-3,y-6],[x+3,y-6],[x,y-1]],p.c);poly(g,[[x-3,y+6],[x+3,y+6],[x,y+1]],p.light);px(g,x,y+Math.sin(t*4)*2,p.light);lines(g,[[x-6,y-9],[x+6,y-9]],p.metal,2);lines(g,[[x-6,y+9],[x+6,y+9]],p.metal,2);}orbit(g,p,t,front,39,12,-26);motes(g,p,t,front,'stars');}
function feather(g,s,x,y,dx,dy,w,p,hot){
 let len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,at=(t,v)=>[s*(x+dx*t+nx*v),y+dy*t+ny*v],pts=[at(0,0),at(.25,-w*.75),at(.58,-w),at(.82,-w*.54),at(1,0),at(.76,w*.48),at(.42,w*.72)];
 poly(g,pts,p.dark,p.dark,1);poly(g,[at(.06,0),at(.28,-w*.62),at(.58,-w*.8),at(.84,-w*.4),at(1,0),at(.76,w*.34),at(.42,w*.56)],p.mid);
 poly(g,[at(.08,0),at(.28,-w*.62),at(.58,-w*.8),at(.84,-w*.4),at(1,0),at(.6,.05)],hot?p.c:p.alt);
 lines(g,[at(.18,0),at(.6,0),at(.95,0)],hot?p.light:p.metal,.7);lines(g,[at(.55,-w*.78),at(.82,-w*.35)],rgba(p.light,.7),.7);
}
function wing(g,s,p,t,hot){
 g.save();g.scale(s,1);g.translate(10,-29);g.rotate(Math.sin(t*(hot?2.15:1.35))*.075);g.translate(-10,29);
 let outer=[[11,-25],[14,-43],[26,-57],[42,-72],[53,-80],[49,-63],[55,-53],[51,-44],[50,-36],[43,-28],[34,-23],[21,-19]];
 poly(g,outer,p.dark,p.dark,1.8);poly(g,[[13,-26],[17,-43],[29,-55],[48,-73],[47,-57],[49,-45],[44,-33],[33,-26],[21,-21]],p.mid);
 const tips=[[53,-80],[54,-65],[55,-53],[51,-42],[46,-32],[37,-25],[27,-20]];
 for(let i=0;i<tips.length;i++){let [x,y]=tips[i];feather(g,1,16+i*.9,-34+i*1.6,x-16-i*.9,y+34-i*1.6,4.2+i*.27,p,hot);}
 for(let i=0;i<6;i++){let [x,y]=tips[i];let bx=13+i*.65,by=-37+i*1.45;feather(g,1,bx,by,(x-bx)*.66,(y-by)*.61,3.8,p,hot);}
 filigree(g,[[11,-26],[15,-42],[28,-56],[45,-70]],p,3.2);gem(g,16,-39,3.5,p);if(hot){for(let i=0;i<5;i++){let [x,y]=tips[i],q=2+Math.sin(t*4+i)*1.5;spark(g,x,y,q,p);}}else for(let i=0;i<4;i++){let [x,y]=tips[i];px(g,x-4,y+3,p.c);}
 g.restore();
}
function phoenix(g,p,t,front){ground(g,p,t,front,'fire');if(!front){glow(g,0,-38,47,45,p.c,.26);for(let s of [-1,1])wing(g,s,p,t,true);gem(g,0,-74+Math.sin(t*2),5,p);}else{for(let s of [-1,1]){for(let i=0;i<3;i++)feather(g,s,13+i*5,-3,15+i*3,-9-i*3,2.3,p,true);}}motes(g,p,t,front,'fire',32);}
function bolt(g,pts,p,alpha){g.save();g.globalAlpha=alpha;lines(g,pts,p.alt,4.2);lines(g,pts,p.c,2.1);lines(g,pts,p.light,.8);g.restore();}
function storm(g,p,t,front){ground(g,p,t,front,'storm');if(!front){glow(g,0,-38,43,42,p.c,.28);for(let i=0;i<7;i++){let x=(i-3)*10,y=-70+Math.abs(i-3)*2+Math.sin(t*1.3+i)*1.3;disk(g,x,y,12,8,p.dark);disk(g,x-1,y-2,9,4,p.mid);}arc(g,0,-69,35,10,rgba(p.c,.5),1);}
 let epoch=Math.floor(t*6),age=t*6-epoch;for(let i=0;i<3;i++){let side=i%2?1:-1;if((i===2)!==front)continue;let phase=hash(epoch*7+i);if(phase<.26)continue;let x=side*(21+hash(epoch+i+70)*18),y=-62+hash(epoch+i)*14,pts=[[x,y]];for(let j=1;j<=6;j++)pts.push([x+(hash(epoch*31+i*19+j)-.5)*15,y+j*10]);if(front)pts=pts.map(([xx,yy])=>[Math.sign(xx||side)*Math.max(18,Math.abs(xx)),yy]);bolt(g,pts,p,.9*(1-age*.65));if(i<2)bolt(g,[pts[2],[pts[2][0]+side*9,pts[2][1]+5],[pts[2][0]+side*14,pts[2][1]+17]],p,.7*(1-age));}
 orbit(g,p,t,front,37,11,-37);motes(g,p,t,front,'stars',22);}
function reaper(g,p,t,front){ground(g,p,t,front,'shadow');if(!front){glow(g,0,-32,45,46,p.c,.22);for(let s of [-1,1])wing(g,s,p,t,false);let y=-76;poly(g,[[-8,y-5],[0,y-9],[8,y-5],[7,y+6],[4,y+8],[-4,y+8],[-7,y+6]],p.mid,p.dark,1.5);poly(g,[[-6,y-4],[0,y-6],[6,y-4],[5,y+3],[3,y+6],[-3,y+6],[-5,y+3]],p.metal);px(g,-5,y-2,p.dark,4,3);px(g,2,y-2,p.dark,4,3);px(g,-.5,y+2,p.dark,2,2);px(g,-3,y+6,p.dark,1,2);px(g,1,y+6,p.dark,1,2);spark(g,-3,y-1,1.5,p);spark(g,3,y-1,1.5,p);}
 else for(let s of [-1,1]){let y=-10+Math.sin(t*1.6)*2;poly(g,[[s*19,y+6],[s*27,y-8],[s*38,y-17],[s*45,y-12],[s*36,y-12],[s*27,y+2]],p.dark,p.mid,1.1);lines(g,[[s*19,y+6],[s*27,y-8],[s*38,y-17],[s*45,y-12]],p.metal,.85);}motes(g,p,t,front,'arcane',26);}
function leaf(g,x,y,s,p){poly(g,[[x,y],[x+s*6,y-4],[x+s*9,y-7],[x+s*7,y+1],[x+s*3,y+3]],p.mid,p.dark,.7);poly(g,[[x,y],[x+s*6,y-4],[x+s*9,y-7],[x+s*4,y+1]],p.c);lines(g,[[x,y],[x+s*7,y-5]],p.light,.65);}
function grove(g,p,t,front){ground(g,p,t,front,'vine');if(!front){glow(g,0,-32,44,45,p.c,.23);for(let s of [-1,1]){let pts=[[s*23,1],[s*31,-18],[s*28,-39],[s*36,-57],[s*24,-70],[s*10,-77]];filigree(g,pts,p,4.4);for(let i=0;i<6;i++){let y=-12-i*10,x=s*(29+Math.sin(i*1.7)*5);leaf(g,x,y,s,p);leaf(g,x-s*3,y-3,-s,p);if(i%2===0){disk(g,x+s*6,y-6,3,3,p.dark);for(let j=0;j<5;j++){let q=j*TAU/5;disk(g,x+s*6+Math.cos(q)*2,y-6+Math.sin(q)*2,1.5,1.6,'#edc0b1');}px(g,x+s*6,y-6,p.light,2);}}}gem(g,0,-77,4.5,p);}else for(let s of [-1,1]){leaf(g,s*17,4,s,p);leaf(g,s*29,4,-s,p);spark(g,s*30,-8+Math.sin(t*1.8)*4,2.5,p);}motes(g,p,t,front,'vine',27);}
const effects={abyss:relic,astral,blood,dragon,ice,time:clock,phoenix,storm,reaper,grove};
const frames=[null,null];
function paint(ctx,p,t,front){
 const index=Number(front),tick=Math.floor(t*24);let f=frames[index];
 if(!f){let canvas=ctx.canvas.ownerDocument.createElement('canvas');canvas.width=W;canvas.height=H;f=frames[index]={canvas,g:canvas.getContext('2d'),id:null,tick:-1};}
 if(f.id!==p.id||f.tick!==tick){const g=f.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.save();try{g.translate(X,Y);g.globalAlpha=1;g.lineJoin='round';g.lineCap='round';g.imageSmoothingEnabled=false;effects[p.id](g,p,tick/24,front);}finally{g.restore();}f.id=p.id;f.tick=tick;}
 ctx.save();try{ctx.imageSmoothingEnabled=false;ctx.drawImage(f.canvas,-X,-Y);}finally{ctx.restore();}
}
function renderDirect(ctx,p,t,front){ctx.save();try{ctx.lineJoin='round';ctx.lineCap='round';effects[p.id](ctx,p,t,front);}finally{ctx.restore();}}
root.DoiuaAuraArt=Object.freeze({presets,paint,renderDirect});
})(globalThis);
