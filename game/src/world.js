// The rules: what happens when Wren clicks, walks, talks, uses an item or opens the
// journal. The keeper remembers — every branch below reads the flags in state.js, so
// Maro, the chest and the lamp all answer differently after the player has acted.

import { SCENE, SHIP, WREN } from './config.js';
import {
  CLUES, ENDING_LINES, HOTSPOTS, INTRO, ITEMS, MEMORIES, SCENES,
  currentObjective, maroDialogue, nextHint,
} from './data.js';
import {
  addClue, collectMemory, giveItem, hasItem, memoriesFound, takeItem,
} from './state.js';
import { playSound } from './audio.js';

const WRONG_USE = [
  'That doesn’t belong here.',
  'Wren shakes her head. No — not that.',
  'The lighthouse stays silent. Wrong thing, wrong place.',
];

function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) || null;
}

export function hotspotsInScene(scene) {
  return HOTSPOTS.filter((h) => h.scene === scene);
}

export function exitsInScene(scene) {
  return SCENES[scene].exits;
}

/** Is this hotspot still usable? Taken items and spent echoes go quiet. */
export function hotspotActive(state, hs) {
  if (hs.kind === 'take' && state.flags[hs.item]) return false;
  return true;
}

/** Say a line or a whole conversation in the dialogue box. */
export function say(state, lines) {
  state.dialogue = { lines, index: 0 };
  state.journalOpen = false;
}

/** Advance the dialogue one line; returns true while a line is still showing. */
export function advanceDialogue(state) {
  if (!state.dialogue) return false;
  state.dialogue.index += 1;
  if (state.dialogue.index >= state.dialogue.lines.length) {
    state.dialogue = null;
    if (state.flags.lampLit && state.screen === 'play') {
      state.screen = 'ending';
      state.endSeconds = state.playSeconds;
      if (state.endSeconds < state.best || state.best === 0) {
        state.best = state.endSeconds;
        try { window.localStorage.setItem('emberlight.best-seconds', String(state.best)); } catch { /* storage off */ }
      }
    }
    return false;
  }
  return true;
}

function toast(state, text, now) {
  state.toast = text;
  state.toastUntil = now + 2.5;
}

function finishStep(state) {
  state.steps += 1;
}

// ---- the lamp puzzle: oil, then wick, then flint, in that order ----

function oilTheLamp(state, now) {
  if (state.flags.lampOil) { say(state, [{ speaker: 'Wren', text: 'The lamp is oiled already. It needs a wick now.' }]); return; }
  state.flags.lampOil = true;
  takeItem(state, 'oil');
  playSound('pour');
  finishStep(state);
  say(state, [{ speaker: 'Wren', text: 'Oil glugs into the reservoir. The lamp smells of kerosene and patience.' }]);
  toast(state, 'Lamp oiled', now);
}

function fitTheWick(state, now) {
  if (!state.flags.lampOil) { say(state, [{ speaker: 'Wren', text: 'The wick needs oil first — in that order, the signpost said.' }]); return; }
  if (state.flags.lampWick) { say(state, [{ speaker: 'Wren', text: 'The wick is fitted already. Now a spark.' }]); return; }
  state.flags.lampWick = true;
  takeItem(state, 'wick');
  playSound('fit');
  finishStep(state);
  say(state, [{ speaker: 'Wren', text: 'The brass wick seats with a soft click. One thing left: a spark.' }]);
  toast(state, 'Wick fitted', now);
}

function strikeTheLamp(state, now) {
  if (!state.flags.lampOil) { say(state, [{ speaker: 'Wren', text: 'The lamp is dry. It needs oil first.' }]); return; }
  if (!state.flags.lampWick) { say(state, [{ speaker: 'Wren', text: 'No wick, no flame. The chest held a brass one.' }]); return; }
  state.flags.lampLit = true;
  playSound('light');
  finishStep(state);
  say(state, ENDING_LINES);
  toast(state, 'The lamp burns!', now);
}

function openTheChest(state, now) {
  state.flags.chestOpen = true;
  giveItem(state, 'wick');
  giveItem(state, 'flint');
  giveItem(state, 'locket');
  playSound('open');
  finishStep(state);
  say(state, [
    { speaker: 'Wren', text: 'The rusty key turns with a squeak — and the chest gives up its treasures: a brass wick, a flint striker… and a silver locket.' },
    { speaker: 'Wren', text: 'Ana’s locket. Maro should have this back.' },
  ]);
  toast(state, 'Found: brass wick, flint, locket', now);
}

function giveSpectacles(state, now) {
  state.flags.specsGiven = true;
  takeItem(state, 'spectacles');
  playSound('give');
  finishStep(state);
  say(state, maroDialogue(state.flags));
}

function giveLocket(state, now) {
  state.flags.locketGiven = true;
  takeItem(state, 'locket');
  collectMemory(state, 2);
  playSound('give');
  finishStep(state);
  say(state, MEMORIES[2].lines);
  toast(state, 'Memory III collected', now);
}

function fishThePool(state, now) {
  if (state.flags.key) { say(state, [{ speaker: 'Wren', text: 'Nothing left to fish. Only my reflection — and it looks pleased with itself.' }]); return; }
  state.flags.key = true;
  giveItem(state, 'key');
  playSound('pickup');
  finishStep(state);
  say(state, [{ speaker: 'Wren', text: 'The rope loops the glint — a rusty iron key, green with the tide. It fits something in the cottage, I’d bet my scarf on it.' }]);
  toast(state, 'Found: rusty key', now);
}

function lightTheFire(state, now) {
  if (state.flags.fireLit) { say(state, [{ speaker: 'Wren', text: 'The fire crackles, warm as a held hand.' }]); return; }
  state.flags.fireLit = true;
  addClue(state, 'fire', CLUES.fire);
  playSound('light');
  finishStep(state);
  say(state, [{ speaker: 'Wren', text: 'One strike of flint and the peat catches. The cottage sighs — it feels like home again.' }]);
  toast(state, 'Fire lit', now);
}

function playEcho(state, hs, now) {
  const index = hs.memory;
  const wasNew = collectMemory(state, index);
  playSound('echo');
  finishStep(state);
  say(state, MEMORIES[index].lines);
  if (wasNew) toast(state, `Memory ${['I', 'II', 'III'][index]} collected (${memoriesFound(state)}/3)`, now);
}

// ---- using an inventory item on a hotspot ----

export function useItemOnHotspot(state, itemId, hs, now) {
  state.selected = null;
  if (!hs) return;
  const f = state.flags;
  if (itemId === 'rope' && hs.id === 'tidepool') { fishThePool(state, now); return; }
  if (itemId === 'oil' && hs.id === 'lamp') { oilTheLamp(state, now); return; }
  if (itemId === 'wick' && hs.id === 'lamp') { fitTheWick(state, now); return; }
  if (itemId === 'flint' && hs.id === 'lamp') { strikeTheLamp(state, now); return; }
  if (itemId === 'flint' && hs.id === 'fireplace') { lightTheFire(state, now); return; }
  if (itemId === 'key' && hs.id === 'chest') {
    if (f.chestOpen) say(state, [{ speaker: 'Wren', text: 'The chest is already open.' }]);
    else openTheChest(state, now);
    return;
  }
  if (itemId === 'spectacles' && hs.id === 'maro') {
    if (f.specsGiven) say(state, [{ speaker: 'Maro', text: 'I can see again, thanks to you. The lamp, Wren — oil, wick, flint.' }]);
    else giveSpectacles(state, now);
    return;
  }
  if (itemId === 'locket' && hs.id === 'maro') {
    if (f.locketGiven) say(state, [{ speaker: 'Maro', text: 'Ana’s locket, safe. She would have liked you, Wren.' }]);
    else giveLocket(state, now);
    return;
  }
  playSound('wrong');
  say(state, [{ speaker: 'Wren', text: WRONG_USE[state.steps % WRONG_USE.length] }]);
}

// ---- clicking a hotspot with empty hands ----

function takeHotspotItem(state, hs, now) {
  const itemId = hs.item;
  state.flags[itemId] = true;
  // The spectacles' flag is `specs` (the hint ladder and objectives read it).
  if (itemId === 'spectacles') state.flags.specs = true;
  giveItem(state, itemId);
  playSound('pickup');
  finishStep(state);
  const line = itemId === 'rope'
    ? 'The rope comes free with a tug. Stout hemp — good for tying, throwing, fishing.'
    : itemId === 'oil'
      ? 'A tin of lamp oil, half full, from the Meridian’s own crate. The lamp will drink this.'
      : 'Round brass spectacles, folded on the logbooks. One lens is cracked — but Maro won’t mind.';
  say(state, [{ speaker: 'Wren', text: line }]);
  toast(state, `Picked up: ${ITEMS[itemId].name}`, now);
}

function talkToMaro(state, now) {
  const f = state.flags;
  if (!f.specsGiven && hasItem(state, 'spectacles')) { giveSpectacles(state, now); return; }
  if (!f.locketGiven && hasItem(state, 'locket')) { giveLocket(state, now); return; }
  playSound('talk');
  finishStep(state);
  say(state, maroDialogue(f));
}

function lookAtChest(state, now) {
  const f = state.flags;
  if (f.chestOpen) { say(state, [{ speaker: 'Wren', text: 'The chest stands open and empty now. It smells of cedar and old voyages.' }]); return; }
  if (hasItem(state, 'key')) { openTheChest(state, now); return; }
  playSound('locked');
  say(state, [{ speaker: 'Wren', text: 'Locked. The key is lost to the tide, Maro said — but the tide gives things back, if you ask it right.' }]);
}

function lookAtLamp(state, now) {
  const f = state.flags;
  if (f.lampLit) { say(state, [{ speaker: 'Wren', text: 'The lamp burns bright and steady. Ten miles of light.' }]); return; }
  if (!f.lampOil && hasItem(state, 'oil')) { oilTheLamp(state, now); return; }
  if (f.lampOil && !f.lampWick && hasItem(state, 'wick')) { fitTheWick(state, now); return; }
  if (f.lampOil && f.lampWick && hasItem(state, 'flint')) { strikeTheLamp(state, now); return; }
  const missing = !f.lampOil ? 'oil first' : !f.lampWick ? 'a fresh wick' : 'a spark of flint';
  say(state, [{ speaker: 'Wren', text: `The great lamp, cold and dark. It waits for ${missing} — in that order.` }]);
}

function lookAtFireplace(state, now) {
  const f = state.flags;
  if (f.fireLit) { say(state, [{ speaker: 'Wren', text: 'The fire crackles, warm as a held hand.' }]); return; }
  if (hasItem(state, 'flint')) { lightTheFire(state, now); return; }
  say(state, [{ speaker: 'Wren', text: 'A cold hearth. Peat is stacked beside it, waiting for a spark.' }]);
}

function lookAtTidepool(state, now) {
  const f = state.flags;
  if (f.key) { say(state, [{ speaker: 'Wren', text: 'Only my reflection now — and it looks pleased with itself.' }]); return; }
  if (!f.poolSeen) {
    f.poolSeen = true;
    say(state, [{ speaker: 'Wren', text: 'A tide pool, clear as glass. Something iron glints at the bottom — too deep to reach by hand. But a rope could fish it out…' }]);
    return;
  }
  say(state, [{ speaker: 'Wren', text: 'The iron glint is still down there. Too deep for a hand — but a rope could fish it out.' }]);
}

function lookAtCrank(state, now) {
  const f = state.flags;
  if (f.lampLit) {
    f.crankTurns += 1;
    state.beamAngle += 0.6;
    playSound('crank');
    say(state, [{ speaker: 'Wren', text: 'The crank turns, smooth as butter now — the beam sweeps out across the black water.' }]);
    return;
  }
  say(state, [{ speaker: 'Wren', text: 'The crank that turns the beam. Stiff as a rusted hinge while the lamp is dark.' }]);
}

function lookAtWindow(state, now) {
  const d = state.shipDistance.toFixed(1);
  say(state, [{ speaker: 'Wren', text: `Through the glass: the black sea, and the Meridian’s lights ${d} miles out, drawing closer. The lamp must burn before she reaches the rocks.` }]);
}

function lookAtLogbook(state, now) {
  addClue(state, 'logbook', CLUES.logbook);
  state.flags.logbookRead = true;
  say(state, [{ speaker: 'Wren', text: 'The logbook, in Maro’s hand: “The lamp drinks oil, wears a wick, and wakes to flint.”' }]);
}

function lookAtSignpost(state, now) {
  addClue(state, 'signpost', CLUES.signpost);
  state.flags.signpostRead = true;
  say(state, [{ speaker: 'Wren', text: 'EMBERLIGHT — KEEPER MARO. Under it, scratched small: “oil, wick, flint — in that order.”' }]);
}

/** Run a hotspot's default action (no item selected). */
export function activateHotspot(state, hs, now) {
  if (!hs) return;
  switch (hs.id) {
    case 'rowboat': case 'crate': case 'bookshelf':
      takeHotspotItem(state, hs, now); return;
    case 'maro': talkToMaro(state, now); return;
    case 'chest': lookAtChest(state, now); return;
    case 'lamp': lookAtLamp(state, now); return;
    case 'fireplace': lookAtFireplace(state, now); return;
    case 'tidepool': lookAtTidepool(state, now); return;
    case 'crank': lookAtCrank(state, now); return;
    case 'window': lookAtWindow(state, now); return;
    case 'logbook': lookAtLogbook(state, now); return;
    case 'signpost': lookAtSignpost(state, now); return;
    case 'gull': case 'portrait': playEcho(state, hs, now); return;
    case 'lens': say(state, [{ speaker: 'Wren', text: 'The Fresnel lens, a hundred prisms of glass. When the lamp burns, this throws its light ten miles.' }]); return;
    default: say(state, [{ speaker: 'Wren', text: hs.look }]);
  }
}

/** Walk to a hotspot, then run it — or run it at once when `instant` (screenshots). */
export function walkToHotspot(state, hs, now, instant) {
  if (state.selected) {
    const itemId = state.selected;
    if (instant) { state.player.x = hs.stand.x; useItemOnHotspot(state, itemId, hs, now); }
    else { state.player.targetX = hs.stand.x; state.pending = { item: itemId, hotspot: hs }; }
    return;
  }
  if (instant) { state.player.x = hs.stand.x; activateHotspot(state, hs, now); }
  else { state.player.targetX = hs.stand.x; state.pending = { hotspot: hs }; }
}

/** Change scene through a fade; Wren enters at the far side. */
export function changeScene(state, to, now) {
  if (state.fadeTo || state.scene === to) return;
  state.fadeTo = to;
  state.fadeFrom = state.scene;
  state.fade = 0;
  state.pending = null;
  state.player.targetX = null;
  state.selected = null;
  state.dialogue = null;
  playSound('step');
}

function finishSceneChange(state) {
  const to = state.fadeTo;
  const from = state.fadeFrom;
  state.scene = to;
  state.fadeTo = null;
  // Enter from the side the exit was on: the dock path is on the right, the cottage
  // door on the left, the lamp-room stairs at the cottage's right.
  if (to === 'dock') state.player.x = 1150;
  else if (to === 'cottage') state.player.x = from === 'lamp' ? 1150 : 90;
  else state.player.x = 90;
  state.player.targetX = null;
}

// ---- per-frame update: walking, the ship's approach, fades ----

export function updateWorld(state, dt, now) {
  const p = state.player;
  if (p.targetX !== null) {
    const dx = p.targetX - p.x;
    const step = WREN.speed * dt;
    p.facing = dx >= 0 ? 1 : -1;
    p.walking = true;
    p.bob += dt * 12;
    if (Math.abs(dx) <= step) {
      p.x = p.targetX;
      p.targetX = null;
      p.walking = false;
      const pending = state.pending;
      state.pending = null;
      if (pending) {
        if (pending.item) useItemOnHotspot(state, pending.item, pending.hotspot, now);
        else activateHotspot(state, pending.hotspot, now);
      }
    } else {
      p.x += Math.sign(dx) * step;
    }
  } else {
    p.walking = false;
  }

  // The Meridian approaches only while Wren is out playing — not while she reads or talks.
  if (state.screen === 'play' && !state.dialogue && !state.journalOpen) {
    state.shipTimeLeft -= dt;
    state.playSeconds += dt;
    state.shipDistance = Math.max(0, SHIP.startDistance * (state.shipTimeLeft / SHIP.timeLimit));
    if (state.shipTimeLeft <= 0) {
      state.shipTimeLeft = 0;
      state.screen = 'lost';
      playSound('lost');
    }
  }

  // Scene-change fade: out, swap, back in.
  if (state.fadeTo) {
    state.fade = Math.min(1, state.fade + dt * 3);
    if (state.fade >= 1) {
      finishSceneChange(state);
      state.fade = 0.9;
    }
  } else if (state.fade > 0) {
    state.fade = Math.max(0, state.fade - dt * 3);
  }

  // The lit beam sweeps slowly on its own.
  if (state.flags.lampLit) state.beamAngle += dt * 0.25;
  if (state.toast && now > state.toastUntil) state.toast = null;
}

/** Start a fresh game from the title screen. */
export function startGame(state, now) {
  state.screen = 'play';
  state.scene = 'dock';
  state.player.x = 640;
  state.player.targetX = null;
  state.shipTimeLeft = SHIP.timeLimit;
  state.shipDistance = SHIP.startDistance;
  state.playSeconds = 0;
  playSound('start');
  say(state, INTRO);
}

/** The ship turned back: keep everything, reset the clock. */
export function retryAfterLost(state) {
  state.screen = 'play';
  state.shipTimeLeft = SHIP.timeLimit;
  state.shipDistance = SHIP.startDistance;
  state.dialogue = null;
  playSound('start');
}

/** Wren thinks aloud: the next step, as a dialogue line. */
export function askForHint(state) {
  playSound('hint');
  say(state, [{ speaker: 'Wren thinks', text: nextHint(state.flags) }]);
}

export function currentObjectiveLine(state) {
  return currentObjective(state.flags);
}

/** For screenshots: run a hotspot at once, no walking, no waiting. */
export function instantHotspot(state, id, now) {
  const hs = hotspotById(id);
  if (!hs) return;
  walkToHotspot(state, hs, now, true);
}

/** For screenshots: select an item, then use it on a hotspot at once. */
export function instantUse(state, itemId, hotspotId, now) {
  state.selected = itemId;
  instantHotspot(state, hotspotId, now);
}
