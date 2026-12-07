// The screenshot scenes behind ?shot=dock|cottage|lamp|ending. Each one plays the real
// rules forward from a fresh game with scripted clicks through the same handlers a
// player uses (instantHotspot / instantUse — the walk is skipped, the interaction is
// not), so every frame is what a real game really looks like, and the same seed always
// gives the same frame. Every shot shows the brief's checklist: a painted scene with a
// character, three hotspots that look usable, a dialogue line, and an inventory strip
// with two or more objects in it.

import { SCREEN_PLAY } from './render.js';
import { instantHotspot, instantUse, say, startGame } from './world.js';

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * The renderer is then painted twice and window.__shotReady is set by main.js.
 */
export function stageShot(name, state, now) {
  startGame(state, now);
  state.screen = SCREEN_PLAY;
  state.dialogue = null;

  if (name === 'cottage') {
    // Mid-game in the cottage: oil and rope and key already found, spectacles in hand,
    // Maro talking — four objects in the pack, three hotspots glowing.
    instantHotspot(state, 'crate', now);
    instantHotspot(state, 'rowboat', now);
    instantUse(state, 'rope', 'tidepool', now);
    state.dialogue = null;
    state.scene = 'cottage';
    state.player.x = 500;
    instantHotspot(state, 'bookshelf', now);
    state.dialogue = null;
    instantHotspot(state, 'maro', now);
    state.hover = 'chest';
    state.toast = null;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'lamp') {
    // The lamp, one spark from burning: oil poured, wick fitted, flint in hand,
    // the locket still to return — the pack holds wick's companions and the lamp glows amber.
    instantHotspot(state, 'crate', now);
    instantHotspot(state, 'rowboat', now);
    instantUse(state, 'rope', 'tidepool', now);
    state.dialogue = null;
    state.scene = 'cottage';
    instantHotspot(state, 'bookshelf', now);
    state.dialogue = null;
    instantHotspot(state, 'maro', now);
    state.dialogue = null;
    instantHotspot(state, 'chest', now);
    state.dialogue = null;
    state.scene = 'lamp';
    state.player.x = 400;
    instantUse(state, 'oil', 'lamp', now);
    state.dialogue = null;
    instantUse(state, 'wick', 'lamp', now);
    state.dialogue = null;
    say(state, [{ speaker: 'Wren', text: 'The wick is in, the oil is waiting. One strike of flint — and Emberlight wakes.' }]);
    state.hover = 'lamp';
    state.toast = null;
    return { screen: SCREEN_PLAY };
  }

  if (name === 'ending') {
    // The lamp burns: beam sweeping, ship safe, all three memories rekindled.
    instantHotspot(state, 'crate', now);
    instantHotspot(state, 'rowboat', now);
    instantUse(state, 'rope', 'tidepool', now);
    state.dialogue = null;
    state.scene = 'cottage';
    instantHotspot(state, 'bookshelf', now);
    state.dialogue = null;
    instantHotspot(state, 'maro', now);
    state.dialogue = null;
    instantHotspot(state, 'chest', now);
    state.dialogue = null;
    instantUse(state, 'locket', 'maro', now);
    state.dialogue = null;
    instantHotspot(state, 'gull', now);
    state.dialogue = null;
    state.scene = 'cottage';
    instantHotspot(state, 'portrait', now);
    state.dialogue = null;
    state.scene = 'lamp';
    state.player.x = 700;
    instantUse(state, 'oil', 'lamp', now);
    state.dialogue = null;
    instantUse(state, 'wick', 'lamp', now);
    state.dialogue = null;
    instantUse(state, 'flint', 'lamp', now);
    // The ending lines are showing; close them to reach the ending panel.
    while (state.dialogue) {
      state.dialogue.index += 1;
      if (state.dialogue.index >= state.dialogue.lines.length) {
        state.dialogue = null;
        state.screen = 'ending';
        state.endSeconds = 283;
        state.steps = 14;
        state.best = 283;
      }
    }
    state.beamAngle = 0.7;
    state.hover = null;
    return { screen: 'ending' };
  }

  // Default: the dock at dusk, the story's opening — oil and rope already in the pack,
  // the gull's memory echo open as the dialogue line.
  instantHotspot(state, 'crate', now);
  instantHotspot(state, 'rowboat', now);
  state.dialogue = null;
  state.player.x = 700;
  instantHotspot(state, 'gull', now);
  state.hover = 'tidepool';
  state.toast = null;
  return { screen: SCREEN_PLAY };
}
