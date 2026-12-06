// The stand-in page (SPEC.md N2): a small document and window with exactly the DOM that the profile's mount.js may
// use, and a stage the tests drive (the pointer, the keyboard, the clock, the frames). HANS supplies it; no task
// changes it. Its objects take no other property: writing one that N2 does not list throws a TypeError.

const VOID = new Set(['img', 'input', 'br', 'hr', 'meta', 'link', 'source']);
const REDUCED = '(prefers-reduced-motion: reduce)';
const FRAME_MS = 16;
const inner = new WeakMap(); // element -> { stage, name, attrs: [[name, value]], kids, parent, closed, rect }
const heard = new WeakMap(); // document, window or element -> [{ type, listener, capture }]

function fail(what) {
  throw new TypeError(`the stand-in page has no ${what} (SPEC.md N2 lists what mount.js may use)`);
}

/** One compound selector: a tag name, .class, [name] and [name="value"] parts, nothing else. */
function parseSelector(selector) {
  const parts = [];
  const re = /([a-z][a-z0-9-]*)|\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/gy;
  let at = 0;
  while (at < String(selector).length) {
    re.lastIndex = at;
    const m = re.exec(selector);
    if (!m) fail(`selector like ${JSON.stringify(selector)}`);
    at = re.lastIndex;
    if (m[1]) parts.push((e) => inner.get(e).name === m[1]);
    else if (m[2]) parts.push((e) => (e.getAttribute('class') ?? '').split(/\s+/).includes(m[2]));
    else parts.push((e) => (m[4] === undefined ? e.hasAttribute(m[3]) : e.getAttribute(m[3]) === m[4]));
  }
  if (!parts.length) fail('empty selector');
  return (e) => parts.every((p) => p(e));
}

/** What querySelectorAll gives in a browser: a NodeList, read by index, item(), forEach() or for...of; no map(). */
const LIST = Object.freeze({
  item(i) { return this[i] ?? null; },
  forEach(fn, self) { for (let i = 0; i < this.length; i += 1) fn.call(self, this[i], i, this); },
  [Symbol.iterator]() { return Array.prototype[Symbol.iterator].call(this); },
});
function nodeList(items) {
  const list = Object.create(LIST);
  items.forEach((e, i) => { list[i] = e; });
  Object.defineProperty(list, 'length', { value: items.length });
  return Object.freeze(list);
}

const dataName = (key) => `data-${String(key).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;
const capturing = (options) => options === true || Boolean(options?.capture);

class Listening {
  constructor(stage) {
    heard.set(this, []);
    stage.targets.push(this);
  }
  addEventListener(type, listener, options) {
    const list = heard.get(this);
    const capture = capturing(options);
    if (!list.some((l) => l.type === type && l.listener === listener && l.capture === capture)) {
      list.push({ type, listener, capture });
    }
  }
  removeEventListener(type, listener, options) {
    const capture = capturing(options);
    const same = (l) => l.type === type && l.listener === listener && l.capture === capture;
    heard.set(this, heard.get(this).filter((l) => !same(l)));
  }
}

function makeStyle() {
  const props = new Map();
  const style = {
    setProperty(name, value) { props.set(String(name), String(value)); },
    getPropertyValue(name) { return props.get(String(name)) ?? ''; },
    removeProperty(name) {
      const old = props.get(String(name)) ?? '';
      props.delete(String(name));
      return old;
    },
  };
  return new Proxy(style, {
    get: (t, key) => (typeof key === 'symbol' || Object.hasOwn(t, key) ? t[key] : fail(`style.${key}`)),
    set: (t, key) => fail(`style.${String(key)} to write (style.setProperty writes)`),
  });
}

const textOf = (node) => (node instanceof FakeElement ? inner.get(node).kids.map(textOf).join('') : node.text);

class FakeElement extends Listening {
  constructor(stage, name) {
    super(stage);
    inner.set(this, { stage, name: String(name).toLowerCase(), attrs: [], kids: [], parent: null, closed: false });
    const classes = () => (this.getAttribute('class') ?? '').split(/\s+/).filter(Boolean);
    const classList = Object.freeze({
      contains: (c) => classes().includes(c),
      add: (...cs) => this.setAttribute('class', [...new Set([...classes(), ...cs])].join(' ')),
      remove: (...cs) => this.setAttribute('class', classes().filter((c) => !cs.includes(c)).join(' ')),
    });
    const dataset = new Proxy({}, {
      get: (t, key) => (typeof key === 'symbol' ? undefined : this.getAttribute(dataName(key)) ?? undefined),
      set: (t, key, value) => { this.setAttribute(dataName(key), value); return true; },
      deleteProperty: (t, key) => { this.removeAttribute(dataName(key)); return true; },
    });
    Object.defineProperties(this, {
      style: { value: makeStyle() }, classList: { value: classList }, dataset: { value: dataset },
    });
    Object.preventExtensions(this);
  }

  get tagName() { return inner.get(this).name.toUpperCase(); }
  get parentElement() { return inner.get(this).parent; }
  get children() { return inner.get(this).kids.filter((k) => k instanceof FakeElement); }
  get hidden() { return this.hasAttribute('hidden'); }
  set hidden(on) { if (on) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
  /** A dialog's own: true while it is shown. */
  get open() { return this.hasAttribute('open'); }

  #find(name) { return inner.get(this).attrs.find(([k]) => k.toLowerCase() === String(name).toLowerCase()); }
  getAttribute(name) { return this.#find(name)?.[1] ?? null; }
  hasAttribute(name) { return Boolean(this.#find(name)); }
  setAttribute(name, value) {
    if (String(name).toLowerCase() === 'data-motion') inner.get(this).motionAt = inner.get(this).stage.now;
    const found = this.#find(name);
    if (found) found[1] = String(value);
    else inner.get(this).attrs.push([String(name), String(value)]);
  }
  removeAttribute(name) {
    const me = inner.get(this);
    me.attrs = me.attrs.filter(([k]) => k.toLowerCase() !== String(name).toLowerCase());
  }

  appendChild(child) {
    if (!(child instanceof FakeElement)) fail('appendChild of anything but an element');
    child.remove();
    inner.get(child).parent = this;
    inner.get(this).kids.push(child);
    return child;
  }
  remove() {
    const me = inner.get(this);
    if (me.parent) {
      const p = inner.get(me.parent);
      p.kids = p.kids.filter((k) => k !== this);
    }
    me.parent = null;
    if (me.stage.active && this.contains(me.stage.active)) me.stage.active = null;
  }
  contains(node) {
    for (let e = node; e instanceof FakeElement; e = e.parentElement) if (e === this) return true;
    return false;
  }
  closest(selector) {
    const match = parseSelector(selector);
    for (let e = this; e; e = e.parentElement) if (match(e)) return e;
    return null;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector).item(0);
  }
  /** Every element under this one that matches, in page order, as a NodeList. */
  querySelectorAll(selector) {
    const match = parseSelector(selector);
    const out = [];
    const walk = (e) => {
      for (const k of e.children) {
        if (match(k)) out.push(k);
        walk(k);
      }
    };
    walk(this);
    return nodeList(out);
  }
  /**
   * A hidden element (or one inside a hidden one, or outside the page) measures 0. A shown .ppc-pop measures the
   * stage's card size; .fp-passport, and the .ppc inside it, measure the stage's passport box while their dialog is
   * open, or the stage's passportMoving box (when the test set one) while a grow or a rise still runs: for GROW_MS
   * (420 ms) after the dialog's data-motion was set to grow or rise. Any other element measures the box the test gave
   * it with stage.box.
   */
  getBoundingClientRect() {
    const me = inner.get(this);
    let rect = { left: 0, top: 0, width: 0, height: 0 };
    let shown = me.stage.body.contains(this);
    for (let e = this; e; e = e.parentElement) if (e.hasAttribute('hidden')) shown = false;
    const dialog = this.closest('dialog');
    if (dialog && !dialog.open) shown = false;
    const passport = this.closest('.fp-passport');
    if (shown && this.classList.contains('ppc-pop')) {
      const px = (name) => Number.parseFloat(this.style.getPropertyValue(name)) || 0;
      rect = { left: px('left'), top: px('top'), ...me.stage.cardSize };
    } else if (shown && passport && (passport === this || this.classList.contains('ppc'))) {
      rect = growing(dialog) ? me.stage.passportMoving : me.stage.passportBox;
    } else if (shown && me.rect) rect = me.rect;
    return { ...rect, x: rect.left, y: rect.top, right: rect.left + rect.width, bottom: rect.top + rect.height };
  }

  get innerHTML() { return inner.get(this).kids.map(serialize).join(''); }
  set innerHTML(markup) {
    const me = inner.get(this);
    if (me.stage.active && this.contains(me.stage.active) && me.stage.active !== this) me.stage.active = null;
    for (const k of me.kids) if (k instanceof FakeElement) inner.get(k).parent = null;
    me.kids = parse(me.stage, String(markup), this);
    me.stage.writes.push(String(markup));
  }
  get textContent() { return textOf(this); }
  set textContent(text) {
    const me = inner.get(this);
    if (me.stage.active && this.contains(me.stage.active) && me.stage.active !== this) me.stage.active = null;
    for (const k of me.kids) if (k instanceof FakeElement) inner.get(k).parent = null;
    me.kids = [{ text: String(text) }];
    me.stage.texts.push(String(text));
  }

  /** Takes the keyboard focus, unless the element is inert (outside an open modal dialog) or not on the page. */
  focus() {
    const stage = inner.get(this).stage;
    if (!stage.body.contains(this) || stage.inert(this)) return;
    stage.focus(this);
  }
  /** A dialog's own: shows it as a modal dialog, so everything outside it is inert. */
  showModal() {
    const stage = inner.get(this).stage;
    if (inner.get(this).name !== 'dialog') fail('showModal on anything but a dialog');
    if (this.open || !stage.body.contains(this)) {
      throw new Error('InvalidStateError: the dialog is open or not on the page');
    }
    this.setAttribute('open', '');
    stage.modals.push(this);
  }
  /** A dialog's own: closes it. */
  close() {
    const stage = inner.get(this).stage;
    if (inner.get(this).name !== 'dialog') fail('close on anything but a dialog');
    this.removeAttribute('open');
    stage.modals = stage.modals.filter((d) => d !== this);
  }
}

function serialize(node) {
  if (!(node instanceof FakeElement)) return node.text;
  const me = inner.get(node);
  const attrs = me.attrs.map(([k, v]) => ` ${k}="${v}"`).join('');
  if (VOID.has(me.name)) return `<${me.name}${attrs}>`;
  if (me.closed) return `<${me.name}${attrs}/>`;
  return `<${me.name}${attrs}>${me.kids.map(serialize).join('')}</${me.name}>`;
}

/** Whether the dialog's passport is still on its way: a grow or a rise set less than 420 ms ago (SPEC.md M1, M2). */
function growing(dialog) {
  const d = inner.get(dialog);
  const motion = dialog.getAttribute('data-motion');
  return Boolean(d.stage.passportMoving) && (motion === 'grow' || motion === 'rise') && d.stage.now - d.motionAt < 420;
}

/** Markup as the profile's words write it: tags with name="value" attributes, text, void and self-closed elements. */
function parse(stage, markup, into) {
  const top = [];
  const open = [{ element: into, kids: top }];
  const re = /<\/([a-z][\w-]*)>|<([a-z][\w-]*)((?:\s+[\w:-]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/giy;
  let at = 0;
  while (at < markup.length) {
    re.lastIndex = at;
    const m = re.exec(markup);
    if (!m) fail(`markup it can read at ${JSON.stringify(markup.slice(at, at + 30))}`);
    at = re.lastIndex;
    const here = open[open.length - 1];
    if (m[5] !== undefined) here.kids.push({ text: m[5] });
    else if (m[1]) {
      const stray = open.length < 2 || inner.get(here.element).name !== m[1].toLowerCase();
      if (stray) fail(`markup with a stray </${m[1]}>`);
      open.pop();
    } else {
      const e = new FakeElement(stage, m[2]);
      for (const a of m[3].matchAll(/([\w:-]+)(?:="([^"]*)")?/g)) e.setAttribute(a[1], a[2] ?? '');
      inner.get(e).parent = here.element;
      here.kids.push(e);
      if (m[4]) inner.get(e).closed = true;
      else if (!VOID.has(m[2].toLowerCase())) open.push({ element: e, kids: inner.get(e).kids });
    }
  }
  if (open.length > 1) fail('markup with an element left open');
  return top;
}

/**
 * A fresh page: { document, window, stage }. `view` is the window's size; every shown .ppc-pop measures `cardSize`,
 * and the open profile's .fp-passport measures `passportBox` (or `stage.passportMoving` while it grows, when a test
 * sets it). The stage's helpers fire what a browser fires.
 */
export function makeStage({
  view = { width: 1280, height: 800 }, cardSize = { width: 264, height: 400 },
  passportBox = { left: 96, top: 64, width: 363, height: 560 },
} = {}) {
  const stage = {
    now: 0, timers: new Map(), nextTimer: 1, targets: [], writes: [], texts: [], reduced: false, cardSize, view,
    passportBox, passportMoving: null, pointer: null, pointerType: 'mouse', active: null, modals: [],
  };
  const document = new (class FakeDocument extends Listening {
    createElement(name) { return new FakeElement(stage, name); }
    get activeElement() { return stage.active ?? stage.body; }
  })(stage);
  const body = new FakeElement(stage, 'body');
  stage.body = body;
  Object.defineProperty(document, 'body', { value: body });
  Object.preventExtensions(document);
  const performance = Object.freeze({ now: () => stage.now });
  const window = new (class FakeWindow extends Listening {
    get innerWidth() { return stage.view.width; }
    get innerHeight() { return stage.view.height; }
    get performance() { return performance; }
    matchMedia(query) { return Object.freeze({ media: String(query), matches: stage.reduced && query === REDUCED }); }
    setTimeout(callback, ms) {
      const id = stage.nextTimer;
      stage.nextTimer += 1;
      stage.timers.set(id, { at: stage.now + Math.max(0, Number(ms) || 0), callback, id, frame: false });
      return id;
    }
    clearTimeout(id) { if (stage.timers.get(id)?.frame === false) stage.timers.delete(id); }
    /** A frame comes every 16 ms of the stage's clock; the callback gets that frame's time. */
    requestAnimationFrame(callback) {
      const id = stage.nextTimer;
      stage.nextTimer += 1;
      const at = (Math.floor(stage.now / FRAME_MS) + 1) * FRAME_MS;
      stage.timers.set(id, { at, callback: () => callback(at), id, frame: true });
      return id;
    }
    cancelAnimationFrame(id) { if (stage.timers.get(id)?.frame === true) stage.timers.delete(id); }
  })(stage);
  Object.preventExtensions(window);

  /** The event's path: the target, its parents, then the document (when the target is on the page) and the window. */
  const pathOf = (target) => {
    if (target === window) return [window];
    if (target === document) return [document, window];
    const path = [];
    for (let e = target; e; e = e.parentElement) path.push(e);
    return path[path.length - 1] === body ? [...path, document, window] : path;
  };
  const dispatch = (target, type, init = {}, bubbles = true) => {
    let stopped = false;
    const event = {
      type, target, currentTarget: null, defaultPrevented: false, ...init,
      preventDefault() { event.defaultPrevented = true; },
      stopPropagation() { stopped = true; },
    };
    const call = (node, capture) => {
      for (const l of [...heard.get(node)]) {
        if (l.type !== type || l.capture !== capture || !heard.get(node).includes(l)) continue;
        event.currentTarget = node;
        l.listener.call(node, event);
      }
    };
    const path = pathOf(target);
    for (let i = path.length - 1; i > 0 && !stopped; i -= 1) call(path[i], true);
    if (!stopped) call(path[0], true);
    if (!stopped) call(path[0], false);
    for (let i = 1; bubbles && i < path.length && !stopped; i += 1) call(path[i], false);
    event.currentTarget = null;
    return event;
  };
  const chain = (e) => {
    const out = [];
    for (let at = e; at; at = at.parentElement) out.push(at);
    return out;
  };

  Object.assign(stage, {
    document, window, body,
    /** Whether an element is inert: a modal dialog is open and the element is outside the last one. */
    inert(element) {
      const top = stage.modals[stage.modals.length - 1];
      return Boolean(top) && !top.contains(element);
    },
    /** Sets the box getBoundingClientRect gives for an element. */
    box(element, { left, top, width, height }) { inner.get(element).rect = { left, top, width, height }; },
    /** Moves the pointer onto `to` (null: off every element), firing what a browser fires. */
    pointTo(to, { pointerType = 'mouse' } = {}) {
      const from = stage.pointer;
      stage.pointerType = pointerType;
      if (from === to) return;
      const init = (related) => ({ relatedTarget: related, pointerType, clientX: 0, clientY: 0 });
      if (from) {
        dispatch(from, 'pointerout', init(to));
        for (const e of chain(from)) if (!to || !e.contains(to)) dispatch(e, 'pointerleave', init(to), false);
      }
      stage.pointer = to;
      if (to) {
        dispatch(to, 'pointerover', init(from));
        for (const e of chain(to).reverse()) {
          if (!from || !e.contains(from)) dispatch(e, 'pointerenter', init(from), false);
        }
      }
    },
    /** A pointer move over the element under the pointer, at (x, y) in the window. */
    moveTo(x, y) {
      const init = { pointerType: stage.pointerType, clientX: x, clientY: y };
      if (stage.pointer) dispatch(stage.pointer, 'pointermove', init);
    },
    /** Moves the keyboard focus to `to` (null: to nothing), as Tab or a click would. An inert element is refused. */
    focus(to) {
      const from = stage.active;
      if (from === to || (to && stage.inert(to))) return;
      if (from) {
        dispatch(from, 'focusout', { relatedTarget: to });
        dispatch(from, 'blur', { relatedTarget: to }, false);
      }
      stage.active = to;
      if (to) {
        dispatch(to, 'focusin', { relatedTarget: from });
        dispatch(to, 'focus', { relatedTarget: from }, false);
      }
    },
    /** A click on the element, as a browser fires it. An inert element gets none: the answer is null. */
    click(target, { pointerType = 'mouse' } = {}) {
      if (stage.inert(target)) return null;
      return dispatch(target, 'click', { pointerType });
    },
    /**
     * A touch on the element, as a browser reports it: the finger arrives and goes down, the button under it (or an
     * element with a tabindex) takes the focus, the click, and the finger goes.
     */
    tap(target) {
      stage.pointTo(target, { pointerType: 'touch' });
      dispatch(target, 'pointerdown', { pointerType: 'touch', clientX: 0, clientY: 0 });
      const focusable = target.closest('button') ?? target.closest('[tabindex]');
      if (focusable) stage.focus(focusable);
      const event = stage.click(target, { pointerType: 'touch' });
      stage.pointTo(null, { pointerType: 'touch' });
      return event;
    },
    key(target, key) { return dispatch(target, 'keydown', { key }); },
    /**
     * Esc, as a browser handles it: a keydown at the focused element (or the body); then, unless that was prevented
     * and while a modal dialog is open, a cancel event at the dialog; unless that is prevented too, the dialog closes.
     */
    escape() {
      const down = dispatch(stage.active ?? body, 'keydown', { key: 'Escape' });
      const top = stage.modals[stage.modals.length - 1];
      if (down.defaultPrevented || !top) return down;
      const cancel = dispatch(top, 'cancel', {}, false);
      if (!cancel.defaultPrevented) top.close();
      return down;
    },
    /** The cancel event a browser fires at the open modal dialog on its own (a close request); null if none. */
    cancel() {
      const top = stage.modals[stage.modals.length - 1];
      if (!top) return null;
      const cancel = dispatch(top, 'cancel', {}, false);
      if (!cancel.defaultPrevented) top.close();
      return cancel;
    },
    scroll() { return dispatch(window, 'scroll', {}, false); },
    /** Moves the clock on by `ms`, running each timer and each frame when its time comes. */
    advance(ms) {
      const end = stage.now + ms;
      for (;;) {
        const due = [...stage.timers.values()].filter((t) => t.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
        if (!due) break;
        stage.timers.delete(due.id);
        stage.now = Math.max(stage.now, due.at);
        due.callback();
      }
      stage.now = end;
    },
    listenerCount() { return stage.targets.reduce((n, t) => n + heard.get(t).length, 0); },
    timerCount() { return [...stage.timers.values()].filter((t) => !t.frame).length; },
    frameCount() { return [...stage.timers.values()].filter((t) => t.frame).length; },
    /** Every element under `root` that matches the selector, in page order. */
    all(root, selector) { return [...root.querySelectorAll(selector)]; },
  });
  return { document, window, stage };
}
