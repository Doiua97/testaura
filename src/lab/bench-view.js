import { replayReport } from './replay.js';
import { startupReport } from './startup.js';
import { crowdDelta, crowdReport } from './crowd.js';
import { traceFrames, differences } from './operations.js';
import { mib, number } from './results.js';

const ms = (v) => number(v, 3) + ' ms';
const ranking = (rows) => rows.filter((r) => !r.error).sort((a, b) => b.total - a.total);
const kb = (bytes) => number(bytes / 1024, 1) + ' KiB';
function summary(rows) {
  const groups = [];
  for (const [kind, name] of [
    ['pixel', 'Pikselowe'],
    ['contour', 'Konturowe'],
  ]) {
    const list = rows.filter((r) => r.kind === kind);
    const mean = (k) => list.reduce((sum, r) => sum + r[k], 0) / list.length;
    if (list.length) groups.push([name, mean('total'), mean('generate')]);
  }
  return groups;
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
      'Wzór | Δ nowa | Δ generowanie | Δ bufory | Δ fillRect | Δ P95 generowania',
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
    'Wzór | fillRect / drawImage / putImageData | save / restore | translate / rotate / scale / setTransform | beginPath / stroke / fill | poly / path / orb / orbs / ring | gradienty start / na parę | nowe Canvas start / animacja łącznie | tablice KiB',
  );
  for (const r of ranked) {
    const c = r.ops;
    if (!c) continue;
    const per = (...keys) => keys.map((k) => number((c[k] ?? 0) / traceFrames)).join('/');
    lines.push(
      [
        r.name,
        per('fillRect', 'drawImage', 'putImageData'),
        per('save', 'restore'),
        per('translate', 'rotate', 'scale', 'setTransform'),
        per('beginPath', 'stroke', 'fill'),
        per('poly', 'path', 'orb', 'orbs', 'ring'),
        c.gradients +
          '/' +
          number(((c.createRadialGradient ?? 0) + (c.createLinearGradient ?? 0)) / traceFrames),
        c.cold + '/' + (c.canvases ?? 0),
        number(r.geometry / 1024),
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
      'Profil aur • ' + ranked.length + '/' + profile.length + ' • 100% skali bazowej',
      '3 × 120 chwil po rozgrzewce. Mediany z trzech prób dla podstawowej pary warstw. Ruch postaci, efekty dynamiczne i atmosferę mierzy symulacja A/B. Maksimum z 360 próbek.',
      'Powtórzenie uwzględnia rysowanie bezpośrednie. Dla Pięści Tytana, Widma błyskawicy i Ducha Pradawnej Bestii generowanie obejmuje też rysowanie.',
      'Wzór | nowa z rysowaniem | generowanie (śr. / P95 / P99 / maks.) | powtórzenie | bufory | zakres średnich nowej pary',
    );
    for (const r of ranked)
      lines.push(
        r.name +
          ' (' +
          (r.kind === 'contour' ? 'konturowa' : 'pikselowa') +
          ') | ' +
          ms(r.total) +
          ' | ' +
          [r.generate, r.p95, r.p99 ?? r.p95, r.max].map(ms).join(' / ') +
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
  if (reports.replay) replayReport(lines, reports.replay);
  if (memory) {
    lines.push(
      '',
      'Pamięć • 90 s • 3 × (20 s zmian na symulowanych postaciach + 10 s z własną aurą) • próbki co ok. 200 ms',
    );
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
        'Po cyklu • bufory ' +
          mib(r.surfaces) +
          ' (' +
          r.buffers +
          ') • wczytywane ' +
          r.loading +
          ' • stabilna scena ' +
          (r.stable ? 'tak' : 'nie'),
        'Tablice geometrii (osobno) • szczyt ' +
          kb(r.geometryPeak ?? 0) +
          ' • po cyklu ' +
          kb(r.geometry ?? 0),
        'Powrót do jednego zestawu • ' +
          (r.recovered == null ? 'brak' : number(r.recovered / 1000, 2) + ' s') +
          (r.heapEnd != null
            ? ' • sterta JS całej strony, orientacyjnie szczyt / koniec ' +
              mib(r.heapPeak) +
              ' / ' +
              mib(r.heapEnd)
            : ''),
        'W cyklu • zmiany mapy ' + r.swaps + ' • maks. błędów ' + r.errors + ' • próbek ' + r.samples,
      );
    });
    lines.push(retention(memory));
  }
  lines.push(
    '',
    'Pamięć buforów Canvas jest szacowana. Tablice geometrii są liczone osobno. Bez pozostałych obiektów JS i pracy GPU.',
  );
  return lines.join('\n');
}
export function benchView({ el, button, layout, bench, version, win, setStatus, engine }) {
  const { state } = bench;
  const help = el(
    'div',
    'note',
    'Pełny test trwa ok. 8 min przy 57 FPS plus ładowanie. Symuluje ruch, tłum, atmosferę i pamięć bez innych graczy. Pozostaw kartę i panel otwarte.',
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
    'Obroty, prostokąty i pełne klatki z atmosferą w WebGL 2 i Canvas 2D poza mapą',
  );
  startup.id = 'startup-test';
  const profile = button(
    'action',
    'Profil wszystkich aur (' + state.count + ')',
    '3 przebiegi i zliczanie operacji. Około 65 s przy 57 FPS plus ładowanie',
  );
  const crowd = button(
    'action',
    'Spotkania i tłum',
    '1 i 2 postacie w ruchu oraz tłum 50, 100 i 200 osób. Około 85 s przy 57 FPS plus ładowanie',
  );
  crowd.id = 'crowd-test';
  const replay = button(
    'action',
    'Symulacja A/B i GPU',
    'Ruch, obrysy, tłum, rozdzielczości i licznik WebGL 2',
  );
  replay.id = 'replay-test';
  state.preview = el('div', 'bench-preview');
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
  engine.append(
    help,
    suite,
    replay,
    startup,
    profile,
    crowd,
    memory,
    info,
    progress,
    state.preview,
    stop,
    output,
    copy,
    manual,
  );
  function run(kind) {
    manual.hidden = true;
    if (kind) bench.begin(kind);
    else bench.cancel();
    setStatus();
    layout();
  }
  suite.onclick = () => run('suite');
  replay.onclick = () => run('replay');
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
  let lastReplay, lastStartup, lastProfile, lastMemory, lastCrowd;
  function row(name, value) {
    const item = el('div', 'metric');
    item.append(el('span', '', name), el('b', '', value));
    output.append(item);
  }
  return function refresh(d) {
    const { running, reason, reports } = state;
    const has = !!(reports.replay || reports.startup || reports.profile || reports.memory || reports.crowd);
    replay.disabled =
      suite.disabled =
      startup.disabled =
      profile.disabled =
      crowd.disabled =
      memory.disabled =
        !d.connected || d.fault;
    replay.hidden = suite.hidden = startup.hidden = profile.hidden = crowd.hidden = memory.hidden = running;
    help.hidden = running || has;
    info.hidden = !running && !reason;
    info.textContent = running ? state.label : reason;
    progress.hidden = stop.hidden = !running;
    progress.value = state.progress;
    copy.hidden = output.hidden = running || !has;
    if (
      lastReplay === reports.replay &&
      lastStartup === reports.startup &&
      lastProfile === reports.profile &&
      lastMemory === reports.memory &&
      lastCrowd === reports.crowd
    )
      return;
    lastReplay = reports.replay;
    lastStartup = reports.startup;
    lastCrowd = reports.crowd;
    lastProfile = reports.profile;
    lastMemory = reports.memory;
    output.replaceChildren();
    if (lastReplay) {
      row('Symulacja A/B', lastReplay.rows.length + ' scen');
      for (const r of lastReplay.rows)
        if (r.title === 'Pełna • ruch' || r.title === 'Mix 200') row(r.title + ' ' + r.width, ms(r.on.ms));
      row('Licznik GPU', lastReplay.gpu.reason ? 'niedostępny' : 'WebGL 2');
      if (lastReplay.gpu.reason) output.append(el('div', 'note', lastReplay.gpu.reason));
    }
    if (lastStartup) {
      for (const r of lastStartup.rows) row(r.title, r.error ?? ms(r.first));
      for (const r of lastStartup.rotation) if (r.turn) row('Skręty postaci · ' + r.title, ms(r.avg));
      row('Porównanie z 0.21.0', lastStartup.paired?.rows?.length ?? 'niedostępne');
      const h = lastStartup.hybrid;
      if (h.message) output.append(el('div', 'note', h.message));
      else {
        row('Prostokąty · JS', '2D / hybryda');
        for (const r of h.rows)
          row(r.count + ' prost.', number(r.plain.avg, 3) + ' / ' + number(r.batch.avg, 3) + ' ms');
        if (h.failed) output.append(el('div', 'note', 'Pełna próba WebGL 2 niedostępna.'));
        if (h.frames?.length) {
          const total = h.frames.reduce((s, r) => s + r.painted, 0);
          const changed = h.frames.reduce((s, r) => s + r.changed, 0);
          row('Zgodne pełne klatki', total - changed + ' / ' + total);
        }
        if (h.retained?.length) {
          const same = h.retained.filter((r) => !r.changed);
          row('Atlas · zgodne sceny', same.length + ' / ' + h.retained.length);
          row(
            'Zgodne i szybsze śr. oraz P95',
            same.filter((r) => r.hybrid.avg < r.plain.avg && r.hybrid.p95 < r.plain.p95).length,
          );
        }
        if (
          h.rows.some((r) => r.mismatch) ||
          h.frames?.some((r) => r.changed) ||
          h.retained?.some((r) => r.changed)
        )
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
