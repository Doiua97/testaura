// ==UserScript==
// @name         Aura Lab — Margonem NI
// @namespace    https://github.com/Doiua97/testaura
// @version      0.6.0
// @description  Lokalne laboratorium aur HD i pikselowych dla Margonem NI.
// @author       Doiua
// @match        https://*.margonem.pl/*
// @match        https://*.margonem.com/*
// @exclude      https://www.margonem.pl/*
// @exclude      https://www.margonem.com/*
// @exclude      https://commons.margonem.pl/*
// @exclude      https://commons.margonem.com/*
// @run-at       document-idle
// @noframes
// @connect      raw.githubusercontent.com
// @grant        GM_xmlhttpRequest
// @grant        unsafeWindow
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @updateURL    https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js
// @downloadURL  https://raw.githubusercontent.com/Doiua97/testaura/main/aura.user.js
// ==/UserScript==

(async () => {
    'use strict';
    const base = 'https://raw.githubusercontent.com/Doiua97/testaura/';
    const client = unsafeWindow;
    if (client.__doiuaAuraLab) return;
    const lifetime = new AbortController();
    client.addEventListener('pagehide', () => lifetime.abort(), {once:true});
    function download(path, signal = lifetime.signal) {
        const url = base + path;
        return new Promise((resolve, reject) => {
            signal.throwIfAborted();
            let request;
            const cancel = () => { reject(signal.reason); request?.abort(); };
            const done = () => signal.removeEventListener('abort',cancel);
            const fail = () => {done();reject(Error('Nie udało się pobrać ' + path));};
            signal.addEventListener('abort',cancel,{once:true});
            request = GM_xmlhttpRequest({
                method:'GET', url, anonymous:true, timeout:15000, responseType:'arraybuffer',
                nocache:path.startsWith('main/'), onerror:fail, ontimeout:fail, onabort:fail,
                onload(r) {
                    done();
                    if (r.status !== 200 || (r.finalUrl && r.finalUrl !== url) ||
                        !r.response?.byteLength || r.response.byteLength > 2097152) return fail();
                    resolve(r.response);
                }
            });
        });
    }
    const manifest = JSON.parse(new TextDecoder().decode(await download('main/manifest.json')));
    if (manifest.contract !== 1 || !/^[a-f0-9]{40}$/.test(manifest.revision)) throw Error('Niezgodny manifest Aura Lab');
    async function read(path,signal) {
        const expected = manifest.files[path];
        if (!/^(dist\/(lab|hd|pixel)\.js|assets\/[a-z0-9-]+\/(aura|name)\.webp)$/.test(path) ||
            !/^[a-f0-9]{64}$/.test(expected)) throw Error('Nieznany plik Aura Lab');
        const bytes = await download(manifest.revision + '/' + path,signal);
        const digest = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
        if (Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('') !== expected) throw Error('Niezgodna suma ' + path);
        return bytes;
    }
    async function loadModule(id) {
        const bytes = await read('dist/' + id + '.js');
        const url = URL.createObjectURL(new Blob([bytes], {type:'text/javascript'}));
        try { return await import(url); } finally { URL.revokeObjectURL(url); }
    }
    const lab = await loadModule('lab');
    if (lab.version !== manifest.version) throw Error('Niezgodna wersja Aura Lab');
    if (!lifetime.signal.aborted) lab.start({
        client, read, loadModule,
        load: () => GM_getValue('aura-lab',{}),
        save: value => GM_setValue('aura-lab',value),
        menu: (name,fn) => GM_registerMenuCommand(name,fn),
        unmenu: id => GM_unregisterMenuCommand(id)
    });
})().catch(error => console.error('[Aura Lab] Nie udało się uruchomić dodatku.', error));
