// The game's content: its seven inventory items, its three scenes and their hotspots,
// the keeper's memory-driven dialogue, the three memory echoes, the journal clues and
// the hint ladder. No rules live here — world.js decides what happens when the player
// clicks; this file only says what there is to click and what is said about it.
//
// STORY: Wren, granddaughter of lighthouse keeper Maro, rows in at dusk. The great lamp
// has gone dark and the supply ship Meridian is due before the tide turns. Relight the
// lamp — oil, wick, flint — and the lighthouse remembers what you did along the way.

export const ITEMS = {
  rope: {
    name: 'Coiled Rope',
    desc: 'Stout hemp rope, salt-stiff but sound.',
    verb: 'Tie it, throw it, fish with it.',
  },
  oil: {
    name: 'Lamp Oil',
    desc: 'A tin of clear lamp oil, sloshing half full.',
    verb: 'The lamp drinks this.',
  },
  key: {
    name: 'Rusty Key',
    desc: 'A small iron key, green with tide-pool rust.',
    verb: 'It fits something in the cottage.',
  },
  spectacles: {
    name: "Maro's Spectacles",
    desc: 'Round brass spectacles, one lens cracked.',
    verb: 'Maro cannot read without these.',
  },
  wick: {
    name: 'Brass Wick',
    desc: 'A fresh brass wick, still smelling of the chandler.',
    verb: 'The lamp wears this.',
  },
  flint: {
    name: 'Flint Striker',
    desc: 'Flint and steel, struck a thousand times.',
    verb: 'One good spark wakes a lamp.',
  },
  locket: {
    name: "Ana's Locket",
    desc: 'A silver locket. Inside, a painted face: Ana, young, laughing.',
    verb: 'Maro should have this back.',
  },
};

export const SCENES = {
  dock: {
    name: 'The Dock',
    sub: 'Dusk — the Meridian is due before the tide turns',
    exits: [{ id: 'to-cottage', label: 'Path to the cottage', x: 1170, y: 300, w: 90, h: 200, to: 'cottage' }],
  },
  cottage: {
    name: "The Keeper's Cottage",
    sub: 'Warm lamplight, cold hearth, one old keeper',
    exits: [
      { id: 'to-dock', label: 'Door to the dock', x: 12, y: 300, w: 84, h: 210, to: 'dock' },
      { id: 'to-lamp', label: 'Stairs to the lamp room', x: 1180, y: 300, w: 88, h: 210, to: 'lamp' },
    ],
  },
  lamp: {
    name: 'The Lamp Room',
    sub: 'Ninety steps up — the great lens, dark',
    exits: [{ id: 'to-cottage', label: 'Stairs down', x: 12, y: 300, w: 84, h: 210, to: 'cottage' }],
  },
};

// Hotspots: x/y/w/h in logical field coordinates, stand is where Wren walks to.
// kind: 'take' (goes into the inventory), 'talk', 'look', 'use' (puzzle), 'exit', 'echo'.
export const HOTSPOTS = [
  // ---- The Dock ----
  { id: 'rowboat', scene: 'dock', x: 120, y: 380, w: 260, h: 130, label: 'Rowboat', stand: { x: 250, y: 512 }, kind: 'take', item: 'rope',
    look: 'Your rowboat, still dripping. The rope is coiled neat in the bow.' },
  { id: 'crate', scene: 'dock', x: 420, y: 400, w: 150, h: 110, label: 'Supply crate', stand: { x: 495, y: 512 }, kind: 'take', item: 'oil',
    look: 'A supply crate, stencilled MERIDIAN. Something inside sloshes.' },
  { id: 'tidepool', scene: 'dock', x: 620, y: 440, w: 190, h: 72, label: 'Tide pool', stand: { x: 715, y: 512 }, kind: 'use',
    look: 'A tide pool, clear as glass. Something iron glints at the bottom — too deep to reach by hand.' },
  { id: 'gull', scene: 'dock', x: 830, y: 250, w: 110, h: 120, label: 'Grey gull', stand: { x: 885, y: 512 }, kind: 'echo', memory: 0,
    look: 'A grey gull on the mooring post, screaming at the sea like it owns it.' },
  { id: 'signpost', scene: 'dock', x: 1050, y: 330, w: 90, h: 180, label: 'Signpost', stand: { x: 1095, y: 512 }, kind: 'look',
    look: 'EMBERLIGHT — KEEPER MARO. Under it, scratched small: “oil, wick, flint — in that order.”' },
  // ---- The Cottage ----
  { id: 'maro', scene: 'cottage', x: 560, y: 300, w: 130, h: 212, label: 'Keeper Maro', stand: { x: 555, y: 512 }, kind: 'talk',
    look: 'Maro, eighty winters old, squinting at a logbook he cannot read.' },
  { id: 'bookshelf', scene: 'cottage', x: 180, y: 220, w: 170, h: 240, label: 'Bookshelf', stand: { x: 265, y: 512 }, kind: 'take', item: 'spectacles',
    look: 'Logbooks, tide tables, a novel with a broken spine. And spectacles, folded on top.' },
  { id: 'chest', scene: 'cottage', x: 900, y: 400, w: 170, h: 112, label: 'Sea chest', stand: { x: 985, y: 512 }, kind: 'use',
    look: 'Maro’s sea chest, banded in iron. The lock is rusted but honest.' },
  { id: 'portrait', scene: 'cottage', x: 760, y: 170, w: 110, h: 130, label: 'Portrait of Ana', stand: { x: 815, y: 512 }, kind: 'echo', memory: 1,
    look: 'Ana, painted young and laughing, in a silver frame gone dark at the edges.' },
  { id: 'fireplace', scene: 'cottage', x: 380, y: 330, w: 150, h: 180, label: 'Fireplace', stand: { x: 455, y: 512 }, kind: 'use',
    look: 'A cold hearth. Peat is stacked beside it, waiting for a spark.' },
  { id: 'logbook', scene: 'cottage', x: 1060, y: 380, w: 120, h: 60, label: 'Lamp logbook', stand: { x: 1120, y: 512 }, kind: 'look',
    look: 'The logbook, in Maro’s hand: “The lamp drinks oil, wears a wick, and wakes to flint.”' },
  // ---- The Lamp Room ----
  { id: 'lamp', scene: 'lamp', x: 520, y: 180, w: 240, h: 332, label: 'The Great Lamp', stand: { x: 470, y: 512 }, kind: 'use',
    look: 'The great lamp, cold and dark. It waits for oil, a wick, and a spark.' },
  { id: 'lens', scene: 'lamp', x: 800, y: 200, w: 150, h: 200, label: 'Fresnel lens', stand: { x: 875, y: 512 }, kind: 'look',
    look: 'The Fresnel lens, a hundred prisms of glass. When the lamp burns, this throws its light ten miles.' },
  { id: 'crank', scene: 'lamp', x: 340, y: 400, w: 120, h: 112, label: 'Beam crank', stand: { x: 400, y: 512 }, kind: 'use',
    look: 'The crank that turns the beam. Stiff as a rusted hinge while the lamp is dark.' },
  { id: 'window', scene: 'lamp', x: 1000, y: 150, w: 180, h: 190, label: 'Sea window', stand: { x: 1090, y: 512 }, kind: 'look',
    look: 'Through the glass: the black sea, and the Meridian’s lights, drawing closer.' },
];

// What Maro says. He REMEMBERS: his lines change with what the player has done —
// spectacles returned, locket returned, lamp lit. That memory is the game's heart.
export function maroDialogue(flags) {
  if (flags.lampLit) {
    return [
      { speaker: 'Maro', text: 'There she burns, Wren. Ten miles of light, and the Meridian turning safe.' },
      { speaker: 'Maro', text: 'Your grandmother used to say: a lighthouse is just a house that refuses to go dark.' },
      { speaker: 'Wren', text: 'Then it stays lit, Grandfather. I promise.' },
    ];
  }
  if (flags.locketGiven) {
    return [
      { speaker: 'Maro', text: 'Ana’s locket… I thought the sea had it. She laughed the day I gave her this.' },
      { speaker: 'Maro', text: 'Thank you, Wren. Now — the lamp. Oil, wick, flint. The chest held the wick and flint, did it not?' },
      { speaker: 'Wren', text: 'It did. I’ll light her, Grandfather. Watch from the window.' },
    ];
  }
  if (flags.specsGiven) {
    return [
      { speaker: 'Maro', text: 'Ah — my spectacles! The world comes back into focus. You are a good granddaughter, Wren.' },
      { speaker: 'Maro', text: 'Listen: the lamp needs three things, in order. Oil first, then a fresh wick, then a spark of flint.' },
      { speaker: 'Maro', text: 'The wick and flint are in my sea chest. The key is lost to the tide pool, I fear — unless you are cleverer than I was.' },
    ];
  }
  return [
    { speaker: 'Maro', text: 'Wren? Is that you, girl? These old eyes… I can’t read my own logbook anymore.' },
    { speaker: 'Maro', text: 'My spectacles are somewhere in this cottage. Find them, and I’ll tell you how to wake the lamp.' },
    { speaker: 'Wren', text: 'The Meridian is due before the tide turns. I’ll find them, Grandfather.' },
  ];
}

// The three memory echoes: moments the lighthouse itself remembers. Collect all three.
export const MEMORIES = [
  {
    title: 'Memory I — The Gull’s Cry',
    lines: [
      { speaker: 'Memory', text: 'The gull screams — and for a moment Wren is seven again, watching Ana feed the gulls from this very post, laughing as they stole the bread from her hand.' },
      { speaker: 'Wren', text: 'Grandmother loved this dock. She said the gulls were the lighthouse’s other keepers.' },
    ],
  },
  {
    title: 'Memory II — Ana’s Portrait',
    lines: [
      { speaker: 'Memory', text: 'Ana, young and laughing, on the day Maro hung the portrait. “So the house never forgets my face,” she said. The frame is dark at the edges now — but the laugh is untouched.' },
      { speaker: 'Wren', text: 'I’ll bring her locket back to him. The house should remember all of her.' },
    ],
  },
  {
    title: 'Memory III — The Locket',
    lines: [
      { speaker: 'Memory', text: 'Maro turns the locket over in his hands, and sixty years fold away. Ana on the dock, Ana at the lamp, Ana laughing at the gulls. His eyes shine like the lens above.' },
      { speaker: 'Maro', text: 'She always said this light was ours — not the sea’s, not the ships’. Ours.' },
    ],
  },
];

export const CLUES = {
  signpost: '“Oil, wick, flint — in that order.” — scratched under the dock signpost',
  logbook: '“The lamp drinks oil, wears a wick, and wakes to flint.” — Maro’s logbook',
  fire: 'The hearth is lit. The cottage feels like home again.',
};

// The hint ladder: one Wren thought per unsolved step, in puzzle order.
export function nextHint(flags) {
  if (!flags.oil) return 'The lamp needs oil. Something on the dock smells of it — check the supply crates.';
  if (!flags.rope) return 'A coil of rope hangs in the rowboat. Rope is always useful.';
  if (!flags.key) return 'Something iron glints in the tide pool — too deep to reach by hand. What could fish it out?';
  if (!flags.specs) return 'Maro can’t read without his spectacles. He left them somewhere in the cottage…';
  if (!flags.specsGiven) return 'Give Maro his spectacles — he knows this lamp better than anyone alive.';
  if (!flags.chestOpen) return 'The sea chest is locked. The tide pool gave up a rusty key…';
  if (!flags.lampOil) return 'The lamp is thirsty. Oil first — then the wick, then the spark.';
  if (!flags.lampWick) return 'The lamp needs a wick. The chest held a fresh brass one.';
  if (!flags.lampLit) return 'Oil, wick… now a spark. Strike the flint on the lamp.';
  return 'Light it!';
}

export function currentObjective(flags) {
  if (flags.lampLit) return 'The lamp burns — the Meridian is safe.';
  if (!flags.oil) return 'Find lamp oil on the dock.';
  if (!flags.rope) return 'Take the rope from the rowboat.';
  if (!flags.key) return 'Fish the glinting thing out of the tide pool.';
  if (!flags.specs) return 'Find Maro’s spectacles in the cottage.';
  if (!flags.specsGiven) return 'Give Maro his spectacles.';
  if (!flags.chestOpen) return 'Open Maro’s sea chest.';
  if (!flags.lampOil) return 'Oil the great lamp.';
  if (!flags.lampWick) return 'Fit the brass wick.';
  return 'Strike the flint — light the lamp!';
}

export const INTRO = [
  { speaker: 'Wren', text: 'Dusk at Emberlight. The lamp is dark, Grandfather is waiting, and the Meridian is due before the tide turns.' },
  { speaker: 'Wren', text: 'Oil, wick, flint — in that order. I can do this.' },
];

export const ENDING_LINES = [
  { speaker: 'Wren', text: 'The beam sweeps out across the black water — and the Meridian answers with three long blasts of her horn.' },
  { speaker: 'Maro', text: 'Safe. All safe. Emberlight remembers, Wren — and so do I.' },
];
