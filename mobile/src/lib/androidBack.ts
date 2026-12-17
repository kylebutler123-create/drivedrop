// The marketplace renders tabs and conversations inside one document. A WebView
// history entry may be an old login, and two different screens may share a URL.
// Send only a disposition for this press. Form values never cross the bridge.
export const prompts = {
  exit: ['Exit MoveAMotor?', 'Are you sure you want to exit the app?'],
  draft: ['Exit MoveAMotor?', 'You have an unfinished request. If you exit, you may lose your changes.'],
  edits: ['Discard changes?', 'Your unsaved changes will be lost.'],
  bid: ['Discard changes?', 'Your changes to this quote or offer have not been sent.'],
  voice: ['Discard voice note?', 'Your unsent voice note will be lost.'],
} as const;

export type PromptKind = keyof typeof prompts;
export type BackPrompt = {id: number; kind: PromptKind};

// Track edits without storing any fields. Existing quotes can start with text
// and a saved voice note. Merely opening one must not count as a change.
export function trackEdits(origin: string) {
  return `(function () {
    if (window !== window.top || location.origin !== ${JSON.stringify(origin)}) return;
    if (document.documentElement.dataset.mmTracking) return;
    document.documentElement.dataset.mmTracking = '1';
    function edited(e) {
      const form = e.target.closest('#overlay form, form#post');
      if (form) form.dataset.mmEdited = '1';
    }
    document.addEventListener('input', edited, true);
    document.addEventListener('change', edited, true);
    document.addEventListener('click', e => {
      if (e.target.closest('.vnRemove')) edited(e);
    }, true);
  })(); true;`;
}

export function backScript(origin: string, id: number) {
  return `(function () {
    if (window !== window.top || location.origin !== ${JSON.stringify(origin)}) return;
    const find = selector => document.querySelector(selector);
    const press = selector => {
      const button = find(selector);
      if (!button || button.disabled) return false;
      button.click();
      return true;
    };
    function confirmLoss(node, kind) {
      node.dataset.mmBack = '${id}';
      return kind;
    }
    function back() {
      // Use the same controls as a tap so the page handles cleanup and drafts.
      if (press('dialog.routeDialog[open] button')) return 'done';
      if (press('#mobileHeaderMenu [data-a="closeHeader"]')) return 'done';
      const overlay = find('#overlay:not([hidden])');
      if (overlay) {
        const form = overlay.querySelector('form');
        if (form) {
          const recorder = form.querySelector('.vnField');
          const mode = recorder?.dataset.mode;
          if (mode === 'live') press('#bid .vnStop');
          if (mode === 'permission') {
            press('#bid .vnCancel');
            return 'done';
          }
          if (mode === 'hold') return 'done';
          if (!['encoding','live'].includes(mode) && form.querySelector('button.primary:disabled:not([type=button])')) return 'done';
          if (form.dataset.mmEdited || form.id === 'sendPhotoForm' || (mode && mode !== 'type')) {
            return confirmLoss(form, form.id === 'bid' ? 'bid' : 'edits');
          }
        }
        press('#dialog .modalhead [data-a="close"]');
        return 'done';
      }
      if (press('#moreChat[aria-expanded=true], #quoteSelect[aria-expanded=true], .methodButton31[aria-expanded=true]')) return 'done';
      const swipe = find('.swipeSlot.shown');
      if (swipe) {
        swipe.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowRight', bubbles:true}));
        return 'done';
      }
      const reply = find('#reply');
      const note = reply?.dataset.note;
      if (note && note !== 'cancelled') {
        // Never trigger release-to-send or abort an upload on Back.
        if (note === 'starting') {
          press('#reply .cvDelete');
          return 'done';
        }
        if (['sending','finishing','limit'].includes(note)) return 'done';
        if (note === 'recording') {
          if (reply.dataset.toggle !== 'true') return 'done';
          press('#reply .cvStop');
        }
        return confirmLoss(reply, 'voice');
      }
      if (press('.profilePage [data-a="chatReturn"]')) return 'done';
      if (press('.inboxView.reading [data-a="back"]')) return 'done';
      if (press('#vehicle56:not([hidden]) [data-a="fold56"]')) return 'done';
      if (find('#moreFilters') && press('[data-a="toggleFilters"]')) return 'done';
      if (press('#main [data-a="z:back"]')) return 'done';

      const home = find('#foot [data-a="home"], #foot [data-a="jobs"]');
      if (home) {
        if (home.getAttribute('aria-current') !== 'page') {
          home.click();
          return 'done';
        }
        const request = find('#post[data-combined]');
        if (request && (request.dataset.mmEdited ||
          ['from','to','make','model'].some(name => request.elements.namedItem(name)?.value))) return 'draft';
        return 'exit';
      }
      if (find('#site.landing29') || location.pathname === '/') return 'exit';
      if (press('#site.guestMode #heading [data-a="z:start"]')) return 'done';
      return 'history';
    }
    let result = 'exit';
    try { result = back(); } finally {
      window.ReactNativeWebView.postMessage('mam-back:${id}:' + result);
    }
  })(); true;`;
}

// A new screen or a replacement form must never inherit a previous decision.
export function discardScript(origin: string, prompt: BackPrompt) {
  return `(function () {
    if (window !== window.top || location.origin !== ${JSON.stringify(origin)}) return;
    const form = document.querySelector('form[data-mm-back="${prompt.id}"]');
    if (!form) return;
    delete form.dataset.mmBack;
    if (form.id === 'reply') {
      if (form.dataset.note !== 'sending') form.querySelector('.cvDelete')?.click();
    } else if (form.closest('#overlay:not([hidden])')) {
      document.querySelector('#dialog .modalhead [data-a="close"]')?.click();
    }
  })(); true;`;
}

export function backReply(data: string, url: string, origin: string, pending: number | null) {
  if (pending === null || typeof data !== 'string' || data.length > 64) return null;
  const prefix = 'mam-back:' + pending + ':';
  if (!data.startsWith(prefix)) return null;
  try { if (new URL(url).origin !== origin) return null; } catch { return null; }
  const result = data.slice(prefix.length);
  if (result === 'done' || result === 'history') return result;
  return Object.prototype.hasOwnProperty.call(prompts, result) ? result as PromptKind : null;
}

type BackHost = {
  origin: string;
  inject: (script: string) => void;
  goBack: () => void;
  show: (prompt: BackPrompt | null) => void;
  exit: () => void;
};

export function createAndroidBack(host: BackHost) {
  let nextId = 0;
  let pending: number | null = null;
  let prompt: BackPrompt | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let blockUntil = 0;
  function clearPending() {
    clearTimeout(timer);
    pending = null;
  }
  function show(value: BackPrompt | null) {
    clearPending();
    prompt = value;
    host.show(value);
  }
  function press(canLoadPage: boolean) {
    // Always consume Back, including rapid repeats and WebView errors. Only
    // an explicit native tap on "Exit app" may invoke the default handler.
    if (prompt || pending !== null || Date.now() < blockUntil) return true;
    blockUntil = Date.now() + 300;
    const id = ++nextId;
    if (!canLoadPage) {
      show({kind: 'exit', id});
      return true;
    }
    pending = id;
    timer = setTimeout(() => {
      if (pending === id) show({kind: 'exit', id});
    }, 1500);
    host.inject(backScript(host.origin, id));
    return true;
  }
  function receive(data: string, url: string, canGoBack: boolean) {
    const id = pending;
    const result = backReply(data, url, host.origin, id);
    if (id === null || result === null) return;
    clearPending();
    if (result === 'done') return;
    if (result === 'history' && canGoBack) {
      host.goBack();
      return;
    }
    show({kind: result === 'history' ? 'exit' : result, id});
  }
  function decide(id: number, confirmed: boolean) {
    if (!prompt || prompt.id !== id) return;
    const choice = prompt;
    show(null);
    blockUntil = Date.now() + 350;
    if (!confirmed) return;
    if (choice.kind === 'exit' || choice.kind === 'draft') host.exit();
    else host.inject(discardScript(host.origin, choice));
  }
  function reset() {
    clearPending();
    if (prompt) show(null);
  }
  return {press, receive, decide, reset, dispose: clearPending};
}
