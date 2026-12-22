// Hand-drawn 28 px silhouettes. Rasterised only when a theme is created.
export function symbol(g, motif, p, accent, phase) {
  const a = p.c,
    l = p.light,
    d = p.dark,
    b = accent,
    k = '#171429',
    w = '#fff9e8';
  const f = phase - 1;
  function box(c, x, y, u = 1, v = 1) {
    g.fillStyle = c;
    g.fillRect(x, y, u, v);
  }
  function line(c, x, y, X, Y) {
    const n = Math.max(Math.abs(x - X), Math.abs(y - Y), 1);
    for (let i = 0; i <= n; i++) box(c, Math.round(x + ((X - x) * i) / n), Math.round(y + ((Y - y) * i) / n));
  }
  function poly(c, ...v) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(v[0], v[1]);
    for (let i = 2; i < v.length; i += 2) g.lineTo(v[i], v[i + 1]);
    g.closePath();
    g.fill();
  }
  function oval(c, x, y, u, v) {
    for (let j = -v; j <= v; j++) {
      const h = Math.round(u * Math.sqrt(1 - (j * j) / (v + 0.35) ** 2));
      box(c, x - h, y + j, 2 * h + 1);
    }
  }
  function gem(c, x, y, u, v) {
    poly(c, x, y - v, x + u, y, x, y + v, x - u, y);
  }
  function mirror(draw) {
    for (let i = 0; i < 2; i++) {
      g.save();
      if (i) g.scale(-1, 1);
      draw();
      g.restore();
    }
  }
  function star(x, y) {
    box(l, x - 2, y, 5);
    box(l, x, y - 2, 1, 5);
    box(w, x, y);
  }
  switch (motif) {
    case 'oni':
      oval(d, 0, 0, 9, 8);
      oval(p.metal, 0, -1, 8, 6);
      mirror(() => {
        poly(b, 3, -5, 9, -12, 8, -4);
        line(l, 4, -5, 9, -12);
        poly(k, 0, -2, 8, -4, 6, 1, 2, 1);
        line(l, 2, -1, 5, -2);
        poly(l, 3, 4, 6, 3, 4, 8 + f);
        line(a, 2, 9 + f, 6, 7 + f);
      });
      gem(b, 0, -5, 1, 2);
      break;
    case 'whale':
      poly(p.alt, 1, 0, 8, f, 13, -5 + 2*f, 12, 1 + f, 13, 6 + 2*f, 5, 3);
      oval(b, -4, 1, 9, 5);
      poly(a, -12, 2, -7, 4, 5, 2, -2, 6, -8, 5);
      line(l, -10, -2, -5, -4);
      line(l, -5, -4, 0, -3);
      poly(p.alt, -3, 2, 5, 7 + 2*f, 2, 2);
      box(k, -8, 0, 2, 2);
      box(w, -8, 0);
      for (let i = -1; i <= 1; i++) line(l, -5, -5, -5 + 3*i, -9 - f + Math.abs(i));
      break;
    case 'palm':
      oval(p.alt, 0, 2, 6, 7);
      oval(a, 0, 1, 5, 6);
      for (let j = 0; j < 4; j++) {
        const height = [8, 11, 12, 9][j];
        box(a, -5 + 3*j, -height, 2, height);
        box(l, -5 + 3*j, -height, 1, height);
      }
      poly(a, -2, 6, -10, -3, -9, -6, -4, -2);
      box(b, -4, 8, 9, 3);
      box(l, -4, 8, 9);
      gem(d, 0, 2, 3, 4);
      gem(l, 0, 2, 2, 2 + f);
      break;
    case 'catlamp':
      oval(b, 0, 1, 7, 8);
      oval(l, 0, 1, 5, 8);
      box(d, -5, -8, 11, 2);
      box(d, -4, 8, 9, 2);
      line(b, 0, 10, f, 13);
      oval(p.alt, 0, 0, 5, 4);
      mirror(() => {
        poly(p.alt, 1, -3, 5, -6, 5, 0);
        box(a, 1, -1, 2, 1 + phase % 2);
      });
      box(w, 0, 1);
      break;
    case 'cobra':
      for (let j = 0; j < 12; j++) {
        const x = Math.round(4 * Math.sin(j * 0.53 + f));
        box(p.alt, x - 2, 10 - j, 5, 3);
        box(a, x - 1, 10 - j, 2, 1);
      }
      oval(b, 0, -4, 8 + f, 7);
      oval(p.alt, 0, -4, 7 + f, 6);
      mirror(() => {
        gem(a, 5 + f, -4, 2, 4);
        line(l, 1, -4, 3, -6);
        box(l, 2, -1, 1, 3);
      });
      gem(b, 0, -8, 1, 2);
      break;
    case 'note':
      box(d, -6, -6 + f, 2, 14);
      box(d, 5, -9 + f, 2, 14);
      for (let i = 0; i < 4; i++) line(i ? a : b, -6, -6 + i + f, 6, -9 + i + f);
      line(l, -6, -6 + f, -6, 6);
      line(l, 5, -9 + f, 5, 3);
      oval(a, -8, 7, 4, 3);
      oval(a, 3, 4, 4, 3);
      box(l, -10, 6, 3);
      box(l, 1, 3, 3);
      star(10, -3 + f);
      break;
    case 'wolf':
      mirror(() => {
        poly(p.metal, 0, -6, 10, -11, 8, -2, 12, 3, 7, 2, 8, 7, 0, 10);
        poly(b, 4, -5, 9, -9, 7, -3);
        poly(a, 0, 9, 3, 2, 9, 1, 4, 7);
        line(d, 1, 0, 6, -3);
        line(l, 2, 0, 4, -1);
      });
      gem(k, 0, 6, 2, 1 + phase % 2);
      gem(l, 0, -3, 1, 3 + f);
      break;
    case 'quasar':
      oval(a, 0, 0, 8, 8);
      oval(k, 0, 0, 6, 6);
      line(p.metal, -12, 6, 11, -5);
      line(b, -12, 5, 11, -6);
      line(l, -10, 4, 9, -5);
      star(7 + 2*f, -5 - f);
      box(w, -9, 4 + f, 2, 2);
      break;
    case 'sunburst':
      for(let j=0;j<12;j++){
        const u=j*Math.PI/6+f*.08,r=j%2?9:12;
        line(b,0,0,Math.round(r*Math.sin(u)),Math.round(r*Math.cos(u)));
      }
      oval(b,0,0,7,7);oval(l,0,0,6,6);oval(d,0,0,5,5);gem(b,0,0,2,4);star(0,0);
      break;
    case 'snow':
      for(let j=0;j<6;j++){
        const u=j*Math.PI/3+f*.12;
        const x=Math.round(11*Math.cos(u)),y=Math.round(11*Math.sin(u));
        line(a,0,0,x,y);
        for(const v of [-1,1])line(l,Math.round(.55*x),Math.round(.55*y),
          Math.round(.82*x-v*.29*y),Math.round(.82*y+v*.29*x));
      }
      gem(w,0,0,2,3);
      break;
    case 'sword':
      poly(d,-9,11,-4,1,3,-6,9,-2,-1,7);
      poly(a,-9,11,-4,2,4,-6,7,-3,-2,6);
      line(w,-8,10,5,-4);line(b,5,-5,10,-10);
      line(l,0,-10,10,0);line(b,-1,-10,9,0);
      gem(a,5,-5,3,3);star(3+f*3,-3+f*3);
      break;
    case 'leaf':
      poly(d,-9,8,-9,-1,-5,-6,9,-10,8,2,3,7);
      poly(a,-8,7,-7,-1,-4,-5,9,-10,-1,4);
      poly(b,-8,7,9,-10,6,1,2,5);
      line(l,-10,10,6,-6);line(d,0,0,5,0);line(d,-3,3,-3,-2);
      star(5,-6+f);
      break;
    case 'cog':
      for(let j=0;j<10;j++){
        const u=j*Math.PI/5+f*.14;
        box(a,Math.round(9*Math.cos(u))-1,Math.round(9*Math.sin(u))-1,3,3);
      }
      oval(a,0,0,9,9);oval(d,0,0,7,7);oval(l,0,0,6,6);oval(k,0,0,5,5);
      line(b,0,0,3*f,-4);line(l,0,0,4,1);box(w,0,0);
      break;
    case 'iris':
      gem(d,0,0,13,9);gem(a,0,0,12,7+f);gem(b,0,0,10,6+f);
      oval(d,2*f,0,3,5+f);gem(k,2*f,0,2,5+f);box(w,2*f-2,-3,2,2);
      break;
    case 'flame':
      poly(d, -1, 10, -8, 6, -6, -3, -4, 0, 3 * f, -12, 4, -3, 6, -6, 8, 4, 4, 9);
      poly(a, 0, 9, -6, 5, -4, -1, -2, 2, 3 * f, -9, 3, 1, 5, -1, 6, 6);
      oval(b, 0, 4, 4, 4);
      poly(l, -3, 6, 1, -3, 3, 6, 0, 8);
      box(w, 0, 4, 1, 3);
      box(b, 6 * f, -9, 2, 2);
      break;
    case 'fish':
      poly(d, 5, -1, 12, -7 + f, 10, 0, 12, 6 + f, 4, 2);
      poly(b, 6, 0, 11, -4 + f, 9, 0, 11, 4 + f);
      poly(b, -5, 2, 1, 8, 3, 2);
      oval(d, -2, 0, 8, 4);
      oval(l, -3, -1, 7, 3);
      oval(b, -5, -2, 3, 2);
      box(a, 1, -2, 3, 4);
      box(k, -8, -1, 2, 2);
      box(w, -8, -1);
      line(l, 8, 0, 11, -4 + f);
      break;
    case 'bolt':
      poly(d, -1, -11, 10, -11, 3, -2, 8, -2, -7, 12, -3, 2, -9, 2);
      poly(a, 0, -10, 8, -10, 0, 0, 6, 0, -6, 11, -1, 1, -7, 1);
      line(w, 4, -9, -3, 0);
      line(w, -3, 0, 3, 0);
      line(l, 3, 0, -5, 9);
      star(-6, -5 + f * 2);
      break;
    case 'crane':
      poly(d, -11, 3, -5, -4, -2, 0, 11, -8, 7, 4, 1, 7, -4, 4);
      poly(b, -4, 0, -7, -9 - f, 3, 2);
      poly(w, -12, 2, -6, -4, -1, 1, 11, -5 + 4 * f, 6, 3, -1, 6, -5, -2);
      poly(a, -1, 6, 1, 1, 10, -5 + 4 * f);
      line(d, -1, 6, 1, 1);
      box(k, -6, -3);
      break;
    case 'eclipse':
      oval(d, 0, 0, 9, 9);
      oval(l, 0, 0, 8, 8);
      oval(k, 0, 0, 7, 7);
      for (let i = -12; i <= 12; i++) {
        const y = Math.round(-i * 0.26);
        box(b, i, y);
        box(a, i, y + 1);
      }
      oval(k, 0, -1, 5, 4);
      star(6, -6 + f);
      break;
    case 'compass':
      oval(d, 0, 0, 8, 8);
      oval(b, 0, 0, 7, 7);
      oval(k, 0, 0, 6, 6);
      gem(a, 0, 0, 12, 3);
      gem(l, 0, 0, 3, 12);
      poly(b, 0, -11, 0, 5, 3, 0);
      oval(k, 0, 0, 2, 2);
      star(0, 0);
      break;
    case 'shard':
    case 'prism':
      poly(d, -6, 5, -3, -7, 3, -11, 7, 4, 0, 11);
      poly(a, -5, 4, -3, -6, 3, -10, 6, 3, 0, 10);
      poly(b, 0, 10, 0, -3, 3, -10, 6, 3);
      poly(l, -5, 4, -2, -6, 3, -10, 0, -3);
      line(w, -4, 4, 0, 8);
      line(l, 0, -3, 6, 3);
      if (motif === 'prism') {
        gem(b, -8, 5, 3, 6);
        gem(l, 8, 3, 2, 5);
      }
      star(-4, -5 + f * 3);
      break;
    case 'comet':
      poly(d, -9, 9, -8, 2, 11, -10, 4, 1, 12, -2, -3, 8);
      poly(a, -8, 7, -5, 2, 11, -10, 0, 4);
      line(b, -5, 5, 6, -2);
      oval(b, -6, 5, 4, 4);
      oval(l, -7, 6, 3, 3);
      star(-8, 7);
      box(l, 2 + f, -8, 2, 1);
      break;
    case 'moth':
      mirror(() => {
        poly(d, 0, -2, 11, -8 + 3 * f, 10, 1, 6, 2, 8, 7, 3, 9, 0, 3);
        poly(a, 1, 0, 10, -7 + 3 * f, 9, 0, 2, 4);
        gem(b, 4, 5, 3, 3);
        gem(l, 6, -1 + f, 2, 2);
        line(l, 0, -2, 3, -6);
      });
      box(k, -1, -3, 2, 10);
      box(l, 0, -2, 1, 7);
      break;
    case 'cap':
      oval(d, 0, 7, 6, 2);
      box(l, -2, 0, 5, 8);
      box(b, 1, 3, 2, 5);
      oval(k, 0, -1, 9, 5);
      oval(a, 0, -2, 8, 5);
      box(d, -7, 1, 15, 2);
      box(l, -4, -5, 3, 3);
      box(w, 3, -4, 2, 2);
      box(l, -7, -1, 2, 1);
      star(6 + f, 6);
      break;
    case 'lamp':
      box(k, -6, -8, 12, 17);
      oval(b, 0, 0, 7, 7);
      oval(a, 0, 0, 5, 7);
      oval(l, 0, 0, 3, 6);
      box(d, -6, -4, 13);
      box(d, -6, 4, 13);
      box(l, -4, -8, 8);
      box(a, -4, 8, 8);
      line(b, 0, 9, f, 12);
      box(l, f, 11, 2, 2);
      break;
    case 'rose':
      for (let i = 0; i < 5; i++) {
        const q = i * 1.257 + f * 0.19;
        oval(a, Math.round(5 * Math.cos(q)), Math.round(5 * Math.sin(q)), 4, 4);
      }
      oval(d, 0, 0, 6, 6);
      oval(l, -1, 0, 5, 4);
      oval(a, 0, 1, 4, 4);
      oval(d, 1, 0, 2, 2);
      box(b, -2, -5, 4);
      box(w, -5, -2, 2);
      break;
    case 'charm':
      box(k, -6, -10, 12, 20);
      box(l, -5, -9, 10, 18);
      box(a, -4, -8, 8, 16);
      box(l, -3, -7, 6, 14);
      box(d, -2, -5, 5);
      box(d, 0, -6, 1, 10);
      box(d, -3, -2, 7);
      line(d, 0, 0, -2, 4);
      line(d, 0, 0, 2, 3);
      box(b, -1, 5, 3, 2);
      break;
    case 'jelly':
      for (let j = -2; j <= 2; j++)
        for (let y = 0; y < 10; y++)
          box(j % 2 ? b : l, j * 3 + Math.round(1.6 * Math.sin(f + y * 0.65 + j)), y);
      oval(d, 0, -3, 8, 6);
      oval(a, 0, -4, 7, 5);
      oval(b, 1, -3, 5, 3);
      box(w, -4, -7, 5);
      box(l, -6, -5, 2, 2);
      box(l, -7, 0, 15);
      break;
    case 'card':
      box(k, -7, -10, 14, 20);
      box(b, -6, -9, 12, 18);
      box(k, -5, -8, 10, 16);
      gem(a, 0, 0, 4, 6);
      gem(l, 0, 0, 2, 3);
      box(w, -4, -7, 2, 2);
      box(w, 2, 5, 2, 2);
      break;
    case 'ship':
      poly(k, -12, 3, 12, 3, 7, 9, -6, 9);
      line(l, -10, 4, 10, 4);
      box(a, -7, 7, 14);
      box(l, -1, -11, 1, 15);
      poly(a, -2, -9, -9, 1, -2, 1);
      poly(b, 0, -8, 9, 1, 0, 1);
      line(w, 0, -8, 8, 1);
      box(l, 0, -11, 5);
      box(a, -8 + f, 10, 14);
      break;
    case 'hammer':
      g.rotate(-0.63 + f * 0.12);
      box(k, -2, -5, 5, 16);
      box(b, -1, -3, 3, 13);
      box(k, -10, -9, 20, 9);
      box(a, -9, -8, 18, 6);
      box(l, -8, -8, 16, 2);
      box(d, -4, -5, 8, 3);
      box(l, -1, -1, 3, 2);
      break;
    case 'wing':
      mirror(() => {
        for (let i = 0; i < 4; i++) {
          line(d, 3, i + 1, 12 - i, -6 + i * 3 + f);
          line(i % 2 ? a : b, 3, i, 12 - i, -7 + i * 3 + f);
        }
      });
      oval(d, 0, 0, 5, 7);
      oval(a, 0, 0, 4, 6);
      oval(b, 0, 1, 3, 4);
      line(k, 0, -2, 0, 6);
      oval(l, 0, -8, 3, 3);
      break;
    case 'gate':
      box(k, -8, -7, 3, 17);
      box(k, 5, -7, 3, 17);
      box(a, -7, -7, 2, 16);
      box(a, 5, -7, 2, 16);
      box(d, -11, -8, 22, 4);
      box(a, -10, -8, 20, 2);
      box(l, -11, -9, 22);
      box(a, -9, -2, 18, 2);
      box(k, -2, -6, 4, 5);
      gem(l, 0, -4, 1, 2);
      star(f, 4);
  }
}
