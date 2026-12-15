import { startupReport } from './startup.js';
import { crowdDelta, crowdReport } from './crowd.js';
import { traceFrames, differences } from './operations.js';
import { mib, number } from './results.js';
import { HD_SCALE } from '../engine/layout.js';

const ms = (v) => number(v, 3) + ' ms';
const ranking = (rows) => rows.filter((r) => !r.error).sort((a, b) => b.total - a.total);
const kb = (bytes) => number(bytes / 1024, 1) + ' KiB';
function summary(rows) {
  return ['pixel', 'hd'].flatMap((kind) => {
    const group = rows.filter((r) => r.kind === kind);
    const mean = (k) => group.reduce((sum, r) => sum + r[k], 0) / group.length;
    return group.length ? [[kind === 'hd' ? 'HD' : 'Pikselowe', mean('total'), mean('generate')]] : [];
  });
}
function operationReport(lines, ranked, previous) {
  if (!ranked.length) return;
  for (const [name, total, generate] of summary(ranked))
    lines.push(name + ' • nowa ' + ms(total) + ' • generowanie ' + ms(generate));
  const deltas = differences(ranked, previous);
  if (deltas.length) {
    const sum = (k) => deltas.reduce((n, r) => n + r[k], 0);
    lines.push(
      'Porównanie z ' +
        previous.version +
        ' • ' +
        deltas.length +
        ' wspólnych wzorów • średnia zmiana czasu nowej pary ' +
        ms(sum('delta') / deltas.length) +
        ' • generowania ' +
        ms(sum('generation') / deltas.length),
      previous.ranges
        ? 'Sprawdź wzrost o min. 10% i 0,020 ms przy rozłącznych zakresach średnich.'
        : 'Starszy profil bez zakresów. Dostępne są różnice średnich.',
      'Wzór | Δ nowa | Δ generowanie | Δ grafiki i bufory | Δ fillRect | Δ P95 generowania',
    );
    for (const r of deltas.sort((a, b) => b.delta - a.delta))
      lines.push(
        [
          r.name,
          ms(r.delta),
          ms(r.generation),
          kb(r.bytes),
          number(r.fills),
          r.high === null ? '–' : ms(r.high),
        ].join(' | ') + (r.slower ? ' • sprawdź spowolnienie' : ''),
      );
  } else lines.push('Brak poprzedniego porównywalnego profilu. Pełny pomiar posłuży za punkt odniesienia.');
  lines.push(
    '',
    'Operacje poza pomiarem czasu • średnie na parę z ' +
      traceFrames +
      ' chwil. Wywołania pędzla obejmują tylko bezpośrednie polecenia wzoru.',
    'Wzór | fillRect / drawImage | save / restore | translate / rotate / scale / setTransform | beginPath / stroke / fill | poly / path / orb / orbs / ring | gradienty start / na parę | nowe Canvas start / animacja łącznie | tablice KiB / poświaty KiB',
  );
  for (const r of ranked) {
    const c = r.ops;
    if (!c) continue;
    const per = (...keys) => keys.map((k) => number((c[k] ?? 0) / traceFrames)).join('/');
    lines.push(
      [
        r.name,
        per('fillRect', 'drawImage'),
        per('save', 'restore'),
        per('translate', 'rotate', 'scale', 'setTransform'),
        per('beginPath', 'stroke', 'fill'),
        per('poly', 'path', 'orb', 'orbs', 'ring'),
        c.gradients +
          '/' +
          number(((c.createRadialGradient ?? 0) + (c.createLinearGradient ?? 0)) / traceFrames),
        c.cold + '/' + (c.canvases ?? 0),
        number(r.geometry / 1024) + '/' + number(r.lights / 1024),
      ].join(' | '),
    );
  }
}
function retention(rows) {
  const a = rows[0],
    b = rows.at(-1);
  if (rows.some((r) => !r.stable || r.errors || r.swaps))
    return 'Wynik orientacyjny. Sprawdź zmiany map, błędy i zasoby po cyklu.';
  const diff = b.bytes - a.bytes;
  if (diff > 0)
    return 'Po odpoczynku zostało o ' + mib(diff) + ' więcej niż w pierwszym cyklu. Powtórz próbę.';
  return 'Po trzecim cyklu pamięć nie przekracza wyniku pierwszego cyklu.';
}
export function benchReport(reports, version) {
  const lines = ['Aura Lab ' + version + ' • Canvas 2D'];
  const { profile, memory } = reports;
  if (reports.startup) startupReport(lines, reports.startup);
  if (profile) {
    const ranked = ranking(profile);
    lines.push(
      '',
      'Profil aur • ' + ranked.length + '/' + profile.length + ' • HD ' + HD_SCALE + '% • pikselowe 100%',
      '3 × 120 chwil po rozgrzewce. Mediany z trzech prób dla pary warstw, bez postaci i ramek. Maksimum z 360 próbek.',
      'Wzór | nowa z rysowaniem | samo generowanie (śr. / P95 / maks.) | gotowa | grafiki i bufory | zakres średnich nowej pary',
    );
    for (const r of ranked)
      lines.push(
        r.name +
          ' (' +
          (r.kind === 'hd' ? 'HD' : 'pikselowa') +
          ') | ' +
          ms(r.total) +
          ' | ' +
          [r.generate, r.p95, r.max].map(ms).join(' / ') +
          ' | ' +
          ms(r.ready) +
          ' | ' +
          mib(r.bytes) +
          ' | ' +
          ms(r.low ?? r.total) +
          '–' +
          ms(r.high ?? r.total),
      );
    operationReport(lines, ranked, reports.previous);
    for (const r of profile) if (r.error) lines.push(r.name + ' • pominięto • ' + r.error);
  }
  if (reports.crowd) crowdReport(lines, reports.crowd, reports.priorCrowd);
  if (memory) {
    lines.push('', 'Pamięć • 90 s • 3 × (20 s zmian + 10 s z własną aurą) • próbki co ok. 200 ms');
    memory.forEach((r, i) => {
      lines.push(
        'Cykl ' +
          (i + 1) +
          ' • maks. graczy ' +
          r.players +
          ' • maks. wzorów ' +
          r.patterns +
          ' • szczyt ' +
          mib(r.peak) +
          ' • po wyciszeniu ' +
          mib(r.bytes),
        'Po cyklu • grafiki ' +
          mib(r.decoded) +
          ' (' +
          r.textures +
          ') • bufory ' +
          mib(r.surfaces) +
          ' (' +
          r.buffers +
          ') • ramki ' +
          mib(r.labels) +
          ' • wczytywane ' +
          r.loading +
          ' • stabilna scena ' +
          (r.stable ? 'tak' : 'nie'),
        'Tablice geometrii (osobno) • szczyt ' +
          kb(r.geometryPeak ?? 0) +
          ' • po cyklu ' +
          kb(r.geometry ?? 0) +
          ' • poświaty w buforach HD ' +
          kb(r.lightPeak ?? 0) +
          ' → ' +
          kb(r.lights ?? 0),
        'W cyklu • zmiany mapy ' + r.swaps + ' • maks. błędów ' + r.errors + ' • próbek ' + r.samples,
      );
    });
    lines.push(retention(memory));
  }
  lines.push(
    '',
    'Pamięć grafik i Canvas jest szacowana. Tablice geometrii są liczone osobno. Bez pozostałych obiektów JS i pracy GPU.',
  );
  return lines.join('\n');
}
export function benchView({ el, button, layout, bench, version, win, setStatus, engine }) {
  const { state } = bench;
  const help = el(
    'div',
    'note',
    'Pełny test trwa ok. 4 min przy 57 FPS plus ładowanie. Możesz chodzić. Profil i wyniki tłumu zostają lokalnie do porównań.',
  );
  const suite = button(
    'action primary',
    'Pełny test silnika',
    'Ładowanie, WebGL 2, profil, operacje, tłum, spotkania i pamięć w jednej serii',
  );
  suite.id = 'bench-suite';
  const startup = button(
    'action',
    'Start, obroty i WebGL 2',
    'Ładowanie, obroty czterech postaci i próba łączenia WebGL 2 z Canvas 2D poza mapą',
  );
  startup.id = 'startup-test';
  const profile = button(
    'action',
    'Profil wszystkich aur (' + state.count + ')',
    '3 przebiegi i zliczanie operacji. Około 93 s przy 57 FPS plus ładowanie',
  );
  const crowd = button(
    'action',
    'Spotkania i tłum',
    '1 i 2 postacie w ruchu oraz tłum 50, 100 i 200 osób. Około 72 s przy 57 FPS plus ładowanie',
  );
  crowd.id = 'crowd-test';
  const memory = button('action', 'Test pamięci · 90 s', 'Trzy cykle obciążenia i odpoczynku');
  const stop = button('action', 'Przerwij test', 'Przywróć podgląd');
  const copy = button('action', 'Kopiuj raport', 'Kopiuj wszystkie ukończone testy silnika');
  const info = el('div', 'bench-status'),
    progress = el('progress', 'progress');
  const output = el('div', 'bench-output'),
    manual = el('textarea', 'bench-report');
  profile.id = 'profile-auras';
  memory.id = 'memory-test';
  copy.id = 'bench-copy';
  stop.id = 'bench-stop';
  progress.max = 1;
  progress.setAttribute('aria-label', 'Postęp testu silnika');
  info.setAttribute('role', 'status');
  manual.rows = 5;
  manual.readOnly = true;
  manual.hidden = true;
  manual.setAttribute('aria-label', 'Raport silnika');
  engine.append(help, suite, startup, profile, crowd, memory, info, progress, stop, output, copy, manual);
  function run(kind) {
    manual.hidden = true;
    if (kind) bench.begin(kind);
    else bench.cancel();
    setStatus();
    layout();
  }
  suite.onclick = () => run('suite');
  startup.onclick = () => run('startup');
  profile.onclick = () => run('profile');
  crowd.onclick = () => run('crowd');
  memory.onclick = () => run('memory');
  stop.onclick = () => run(null);
  copy.onclick = async () => {
    const report = manual.value;
    try {
      await win.navigator.clipboard.writeText(report);
      if (manual.value === report && !state.running) copy.textContent = 'Skopiowano';
    } catch {
      if (manual.value !== report || state.running) return;
      manual.hidden = false;
      manual.select();
      copy.textContent = 'Skopiuj zaznaczenie Ctrl+C';
      layout();
    }
  };
  let lastStartup, lastProfile, lastMemory, lastCrowd;
  function row(name, value) {
    const item = el('div', 'metric');
    item.append(el('span', '', name), el('b', '', value));
    output.append(item);
  }
  return function refresh(d) {
    const { running, reason, reports } = state;
    const has = !!(reports.startup || reports.profile || reports.memory || reports.crowd);
    suite.disabled =
      startup.disabled =
      profile.disabled =
      crowd.disabled =
      memory.disabled =
        !d.connected || d.fault;
    suite.hidden = startup.hidden = profile.hidden = crowd.hidden = memory.hidden = running;
    help.hidden = running || has;
    info.hidden = !running && !reason;
    info.textContent = running ? state.label : reason;
    progress.hidden = stop.hidden = !running;
    progress.value = state.progress;
    copy.hidden = output.hidden = running || !has;
    if (
      lastStartup === reports.startup &&
      lastProfile === reports.profile &&
      lastMemory === reports.memory &&
      lastCrowd === reports.crowd
    )
      return;
    lastStartup = reports.startup;
    lastCrowd = reports.crowd;
    lastProfile = reports.profile;
    lastMemory = reports.memory;
    output.replaceChildren();
    if (lastStartup) {
      for (const r of lastStartup.rows) row(r.warm ? 'Gotowy wzór' : r.title, r.error ?? ms(r.first));
      for (const r of lastStartup.rotation) if (r.turn) row('Skręty postaci · ' + r.title, ms(r.avg));
      const h = lastStartup.hybrid;
      if (h.message) output.append(el('div', 'note', h.message));
      else {
        row('Prostokąty · JS', '2D / hybryda');
        for (const r of h.rows)
          row(r.count + ' prost.', number(r.plain.avg, 3) + ' / ' + number(r.batch.avg, 3) + ' ms');
        if (h.rows.some((r) => r.mismatch))
          output.append(el('div', 'note', 'WebGL 2 dał inny obraz. Szczegóły w raporcie.'));
      }
    }
    if (lastProfile) {
      const rows = ranking(lastProfile);
      for (const [name, total] of summary(rows)) row(name + ' · nowa para', ms(total));
      const delta = differences(rows, reports.previous);
      if (delta.length)
        row(
          'Zmiana względem ' + reports.previous.version,
          ms(delta.reduce((sum, x) => sum + x.delta, 0) / delta.length),
        );
      const flags = delta.filter((d) => d.slower);
      if (flags.length) row('Sprawdź spowolnienie', flags.length + ' wz.');
      row('Najdroższe wzory', rows.length + ' / ' + state.count);
      for (const r of rows.slice(0, 5)) row(r.name, ms(r.total));
    }
    if (lastCrowd) {
      const alerts = lastCrowd.filter((r) => crowdDelta(r, reports.priorCrowd)?.slower);
      if (alerts.length) row('Tłum · do sprawdzenia', alerts.length + ' scen');
      for (const r of lastCrowd) if (r.encounter) row(r.label, number(r.ms, 2) + ' ms');
      row('Tłum · mieszane', 'Śr. / P95');
      for (const r of lastCrowd)
        if (r.key.endsWith('-3'))
          row(r.count + ' postaci', number(r.ms, 2) + ' / ' + number(r.p95, 2) + ' ms');
    }
    if (lastMemory) {
      row('Pamięć', 'Szczyt → po cyklu');
      lastMemory.forEach((r, i) => row('Cykl ' + (i + 1), mib(r.peak) + ' → ' + mib(r.bytes)));
      output.append(el('div', 'note', retention(lastMemory)));
    }
    manual.value = benchReport(reports, version);
    manual.hidden = true;
    copy.textContent = 'Kopiuj raport';
    layout();
  };
}
