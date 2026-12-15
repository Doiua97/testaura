window.unsafeWindow = window;
window.saved = { id: 'abyss', scale: 100, nick: true, mapNick: true, below: true, open: true };
window.GM_getValue = (k, v) => window.saved || v;
window.GM_setValue = (k, v) => (window.saved = JSON.parse(JSON.stringify(v)));
window.menus = new Map();
window.GM_registerMenuCommand = (n, cb) => (menus.set(n, cb), n);
window.GM_unregisterMenuCommand = (n) => menus.delete(n);
const callbacks = new Map();
window.API = {
  addCallbackToEvent: (n, f) => {
    if (!callbacks.has(n)) callbacks.set(n, new Set());
    callbacks.get(n).add(f);
  },
  removeCallbackFromEvent: (n, f) => callbacks.get(n)?.delete(f),
};
let list = [],
  hidden = false,
  battle = false,
  shift = 0;
const hero = {
  d: { id: 5, account: 9, nick: 'Doiua' },
  imgLoaded: true,
  fh: 48,
  fw: 32,
  rx: 10,
  ry: 10,
  getCharacterLeft: () => 144 + shift,
  getCharacterTop: () => 116,
  getOrder: () => 10.5,
  getNick: () => 'Doiua',
  isHide: () => hidden,
  updateTip() {
    const d = {
      object: hero,
      text: '<div class="info-wrapper"><span class="nick">Doiua (353p)</span></div>',
    };
    for (const f of callbacks.get('tip') || []) f(d);
    window.tip = d.text;
  },
  draw(g) {
    g.save();
    g.fillStyle = '#18141c';
    g.fillRect(this.getCharacterLeft() + 6, this.getCharacterTop() + 2, 20, 44);
    g.fillStyle = '#ad2735';
    g.fillRect(this.getCharacterLeft() + 8, this.getCharacterTop() + 8, 16, 5);
    g.restore();
  },
};
window.Engine = {
  allInit: true,
  hero,
  map: { getDrawable: () => true },
  battle: { getShow: () => battle },
  renderer: {
    add: (...args) => list.push(...args),
    getList: () => list,
    getHighestOrderWithoutSort: () => 20007,
  },
  apiData: { CALL_DRAW_ADD_TO_RENDERER: 'draw', AFTER_CHARACTER_TIP_UPDATE: 'tip' },
};
const chatRows = [];
const chatWrapper = {
  appendMessageToMessageWrapper(channel, author, row) {
    const root = row[0];
    document.querySelector('#chat-main').append(root);
    document.querySelector('#chat-general').append(root.cloneNode(true));
  },
};
const chatController = {
  getChatMessageWrapper: () => chatWrapper,
  addMessage(data) {
    const root = document.createElement('div');
    root.className = 'new-chat-message chat-' + data.channel + '-message';
    root.innerHTML =
      '<span class="information-part"><span class="ts-section">[12:00] </span><span class="channel-section"></span><span class="guest-section">[Z]</span><span class="author-section"></span><span class="receiver-arrow-section">-&gt;</span><span class="receiver-section">Odbiorca: </span></span><span class="message-part"><span class="message-section"></span></span>';
    const nick = data.authorBusinessCard?.getNick() || '';
    root.querySelector('.channel-section').textContent = '[' + data.channel + '] ';
    root.querySelector('.author-section').textContent = nick + ': ';
    root.querySelector('.message-section').textContent = data.text;
    chatRows.push([data.channel, nick, root]);
    chatWrapper.appendMessageToMessageWrapper(data.channel, nick, [root], false);
    return root;
  },
};
Engine.chatController = chatController;
window.nativeChatAdd = chatController.addMessage;
window.nativeChatAppend = chatWrapper.appendMessageToMessageWrapper;
window.say = (
  acc = 9,
  id = 5,
  nick = 'Doiua',
  channel = 'LOCAL',
  style = null,
  town = false,
  systemRelatedBusinessCard = null,
) => {
  chatController.addMessage({
    channel,
    style,
    town,
    systemRelatedBusinessCard,
    authorBusinessCard: { getAcc: () => acc, getId: () => id, getNick: () => nick },
    text: 'Doiua: test wiadomości',
  });
};
window.rebuildChat = () => {
  document.querySelector('#chat-main').replaceChildren();
  document.querySelector('#chat-general').replaceChildren();
  for (const [ch, nick, row] of chatRows) {
    row.querySelector('.author-section').textContent = nick + ': ';
    chatWrapper.appendMessageToMessageWrapper(ch, nick, [row], false);
  }
};
window.render = (z = 1, heroPresent = true) => {
  const c = document.querySelector('#GAME_CANVAS'),
    g = c.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, c.width, c.height);
  list = heroPresent ? [hero, ...(window.extras || [])] : [];
  for (const f of callbacks.get('draw') || []) f();
  g.scale(z, z);
  for (const l of [...list].sort((a, b) => a.getOrder() - b.getOrder())) l.draw(g);
  const a = g.getImageData(0, 0, c.width, c.height).data;
  let count = 0;
  for (let i = 3; i < a.length; i += 4) count += a[i] > 0;
  return { layers: list.length - (heroPresent ? 1 + (window.extras?.length || 0) : 0), count };
};
window.setHidden = (v) => (hidden = v);
window.setBattle = (v) => (battle = v);
window.move = (v) => (shift = v);

window.requestLog = [];
const root = 'https://raw.githubusercontent.com/Doiua97/testaura/';
window.GM_xmlhttpRequest = (opt) => {
  const path = opt.url.slice(root.length);
  const valid = path === 'main/manifest.json' || path.startsWith(window.revision + '/');
  if (!valid || !opt.url.startsWith(root) || !opt.anonymous || opt.method !== 'GET')
    throw Error('Unexpected request: ' + opt.url);
  const file = path.slice(path.indexOf('/') + 1);
  requestLog.push(file);
  const ctrl = new AbortController();
  fetch('/' + file, { signal: ctrl.signal })
    .then(async (res) => {
      const response = await res.arrayBuffer();
      if (window.corrupt === file) new Uint8Array(response)[1] ^= 1;
      opt.onload({ status: res.status, response, finalUrl: opt.url });
    })
    .catch(opt.onerror);
  return {
    abort() {
      ctrl.abort();
    },
  };
};
window.allocations = 0;
const create = document.createElement.bind(document);
document.createElement = (type, ...args) => {
  if (type === 'canvas') allocations++;
  return create(type, ...args);
};
window.showOthers = (n) => {
  window.extras = Array.from({ length: n }, (_, i) => ({
    ...hero,
    d: { id: i + 25, nick: 'Tester' + i },
    getNick: () => 'Tester' + i,
    getCharacterLeft: () => 35 + 48 * (i % 9),
    getCharacterTop: () => 235 + 45 * (Math.floor(i / 9) % 5),
  }));
  Engine.others = { getById: (id) => extras.find((p) => p.d.id === id) };
};

const sprite = document.createElement('canvas');
sprite.width = 32;
sprite.height = 48;
sprite.getContext('2d').fillRect(6, 2, 20, 44);
hero.drawIcon = function (g) {
  g.drawImage(sprite, 0, 0, 32, 48, this.getCharacterLeft(), this.getCharacterTop(), 32, 48);
};
