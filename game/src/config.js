// Every tuning number, colour and layout constant in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Layout bands (top to bottom): HUD bar, painted scene, dialogue box,
// inventory strip.

export const FIELD = { width: 1280, height: 720 };

export const HUD = { height: 44 };
export const SCENE = { top: 44, bottom: 556, groundY: 512 };
export const DIALOGUE = { top: 562, bottom: 648 };
export const INVENTORY = { top: 654, bottom: 714, slot: 56, gap: 8, slots: 9 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** Wren, the player character: how fast she walks and how tall she stands. */
export const WREN = { height: 78, speed: 250 };

/** The supply ship Meridian: how long until she reaches the rocks, in seconds. */
export const SHIP = { timeLimit: 600, startDistance: 2.4 };

/** How many memory echoes the lighthouse keeps (gull, portrait, locket). */
export const MEMORIES_TOTAL = 3;

/** Where the best (fastest) relighting is kept between visits (this browser only). */
export const BEST_KEY = 'emberlight.best-seconds';

export const PALETTE = {
  backdrop: '#0d0f1a',
  hud: '#171a26',
  hudLine: '#2c3145',
  gold: '#f2c94c',
  goldDim: '#a8892f',
  text: '#f4efe4',
  muted: '#9aa3b5',
  panel: '#1d2130',
  panelEdge: '#3a415c',
  dialogue: '#221d16',
  dialogueEdge: '#6b5636',
  inventory: '#241a12',
  inventoryEdge: '#4a3a28',
  hotspot: '#ffd75e',
  sea: '#16324a',
  seaDeep: '#0e2233',
  skyDusk: '#2b2350',
  skyDuskLow: '#c96f3f',
  wood: '#6b4a2f',
  woodDark: '#4a3220',
  woodLight: '#8a6a45',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
