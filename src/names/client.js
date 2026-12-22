export function clientNames({ win, doc, getEngine, state, catalog }) {
  let nickStyle = null;
  const palettes = Object.fromEntries(
    [...catalog.values()].map((p) => [p.id, [p.c, p.light, p.metal, p.art ? p.c : p.alt]]),
  );
  const nickEnabled = () => state.nick && catalog.has(state.id);
  const heroNick = () => String(getEngine()?.hero?.getNick?.() || getEngine()?.hero?.d?.nick || '');
  const ATTR = 'data-doiua-aura-nick',
    MARK = 'doiua-aura-nick',
    AUTHOR = 'data-doiua-aura-author';
  const chatChannels = new Set(['GENERAL', 'GLOBAL', 'LOCAL', 'TRADE', 'GROUP', 'CLAN', 'PRIVATE']);
  let chat = null,
    styleAccount = '';
  function mark(root, nick, full = false) {
    if (!root || !nick || root.querySelector('.' + MARK)) return false;
    const walker = doc.createTreeWalker(root, 4);
    let text;
    while ((text = walker.nextNode())) {
      if (!text.data.startsWith(nick)) continue;
      const rest = text.data.slice(nick.length);
      if (rest && !/^[\s(]/.test(rest)) continue;
      const value = full ? text.data : nick;
      const span = doc.createElement('span');
      span.className = MARK;
      span.textContent = value;
      text.parentNode.insertBefore(span, text);
      text.data = text.data.slice(value.length);
      if (!text.data) text.remove();
      return true;
    }
    return false;
  }
  // The client may split the suffix across several inline elements.
  // Never mark the clan, equipment, or another row of the card.
  function markTip(root, nick) {
    if (!root || !nick || root.querySelector('.' + MARK)) return false;
    const nodes = [];
    let line = '';
    function collect(node) {
      if (node.nodeType === 3) {
        nodes.push(node);
        line += node.data;
      } else if (node.nodeType === 1) {
        if (!node.matches('span,b,strong,small,i,em,font,sup,sub')) return false;
        for (const child of node.childNodes) if (!collect(child)) return false;
      }
      return line.length < 160;
    }
    let more = true;
    for (const child of root.childNodes)
      if (!collect(child)) {
        more = false;
        break;
      }
    if (!line.trimStart().startsWith(nick)) return false;
    for (let n = root.nextSibling; more && n; n = n.nextSibling) more = collect(n);
    const start = line.length - line.trimStart().length;
    const suffix = line.slice(start + nick.length);
    if (suffix && !/^[\s(]/.test(suffix)) return false;
    const details = suffix.match(/^\s*\(\s*\d+\s*[\p{L}]*\s*\)/u)?.[0] ?? '';
    const end = start + nick.length + details.length;
    let offset = 0;
    for (const text of nodes) {
      const a = Math.max(0, start - offset),
        b = Math.min(text.length, end - offset);
      offset += text.length;
      if (a >= b || !text.data.slice(a, b).trim()) continue;
      const span = doc.createElement('span');
      span.className = MARK;
      const part = a ? text.splitText(a) : text;
      if (b - a < part.length) part.splitText(b - a);
      part.replaceWith(span);
      span.append(part);
    }
    return true;
  }
  function onTip(data) {
    if (!nickEnabled() || !data || data.object !== getEngine()?.hero || typeof data.text !== 'string') return;
    try {
      const tpl = doc.createElement('template');
      tpl.innerHTML = data.text;
      if (markTip(tpl.content.querySelector('.info-wrapper .nick'), heroNick())) data.text = tpl.innerHTML;
    } catch (error) {
      console.warn('[Aura Lab] Dymek:', error);
    }
  }
  function accountId(value) {
    return /^[1-9]\d{0,19}$/.test(String(value ?? '')) ? String(value) : '';
  }
  function ownAuthor(client, data) {
    if (!data || !chatChannels.has(data.channel) || data.style || data.town || data.systemRelatedBusinessCard)
      return null;
    const hero = client.hero?.d,
      card = data.authorBusinessCard,
      account = accountId(hero?.account);
    if (!account || !card) return null;
    const raw = card.getAcc?.(),
      acc = accountId(raw),
      nick = card.getNick?.();
    if (typeof nick !== 'string' || !nick) return null;
    if (acc) {
      if (acc !== account) return null;
    } else {
      if (raw != null && raw !== 0 && raw !== '0' && raw !== '') return null;
      const id = accountId(card.getId?.());
      if (!id || id !== accountId(hero?.id)) return null;
    }
    return { account, channel: data.channel, nick };
  }
  function disconnectChat() {
    chat?.stop();
    chat = null;
  }
  function connectChat(client) {
    const controller = client?.chatController,
      wrapper = controller?.getChatMessageWrapper?.();
    if (chat && chat.controller === controller && chat.wrapper === wrapper && chat.client === client) return;
    disconnectChat();
    const add = controller?.addMessage,
      append = wrapper?.appendMessageToMessageWrapper;
    if (typeof add !== 'function' || typeof append !== 'function') return;
    let current = null,
      enabled = true;
    function receive(data, ...args) {
      const previous = current;
      current = null;
      if (enabled)
        try {
          current = ownAuthor(client, data);
        } catch {}
      try {
        return add.call(this, data, ...args);
      } finally {
        current = previous;
      }
    }
    function insert(channel, author, row, ...args) {
      if (enabled && current && current.channel === channel && current.nick === author) {
        try {
          const root = row?.[0] ?? row;
          if (root?.matches?.('.new-chat-message'))
            root.querySelector('.information-part .author-section')?.setAttribute(AUTHOR, current.account);
        } catch {}
      }
      return append.call(this, channel, author, row, ...args);
    }
    controller.addMessage = receive;
    wrapper.appendMessageToMessageWrapper = insert;
    chat = {
      client,
      controller,
      wrapper,
      stop() {
        enabled = false;
        if (controller.addMessage === receive) controller.addMessage = add;
        if (wrapper.appendMessageToMessageWrapper === insert) wrapper.appendMessageToMessageWrapper = append;
      },
    };
  }
  function syncNick() {
    if (!getEngine() || getEngine() !== win.Engine) {
      doc.documentElement.removeAttribute(ATTR);
      return;
    }
    installNickStyle();
    if (nickEnabled()) {
      if (doc.documentElement.getAttribute(ATTR) !== state.id)
        doc.documentElement.setAttribute(ATTR, state.id);
      for (const hud of doc.querySelectorAll('.interface-layer .heroname')) mark(hud, heroNick(), true);
    } else doc.documentElement.removeAttribute(ATTR);
  }
  function removeNick() {
    doc.documentElement.removeAttribute(ATTR);
    for (const el of doc.querySelectorAll('.' + MARK)) el.replaceWith(doc.createTextNode(el.textContent));
  }
  function refreshNick() {
    syncNick();
    try {
      getEngine()?.hero?.updateTip?.();
    } catch (error) {
      console.warn('[Aura Lab] Dymek:', error);
    }
  }
  function installNickStyle() {
    const account = accountId(getEngine()?.hero?.d?.account);
    if (nickStyle?.isConnected && styleAccount === account) return;
    if (!nickStyle?.isConnected) {
      nickStyle = doc.createElement('style');
      nickStyle.id = 'doiua-aura-nick-style';
      (doc.head || doc.documentElement).append(nickStyle);
    }
    styleAccount = account;
    const rules = Object.entries(palettes).map(
      ([id, colors]) =>
        'html[' +
        ATTR +
        '="' +
        id +
        '"]{--al-chat-color:' +
        colors[0] +
        (catalog.get(id).accent
          ? ';--al-glow:' + catalog.get(id).accent + ';--al-nick-gradient:linear-gradient(90deg,'
          : ';--al-nick-gradient:linear-gradient(105deg,') +
        (catalog.get(id).accent ? colors.concat(colors) : colors).concat(colors[0]).join(',') +
        ')}',
    );
    const prefix = 'html[' + ATTR + '] ',
      light = prefix + '.interface-layer .hero-name-light-mode ';
    const target = [prefix + '.' + MARK, light + '.hero-name-nick', light + '.hero-name-suffix'].join(',');
    const chatSelector = account
      ? '.new-chat-message .information-part .author-section[' + AUTHOR + '="' + account + '"]'
      : '';
    const animated = account
      ? [target, ...[...catalog.values()].filter(p => p.art || p.kind === 'contour')
          .map(p => 'html[' + ATTR + '="' + p.id + '"] ' + chatSelector)].join(',')
      : target;
    // Keep NI's seven shadow bands. Only the fifth is the character accent.
    // The marker is inserted by the verified character-tip callback, never by nick matching on the page.
    rules.push(prefix + '.tip-wrapper:has(> .content .info-wrapper .nick .' + MARK + ')' +
      '{box-shadow:0 0 0 1px #353131,0 0 0 2px #191311,0 0 0 3px #2b2727,0 0 0 4px #59595a,0 0 0 5px var(--al-chat-color),0 0 0 6px #5a585b,0 0 0 7px #2c2625!important}');
    rules.push(
      animated +
        '{background-image:var(--al-nick-gradient)!important;background-color:transparent!important;background-repeat:repeat!important;background-size:250% 100%!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;filter:drop-shadow(0 1px 1px #110c18);animation:doiua-aura-nick-shine 2.8s linear infinite!important}',
      '@keyframes doiua-aura-nick-shine{from{background-position:0 0}to{background-position:250% 0}}',
      (account ? target + ',html[' + ATTR + '^="c"] ' + chatSelector : target)
        .split(',')
        .map((s) => s.replace('html[' + ATTR + ']', 'html[' + ATTR + '^="c"]'))
        .join(',') +
        '{background-size:200% 100%!important;filter:drop-shadow(0 0 1.5px var(--al-glow))!important;animation:doiua-aura-contour 4s linear infinite!important}',
      '@keyframes doiua-aura-contour{from{background-position:0 0}to{background-position:-100% 0}}',
      '@media(prefers-reduced-motion:reduce){' + animated + '{animation:none!important}}',
    );
    if (account)
      rules.push(
        ...[...catalog.values()].filter(p => p.kind === 'pixel' && !p.art)
          .map(p => 'html[' + ATTR + '="' + p.id + '"] ' + chatSelector +
            '{color:var(--al-chat-color)!important;-webkit-text-fill-color:currentColor!important}'),
      );
    nickStyle.textContent = rules.join('\n');
  }

  function dispose() {
    disconnectChat();
    removeNick();
    for (const el of doc.querySelectorAll('[' + AUTHOR + ']')) el.removeAttribute(AUTHOR);
    nickStyle?.remove();
  }
  return { onTip, refreshNick, syncNick, removeNick, connectChat, disconnectChat, installNickStyle, dispose };
}
