// NI replays current players on NEW_OTHER subscription. Keep only weak keys.
// The renderer remains authoritative for visibility and simulation order.
export function createPlayers(runtime, prepare) {
  let known;
  const hooks = [];
  function disconnect() {
    known = null;
    for (const [api, event, fn] of hooks) {
      try { api.removeCallbackFromEvent(event, fn); } catch {}
    }
    hooks.length = 0;
  }
  function connect(e, api) {
    disconnect();
    const data = e.apiData;
    if (!data?.NEW_OTHER || !data.UPDATE_OTHER || !data.REMOVE_OTHER || !e.others?.getById) return;
    const entries = new WeakMap();
    known = entries;
    function update(h) {
      if (!h || typeof h !== 'object' || known !== entries) return;
      const image = h.img || h.sprite;
      if (entries.has(h) && entries.get(h) === image) return;
      entries.set(h, image);
      // The subscription can run inside NI's packet handler.
      try { prepare(h); } catch {}
    }
    function remove(h) {
      if (known !== entries) return;
      entries.delete(h);
      runtime.arrived?.(h);
    }
    try {
      for (const [event, fn] of [[data.NEW_OTHER, update], [data.UPDATE_OTHER, update], [data.REMOVE_OTHER, remove]]) {
        hooks.push([api, event, fn]);
        api.addCallbackToEvent(event, fn);
      }
    } catch { disconnect(); }
  }
  function has(e, h, actors) {
    if (known?.has(h)) return true;
    if (known && !h?.isPlayer) return false;
    const id = h?.d?.id ?? h?.getId?.();
    if (!id || !e.others) return false;
    if (typeof e.others.getById === 'function') {
      if (e.others.getById(id) !== h) return false;
      known?.set(h, h.img || h.sprite);
      return true;
    }
    return actors?.[id] === h || actors?.get?.(id) === h || (Array.isArray(actors) && actors.includes(h));
  }
  return { connect, disconnect, has };
}
