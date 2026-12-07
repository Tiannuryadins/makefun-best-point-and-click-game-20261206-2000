// The game's state: one object the world reads and the renderer paints. Flags are the
// puzzle's memory — the keeper, the chest and the lamp all remember what the player did.

import { SHIP } from './config.js';
import { ITEMS } from './data.js';

/** A fresh game: Wren on the dock at dusk, pockets empty, lamp dark, ship coming. */
export function createState() {
  return {
    screen: 'title', // title | play | ending | lost
    scene: 'dock',
    player: { x: 640, y: 512, targetX: null, facing: 1, walking: false, bob: 0 },
    pending: null, // { hotspot } waiting for Wren to arrive before it runs
    flags: {
      rope: false, oil: false, key: false, specs: false,
      specsGiven: false, chestOpen: false, locketGiven: false,
      lampOil: false, lampWick: false, lampLit: false,
      poolSeen: false, fireLit: false, crankTurns: 0,
      logbookRead: false, signpostRead: false,
    },
    memories: [false, false, false], // the three echoes, in order
    inventory: [],
    selected: null, // the item id the player is holding up to use
    dialogue: null, // { speaker, lines, index } or null
    journalOpen: false,
    clues: [],
    steps: 0, // interactions completed
    shipTimeLeft: SHIP.timeLimit,
    shipDistance: SHIP.startDistance,
    playSeconds: 0,
    endSeconds: 0,
    beamAngle: 0,
    hover: null, // hotspot id under the pointer
    muted: false, // sound on/off (audio.js holds the same flag for its synth)
    toast: null, // one-line transient message above the inventory
    toastUntil: 0,
    fade: 0, // scene-change fade, 0..1
    fadeTo: null,
    best: 0, // fastest relighting in seconds, from storage
  };
}

export function hasItem(state, id) {
  return state.inventory.includes(id);
}

export function giveItem(state, id) {
  if (!hasItem(state, id)) state.inventory.push(id);
  return state.inventory;
}

export function takeItem(state, id) {
  const at = state.inventory.indexOf(id);
  if (at !== -1) state.inventory.splice(at, 1);
  if (state.selected === id) state.selected = null;
}

export function itemName(id) {
  return ITEMS[id] ? ITEMS[id].name : id;
}

/** How many of the three memory echoes the player has collected. */
export function memoriesFound(state) {
  return state.memories.filter(Boolean).length;
}

/** The puzzle is done when the lamp burns. */
export function isWon(state) {
  return state.flags.lampLit;
}

/** Add a journal clue once; returns true when it was new. */
export function addClue(state, key, text) {
  if (state.clues.some((c) => c.key === key)) return false;
  state.clues.push({ key, text });
  return true;
}

/** Collect a memory echo once; returns true when it was new. */
export function collectMemory(state, index) {
  if (state.memories[index]) return false;
  state.memories[index] = true;
  return true;
}
