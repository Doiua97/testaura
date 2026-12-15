(function(root) {
    'use strict';
    const presets = [
        ['p01', 'Dziewięć ogonów', '#ff7230', '#ffef96', '#a4233c', 78, 11],
        ['p02', 'Taniec karpi', '#40deec', '#ffe9a7', '#1755bd', 50, 16],
        ['p03', 'Jeleń Gromu', '#65eaff', '#edffff', '#3564dc', 79, 9],
        ['p04', 'Papierowe żurawie', '#eda7ac', '#fffbe1', '#9d3555', 66, 10],
        ['p05', 'Horyzont zdarzeń', '#ad68ff', '#fff3c4', '#5c25b4', 63, 12],
        ['p06', 'Kartograf nieba', '#4ea8ff', '#fff1a6', '#264993', 73, 19],
        ['p07', 'Lustrzany rozłam', '#73f6ed', '#f7ffff', '#715fe1', 86, 38],
        ['p08', 'Deszcz komet', '#fc804a', '#fff3bf', '#b73d73', 91, 15],
        ['p09', 'Ćma księżycowa', '#81e4b7', '#fff7ac', '#287577', 67, 15],
        ['p10', 'Grzybowy dwór', '#ff614f', '#ffe3a1', '#9c2935', 47, 11],
        ['p11', 'Strażnicy lampionów', '#ffb343', '#fff6b0', '#ac2932', 85, 12],
        ['p12', 'Różany urok', '#fb5782', '#ffbeb6', '#9b1449', 65, 8],
        ['p13', 'Osiem pieczęci', '#ef565e', '#ffffce', '#8f2049', 72, 22],
        ['p14', 'Chór kryształów', '#bc7bff', '#ffcafa', '#5739bd', 69, 9],
        ['p15', 'Szept głębin', '#33ddc3', '#9effef', '#3343ae', 65, 12],
        ['p16', 'Rubinowa talia', '#ff4064', '#fff0cd', '#90214e', 79, 10],
        ['p17', 'Widmowa flota', '#49dccc', '#e1ffd9', '#3268ba', 53, 18],
        ['p18', 'Kuźnia olbrzymów', '#ff9033', '#fff4ad', '#b54423', 83, 14],
        ['p19', 'Skarabeusz słońca', '#f6b741', '#fff3be', '#995124', 77, 13],
        ['p20', 'Brama snów', '#ff748c', '#ffe6bf', '#c12c48', 76, 16]
    ].map(([id, name, c, light, dark, above, below], index)=>Object.freeze({
            id,
            name,
            c,
            light,
            dark,
            above,
            below,
            index,
            pixel: true,
            metal: light,
            alt: c
        }));
    const { PI, sin, cos, sqrt, round, floor: fl, max, min, abs, pow } = Math, TAU = PI * 2, white = '#fffef1', ink = '#101120', gold = '#ffd276';
    const fract = (x)=>x - fl(x), rand = (i)=>fract(sin(211 * i + 5.88) * 71087.74), sat = (x)=>min(1, max(0, x)), pulse = (x)=>.5 + .5 * cos(x), peak = (x)=>pow(max(0, cos(x)), 8), mix = (a, b, u)=>a + (b - a) * u;
    function drawEffect(g, p, t, front) {
        const { c: C, light: H, dark: D } = p;
        const pt = (x, y, col = H, a = 1, s = 1)=>{
            if (a <= 0 || s <= 0) return;
            g.globalAlpha = sat(a);
            g.fillStyle = col;
            g.fillRect(round(x), round(y), round(s), round(s));
        };
        function rect(x, y, r, h, col = C, a = 1) {
            g.globalAlpha = sat(a);
            g.fillStyle = col;
            g.fillRect(round(x), round(y), round(r), round(h));
        }
        function line(x, y, X, Y, col = H, a = 1, s = 1) {
            if (a <= 0) return;
            let n = max(1, Math.ceil(max(abs(X - x), abs(Y - y))));
            g.globalAlpha = sat(a);
            g.fillStyle = col;
            for(let i = 0; i <= n; i++)g.fillRect(round(mix(x, X, i / n)), round(mix(y, Y, i / n)), s, s);
        }
        function path(l, col = H, a = 1, s = 1) {
            for(let i = 2; i < l.length; i += 2)line(l[i - 2], l[i - 1], l[i], l[i + 1], col, a, s);
        }
        function poly(points, col, a = 1) {
            if (a <= 0) return;
            let ya = 999, yb = -999;
            for(let i = 1; i < points.length; i += 2){
                ya = min(ya, points[i]);
                yb = max(yb, points[i]);
            }
            for(let y = Math.ceil(ya); y <= yb; y++){
                let xx = [];
                for(let i = 0, j = points.length - 2; i < points.length; j = i, i += 2){
                    const x1 = points[j], x2 = points[i], y1 = points[j + 1], y2 = points[i + 1];
                    if (y1 > y != y2 > y) xx.push(mix(x1, x2, (y - y1) / (y2 - y1)));
                }
                xx.sort((a, b)=>a - b);
                for(let n = 0; n < xx.length; n += 2)rect(xx[n], y, round(xx[n + 1]) - round(xx[n]) + 1, 1, col, a);
            }
        }
        function orb(x, y, r, col = H, a = 1, ry = r) {
            if (a <= 0 || r <= 0 || ry <= 0) return;
            ry = max(1, round(ry));
            for(let j = -ry; j <= ry; j++){
                const b = round(r * sqrt(max(0, 1 - j * j / (ry * ry))));
                rect(round(x) - b, y + j, 2 * b + 1, 1, col, a);
            }
        }
        function ring(x, y, r, ry, col = C, a = 1, start = 0, len = TAU, tilt = 0) {
            if (a <= 0 || r <= 0) return;
            const N = Math.ceil(max(r, ry) * abs(len) * 1.25);
            let xx, yy;
            for(let j = 0; j <= N; j++){
                let v = start + len * j / N, u = cos(v) * r, k = sin(v) * ry, X = round(x + cos(tilt) * u - sin(tilt) * k), Y = round(y + sin(tilt) * u + cos(tilt) * k);
                if (X !== xx || Y !== yy) pt(X, Y, col, a);
                xx = X;
                yy = Y;
            }
        }
        function glow(x, y, r, col = C, a = .5, ry = r) {
            if (a <= 0 || r <= 0 || ry <= 0) return;
            g.save();
            g.globalCompositeOperation = 'lighter';
            g.translate(x, y);
            g.scale(1, ry / r);
            let gr = g.createRadialGradient(0, 0, 0, 0, 0, r);
            gr.addColorStop(0, col);
            gr.addColorStop(.38, col + '75');
            gr.addColorStop(1, col + '00');
            g.fillStyle = gr;
            g.globalAlpha = sat(a);
            g.fillRect(-r, -r, r * 2, r * 2);
            g.restore();
        }
        function star(x, y, r = 3, col = H, a = 1) {
            if (a <= 0) return;
            glow(x, y, r * 2.7, col, a * .55);
            line(x - r + 1, y, x + r - 1, y, col, a * .72);
            line(x, y - r, x, y + r, col, a * .78);
            pt(x, y, white, a);
        }
        function dust(n, col = H, r = 34, height = 62, dir = -1) {
            for(let i = 0; i < n; i++){
                let f = fract(rand(i + 6) + t * (.19 + rand(i + 8) * .21)), x = (rand(i) - .5) * 2 * r + 4 * sin(5 * f + i), y = dir < 0 ? -height * f : -height * (1 - f), a = sin(f * PI) * (.6 + .4 * sin(i + t * 6));
                if (i % 8 === 1) star(x, y, 2, col, a);
                else pt(x, y, col, a, i % 5 ? 1 : 2);
            }
        }
        function under(r = 23, col = C) {
            glow(0, 0, r * 1.5, col, .35, r * .45);
            ring(0, 0, r, r * .3, col, .72);
            for(let i = 0; i < 3; i++)ring(0, 0, r + 3, r * .3 + 1, H, .85, t * 1.5 + i * TAU / 3, 1);
        }
        function splash(x, y, f, col = H, rad = 23) {
            ring(x, y, f * rad, f * rad * .28, col, 1 - f);
            for(let i = 0; i < 12; i++){
                const u = (rand(i) - .5) * rad * 2;
                pt(x + u * f, y - (9 + rand(i + 10) * 60) * f * (1 - f), col, 1 - f);
            }
        }
        function each(side) {
            for (const s of [-1, 1])side(s);
        }
        function place(x, y, angle, fn, sx = 1, sy = 1) {
            g.save();
            g.translate(round(x), round(y));
            g.rotate(angle);
            g.scale(sx, sy);
            fn();
            g.restore();
        }
        function bolt(x, y, X, Y, seed) {
            let arr = [x, y];
            for(let j = 1; j < 8; j++)arr.push(mix(x, X, j / 8) + rand(j + seed) * 7 - 3, mix(y, Y, j / 8) + rand(j * 2 + seed) * 9 - 4);
            arr.push(X, Y);
            path(arr, C, .5, 2);
            path(arr, white, .94);
        }
        const k = TAU * t / 4, b = peak(k - 1.6);
        switch(p.index + 1){
            case 1: // Dziewięć ogonów
                {
                    if (front) {
                        dust(23, H, 40, 67);
                        splash(0, 0, fract((t - .97) / 4), H, 53);
                        break;
                    }
                    under(24);
                    for(let i = -4; i <= 4; i++){
                        const a = i * (.373 + .036 * b) + .064 * sin(3 * t + i), r = 43 + 4 * cos(i * 2 + t * 3) + 8 * b;
                        let p = [], q = [], l = [], m = [];
                        for(let j = 0; j <= 25; j++){
                            let f = j / 25, u = a + .104 * sin(f * 6 + 2.7 * t + i) + .09 * sin(2 * t + i) * f, x = sin(u) * r * f, y = -14 - cos(u) * r * f - 10 * f * f, sz = (.6 + 5.1 * pow(sin(f * PI), .9)) * (1 + .11 * b);
                            p.push(x + cos(u) * sz, y + sin(u) * sz);
                            q.unshift(x - cos(u) * sz, y - sin(u) * sz);
                            l.push(x, y);
                            m.push(x - cos(u) * sz * .62, y - sin(u) * sz * .62);
                        }
                        glow(l[38], l[39], 15, C, .37);
                        poly(p.concat(q), D);
                        path(p, C, .95);
                        path(q, '#ff9941', .84);
                        poly(l.concat(q), C);
                        path(m, H, .85);
                        poly(p.slice(36).concat(q.slice(0, 16)), H);
                        path(l.slice(40), white);
                        if (i % 2 === 0) star(l[50], l[51] - 2, 2 + b * 2, H, .63 + .35 * cos(i + t * 4));
                    }
                    break;
                }
            case 2: // Taniec karpi
                {
                    if (!front) {
                        under(31);
                        for(let n = 0; n < 3; n++)ring(0, -2, 36 + n * 3, 11 + n * 2, C, .66 - n * .14, t * 1.35 + n * 2, 3.8);
                    }
                    for(let i = 0; i < 2; i++){
                        const v = k + i * PI, deep = sin(v), s = cos(v) > 0 ? 1 : -1;
                        if (deep > 0 !== front) continue;
                        let fish = (a)=>[36 * cos(a), -4 + 11 * sin(a) - 29 * pow(abs(cos(a)), 3)];
                        const [x, y] = fish(v), [X, Y] = fish(v + .015), A = Math.atan2(Y - y, X - x), tone = i ? '#ffa23e' : C;
                        for(let j = 0; j < 20; j++){
                            let [px, py] = fish(v - j * .046);
                            pt(px + sin(j) * 2, py + cos(j * 3) * 3, tone, 1 - j / 20);
                        }
                        glow(x, y, 15, tone, .46);
                        place(x, y, A, ()=>{
                            let wave = sin(t * 8) * 3;
                            poly([-4, 0, -13, -5 + wave, -11, wave, -13, 5 + wave], tone);
                            poly([-2, -1, -5, -6, 3, -2], tone);
                            poly([-2, 1, -5, 6, 3, 2], tone);
                            orb(0, 0, 7, '#fff6d8', 1, 3);
                            orb(3, 0, 3, tone, 1, 3);
                            orb(-3, -1, 2, tone);
                            pt(5, -1, ink);
                            pt(5, 1, ink);
                            line(-3, -2, 1, -2, white);
                        }, 1.18, 1.18);
                        if (front) splash(-s * 24, 2, fract(v / PI + .4), tone, 19);
                    }
                    if (front) for(let i = 0; i < 12; i++){
                        let f = fract(rand(i) + t * .5);
                        ring((i % 2 ? 1 : -1) * (20 + rand(i + 9) * 18), -f * 34, 1, 1, C, sin(f * PI) * .75);
                    }
                    break;
                }
            case 3: // Jeleń Gromu
                {
                    if (front) {
                        dust(21, H, 29, 60);
                        break;
                    }
                    under(19);
                    each((s)=>{
                        let main = [s * 6, -39, s * 15, -44, s * 23, -44, s * 31, -54, s * 33, -69], branches = [
                            main,
                            [s * 14, -44, s * 15, -55, s * 11, -63],
                            [s * 15, -50, s * 22, -56, s * 21, -64],
                            [s * 29, -52, s * 42, -54, s * 48, -64],
                            [s * 32, -58, s * 39, -62, s * 41, -72],
                            [s * 24, -46, s * 36, -44, s * 41, -47]
                        ];
                        for (let l of branches){
                            path(l, D, 1, 3);
                            path(l, C, 1, 2);
                            path(l, H);
                            let x = l.at(-2), y = l.at(-1);
                            star(x, y, 2 + 2 * b, H, .55 + .4 * sin(t * 4 + x));
                            glow(x, y, 10, C, .45);
                        }
                        poly([s * 7, -35, s * 24, -41, s * 17, -33], D);
                        path([s * 8, -36, s * 22, -40, s * 17, -34], C);
                        if (b > .14) {
                            bolt(s * 41, -72, s * 32, 0, fl(t * 12) + s * 8);
                            glow(s * 32, -33, 15, C, b * .46, 48);
                        }
                    });
                    if (peak(2 * k) > .09) bolt(-22, -59, 22, -59, fl(t * 14));
                    star(0, -53, 4, C);
                    break;
                }
            case 4: // Papierowe żurawie
                {
                    const birds = [0, 1, 2].map((i)=>{
                        let a = t * 1.24 + i * TAU / 3;
                        return [cos(a) * 36, -32 + sin(a) * 21 + sin(t * 3 + i) * 6, sin(a), i];
                    });
                    if (!front) {
                        for(let j = 0; j < 3; j++){
                            const [x, y] = birds[j], [u, v] = birds[(j + 1) % 3];
                            line(x, y, u, v, gold, .12 + b * .64);
                        }
                        dust(14, H, 37, 61);
                    }
                    for (let [x, y, d, i] of birds){
                        if (d > .25 !== front) continue;
                        const flap = sin(5 * t + i * 1.7);
                        place(x, y, .12 * cos(3 * t + i), ()=>{
                            poly([-13, -4, 1, -1, 7, -4, 2, 3, -4, 2], C);
                            poly([-8, -1, 5, 0, 1, 3], H);
                            poly([0, 1, -6, -10 - flap * 5, 4, -3], white);
                            poly([-1, 1, -10, 5 + 6 * flap, 4, 0], H);
                            path([3, 0, 7, -7, 11, -5], white, 1, 2);
                            pt(8, -7, '#f44146', 1, 2);
                            line(10, -5, 13, -4, gold);
                        }, d > 0 ? -1 : 1, 1);
                        star(x - 3, y + 5, 2, gold, .68);
                    }
                    break;
                }
            case 5: // Horyzont zdarzeń
                {
                    const r = 19 + 2 * sin(2 * t) + 4 * b, ang = -.27 + .11 * sin(t);
                    if (!front) {
                        glow(0, -36, 53, D, .65);
                        orb(0, -36, r + 3, '#140822');
                        ring(0, -36, r + 3, r + 3, C, 1);
                        ring(0, -36, r + 1, r + 1, H, .9);
                        for(let j = 0; j < 33; j++){
                            let f = fract(rand(j) + t * .27), a = j + f * 4, q = 24 + f * 34;
                            pt(cos(a) * q, sin(a) * q * .75 - 31, C, 1 - f);
                        }
                    }
                    for(let j = 0; j < 8; j++){
                        let R = 29 + j * 2.7 + b * 6, Y = 11 + .55 * j, off = front ? 0 : PI;
                        ring(0, -30, R, Y, j < 3 ? H : C, .81 - j * .062, off, PI, ang);
                        let a = fract(t * .48 + j * .39) * PI + off;
                        ring(0, -30, R, Y, j % 2 ? white : H, .88, a, min(.7, PI + off - a), ang);
                    }
                    if (front) {
                        glow(-34, -21, 16, C, .55);
                        glow(34, -42, 17, C, .55);
                        {
                            let f = fract(t / 4 - .29);
                            ring(0, -31, 22 + 47 * f, 22 + 47 * f, C, pow(1 - f, 4) * .7);
                        }
                    }
                    break;
                }
            case 6: // Kartograf nieba
                {
                    if (!front) {
                        glow(0, -27, 46, D, .41);
                        ring(0, -26, 34, 34, gold, .73);
                        ring(0, -26, 37, 37, C, .45);
                        for(let j = 0; j < 32; j++){
                            let a = j * PI / 16 + .27 * t;
                            line(34 * cos(a), -26 + 34 * sin(a), (j % 4 ? 36 : 39) * cos(a), -26 + (j % 4 ? 36 : 39) * sin(a), H, .9);
                        }
                        {
                            let prev;
                            for(let i = 0; i < 9; i++){
                                let a = i * TAU / 9 + t * .12, r = 43 + rand(i) * 13, x = r * cos(a), y = -26 + r * .8 * sin(a);
                                if (prev) line(...prev, x, y, C, .13 + .56 * peak(k - i * .65));
                                star(x, y, 2, H, .45 + .54 * peak(k - i * .65));
                                prev = [x, y];
                            }
                        }
                    }
                    for(let j = 0; j < 3; j++){
                        let p = j * PI / 3 + .26 * t, a = 1.36 * t + j * 2.22, depth = sin(a);
                        ring(0, -24, 36, 12, j === 1 ? C : gold, front ? .39 : .85, front ? 0 : PI, PI, p);
                        if (depth > 0 === front) {
                            let x = 36 * cos(a) * cos(p) - 12 * sin(a) * sin(p), y = -24 + 36 * cos(a) * sin(p) + 12 * sin(a) * cos(p);
                            glow(x, y, 10, C, .8);
                            orb(x, y, 3, D);
                            ring(x, y, 3, 3, H);
                            star(x, y, 2, white);
                        }
                    }
                    break;
                }
            case 7: // Lustrzany rozłam
                {
                    if (!front) under(24);
                    for(let j = 0; j < 12; j++){
                        let a = j * TAU / 12 + t * .28 + sin(t) * .04, r = 28 + rand(j) * 6 + 13 * b;
                        let x = cos(a) * r * 1.11, y = -24 + sin(a) * r;
                        if (sin(a) > .58 !== front) continue;
                        let h = 7 + rand(j + 6) * 9, w = 3 + rand(j + 3) * 4;
                        glow(x, y, 12, C, .21);
                        place(x, y, a - PI / 2 + .24 * sin(4 * t + j), ()=>{
                            poly([-w, -h * .5, 2, -h, w, 2, -1, h], D, .84);
                            poly([-w, -h * .5, 2, -h, -1, h], C, .68);
                            poly([2, -h, w, 2, 0, 0], H, .72);
                            path([-1, h, -w, -h * .5, 2, -h, w, 2, -1, h], C);
                            line(-w, -h * .5, 2, -h, H);
                            let q = fract(t * .7 + j * .093);
                            if (q < .4) line(-w * .54, -h + q * h * 4, 2, -h + 3 + q * h * 4, white, 1 - q * 2);
                        });
                        if (j % 3 === 0) star(x, y - 6, 3, H, peak(k * 2 + j));
                    }
                    break;
                }
            case 8: // Deszcz komet
                {
                    if (!front) {
                        glow(0, -31, 37, D, .26);
                        dust(23, H, 42, 71, 1);
                    }
                    for(let j = 0; j < 5; j++){
                        let f = fract(t * .46 + j / 5), s = j % 2 ? 1 : -1, x = s * (18 + j * 5), y = j % 2 ? 7 : -5;
                        if (y > 0 !== front) continue;
                        if (f < .6) {
                            let v = f / .6, X = x + (1 - v) * 47, Y = y - (1 - v) * 89;
                            for(let i = 0; i < 18; i++){
                                let n = i / 18;
                                line(X + i * .64, Y - i, X + i * .64 + 1, Y - i - 1, i < 6 ? H : C, 1 - n, round(4 - 3 * n));
                            }
                            glow(X, Y, 14, C, .8);
                            orb(X, Y, 2, white);
                            star(X, Y, 4, H);
                        } else {
                            let u = (f - .6) / .4;
                            splash(x, y, u, C);
                            glow(x, y, 19, H, .8 * (1 - u), 8);
                            for(let i = 0; i < 15; i++){
                                let m = (rand(i) - .5) * 39, vv = rand(i + 5) * 97;
                                line(x + m * u, y - u * (1 - u) * vv, x + m * u * 1.11, y - 1 - u * (1 - u) * vv, H, 1 - u);
                            }
                        }
                    }
                    break;
                }
            case 9: // Ćma księżycowa
                {
                    if (front) {
                        dust(21, H, 40, 56);
                        break;
                    }
                    const open = .59 + .41 * pulse(4 * t) + .06 * b;
                    each((s)=>{
                        place(0, -24, 0, ()=>{
                            glow(29, 0, 31, C, .26);
                            const outline = [
                                4,
                                4,
                                13,
                                -13,
                                28,
                                -24,
                                44,
                                -27,
                                42,
                                -16,
                                38,
                                -8,
                                32,
                                -2,
                                27,
                                1,
                                34,
                                8,
                                33,
                                16,
                                27,
                                21,
                                24,
                                17,
                                28,
                                30,
                                23,
                                36,
                                22,
                                25,
                                15,
                                17,
                                10,
                                9,
                                4,
                                4
                            ];
                            poly(outline, ink);
                            path(outline, H);
                            poly([8, 3, 17, -12, 30, -21, 42, -25, 37, -12, 28, -3], D);
                            poly([10, 4, 27, -1, 32, 8, 31, 15, 27, 19, 17, 14], D);
                            for (let [x, y] of [
                                [22, -17],
                                [33, -21],
                                [40, -18],
                                [34, -8],
                                [31, 6],
                                [24, 14]
                            ])line(7, 4, x, y, C, .84);
                            for(let i = 0; i < 5; i++){
                                orb(19 + i * 5, -14 - i * 2 - (i === 0 ? 0 : 1), 1, H);
                                pt(31 - i, 6 + i * 2, H);
                            }
                            for (let [x, y, r] of [
                                [28, -11, 5],
                                [22, 9, 4]
                            ]){
                                orb(x, y, r, ink);
                                ring(x, y, r, r, C);
                                orb(x, y, 2, H);
                                pt(x + 1, y - 1, white);
                                glow(x, y, r * 2, H, .25 + .6 * b);
                            }
                            path([27, 18, 26, 27, 23, 33], C);
                            star(23, 34, 2, H);
                        }, s * open, 1);
                        path([s * 4, -41, s * 10, -50, s * 17, -54, s * 18, -52], C);
                        pt(s * 17, -53, H, 1, 2);
                    });
                    {
                        orb(0, -56, 7, H);
                        orb(3, -58, 6, '#233243');
                        glow(-3, -54, 13, H, .24);
                    }
                    break;
                }
            case 10: // Grzybowy dwór
                {
                    for(let j = 0; j < 7; j++){
                        const a = j * TAU / 7 + .24, x = cos(a) * 25, y = sin(a) * 8, f = fract(t * .38 + j * .153), scale = .7 + .28 * sin(PI * f) + .18 * peak(k * 2 - j), r = j % 3 === 0 ? 8 : 6, h = round((12 + j % 3 * 3) * scale);
                        if (y > 0 !== front) continue;
                        let q = x + sin(t * 2 + j) * 2;
                        orb(x, y, r + 2, '#345641', 1, 3);
                        for(let l = -3; l <= 3; l++)line(x + l * 2, y, x + l * 3, y - 3 - rand(l) * 3, l % 2 ? '#8fbd56' : '#45845b');
                        line(x - 1, y - 2, q - 2, y - h + 1, '#c98e69', 1, 4);
                        line(x, y - 2, q, y - h, H, 1, 2);
                        orb(q, y - h, r, D, 1, 4);
                        orb(q, y - h - 2, r - 1, C, 1, 4);
                        rect(q - r + 1, y - h + 1, r * 2 - 1, 1, H);
                        for (let [u, v] of [
                            [-3, -2],
                            [0, -5],
                            [3, -3]
                        ])pt(q + u, y - h + v, white, 1, 2);
                        pt(x - 1, y - 5, ink);
                        pt(x + 2, y - 5, ink);
                        for(let l = 0; l < 5; l++){
                            let w = fract(f + l * .06);
                            pt(q + (l - 2) * 5 * w + sin(7 * w + j) * 2, y - h - 6 - w * 29, H, 1 - w, 2);
                        }
                    }
                    if (!front) dust(14, '#dcff9e', 26, 44);
                    break;
                }
            case 11: // Strażnicy lampionów
                {
                    if (front) {
                        dust(13, H, 28, 53);
                        break;
                    }
                    each((s)=>{
                        let u = t * 1.67, x = s * (26 + 6 * sin(2 * t) - 20 * b), y = -27 + 8 * sin(u + 1.5 * s) - 30 * b;
                        place(x, y, 0, ()=>{
                            glow(0, 0, 16, H, .35);
                            orb(0, 0, 6, '#f3e7c2', 1, 7);
                            poly([-6, 1, -6, 10, -2, 6, 0, 9, 3, 6, 6, 9, 6, 0], '#f3e7c2');
                            orb(0, 0, 4, '#4e2c47');
                            pt(-2, -1, H, 1, 2);
                            pt(1, -1, H, 1, 2);
                            line(5, 2, 10, 1, H);
                            line(10, 1, 10, 6, gold);
                            glow(10, 12, 17, C, .6);
                            orb(10, 11, 6, D, 1, 7);
                            orb(10, 11, 4, C, 1, 6);
                            orb(10, 11, 2, H, 1, 5);
                            for (let yy of [4, 17])rect(6, yy, 9, 2, ink);
                            line(10, 18, 10 + sin(3 * t) * 2, 23, C);
                        }, s, 1);
                    });
                    for(let i = 0; i < 10; i++){
                        let f = fract((t - .97) * .25 + i * .037), x = (rand(i) - .5) * 75 * f, y = -37 - f * 56;
                        glow(x, y, 7, C, 1 - f);
                        rect(x, y, 3, 4, H, 1 - f);
                    }
                    break;
                }
            case 12: // Różany urok
                {
                    if (front) {
                        dust(22, C, 36, 68, 1);
                        break;
                    }
                    each((s)=>{
                        let v = [];
                        for(let i = 0; i <= 36; i++){
                            let a = PI * (1 - i / 36), x = s * (2 + 33 * sin(a) ** 3), y = -33 - (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a)) * 1.96;
                            x += sin(3 * a + 2 * t) * 1.5;
                            v.push(x, y);
                            if (i % 4 === 0) poly([x, y, x + s * 10, y - 6, x + s * 7, y + 1], '#4fa468');
                        }
                        path(v, '#215044', 1, 3);
                        path(v, '#99d962');
                        for(let j = 0; j < 5; j++){
                            let i = 10 + j * 5, x = v[2 * i], y = v[2 * i + 1], bloom = 2.8 + 2.7 * pulse(2 * t - j * 1.08 + s * .5);
                            glow(x, y, 11, C, .31);
                            for(let n = 0; n < 6; n++){
                                let a = n * PI / 3 + t * .21;
                                orb(x + cos(a) * bloom * .74, y + sin(a) * bloom * .74, bloom * .56, n % 2 ? C : D);
                            }
                            orb(x, y, bloom * .57, C);
                            ring(x, y, bloom * .54, bloom * .54, H, .9, t + j, 4);
                            pt(x, y, H);
                        }
                    });
                    break;
                }
            case 13: // Osiem pieczęci
                {
                    const R = 31 + 4 * sin(2 * t);
                    if (!front) {
                        ring(0, -25, R, R, C, .65);
                        ring(0, -25, R - 3, R - 3, H, .43);
                        for(let j = 0; j < 8; j++){
                            let q = j * PI / 4 + t * .6, v = q + PI * .75;
                            line(R * cos(q), -25 + R * sin(q), R * cos(v), -25 + R * sin(v), C, .3 + .35 * b);
                        }
                    }
                    for(let j = 0; j < 8; j++){
                        let a = j * PI / 4 + t * .6, x = R * cos(a), y = -25 + R * sin(a), hot = peak(k - a);
                        if (sin(a) > .58 !== front) continue;
                        glow(x, y, 17, C, .24 + .67 * hot);
                        place(x, y, a - PI / 2 + .1 * sin(t * 4 + j), ()=>{
                            rect(-5, -9, 11, 19, D);
                            rect(-4, -8, 9, 17, hot > .37 ? white : H);
                            rect(-3, -7, 7, 3, C);
                            path([-2, -2, 2, -2, -1, 1, 2, 2, 0, 5], D);
                            line(0, -3, 0, 6, C);
                            pt(-2, 5, D);
                            if (hot > .1) star(0, 9, 4, H, hot);
                        }, 1, .91 + .22 * hot);
                    }
                    break;
                }
            case 14: // Chór kryształów
                {
                    if (!front) {
                        for(let j = -5; j <= 5; j++){
                            if (!j) continue;
                            let x = j * 8, y = 4 - abs(j) * 1.7, h = 12 + 29 * pulse(t * 5 - j * .86) + 9 * peak(2 * k + j);
                            glow(x, y - h, 11, C, .48);
                            poly([x - 3, y, x - 3, y - h + 5, x, y - h, x + 3, y - h + 5, x + 3, y], D);
                            poly([x - 3, y, x - 3, y - h + 5, x, y - h, x, y], C);
                            line(x - 2, y - h + 5, x, y - h, H);
                            pt(x, y - h, white);
                            for(let m = 3; m < h - 6; m += 4)rect(x - 2, y - m, 5, 1, ink, .47);
                        }
                        for(let j = -42; j <= 42; j++)for(let n = 0; n < 5; n++)pt(j, -31 + 6 * sin(.1 * j + 3 * t) + n * 3, H, .34);
                    }
                    if (front) {
                        for(let j = 0; j < 6; j++){
                            let f = fract(j / 6 + t * .21), x = -47 + 94 * f, y = -11 - 44 * f + 7 * sin(10 * f + t), col = j % 2 ? H : '#9dedff';
                            if (abs(x) < 15 && y < -23) continue;
                            orb(x, y, 3, col, .98, 2);
                            line(x + 2, y, x + 2, y - 10, col);
                            line(x + 2, y - 10, x + 6, y - 8, col, 1, 2);
                            glow(x, y, 9, C, .43);
                        }
                    }
                    break;
                }
            case 15: // Szept głębin
                {
                    if (front) {
                        for(let j = 0; j < 22; j++){
                            let f = fract(t * .32 + rand(j)), x = (j % 2 ? 1 : -1) * (17 + 20 * rand(j + 1)) + sin(t * 3 + j) * 3, y = -54 * f;
                            ring(x, y, 1 + j % 3, 1 + j % 3, C, 1 - f);
                            pt(x - 1, y - 1, H, 1 - f);
                        }
                        break;
                    }
                    orb(0, 0, 34, '#0e1448', 1, 10);
                    under(33);
                    each((s)=>{
                        for(let m = 0; m < 2; m++){
                            let pts = [];
                            for(let j = 0; j < 35; j++){
                                let f = j / 34, ang = 4.8 * f + 3 * t + s + m * 3, x = s * (10 + f * (16 + 14 * m) + sin(ang) * 12 * f + 9 * m), y = -f * (49 - 16 * m + 9 * sin(t * 2 + m)) + sin(f * 8 + t) * f * 6;
                                let r = 5.8 * (1 - f) + .5;
                                pts.push([x, y, r]);
                                orb(x, y, r + 1, D);
                            }
                            for (let [i, [x, y, r]] of pts.entries()){
                                orb(x, y, r, '#126975');
                                orb(x + s * r * .47, y, r * .54, C, .88);
                                if (i % 4 === 1) orb(x - s * r * .67, y, r * .34, H);
                            }
                            let [x, y] = pts.at(-1);
                            glow(x, y, 10, C, .47);
                        }
                    });
                    break;
                }
            case 16: // Rubinowa talia
                {
                    if (front) {
                        dust(15, H, 33, 55);
                        break;
                    }
                    for(let j = -3; j <= 3; j++){
                        const a = j * .415, hi = peak(k - j * .83), r = 38 + hi * 11, x = r * sin(a), y = -20 - r * cos(a), wid = .15 + .85 * abs(cos(2 * t - j * .62));
                        place(x, y, a, ()=>{
                            rect(-7, -10, 15, 21, ink);
                            rect(-6, -9, 13, 19, H);
                            let col = j % 2 ? D : '#22213c';
                            if (cos(2 * t - j * .62) > 0) {
                                pt(-5, -8, col, 1, 2);
                                pt(4, 7, col, 1, 2);
                                switch(j + 3){
                                    case 0:
                                    case 4:
                                        poly([0, -6, 4, 0, 0, 6, -4, 0], col);
                                        break;
                                    case 1:
                                    case 5:
                                        orb(-2, -2, 2, col);
                                        orb(2, -2, 2, col);
                                        poly([-4, -1, 4, -1, 0, 5], col);
                                        break;
                                    case 2:
                                    case 6:
                                        poly([0, -6, -4, 0, 4, 0], col);
                                        orb(-2, 1, 2, col);
                                        orb(2, 1, 2, col);
                                        line(0, 0, 0, 5, col);
                                        break;
                                    case 3:
                                        orb(0, -3, 2, col);
                                        orb(-2, 0, 2, col);
                                        orb(2, 0, 2, col);
                                        line(0, 0, 0, 5, col);
                                }
                            } else {
                                rect(-5, -8, 11, 17, D);
                                poly([0, -7, 4, 0, 0, 7, -4, 0], C);
                                poly([0, -4, 2, 0, 0, 4, -2, 0], H);
                            }
                        }, wid, 1);
                        if (hi > .25) star(x, y - 10, 4, H, hi);
                    }
                    under(20);
                    break;
                }
            case 17: // Widmowa flota
                {
                    if (!front) {
                        orb(0, 0, 45, '#0e2939', .85, 10);
                        for(let i = 0; i < 4; i++){
                            let x = i * 21 - 32, y = -18 - 8 * cos(i * 2);
                            glow(x, y, 24, C, .24, 16);
                        }
                    }
                    for(let j = 0; j < 2; j++){
                        let a = j * PI + t * .93, x = 40 * cos(a), y = -7 + 12 * sin(a) + sin(4 * t + j) * 2;
                        if (sin(a) > 0 !== front) continue;
                        let side = sin(a) > 0 ? -1 : 1;
                        place(x, y, .07 * sin(3 * t + j), ()=>{
                            poly([-13, -6, 9, -4, 15, -8, 8, 1, -9, 1], D);
                            path([-13, -6, 9, -4, 15, -8, 8, 1, -9, 1, -13, -6], C);
                            line(-1, -5, -1, -31, H);
                            line(-10, -5, -10, -20, C);
                            for(let l = 0; l < 3; l++){
                                let u = l == 2 ? -9 : 0, v = l == 2 ? -19 : -26 + l * 11, r = l === 2 ? 5 : 7;
                                poly([u - r, v, u + r, v - 1, u + r + 2, v + 5, u + r, v + 9, u - r, v + 8, u - r + 2, v + 4], l == 1 ? H : C, .92);
                                line(u - r, v, u + r, v - 1, H);
                                line(u - r + 1, v + 2, u - r + 2, v + 6, D);
                            }
                            poly([0, -31, -10, -30 + sin(t * 5) * 2, 0, -27], C);
                            for(let m = -7; m <= 7; m += 4)pt(m, -3, H);
                            glow(0, -12, 16, C, .28);
                        }, side, 1);
                    }
                    for(let j = 0; j < 3; j++)for(let x = -53; x <= 53; x++){
                        let v = sin(.25 * x + t * (3 + j) + j) * 2 + cos(.12 * x - 2 * t) * 2, y = (front ? 6 : -4) + j * 2 + v;
                        if (!front || j < 2) pt(x, y, j ? C : H, 1 - (abs(x) / 54) ** 2);
                    }
                    if (front) dust(15, H, 45, 33);
                    break;
                }
            case 18: // Kuźnia olbrzymów
                {
                    let f = fract(t * .6), impact = pow(1 - f, 5);
                    if (!front) {
                        each((s)=>{
                            let r = s < 0 ? 17 : 12, x = s * 24, y = -30 + s * 7;
                            for(let j = 0; j < 12; j++){
                                let a = TAU * j / 12 + s * t * .63;
                                place(x + cos(a) * r, y + sin(a) * r, a, ()=>{
                                    rect(-2, -2, 6, 5, D);
                                    rect(0, -2, 4, 3, C);
                                });
                                if (j % 2 === 0) line(x, y, x + cos(a) * r, y + sin(a) * r, '#975032', 1, 3);
                            }
                            ring(x, y, r, r, H);
                            ring(x, y, r - 1, r - 1, C);
                            ring(x, y, r - 2, r - 2, D);
                            ring(x, y, r - 3, r - 3, C);
                            orb(x, y, 5, D);
                            orb(x, y, 3, C);
                            star(x, y, 2, H);
                        });
                        under(26);
                        let yy = -56 - 17 * pow(sin(f * PI), .64);
                        place(0, yy, .66 * sin(PI * f), ()=>{
                            rect(0, -2, 27, 4, '#a05637');
                            rect(3, -2, 22, 1, H);
                            rect(-9, -7, 16, 13, '#81402d');
                            rect(-8, -6, 14, 10, '#b1ac9c');
                            rect(-6, -5, 9, 8, '#596674');
                            rect(-9, 4, 16, 2, C);
                            rect(-9, 4, 16, 1, H);
                        });
                        poly([-12, -50, 13, -50, 8, -46, 3, -46, 6, -42, -6, -42, -3, -46, -8, -46], '#855440');
                        rect(-8, -44, 16, 2, C);
                        rect(-12, -50, 21, 3, C);
                        line(-12, -50, 12, -50, H);
                        glow(0, -50, 28, C, impact);
                        for(let j = 0; j < 30; j++){
                            let v = rand(j) * 100 - 50, u = rand(j + 1) * 37;
                            line(v * f, -50 - u * f + 77 * f * f, v * f * 1.1, -50 - u * f + 77 * f * f + 2, j % 2 ? H : C, 1 - f);
                        }
                    }
                    if (front) {
                        dust(25, C, 32, 28);
                        splash(0, 0, f, C, 44);
                    }
                    break;
                }
            case 19: // Skarabeusz słońca
                {
                    if (front) {
                        dust(14, H, 37, 48);
                        break;
                    }
                    const open = .5 + .5 * pulse(t * 2.7), Y = -57 - 3 * cos(t * 2.7);
                    glow(0, Y, 20, C, .47);
                    orb(0, Y, 7, D);
                    orb(0, Y, 6, C);
                    orb(0, Y, 4, H);
                    ring(0, Y, 9, 9, C);
                    for(let i = 0; i < 12; i++){
                        let a = i * PI / 6 + t * .36;
                        line(10 * cos(a), Y + 10 * sin(a), 13 * cos(a), Y + 13 * sin(a), gold);
                    }
                    each((s)=>{
                        for(let j = 8; j >= 0; j--){
                            let a = (-.86 + 1.6 * j / 8) * open + .5 * (1 - open), r = (48 - j * .6) * (open * .21 + .79), x = s * (7 + r * cos(a)), y = -28 + r * sin(a);
                            let p = [s * 9, -31, x - s * 3 * sin(a), y + cos(a) * 3, x + s * 4 * cos(a), y + sin(a) * 4, x + s * 3 * sin(a), y - cos(a) * 3, s * 9, -31];
                            poly(p, j % 2 ? '#05a3ab' : '#0f6175');
                            path(p, j % 2 ? C : H, .97);
                            line(x - s * 5 * cos(a), y - 5 * sin(a), x, y, H);
                            star(x, y, 3, H, peak(2 * k - j * .75));
                        }
                        path([s * 4, -38, s * 10, -46, s * 9, -52], C, 1, 2);
                        orb(s * 8, -42, 5, D, 1, 8);
                        orb(s * 8, -42, 4, '#147b81', 1, 7);
                        ring(s * 8, -42, 5, 8, H, .87);
                    });
                    under(21);
                    break;
                }
            case 20: // Brama snów
                {
                    if (!front) {
                        const y = -65 + 2 * cos(t * 1.51);
                        glow(0, -33, 45, C, .32);
                        orb(15 * sin(t * .78), -39 + 4 * cos(t), 16, '#f59685');
                        orb(15 * sin(t * .78) - 1, -41 + 4 * cos(t), 14, H);
                        each((s)=>{
                            rect(s * 27 - 3, y + 3, 7, -y - 2, D);
                            rect(s * 27 - 2, y + 5, 2, -y - 6, C);
                            rect(s * 27 - 4, -10, 9, 11, ink);
                            rect(s * 27 - 5, -11, 11, 2, gold);
                            rect(s * 27 - 5, y + 5, 11, 2, ink);
                            line(s * 27, y + 17, s * 34, y + 19, D, 1, 2);
                            place(s * 34, y + 19, sin(3 * t + s) * .24, ()=>{
                                line(0, 0, 0, 6, gold);
                                glow(0, 11, 12, C, .71);
                                orb(0, 11, 5, D, 1, 7);
                                orb(0, 11, 3, C, 1, 6);
                                rect(-1, 6, 3, 11, H);
                                rect(-4, 4, 9, 2, ink);
                                rect(-4, 17, 9, 2, ink);
                                line(0, 19, 0, 24, gold);
                            });
                        });
                        rect(-34, y + 13, 69, 4, D);
                        rect(-35, y + 13, 71, 1, '#ffb386');
                        for(let x = -42; x <= 42; x++){
                            let v = y - 4 * pow(x / 42, 4);
                            rect(x, v, 1, 7, ink);
                            rect(x, v + 1, 1, 1, H);
                            rect(x, v + 6, 1, 2, D);
                        }
                        rect(-4, y + 3, 9, 13, ink);
                        rect(-3, y + 5, 7, 10, gold);
                        rect(-2, y + 6, 5, 8, D);
                        pt(0, y + 9, H);
                        for(let j = -2; j <= 2; j++)line(2 * j, 0, 6 * j, 13, H, .51);
                        for (let y of [2, 6, 12])rect(-y, y, y * 2, 1, C, .6);
                    }
                    for(let i = 0; i < 38; i++){
                        let f = fract(t * .23 + rand(i)), x = (rand(i + 8) - .5) * 93 + 7 * sin(6 * f + i), y = -77 + 94 * f;
                        if (i % 3 === 0 !== front) continue;
                        line(x, y, x + cos(5 * t + i) * 2, y + 1, i % 2 ? C : H, sin(PI * f), i % 4 ? 1 : 2);
                    }
                    break;
                }
        }
    }
    // One cached pair of layers, anchored at the feet.
    const X = 116, Y = 120;
    function buffer(w, h) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        return canvas.getContext('2d');
    }
    let active = null, outline = null;
    function setup(p) {
        const layer = () => ({g: buffer(X * 2, Y + 68), tick: -1});
        return {p, layers: [layer(), layer()]};
    }
    function render(layer, p, t, front, head) {
        const g = layer.g;
        g.clearRect(0, 0, g.canvas.width, g.canvas.height);
        g.save();
        try {
            g.translate(X, Y);
            g.imageSmoothingEnabled = false;
            if (!front) {
                g.globalAlpha = .55;
                g.fillStyle = '#030612';
                g.beginPath();
                g.ellipse(0, 0, 14, 4, 0, 0, TAU);
                g.fill();
                const light = g.createRadialGradient(0, -19, 0, 0, -19, 43);
                light.addColorStop(0, p.c);
                light.addColorStop(.38, p.c + '75');
                light.addColorStop(1, p.c + '00');
                g.fillStyle = light;
                g.globalAlpha = .12 + .07 * pulse(4 * t);
                g.fillRect(-43, -62, 86, 86);
            }
            drawEffect(g, p, t, front);
            if (front) g.clearRect(-10 * head, -43 * head, 20 * head, 16 * head);
        } finally {
            g.restore();
        }
    }
    // Capture only the active sprite frame. Never read pixels from the game canvas.
    function spriteOutline(hero, p) {
        if (!hero?.drawIcon) return null;
        let sprite = null;
        const probe = {
            globalAlpha: 1,
            save () {},
            restore () {},
            fillRect () {},
            strokeRect () {},
            fillText () {},
            drawImage (image, sx, sy, w, h, dx, dy, dw, dh) {
                if (arguments.length === 9 && w > 0 && h > 0 && w <= 256 && h <= 256 && (!sprite || sprite.h < h)) sprite = {
                    image,
                    sx,
                    sy,
                    w,
                    h
                };
            }
        };
        try {
            hero.drawIcon(probe, true);
            if (!sprite) return null;
            const { image, sx, sy, w, h } = sprite;
            if (outline?.image === image && outline.sx === sx && outline.sy === sy && outline.w === w && outline.h === h && outline.p === p) return outline;
            const g = outline?.w === w && outline.h === h ? outline.g : buffer(w + 4, h + 4);
            outline = null;
            g.clearRect(0, 0, w + 4, h + 4);
            g.save();
            try {
                for (const [x, y] of [
                    [1, 2],
                    [3, 2],
                    [2, 1],
                    [2, 3]
                ])g.drawImage(image, sx, sy, w, h, x, y, w, h);
                g.globalCompositeOperation = 'source-in';
                g.fillStyle = p.c;
                g.fillRect(0, 0, w + 4, h + 4);
            } finally {
                g.restore();
            }
            outline = {
                ...sprite,
                g,
                p
            };
            return outline;
        } catch {
            return null;
        }
    }
    function paint(ctx, p, t, front, frame) {
        if (active?.p !== p) active = setup(p);
        const layer = active.layers[Number(front)], tick = fl(t * 30);
        const head = front ? frame.height / (48 * frame.scale) : 0;
        if (layer.tick !== tick || layer.head !== head) {
            render(layer, p, tick / 30, front, head);
            layer.head = head;
            layer.tick = tick;
        }
        ctx.save();
        try {
            ctx.imageSmoothingEnabled = false;
            const scale = frame.scale;
            ctx.drawImage(layer.g.canvas, -X, -Y);
            if (!front) {
                const sprite = spriteOutline(frame.hero, p);
                if (sprite) {
                    ctx.scale(1 / scale, 1 / scale);
                    ctx.globalAlpha = .6 + .32 * pulse(t * 3);
                    ctx.drawImage(sprite.g.canvas, -round(sprite.w / 2) - 2, -sprite.h);
                }
            }
        } finally {
            ctx.restore();
        }
    }
    function drawName(g, frame, below) {
        const { x, y, height, p, scale, nick, t } = frame;
        const m = g.getTransform();
        const top = y - max(height, p.above * scale) - 15, bottom = y + p.below * scale + 16;
        const fits = (cy)=>(cy - 12) * m.d + m.f >= 0 && (cy + 12) * m.d + m.f <= g.canvas.height;
        const preferred = below ? bottom : top;
        const alternate = below ? top : bottom;
        const cy = round(fits(preferred) || !fits(alternate) ? preferred : alternate);
        g.font = 'bold 12px Arimo, Arial, sans-serif';
        g.textBaseline = 'middle';
        g.textAlign = 'center';
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = 1;
        const half = max(34, Math.ceil(min(180, g.measureText(nick).width) / 2) + 15);
        g.fillStyle = '#100f1cef';
        g.fillRect(x - half, cy - 9, half * 2, 19);
        g.fillStyle = p.c;
        for (const s of [-1, 1]){
            g.fillRect(x - half + 3, cy + s * 9, 2 * half - 6, 1);
            g.fillRect(x + s * half, cy - 6, 1, 13);
            g.fillRect(x + s * (half - 2) - 1, cy - 7, 3, 1);
            g.fillRect(x + s * (half - 2) - 1, cy + 7, 3, 1);
            g.fillRect(x + s * (half - 4) - 2, cy - 2, 5, 5);
        }
        g.fillStyle = p.light;
        for (const s of [-1, 1])g.fillRect(x + s * (half - 4) - 1, cy - 1, 3, 3);
        const gradient = g.createLinearGradient(x - half, cy, x + half, cy);
        gradient.addColorStop(0, p.c);
        gradient.addColorStop(.2, p.light);
        gradient.addColorStop(.26 + .48 * pulse(t * 2), white);
        gradient.addColorStop(.8, p.light);
        gradient.addColorStop(1, p.c);
        g.fillStyle = gradient;
        g.fillText(nick, x, cy, 180);
    }
    root.DoiuaAuraPixel = Object.freeze({
        presets: Object.freeze(presets),
        ready: ()=>true,
        paint,
        drawName
    });
})(globalThis);
