import { perFrame } from './per-frame';

const READING_LINE = 0.2;
const EDGE_THRESHOLD = 4;
const ARROW_STEP = 0.6;
const LIST_TOP_KEY = 'doc-list-top';

const outlineLinks = [...document.querySelectorAll<HTMLAnchorElement>('[data-outline-link]')];
const sections = [...document.querySelectorAll<HTMLAnchorElement>('.toc a')].flatMap((link) => {
  const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));

  return heading
    ? [{ href: link.getAttribute('href'), heading, name: link.textContent ?? '' }]
    : [];
});
const sectionLabel = document.querySelector('[data-section]');
let current = sections[0];

function syncOutline() {
  const line = window.innerHeight * READING_LINE;
  const reached = sections.filter(({ heading }) => heading.getBoundingClientRect().top <= line);

  current = reached.at(-1) ?? sections[0];

  for (const link of outlineLinks) {
    if (link.getAttribute('href') === current?.href) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }

  if (sectionLabel && current) sectionLabel.textContent = current.name;
}

const wrap = document.querySelector<HTMLElement>('.list-wrap');
const list = document.querySelector<HTMLElement>('.list-scroll');

function syncList() {
  if (!wrap || !list) return;

  const above = list.scrollTop > EDGE_THRESHOLD;
  const below = list.scrollTop + list.clientHeight < list.scrollHeight - EDGE_THRESHOLD;

  for (const element of [wrap, list]) {
    element.toggleAttribute('data-more-above', above);
    element.toggleAttribute('data-more-below', below);
  }
}

function saveListTop() {
  try {
    sessionStorage.setItem(LIST_TOP_KEY, String(list?.scrollTop ?? 0));
  } catch {
    // Without storage the list falls back to centring the current page.
  }
}

function savedListTop(): string | null {
  try {
    return sessionStorage.getItem(LIST_TOP_KEY);
  } catch {
    return null;
  }
}

function restoreList() {
  if (!list) return;

  const saved = savedListTop();
  const active = list.querySelector<HTMLElement>('[aria-current="page"]');

  if (saved !== null) list.scrollTop = Number(saved);

  if (!active) return;

  const top = active.offsetTop - list.offsetTop;

  const inView =
    top >= list.scrollTop && top + active.offsetHeight <= list.scrollTop + list.clientHeight;

  if (!inView) list.scrollTop = top - list.clientHeight / 2;
}

function scrollList(direction: number) {
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;

  list?.scrollBy({
    top: direction * (list.clientHeight * ARROW_STEP),
    behavior: smooth ? 'smooth' : 'auto',
  });
}

window.addEventListener('scroll', perFrame(syncOutline), { passive: true });

window.addEventListener('resize', perFrame(syncOutline), { passive: true });

list?.addEventListener(
  'scroll',
  perFrame(() => {
    syncList();
    saveListTop();
  }),
  { passive: true },
);

document.querySelector('.list-arrow--up')?.addEventListener('click', () => scrollList(-1));

document.querySelector('.list-arrow--down')?.addEventListener('click', () => scrollList(1));

const navSheet = document.querySelector<HTMLDialogElement>('[data-sheet="nav"]');
const sheetTabs = [...document.querySelectorAll<HTMLButtonElement>('[data-sheet-tab]')];
const sheetPanels = [...document.querySelectorAll<HTMLElement>('[data-sheet-panel]')];

function scrollActivePanelCurrent() {
  const visiblePanel =
    sheetPanels.find((panel) => !panel.hidden) ??
    navSheet?.querySelector<HTMLElement>('[data-sheet-panel]:not([hidden])');

  visiblePanel?.querySelector('a[aria-current]')?.scrollIntoView({ block: 'center' });
}

function activateSheetTab(tabName: string, options?: { focusTab?: boolean }) {
  for (const tab of sheetTabs) {
    const selected = tab.dataset.sheetTab === tabName;
    tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    tab.tabIndex = selected ? 0 : -1;

    if (selected && options?.focusTab) tab.focus({ preventScroll: true });
  }

  for (const panel of sheetPanels) {
    panel.hidden = panel.dataset.sheetPanel !== tabName;
  }

  if (navSheet?.open) scrollActivePanelCurrent();
}

for (const [index, tab] of sheetTabs.entries()) {
  tab.addEventListener('click', () => {
    if (tab.dataset.sheetTab) activateSheetTab(tab.dataset.sheetTab);
  });

  tab.addEventListener('keydown', (event) => {
    if (sheetTabs.length < 2) return;

    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') nextIndex = (index + 1) % sheetTabs.length;
    else if (event.key === 'ArrowLeft')
      nextIndex = (index - 1 + sheetTabs.length) % sheetTabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = sheetTabs.length - 1;

    if (nextIndex === null) return;

    event.preventDefault();

    const nextTab = sheetTabs[nextIndex]?.dataset.sheetTab;

    if (nextTab) activateSheetTab(nextTab, { focusTab: true });
  });
}

document.querySelector<HTMLElement>('[data-open-nav]')?.addEventListener('click', () => {
  if (!navSheet) return;

  syncOutline();

  if (sheetTabs.length > 0) {
    activateSheetTab(window.innerWidth <= 760 ? 'pages' : 'outline');
  }

  navSheet.showModal();
  navSheet.querySelector<HTMLElement>('[data-sheet-tab][aria-selected="true"]')?.focus({
    preventScroll: true,
  });
  scrollActivePanelCurrent();
});

for (const sheet of document.querySelectorAll<HTMLDialogElement>('.sheet')) {
  sheet.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a, [data-close]')) sheet.close();
  });
}

const readerBar = document.querySelector<HTMLElement>('[data-reader-bar]');

if (readerBar) {
  const SCROLL_THRESHOLD_PX = 8;
  const TOP_EXPAND_PX = 48;
  const FOLD_HOLD_MS = 320;
  let lastY = window.scrollY;
  let deltaSum = 0;
  let lockedUntil = 0;
  let folded = false;
  let pendingFold: boolean | null = null;
  let timerId: number | null = null;

  const commitFold = (nextFolded: boolean) => {
    if (nextFolded === folded) return;
    if (nextFolded && readerBar.querySelector(':focus-visible')) return;

    folded = nextFolded;
    readerBar.dataset.folded = folded ? 'true' : 'false';
    lockedUntil = performance.now() + FOLD_HOLD_MS;
    deltaSum = 0;
  };

  const scheduleFold = (nextFolded: boolean) => {
    const now = performance.now();

    if (now >= lockedUntil) {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }

      pendingFold = null;
      commitFold(nextFolded);

      return;
    }

    pendingFold = nextFolded;

    if (timerId === null) {
      timerId = window.setTimeout(() => {
        timerId = null;
        const next = pendingFold;
        pendingFold = null;

        if (next !== null) commitFold(next);
      }, lockedUntil - now);
    }
  };

  window.addEventListener(
    'scroll',
    () => {
      const y = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;

      if (y <= 0 || (maxScroll > 0 && y >= maxScroll - 2)) {
        if (y < TOP_EXPAND_PX) scheduleFold(false);
        lastY = y;
        deltaSum = 0;

        return;
      }

      const delta = y - lastY;
      lastY = y;

      if (Math.abs(delta) > window.innerHeight) {
        deltaSum = 0;

        return;
      }

      if (y < TOP_EXPAND_PX) {
        scheduleFold(false);

        return;
      }

      if ((delta > 0 && deltaSum < 0) || (delta < 0 && deltaSum > 0)) {
        deltaSum = delta;
      } else {
        deltaSum += delta;
      }

      if (deltaSum >= SCROLL_THRESHOLD_PX) scheduleFold(true);
      else if (deltaSum <= -SCROLL_THRESHOLD_PX) scheduleFold(false);
    },
    { passive: true },
  );

  const clearPendingFold = () => {
    if (timerId !== null) {
      window.clearTimeout(timerId);
      timerId = null;
    }

    pendingFold = null;
  };

  readerBar.addEventListener('focusin', (event) => {
    if (folded && event.target instanceof Element && event.target.matches(':focus-visible')) {
      clearPendingFold();
      commitFold(false);
    }
  });

  readerBar.addEventListener('click', (event) => {
    if (!folded) return;
    event.preventDefault();
    clearPendingFold();
    commitFold(false);
  });
}

restoreList();

syncList();

syncOutline();
