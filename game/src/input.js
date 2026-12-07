// Pointer and keyboard input. The canvas owns every button — HUD buttons, inventory
// slots, exits and hotspots are all hit-tested here in logical field coordinates, so a
// click means the same thing at any window size. Hover drives the cursor hint and the
// hotspot label the renderer paints.

import { DIALOGUE, FIELD, HUD, INVENTORY, SCENE } from './config.js';
import { HOTSPOTS, ITEMS } from './data.js';
import { createState } from './state.js';
import {
  advanceDialogue, askForHint, changeScene, exitsInScene, hotspotActive,
  hotspotsInScene, retryAfterLost, startGame, walkToHotspot,
} from './world.js';
import { toggleMute } from './audio.js';

export const ACTION_CONFIRM = 1;

const CONFIRM_KEYS = new Set(['Space', 'Enter']);

/** HUD buttons, laid out left to right in the top bar (also used by the renderer). */
export function hudButtons(state) {
  return [
    { id: 'journal', label: 'Journal', x: 1010, y: 7, w: 84, h: 30 },
    { id: 'hint', label: 'Hint ?', x: 1102, y: 7, w: 64, h: 30 },
    { id: 'mute', label: state.muted ? 'Muted' : 'Sound', x: 1174, y: 7, w: 94, h: 30 },
  ];
}

export function inventorySlotRect(index) {
  const total = INVENTORY.slots * (INVENTORY.slot + INVENTORY.gap) - INVENTORY.gap;
  const x0 = (FIELD.width - total) / 2;
  return {
    x: x0 + index * (INVENTORY.slot + INVENTORY.gap),
    y: INVENTORY.top + 4,
    w: INVENTORY.slot,
    h: INVENTORY.slot,
  };
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function topmostHotspot(state, x, y) {
  const list = hotspotsInScene(state.scene);
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const hs = list[i];
    if (hotspotActive(state, hs) && inside(x, y, hs)) return hs;
  }
  return null;
}

function exitAt(state, x, y) {
  for (const ex of exitsInScene(state.scene)) {
    if (inside(x, y, ex)) return ex;
  }
  return null;
}

export function createInput(canvas, state, nowFn) {
  let actions = 0;
  const now = () => nowFn();

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
    const ox = (rect.width - FIELD.width * scale) / 2;
    const oy = (rect.height - FIELD.height * scale) / 2;
    return {
      x: (event.clientX - rect.left - ox) / scale,
      y: (event.clientY - rect.top - oy) / scale,
    };
  }

  function clickJournalButton() {
    state.journalOpen = !state.journalOpen;
    if (state.journalOpen) state.dialogue = null;
  }

  function handleClick(x, y) {
    if (state.screen === 'title') { startGame(state, now()); return; }
    if (state.screen === 'lost') {
      // The retry button lives in the middle of the lost panel.
      if (x >= 490 && x <= 790 && y >= 430 && y <= 478) retryAfterLost(state);
      return;
    }
    if (state.screen === 'ending') {
      // The play-again button on the ending panel restarts the whole story.
      if (x >= 220 && x <= 520 && y >= 470 && y <= 518) {
        const best = state.best;
        const fresh = createState();
        fresh.best = best;
        Object.assign(state, fresh);
        state.screen = 'title';
      }
      return;
    }
    // HUD buttons work from any play screen.
    for (const b of hudButtons(state)) {
      if (inside(x, y, b)) {
        if (b.id === 'journal') clickJournalButton();
        else if (b.id === 'hint') askForHint(state);
        else if (b.id === 'mute') state.muted = toggleMute();
        return;
      }
    }
    if (state.journalOpen) {
      // Clicking anywhere closes the journal.
      state.journalOpen = false;
      return;
    }
    // A dialogue line is showing: a click advances it (not the scene behind it).
    if (state.dialogue) { advanceDialogue(state); return; }
    // Inventory: click an item to hold it up, click it again to put it down.
    if (y >= INVENTORY.top && y <= INVENTORY.bottom) {
      for (let i = 0; i < state.inventory.length; i += 1) {
        if (inside(x, y, inventorySlotRect(i))) {
          const id = state.inventory[i];
          state.selected = state.selected === id ? null : id;
          return;
        }
      }
      state.selected = null;
      return;
    }
    if (y < SCENE.top || y > SCENE.bottom) return;
    const exit = exitAt(state, x, y);
    if (exit) { changeScene(state, exit.to, now()); return; }
    const hs = topmostHotspot(state, x, y);
    if (hs) { walkToHotspot(state, hs, now(), false); return; }
    // Bare ground: Wren walks there.
    if (y >= SCENE.groundY - 30 && y <= SCENE.bottom) {
      state.player.targetX = Math.max(40, Math.min(FIELD.width - 40, x));
      state.pending = null;
    }
  }

  function handleHover(x, y) {
    state.hover = null;
    if (state.screen !== 'play' || state.dialogue || state.journalOpen) {
      canvas.style.cursor = 'default';
      return;
    }
    for (const b of hudButtons(state)) {
      if (inside(x, y, b)) { state.hover = `button:${b.id}`; canvas.style.cursor = 'pointer'; return; }
    }
    if (y >= INVENTORY.top && y <= INVENTORY.bottom) {
      for (let i = 0; i < state.inventory.length; i += 1) {
        if (inside(x, y, inventorySlotRect(i))) {
          state.hover = `item:${state.inventory[i]}`;
          canvas.style.cursor = 'pointer';
          return;
        }
      }
    }
    if (y >= SCENE.top && y <= SCENE.bottom) {
      const exit = exitAt(state, x, y);
      if (exit) { state.hover = `exit:${exit.label}`; canvas.style.cursor = 'pointer'; return; }
      const hs = topmostHotspot(state, x, y);
      if (hs) { state.hover = hs.id; canvas.style.cursor = 'pointer'; return; }
    }
    canvas.style.cursor = state.selected ? 'crosshair' : 'default';
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    actions |= ACTION_CONFIRM;
    handleClick(p.x, p.y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    handleHover(p.x, p.y);
  });
  window.addEventListener('keydown', (event) => {
    if (CONFIRM_KEYS.has(event.code)) {
      if (state.screen === 'title') startGame(state, now());
      else if (state.dialogue) advanceDialogue(state);
      else if (state.journalOpen) state.journalOpen = false;
      else if (state.screen === 'lost') retryAfterLost(state);
      event.preventDefault();
    } else if (event.code === 'KeyJ') {
      if (state.screen === 'play') clickJournalButton();
    } else if (event.code === 'KeyH') {
      if (state.screen === 'play') askForHint(state);
    } else if (event.code === 'KeyM') {
      state.muted = toggleMute();
    } else if (event.code === 'Escape') {
      state.selected = null;
      state.journalOpen = false;
    }
  });
  window.addEventListener('blur', () => { state.hover = null; });

  return {
    /** One-shot presses since the last call (kept for the main loop's shape). */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The label under the pointer right now, for the tooltip line. */
    hoverLabel() {
      if (!state.hover) return null;
      if (state.hover.startsWith('item:')) {
        const id = state.hover.slice(5);
        return state.selected === id ? `${ITEMS[id].name} — selected, click a hotspot to use it` : ITEMS[id].name;
      }
      if (state.hover.startsWith('exit:')) return state.hover.slice(5);
      const hs = HOTSPOTS.find((h) => h.id === state.hover);
      return hs ? hs.label : null;
    },
  };
}
