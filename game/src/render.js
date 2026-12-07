// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. Every scene is painted from code — gradient skies, plank walls, a Fresnel
// lens, two characters with readable silhouettes — no image files at all.

import { DIALOGUE, FIELD, FONT, FONT_UI, HUD, INVENTORY, MEMORIES_TOTAL, PALETTE, SCENE } from './config.js';
import { ITEMS, MEMORIES, SCENES } from './data.js';
import { createRandom } from './random.js';
import { currentObjectiveLine } from './world.js';
import { hotspotActive, hotspotsInScene } from './world.js';
import { exitsInScene } from './world.js';
import { memoriesFound } from './state.js';
import { hudButtons, inventorySlotRect } from './input.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

const STAR_SEED = 20261206;

function cachedFont(font, size) {
  return `${size}px ${font}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const rng = createRandom(STAR_SEED);
  const stars = [];
  for (let i = 0; i < 70; i += 1) stars.push({ x: rng() * FIELD.width, y: 50 + rng() * 300, r: 0.6 + rng() * 1.6, p: rng() * 6.28 });

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align = 'left', font = FONT_UI, baseline = 'alphabetic') {
    context.font = cachedFont(font, size);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = baseline;
    context.fillText(value, x, y);
  }

  function wrap(value, maxWidth, size, font = FONT) {
    context.font = cachedFont(font, size);
    const words = String(value).split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (context.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawStars(time) {
    for (const s of stars) {
      const a = 0.35 + 0.3 * Math.sin(time * 0.7 + s.p);
      context.globalAlpha = a;
      context.fillStyle = '#e8ecff';
      context.beginPath();
      context.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawDuskSky(time) {
    const g = context.createLinearGradient(0, SCENE.top, 0, 400);
    g.addColorStop(0, PALETTE.skyDusk);
    g.addColorStop(0.55, '#7a4a6b');
    g.addColorStop(1, PALETTE.skyDuskLow);
    context.fillStyle = g;
    context.fillRect(0, SCENE.top, FIELD.width, 400 - SCENE.top);
    drawStars(time);
    // Low sun, half sunk.
    const sun = context.createRadialGradient(240, 372, 8, 240, 372, 90);
    sun.addColorStop(0, 'rgba(255,214,130,0.95)');
    sun.addColorStop(0.5, 'rgba(255,150,80,0.55)');
    sun.addColorStop(1, 'rgba(255,150,80,0)');
    context.fillStyle = sun;
    context.fillRect(120, 260, 240, 180);
    context.fillStyle = '#ffd682';
    context.beginPath();
    context.arc(240, 378, 34, 0, Math.PI * 2);
    context.fill();
  }

  function drawSea(time, shipDistance) {
    const g = context.createLinearGradient(0, 392, 0, SCENE.bottom);
    g.addColorStop(0, PALETTE.sea);
    g.addColorStop(1, PALETTE.seaDeep);
    context.fillStyle = g;
    context.fillRect(0, 392, FIELD.width, SCENE.bottom - 392);
    // Sun glitter on the water.
    context.strokeStyle = 'rgba(255,190,110,0.35)';
    context.lineWidth = 2;
    for (let i = 0; i < 6; i += 1) {
      const y = 404 + i * 18;
      const wob = Math.sin(time * 1.3 + i * 1.7) * 14;
      context.beginPath();
      context.moveTo(190 + wob, y);
      context.lineTo(300 - wob, y);
      context.stroke();
    }
    // The Meridian, out on the water: nearer as the distance shrinks.
    const near = 1 - shipDistance / 2.4;
    const sx = 700 + near * 260;
    const sy = 398 - near * 4;
    const s = 0.5 + near * 0.9;
    context.save();
    context.translate(sx, sy);
    context.scale(s, s);
    context.fillStyle = '#0a1420';
    context.beginPath();
    context.moveTo(-34, 0); context.lineTo(34, 0); context.lineTo(26, 10); context.lineTo(-26, 10);
    context.closePath(); context.fill();
    context.fillRect(-4, -26, 3, 26);
    context.fillRect(8, -20, 3, 20);
    context.fillStyle = '#ffd682';
    context.fillRect(-24, -6, 5, 4);
    context.fillRect(-10, -6, 5, 4);
    context.fillRect(4, -6, 5, 4);
    context.fillRect(18, -6, 5, 4);
    context.restore();
    // Gentle wave lines.
    context.strokeStyle = 'rgba(140,190,230,0.18)';
    context.lineWidth = 2;
    for (let i = 0; i < 5; i += 1) {
      const y = 420 + i * 26;
      context.beginPath();
      for (let x = 0; x <= FIELD.width; x += 40) {
        const yy = y + Math.sin(x * 0.02 + time * 1.1 + i * 2) * 4;
        if (x === 0) context.moveTo(x, yy); else context.lineTo(x, yy);
      }
      context.stroke();
    }
  }

  function drawPier() {
    // Wooden pier planks along the bottom of the scene.
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(0, 470, FIELD.width, SCENE.bottom - 470);
    for (let x = 0; x < FIELD.width; x += 86) {
      context.fillStyle = x % 172 === 0 ? PALETTE.wood : PALETTE.woodLight;
      context.fillRect(x + 2, 470, 82, SCENE.bottom - 470);
      context.fillStyle = 'rgba(0,0,0,0.25)';
      context.fillRect(x + 2, 470, 82, 4);
    }
    context.fillStyle = '#2c1e12';
    for (let x = 40; x < FIELD.width; x += 172) {
      context.beginPath(); context.arc(x, 486, 3, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.arc(x, 536, 3, 0, Math.PI * 2); context.fill();
    }
  }

  function drawRowboat(state) {
    context.save();
    context.translate(250, 452);
    context.fillStyle = '#5a3a22';
    context.beginPath();
    context.moveTo(-120, 0);
    context.quadraticCurveTo(-110, 46, -70, 52);
    context.lineTo(70, 52);
    context.quadraticCurveTo(110, 46, 120, 0);
    context.lineTo(96, 6);
    context.lineTo(-96, 6);
    context.closePath();
    context.fill();
    context.fillStyle = '#7a5230';
    context.fillRect(-96, 6, 192, 8);
    context.strokeStyle = '#3a2412';
    context.lineWidth = 3;
    context.beginPath(); context.moveTo(-60, 10); context.lineTo(-58, 48); context.stroke();
    context.beginPath(); context.moveTo(20, 10); context.lineTo(22, 48); context.stroke();
    // Oars crossed over the hull.
    context.strokeStyle = '#8a6a45';
    context.lineWidth = 6;
    context.beginPath(); context.moveTo(-100, -14); context.lineTo(60, -44); context.stroke();
    context.beginPath(); context.moveTo(100, -14); context.lineTo(-60, -44); context.stroke();
    if (!state.flags.rope) {
      // The rope coil, waiting in the bow.
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 5;
      for (let r = 16; r > 4; r -= 4) {
        context.beginPath(); context.arc(-78, -6, r, 0, Math.PI * 2); context.stroke();
      }
    }
    context.restore();
  }

  function drawCrates(state) {
    context.save();
    context.translate(495, 462);
    context.fillStyle = PALETTE.wood;
    context.fillRect(-70, -52, 140, 52);
    context.fillStyle = PALETTE.woodDark;
    context.fillRect(-70, -52, 140, 8);
    context.fillRect(-70, 0, 140, 8);
    context.strokeStyle = '#3a2412';
    context.lineWidth = 3;
    context.strokeRect(-70, -52, 140, 52);
    context.beginPath(); context.moveTo(-70, -52); context.lineTo(70, 0); context.stroke();
    context.beginPath(); context.moveTo(70, -52); context.lineTo(-70, 0); context.stroke();
    context.fillStyle = '#d8c9a8';
    context.font = cachedFont(FONT_UI, 13);
    context.textAlign = 'center';
    context.fillText('MERIDIAN', 0, -28);
    if (!state.flags.oil) {
      // The oil tin, peeking from the open crate.
      context.fillStyle = '#b8bcc4';
      context.fillRect(18, -78, 30, 26);
      context.fillStyle = '#8a8f98';
      context.fillRect(24, -84, 18, 8);
      context.fillStyle = '#f2c94c';
      context.fillRect(18, -66, 30, 6);
    }
    context.restore();
  }

  function drawTidePool(state, time) {
    context.save();
    context.translate(715, 476);
    context.fillStyle = '#1d4a63';
    context.beginPath(); context.ellipse(0, 0, 92, 30, 0, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#2a6a8a';
    context.beginPath(); context.ellipse(0, -3, 78, 24, 0, 0, Math.PI * 2); context.fill();
    context.strokeStyle = 'rgba(180,220,255,0.5)';
    context.lineWidth = 2;
    context.beginPath(); context.ellipse(0, -3, 60, 17, 0, 0.4, 2.2); context.stroke();
    if (!state.flags.key) {
      // The iron glint, sparkling.
      const tw = 0.5 + 0.5 * Math.sin(time * 3);
      context.globalAlpha = 0.5 + tw * 0.5;
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.moveTo(18, -16); context.lineTo(22, -8); context.lineTo(30, -8); context.lineTo(24, -2);
      context.lineTo(26, 6); context.lineTo(18, 0); context.lineTo(10, 6); context.lineTo(12, -2);
      context.lineTo(4, -8); context.lineTo(12, -8); context.closePath(); context.fill();
      context.globalAlpha = 1;
    }
    context.restore();
  }

  function drawGull(state, time) {
    context.save();
    context.translate(885, 330);
    // Mooring post.
    context.fillStyle = '#4a3220';
    context.fillRect(-8, 0, 16, 120);
    context.fillStyle = '#6b4a2f';
    context.fillRect(-14, -6, 28, 10);
    // The gull, bobbing its head.
    const bob = Math.sin(time * 2.2) * 3;
    context.translate(0, bob);
    context.fillStyle = '#eef1f5';
    context.beginPath(); context.ellipse(0, -34, 26, 16, -0.2, 0, Math.PI * 2); context.fill();
    context.beginPath(); context.arc(20, -46, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#f2a541';
    context.beginPath(); context.moveTo(30, -48); context.lineTo(42, -44); context.lineTo(30, -42); context.closePath(); context.fill();
    context.fillStyle = '#1b1f2a';
    context.beginPath(); context.arc(23, -49, 2, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#c9ced8';
    context.beginPath(); context.ellipse(-6, -40, 20, 8, 0.5, 0, Math.PI * 2); context.fill();
    context.restore();
  }

  function drawSignpost() {
    context.save();
    context.translate(1095, 420);
    context.fillStyle = '#4a3220';
    context.fillRect(-6, -90, 12, 90);
    context.fillStyle = PALETTE.wood;
    context.fillRect(-44, -92, 88, 34);
    context.strokeStyle = '#3a2412';
    context.lineWidth = 2;
    context.strokeRect(-44, -92, 88, 34);
    context.fillStyle = '#f4efe4';
    context.font = cachedFont(FONT_UI, 12);
    context.textAlign = 'center';
    context.fillText('EMBERLIGHT', 0, -78);
    context.fillText('KEEPER MARO', 0, -64);
    context.restore();
  }

  function drawLighthouseSilhouette() {
    // The lighthouse itself, dark against the dusk, on the headland at right.
    context.save();
    context.translate(1170, 392);
    context.fillStyle = '#14101f';
    context.beginPath();
    context.moveTo(-26, 0); context.lineTo(-18, -150); context.lineTo(18, -150); context.lineTo(26, 0);
    context.closePath(); context.fill();
    context.fillRect(-24, -168, 48, 20);
    context.fillRect(-14, -186, 28, 18);
    context.fillStyle = '#1d1830';
    context.beginPath(); context.moveTo(-16, -186); context.lineTo(0, -202); context.lineTo(16, -186); context.closePath(); context.fill();
    context.restore();
  }

  function drawDockScene(state, time) {
    drawDuskSky(time);
    drawSea(time, state.shipDistance);
    drawLighthouseSilhouette();
    drawPier();
    drawRowboat(state);
    drawCrates(state);
    drawTidePool(state, time);
    drawGull(state, time);
    drawSignpost();
  }

  function drawCottageScene(state, time) {
    // Warm plank walls and floor.
    context.fillStyle = '#3d2c1c';
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    context.fillStyle = '#4a3624';
    for (let y = SCENE.top + 26; y < 470; y += 52) context.fillRect(0, y, FIELD.width, 3);
    context.fillStyle = '#5a422c';
    context.fillRect(0, 470, FIELD.width, SCENE.bottom - 470);
    for (let x = 0; x < FIELD.width; x += 96) context.fillRect(x, 470, 3, SCENE.bottom - 470);
    // Window with night sky.
    context.save();
    context.translate(640, 240);
    context.fillStyle = '#141a2e';
    context.fillRect(-70, -90, 140, 180);
    context.fillStyle = '#0d1220';
    context.fillRect(-62, -82, 124, 164);
    // Stars inside the window only (fixed dots, not the field's star field).
    context.fillStyle = '#e8ecff';
    for (const [sx, sy, sr] of [[-40, -60, 1.5], [-10, -70, 1], [20, -30, 1.5], [45, -65, 1], [-50, -10, 1], [10, -50, 1], [40, 10, 1.5], [-25, 30, 1], [50, 45, 1], [-45, 55, 1.5]]) {
      context.beginPath(); context.arc(sx, sy, sr, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#e8e4d0';
    context.beginPath(); context.arc(30, -50, 16, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#0d1220';
    context.beginPath(); context.arc(36, -54, 14, 0, Math.PI * 2); context.fill();
    context.strokeStyle = '#6b4a2f';
    context.lineWidth = 6;
    context.strokeRect(-70, -90, 140, 180);
    context.beginPath(); context.moveTo(0, -90); context.lineTo(0, 90); context.stroke();
    context.beginPath(); context.moveTo(-70, 0); context.lineTo(70, 0); context.stroke();
    context.restore();
    // Rug.
    context.fillStyle = '#7a3b2e';
    context.beginPath(); context.ellipse(640, 520, 190, 26, 0, 0, Math.PI * 2); context.fill();
    context.strokeStyle = '#c9a86a';
    context.lineWidth = 3;
    context.beginPath(); context.ellipse(640, 520, 170, 20, 0, 0, Math.PI * 2); context.stroke();
    drawFireplace(state, time);
    drawBookshelf(state);
    drawPortrait(state);
    drawChest(state);
    drawLogbookTable();
    drawMaro(state, time);
  }

  function drawFireplace(state, time) {
    context.save();
    context.translate(455, 470);
    context.fillStyle = '#5c5648';
    context.fillRect(-78, -140, 156, 140);
    context.fillStyle = '#2a2118';
    context.beginPath();
    context.moveTo(-52, 0); context.lineTo(-52, -70);
    context.quadraticCurveTo(0, -110, 52, -70);
    context.lineTo(52, 0); context.closePath(); context.fill();
    context.fillStyle = '#6b6252';
    context.fillRect(-86, -150, 172, 14);
    if (state.flags.fireLit) {
      const flick = Math.sin(time * 9) * 4 + Math.sin(time * 13.7) * 3;
      const glow = context.createRadialGradient(0, -40, 4, 0, -40, 90);
      glow.addColorStop(0, 'rgba(255,170,60,0.5)');
      glow.addColorStop(1, 'rgba(255,170,60,0)');
      context.fillStyle = glow;
      context.fillRect(-90, -130, 180, 140);
      context.fillStyle = '#e8641f';
      context.beginPath();
      context.moveTo(-34, 0);
      context.quadraticCurveTo(-26, -46 + flick, 0, -66 + flick);
      context.quadraticCurveTo(26, -46 - flick, 34, 0);
      context.closePath(); context.fill();
      context.fillStyle = '#f2c94c';
      context.beginPath();
      context.moveTo(-18, 0);
      context.quadraticCurveTo(-12, -30 + flick, 0, -42 + flick);
      context.quadraticCurveTo(12, -30 - flick, 18, 0);
      context.closePath(); context.fill();
    } else {
      context.fillStyle = '#4a3220';
      context.fillRect(-40, -12, 80, 12);
      context.fillStyle = '#5a422c';
      context.fillRect(-34, -24, 68, 12);
    }
    context.restore();
  }

  function drawBookshelf(state) {
    context.save();
    context.translate(265, 380);
    context.fillStyle = '#4a3220';
    context.fillRect(-85, -160, 170, 220);
    const spineColors = ['#7a3b2e', '#2e5a7a', '#5a7a2e', '#8a6a2a', '#6b3a6b', '#2e6b5a'];
    for (let shelf = 0; shelf < 3; shelf += 1) {
      const y = -150 + shelf * 62;
      context.fillStyle = '#2a1c10';
      context.fillRect(-78, y, 156, 52);
      for (let b = 0; b < 7; b += 1) {
        context.fillStyle = spineColors[(shelf * 7 + b) % spineColors.length];
        const bh = 40 + ((shelf * 3 + b * 5) % 10);
        context.fillRect(-74 + b * 22, y + 50 - bh, 16, bh);
      }
      context.fillStyle = '#6b4a2f';
      context.fillRect(-78, y + 50, 156, 6);
    }
    if (!state.flags.specs) {
      // The spectacles, folded on top of the shelf.
      context.strokeStyle = '#f2c94c';
      context.lineWidth = 2.5;
      context.beginPath(); context.arc(-30, -166, 9, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.arc(-8, -166, 9, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(-21, -166); context.lineTo(-17, -166); context.stroke();
    }
    context.restore();
  }

  function drawPortrait(state) {
    context.save();
    context.translate(815, 235);
    context.fillStyle = '#c9a86a';
    context.fillRect(-55, -65, 110, 130);
    context.fillStyle = '#2b2350';
    context.beginPath(); context.ellipse(0, 0, 42, 52, 0, 0, Math.PI * 2); context.fill();
    // Ana: dark hair, laughing face, shawl.
    context.fillStyle = '#3a2412';
    context.beginPath(); context.arc(0, -18, 20, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#e8b98a';
    context.beginPath(); context.arc(0, -12, 14, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#3a2412';
    context.beginPath(); context.arc(0, -22, 15, Math.PI, 0); context.fill();
    context.fillStyle = '#7a3b5e';
    context.beginPath(); context.moveTo(-26, 52); context.quadraticCurveTo(0, 8, 26, 52); context.closePath(); context.fill();
    context.restore();
  }

  function drawChest(state) {
    context.save();
    context.translate(985, 470);
    const open = state.flags.chestOpen;
    context.fillStyle = '#5a3a22';
    context.fillRect(-85, -42, 170, 42);
    context.fillStyle = '#6b4a2f';
    if (open) {
      context.save();
      context.translate(0, -42);
      context.rotate(-0.7);
      context.fillRect(-85, -34, 170, 34);
      context.restore();
      const glow = context.createRadialGradient(0, -30, 4, 0, -30, 70);
      glow.addColorStop(0, 'rgba(242,201,76,0.45)');
      glow.addColorStop(1, 'rgba(242,201,76,0)');
      context.fillStyle = glow;
      context.fillRect(-85, -90, 170, 90);
    } else {
      context.fillRect(-85, -76, 170, 34);
      context.fillStyle = '#8a8f98';
      context.fillRect(-12, -58, 24, 20);
      context.beginPath(); context.arc(0, -48, 5, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#2a1c10';
      context.beginPath(); context.arc(0, -48, 2.5, 0, Math.PI * 2); context.fill();
    }
    context.fillStyle = '#3a2412';
    context.fillRect(-85, -44, 170, 5);
    context.fillStyle = '#8a8f98';
    context.fillRect(-85, -42, 10, 42);
    context.fillRect(75, -42, 10, 42);
    context.restore();
  }

  function drawLogbookTable() {
    context.save();
    context.translate(1120, 460);
    context.fillStyle = '#4a3220';
    context.fillRect(-60, -20, 120, 12);
    context.fillRect(-50, -8, 10, 52);
    context.fillRect(40, -8, 10, 52);
    context.fillStyle = '#e8e0c8';
    context.beginPath();
    context.moveTo(-34, -20); context.lineTo(-30, -44); context.lineTo(0, -38); context.lineTo(30, -44); context.lineTo(34, -20);
    context.closePath(); context.fill();
    context.strokeStyle = '#8a8272';
    context.lineWidth = 1.5;
    context.beginPath(); context.moveTo(-24, -30); context.lineTo(-4, -28); context.stroke();
    context.beginPath(); context.moveTo(6, -30); context.lineTo(24, -32); context.stroke();
    context.restore();
  }

  function drawMaro(state, time) {
    // Keeper Maro: tall, grey-bearded, navy coat, cap, lantern in hand.
    const x = 625;
    const y = SCENE.groundY;
    const breathe = Math.sin(time * 1.4) * 1.5;
    context.save();
    context.translate(x, y);
    // Lantern glow.
    const glow = context.createRadialGradient(38, -70, 4, 38, -70, 70);
    glow.addColorStop(0, 'rgba(255,200,110,0.4)');
    glow.addColorStop(1, 'rgba(255,200,110,0)');
    context.fillStyle = glow;
    context.fillRect(-32, -140, 140, 140);
    // Coat.
    context.fillStyle = '#2e3a5a';
    context.beginPath();
    context.moveTo(-26, 0); context.lineTo(-20, -96); context.lineTo(20, -96); context.lineTo(26, 0);
    context.closePath(); context.fill();
    context.fillStyle = '#f2c94c';
    context.fillRect(-4, -96, 8, 8);
    // Head and beard.
    context.fillStyle = '#e8b98a';
    context.beginPath(); context.arc(0, -112, 17, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#d8d8d8';
    context.beginPath();
    context.moveTo(-15, -104);
    context.quadraticCurveTo(0, -78 + breathe, 15, -104);
    context.quadraticCurveTo(0, -94, -15, -104);
    context.closePath(); context.fill();
    context.fillStyle = '#2e3a5a';
    context.beginPath(); context.arc(0, -124, 18, Math.PI, 0); context.fill();
    context.fillRect(-18, -128, 36, 6);
    // Eyes (squinting without spectacles).
    context.fillStyle = '#1b1f2a';
    context.fillRect(-9, -114, 5, 2);
    context.fillRect(4, -114, 5, 2);
    // Arm holding the lantern.
    context.strokeStyle = '#2e3a5a';
    context.lineWidth = 9;
    context.beginPath(); context.moveTo(14, -84); context.lineTo(34, -70); context.stroke();
    context.fillStyle = '#3a3f4a';
    context.fillRect(28, -92, 16, 26);
    context.fillStyle = '#ffd682';
    context.fillRect(31, -88, 10, 18);
    context.restore();
  }

  function drawLampRoomScene(state, time) {
    // Round stone room, cool blue-grey.
    const g = context.createLinearGradient(0, SCENE.top, 0, SCENE.bottom);
    g.addColorStop(0, '#232838');
    g.addColorStop(1, '#3a3f55');
    context.fillStyle = g;
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    context.strokeStyle = 'rgba(0,0,0,0.25)';
    context.lineWidth = 3;
    for (let x = 90; x < FIELD.width; x += 180) {
      context.beginPath(); context.moveTo(x, SCENE.top); context.lineTo(x - 30, SCENE.bottom); context.stroke();
    }
    context.fillStyle = '#2c3145';
    context.fillRect(0, 470, FIELD.width, SCENE.bottom - 470);
    // Sea window with the Meridian beyond.
    context.save();
    context.translate(1090, 245);
    context.fillStyle = '#0d1626';
    context.beginPath(); context.arc(0, 0, 92, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#16324a';
    context.beginPath(); context.arc(0, 0, 84, 0, Math.PI * 2); context.fill();
    // Stars inside the round window only (fixed dots, not the field's star field).
    context.fillStyle = '#e8ecff';
    for (const [sx, sy, sr] of [[-50, -50, 1.5], [-15, -65, 1], [25, -55, 1.5], [55, -30, 1], [-60, -10, 1], [15, -35, 1], [45, 5, 1.5], [-30, 20, 1], [60, 30, 1], [-55, 45, 1.5]]) {
      context.beginPath(); context.arc(sx, sy, sr, 0, Math.PI * 2); context.fill();
    }
    const near = 1 - state.shipDistance / 2.4;
    const sx = -40 + near * 70;
    context.fillStyle = '#0a1420';
    context.beginPath();
    context.moveTo(sx - 26, 34); context.lineTo(sx + 26, 34); context.lineTo(sx + 20, 42); context.lineTo(sx - 20, 42);
    context.closePath(); context.fill();
    context.fillStyle = '#ffd682';
    context.fillRect(sx - 16, 30, 4, 3);
    context.fillRect(sx - 4, 30, 4, 3);
    context.fillRect(sx + 8, 30, 4, 3);
    context.strokeStyle = '#6b4a2f';
    context.lineWidth = 7;
    context.beginPath(); context.arc(0, 0, 92, 0, Math.PI * 2); context.stroke();
    context.beginPath(); context.moveTo(0, -92); context.lineTo(0, 92); context.stroke();
    context.restore();
    drawFresnelLens();
    drawCrankWheel(state);
    drawGreatLamp(state, time);
  }

  function drawFresnelLens() {
    context.save();
    context.translate(875, 300);
    context.fillStyle = '#1d2130';
    context.fillRect(-75, -100, 150, 200);
    for (let r = 84; r > 8; r -= 14) {
      context.strokeStyle = r % 28 === 0 ? 'rgba(180,220,255,0.55)' : 'rgba(140,190,230,0.3)';
      context.lineWidth = 5;
      context.beginPath(); context.arc(0, 0, r, 0, Math.PI * 2); context.stroke();
    }
    context.fillStyle = 'rgba(220,240,255,0.25)';
    context.beginPath(); context.arc(-20, -24, 26, 0, Math.PI * 2); context.fill();
    context.restore();
  }

  function drawCrankWheel(state) {
    context.save();
    context.translate(400, 456);
    context.strokeStyle = '#8a8f98';
    context.lineWidth = 6;
    context.beginPath(); context.arc(0, 0, 40, 0, Math.PI * 2); context.stroke();
    context.save();
    context.rotate(state.beamAngle * 0.5);
    for (let i = 0; i < 4; i += 1) {
      context.rotate(Math.PI / 2);
      context.beginPath(); context.moveTo(0, 0); context.lineTo(0, -40); context.stroke();
    }
    context.restore();
    context.fillStyle = '#5a5f6a';
    context.beginPath(); context.arc(0, 0, 8, 0, Math.PI * 2); context.fill();
    context.restore();
  }

  function drawGreatLamp(state, time) {
    const lit = state.flags.lampLit;
    const oiled = state.flags.lampOil;
    const wicked = state.flags.lampWick;
    context.save();
    context.translate(640, SCENE.groundY);
    // Pedestal.
    context.fillStyle = '#3a3f4a';
    context.fillRect(-70, -40, 140, 40);
    context.fillStyle = '#5a5f6a';
    context.fillRect(-80, -48, 160, 10);
    // Brass body.
    context.fillStyle = '#8a6a2a';
    context.beginPath();
    context.moveTo(-46, -48); context.lineTo(-34, -150); context.lineTo(34, -150); context.lineTo(46, -48);
    context.closePath(); context.fill();
    context.fillStyle = '#a8892f';
    context.fillRect(-40, -120, 80, 8);
    // Glass chimney.
    context.fillStyle = lit ? 'rgba(255,220,140,0.9)' : 'rgba(200,220,240,0.25)';
    context.beginPath();
    context.moveTo(-24, -150); context.lineTo(-16, -230); context.lineTo(16, -230); context.lineTo(24, -150);
    context.closePath(); context.fill();
    context.strokeStyle = '#5a5f6a';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(-24, -150); context.lineTo(-16, -230); context.lineTo(16, -230); context.lineTo(24, -150);
    context.closePath(); context.stroke();
    if (oiled && !lit) {
      context.fillStyle = 'rgba(242,201,76,0.5)';
      context.beginPath(); context.ellipse(0, -70, 26, 12, 0, 0, Math.PI * 2); context.fill();
    }
    if (wicked && !lit) {
      context.fillStyle = '#3a2412';
      context.fillRect(-3, -158, 6, 14);
    }
    if (lit) {
      // Flame.
      const flick = Math.sin(time * 11) * 4;
      const glow = context.createRadialGradient(0, -190, 6, 0, -190, 190);
      glow.addColorStop(0, 'rgba(255,210,110,0.75)');
      glow.addColorStop(1, 'rgba(255,210,110,0)');
      context.fillStyle = glow;
      context.fillRect(-190, -380, 380, 380);
      context.fillStyle = '#ff8c1a';
      context.beginPath();
      context.moveTo(-16, -150);
      context.quadraticCurveTo(-12, -200 + flick, 0, -216 + flick);
      context.quadraticCurveTo(12, -200 - flick, 16, -150);
      context.closePath(); context.fill();
      context.fillStyle = '#ffe9a8';
      context.beginPath();
      context.moveTo(-8, -150);
      context.quadraticCurveTo(-6, -180 + flick, 0, -192 + flick);
      context.quadraticCurveTo(6, -180 - flick, 8, -150);
      context.closePath(); context.fill();
      // The beam, sweeping.
      const a = state.beamAngle;
      const bx = Math.cos(a) * 560;
      const by = Math.sin(a) * 90 - 190;
      const beam = context.createLinearGradient(0, -190, bx, by);
      beam.addColorStop(0, 'rgba(255,230,150,0.5)');
      beam.addColorStop(1, 'rgba(255,230,150,0)');
      context.fillStyle = beam;
      context.beginPath();
      context.moveTo(0, -210);
      context.lineTo(bx, by - 46);
      context.lineTo(bx, by + 46);
      context.closePath(); context.fill();
    }
    context.restore();
  }

  function drawWren(state, time) {
    // Wren: small, teal coat, red scarf — a readable silhouette against every scene.
    const p = state.player;
    const x = p.x;
    const y = SCENE.groundY;
    const bob = p.walking ? Math.abs(Math.sin(p.bob)) * 4 : Math.sin(time * 1.6) * 1;
    context.save();
    context.translate(x, y - bob);
    context.scale(p.facing, 1);
    // Legs.
    const legSwing = p.walking ? Math.sin(p.bob) * 8 : 0;
    context.fillStyle = '#3a2a1a';
    context.fillRect(-8 + legSwing, -22, 7, 22);
    context.fillRect(1 - legSwing, -22, 7, 22);
    // Teal coat.
    context.fillStyle = '#2e6b6b';
    context.beginPath();
    context.moveTo(-14, -20); context.lineTo(-10, -58); context.lineTo(10, -58); context.lineTo(14, -20);
    context.closePath(); context.fill();
    context.fillStyle = '#f2c94c';
    context.fillRect(-3, -58, 6, 6);
    // Arm.
    context.strokeStyle = '#2e6b6b';
    context.lineWidth = 6;
    context.beginPath(); context.moveTo(8, -52); context.lineTo(16, -36); context.stroke();
    // Red scarf, fluttering.
    context.fillStyle = '#c93b2e';
    context.fillRect(-8, -60, 16, 6);
    const flutter = Math.sin(time * 3 + p.x * 0.05) * 4;
    context.beginPath();
    context.moveTo(-8, -58); context.lineTo(-24, -50 + flutter); context.lineTo(-22, -44 + flutter); context.lineTo(-6, -54);
    context.closePath(); context.fill();
    // Head, hair bun.
    context.fillStyle = '#e8b98a';
    context.beginPath(); context.arc(2, -70, 11, 0, Math.PI * 2); context.fill();
    context.fillStyle = '#4a2c14';
    context.beginPath(); context.arc(0, -74, 11, Math.PI, 0); context.fill();
    context.beginPath(); context.arc(-8, -80, 5, 0, Math.PI * 2); context.fill();
    context.restore();
  }

  function drawHotspotMarkers(state, time) {
    const list = hotspotsInScene(state.scene);
    for (const hs of list) {
      if (!hotspotActive(state, hs)) continue;
      const cx = hs.x + hs.w / 2;
      const cy = hs.y - 14;
      const pulse = 1 + 0.18 * Math.sin(time * 2.4 + hs.x);
      context.save();
      context.globalAlpha = 0.9;
      context.strokeStyle = PALETTE.hotspot;
      context.lineWidth = 2;
      context.beginPath(); context.arc(cx, cy, 9 * pulse, 0, Math.PI * 2); context.stroke();
      context.fillStyle = PALETTE.hotspot;
      context.beginPath();
      context.moveTo(cx, cy - 5); context.lineTo(cx + 2, cy - 1); context.lineTo(cx + 5, cy);
      context.lineTo(cx + 2, cy + 1); context.lineTo(cx, cy + 5); context.lineTo(cx - 2, cy + 1);
      context.lineTo(cx - 5, cy); context.lineTo(cx - 2, cy - 1);
      context.closePath(); context.fill();
      context.restore();
      // Hovered hotspot: outline it and name it.
      if (state.hover === hs.id) {
        context.save();
        context.strokeStyle = PALETTE.hotspot;
        context.lineWidth = 2;
        context.setLineDash([6, 4]);
        roundRect(hs.x, hs.y, hs.w, hs.h, 10);
        context.stroke();
        context.setLineDash([]);
        context.font = cachedFont(FONT_UI, 15);
        const label = hs.label;
        const w = context.measureText(label).width + 18;
        context.fillStyle = 'rgba(13,15,26,0.9)';
        roundRect(cx - w / 2, cy - 34, w, 24, 6);
        context.fill();
        context.fillStyle = PALETTE.text;
        context.textAlign = 'center';
        context.fillText(label, cx, cy - 17);
        context.restore();
      }
    }
    // Exits: a glowing doorway arrow, always visible.
    for (const ex of exitsInScene(state.scene)) {
      const cx = ex.x + ex.w / 2;
      const cy = ex.y + ex.h / 2;
      const pulse = 0.6 + 0.25 * Math.sin(time * 2);
      context.save();
      context.globalAlpha = pulse;
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      roundRect(ex.x, ex.y, ex.w, ex.h, 12);
      context.stroke();
      context.fillStyle = PALETTE.gold;
      context.font = cachedFont(FONT_UI, 26);
      context.textAlign = 'center';
      const arrow = ex.to === 'dock' ? '◀' : ex.to === 'lamp' ? '▲' : '▶';
      context.fillText(arrow, cx, cy + 9);
      context.globalAlpha = 1;
      if (state.hover === `exit:${ex.label}`) {
        context.font = cachedFont(FONT_UI, 14);
        const w = context.measureText(ex.label).width + 16;
        context.fillStyle = 'rgba(13,15,26,0.9)';
        roundRect(cx - w / 2, ex.y - 30, w, 24, 6);
        context.fill();
        context.fillStyle = PALETTE.text;
        context.fillText(ex.label, cx, ex.y - 13);
      }
      context.restore();
    }
  }

  /** The vector icon for one inventory item, drawn into a 40x40 box at (x, y). */
  function drawItemIcon(id, x, y, size) {
    const s = size / 40;
    context.save();
    context.translate(x, y);
    context.scale(s, s);
    context.lineWidth = 2;
    if (id === 'rope') {
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 4;
      for (let r = 16; r > 4; r -= 4) { context.beginPath(); context.arc(20, 20, r, 0, Math.PI * 2); context.stroke(); }
    } else if (id === 'oil') {
      context.fillStyle = '#b8bcc4';
      context.fillRect(10, 12, 20, 22);
      context.fillStyle = '#8a8f98';
      context.fillRect(14, 6, 12, 8);
      context.fillStyle = '#f2c94c';
      context.fillRect(10, 24, 20, 5);
    } else if (id === 'key') {
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 4;
      context.beginPath(); context.arc(14, 14, 7, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(19, 19); context.lineTo(32, 32); context.stroke();
      context.beginPath(); context.moveTo(27, 27); context.lineTo(31, 23); context.stroke();
      context.beginPath(); context.moveTo(31, 31); context.lineTo(35, 27); context.stroke();
    } else if (id === 'spectacles') {
      context.strokeStyle = '#f2c94c';
      context.lineWidth = 2.5;
      context.beginPath(); context.arc(13, 20, 8, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.arc(27, 20, 8, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(21, 20); context.lineTo(19, 20); context.stroke();
      context.beginPath(); context.moveTo(5, 18); context.lineTo(1, 12); context.stroke();
      context.beginPath(); context.moveTo(35, 18); context.lineTo(39, 12); context.stroke();
    } else if (id === 'wick') {
      context.strokeStyle = '#c9a86a';
      context.lineWidth = 4;
      context.beginPath(); context.moveTo(12, 34); context.quadraticCurveTo(20, 8, 28, 34); context.stroke();
      context.fillStyle = '#f2c94c';
      context.beginPath(); context.arc(20, 8, 4, 0, Math.PI * 2); context.fill();
    } else if (id === 'flint') {
      context.fillStyle = '#6b6f78';
      context.beginPath(); context.moveTo(8, 28); context.lineTo(18, 8); context.lineTo(30, 16); context.lineTo(24, 32); context.closePath(); context.fill();
      context.strokeStyle = '#f2c94c';
      context.lineWidth = 2;
      context.beginPath(); context.moveTo(30, 12); context.lineTo(36, 6); context.stroke();
      context.beginPath(); context.moveTo(34, 16); context.lineTo(40, 14); context.stroke();
    } else if (id === 'locket') {
      context.strokeStyle = '#d8d8e0';
      context.lineWidth = 2.5;
      context.beginPath(); context.arc(20, 23, 11, 0, Math.PI * 2); context.stroke();
      context.fillStyle = '#e8b98a';
      context.beginPath(); context.arc(20, 23, 6, 0, Math.PI * 2); context.fill();
      context.beginPath(); context.moveTo(20, 12); context.lineTo(16, 4); context.lineTo(24, 4); context.closePath(); context.stroke();
    }
    context.restore();
  }

  function drawHud(state) {
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, HUD.height);
    context.fillStyle = PALETTE.hudLine;
    context.fillRect(0, HUD.height - 1, FIELD.width, 1);
    const scene = SCENES[state.scene];
    text(scene.name, 16, 18, 20, PALETTE.text, 'left', FONT, 'middle');
    text(scene.sub, 16, 36, 12, PALETTE.muted, 'left', FONT_UI, 'middle');
    // The Meridian gauge: ship icon on a line, distance and clock.
    const gx = 470;
    const gw = 300;
    text('MERIDIAN', gx, 12, 11, PALETTE.muted, 'left', FONT_UI, 'middle');
    context.fillStyle = '#2c3145';
    roundRect(gx, 20, gw, 8, 4); context.fill();
    const frac = state.shipTimeLeft / 600;
    context.fillStyle = frac > 0.4 ? '#4a7a9a' : '#c93b2e';
    roundRect(gx, 20, gw * frac, 8, 4); context.fill();
    const shipX = gx + gw * (1 - frac);
    context.fillStyle = PALETTE.text;
    context.beginPath();
    context.moveTo(shipX - 7, 34); context.lineTo(shipX + 7, 34); context.lineTo(shipX + 4, 39); context.lineTo(shipX - 4, 39);
    context.closePath(); context.fill();
    const mins = Math.floor(state.shipTimeLeft / 60);
    const secs = Math.floor(state.shipTimeLeft % 60);
    text(`${state.shipDistance.toFixed(1)} nmi · ${mins}:${String(secs).padStart(2, '0')}`, gx + gw + 12, 24, 14, PALETTE.text, 'left', FONT_UI, 'middle');
    // Memories.
    text(`◆ ${memoriesFound(state)}/${MEMORIES_TOTAL}`, 930, 24, 14, PALETTE.gold, 'left', FONT_UI, 'middle');
    for (const b of hudButtons(state)) {
      context.fillStyle = state.hover === `button:${b.id}` ? '#2c3145' : '#222637';
      roundRect(b.x, b.y, b.w, b.h, 6); context.fill();
      context.strokeStyle = PALETTE.panelEdge;
      context.lineWidth = 1;
      roundRect(b.x, b.y, b.w, b.h, 6); context.stroke();
      text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 13, PALETTE.text, 'center', FONT_UI, 'middle');
    }
  }

  function drawDialogue(state) {
    const box = DIALOGUE;
    context.fillStyle = PALETTE.dialogue;
    context.fillRect(0, box.top, FIELD.width, box.bottom - box.top);
    context.fillStyle = PALETTE.dialogueEdge;
    context.fillRect(0, box.top, FIELD.width, 2);
    if (state.dialogue) {
      const line = state.dialogue.lines[state.dialogue.index];
      text(line.speaker, 24, box.top + 26, 15, PALETTE.gold, 'left', FONT_UI);
      const lines = wrap(line.text, FIELD.width - 90, 21, FONT);
      for (let i = 0; i < lines.length; i += 1) text(lines[i], 24, box.top + 54 + i * 26, 21, PALETTE.text, 'left', FONT);
      text('▼ click to continue', FIELD.width - 24, box.bottom - 12, 12, PALETTE.muted, 'right', FONT_UI);
    } else {
      // No dialogue: the current objective, and the hovered thing's name.
      text('OBJECTIVE', 24, box.top + 26, 12, PALETTE.muted, 'left', FONT_UI);
      text(currentObjectiveLine(state), 24, box.top + 54, 20, PALETTE.text, 'left', FONT);
      if (state.hover && state.hover.startsWith('item:')) {
        const id = state.hover.slice(5);
        text(`${ITEMS[id].name} — ${ITEMS[id].desc}`, 24, box.bottom - 12, 13, PALETTE.muted, 'left', FONT_UI);
      } else if (state.selected) {
        text(`${ITEMS[state.selected].name} selected — click a hotspot to use it`, 24, box.bottom - 12, 13, PALETTE.gold, 'left', FONT_UI);
      } else {
        text('Click the world to walk. Click an item, then a hotspot, to use it. J journal · H hint · M mute', 24, box.bottom - 12, 13, PALETTE.muted, 'left', FONT_UI);
      }
    }
  }

  function drawInventory(state) {
    context.fillStyle = PALETTE.inventory;
    context.fillRect(0, INVENTORY.top, FIELD.width, INVENTORY.bottom - INVENTORY.top);
    context.fillStyle = PALETTE.inventoryEdge;
    context.fillRect(0, INVENTORY.top, FIELD.width, 2);
    text('PACK', 16, INVENTORY.top + 32, 13, PALETTE.muted, 'left', FONT_UI, 'middle');
    for (let i = 0; i < INVENTORY.slots; i += 1) {
      const r = inventorySlotRect(i);
      const id = state.inventory[i];
      context.fillStyle = '#171208';
      roundRect(r.x, r.y, r.w, r.h, 8); context.fill();
      context.strokeStyle = id === state.selected ? PALETTE.gold : '#4a3a28';
      context.lineWidth = id === state.selected ? 3 : 1.5;
      roundRect(r.x, r.y, r.w, r.h, 8); context.stroke();
      if (id) drawItemIcon(id, r.x + 8, r.y + 8, 40);
    }
    if (state.selected) {
      text(ITEMS[state.selected].verb, 1120, INVENTORY.top + 32, 13, PALETTE.gold, 'right', FONT_UI, 'middle');
    }
    // Toast: one-line transient message above the strip.
    if (state.toast) {
      context.font = cachedFont(FONT_UI, 14);
      const w = context.measureText(state.toast).width + 24;
      context.fillStyle = 'rgba(13,15,26,0.92)';
      roundRect((FIELD.width - w) / 2, DIALOGUE.top - 30, w, 24, 8); context.fill();
      text(state.toast, FIELD.width / 2, DIALOGUE.top - 13, 14, PALETTE.gold, 'center', FONT_UI, 'middle');
    }
  }

  function drawJournal(state) {
    context.fillStyle = 'rgba(10,12,20,0.72)';
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    const x = 300; const y = 76; const w = 680; const h = 448;
    context.fillStyle = '#221d16';
    roundRect(x, y, w, h, 12); context.fill();
    context.strokeStyle = PALETTE.dialogueEdge;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 12); context.stroke();
    text('Wren’s Journal', x + 28, y + 44, 26, PALETTE.gold, 'left', FONT);
    text('click anywhere to close', x + w - 28, y + 40, 12, PALETTE.muted, 'right', FONT_UI);
    let cy = y + 86;
    text('OBJECTIVE', x + 28, cy, 12, PALETTE.muted, 'left', FONT_UI);
    cy += 26;
    text(currentObjectiveLine(state), x + 28, cy, 18, PALETTE.text, 'left', FONT);
    cy += 44;
    text('CLUES', x + 28, cy, 12, PALETTE.muted, 'left', FONT_UI);
    cy += 24;
    if (state.clues.length === 0) { text('Nothing written yet — look at the signpost and the logbook.', x + 28, cy, 15, PALETTE.muted, 'left', FONT); cy += 26; }
    for (const c of state.clues) {
      const lines = wrap(`• ${c.text}`, w - 56, 15, FONT);
      for (const line of lines) { text(line, x + 28, cy, 15, PALETTE.text, 'left', FONT); cy += 22; }
    }
    cy += 14;
    text('MEMORIES', x + 28, cy, 12, PALETTE.muted, 'left', FONT_UI);
    cy += 24;
    for (let i = 0; i < MEMORIES_TOTAL; i += 1) {
      const found = state.memories[i];
      text(found ? `◆ ${MEMORIES[i].title}` : `◇ Memory ${['I', 'II', 'III'][i]} — not yet found`, x + 28, cy, 15, found ? PALETTE.gold : PALETTE.muted, 'left', FONT);
      cy += 24;
    }
    cy += 10;
    text(`Items carried: ${state.inventory.length} · Steps taken: ${state.steps}`, x + 28, cy, 14, PALETTE.muted, 'left', FONT_UI);
  }

  function drawTitlePanel(state, time) {
    context.fillStyle = 'rgba(10,12,22,0.55)';
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    text('EMBERLIGHT', FIELD.width / 2, 220, 84, PALETTE.gold, 'center', FONT);
    text('The Keeper’s Last Night', FIELD.width / 2, 268, 30, PALETTE.text, 'center', FONT);
    const lines = [
      'A point-and-click tale in three scenes.',
      'The lamp is dark. The Meridian is due before the tide turns.',
      'Find oil, a wick and flint — and wake the light.',
    ];
    for (let i = 0; i < lines.length; i += 1) text(lines[i], FIELD.width / 2, 320 + i * 28, 18, '#cfd3de', 'center', FONT);
    const pulse = 0.6 + 0.4 * Math.sin(time * 2);
    context.globalAlpha = pulse;
    text('— Click to begin —', FIELD.width / 2, 440, 22, PALETTE.gold, 'center', FONT_UI);
    context.globalAlpha = 1;
    text('Click to walk · click an item, then a hotspot, to use it · J journal · H hint · M mute', FIELD.width / 2, 480, 14, PALETTE.muted, 'center', FONT_UI);
    if (state.best > 0) {
      const m = Math.floor(state.best / 60);
      const s = Math.floor(state.best % 60);
      text(`Fastest relighting: ${m}:${String(s).padStart(2, '0')}`, FIELD.width / 2, 510, 14, PALETTE.muted, 'center', FONT_UI);
    }
  }

  function formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function drawEndingPanel(state) {
    context.fillStyle = 'rgba(10,12,22,0.6)';
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    // The panel sits on the left half, so the burning lamp and its beam stay visible.
    const x = 120; const y = 110; const w = 500; const h = 330;
    context.fillStyle = '#221d16';
    roundRect(x, y, w, h, 12); context.fill();
    context.strokeStyle = PALETTE.gold;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 12); context.stroke();
    text('THE MERIDIAN IS SAFE', x + w / 2, y + 62, 30, PALETTE.gold, 'center', FONT);
    text('The beam sweeps the black water,', x + w / 2, y + 100, 17, PALETTE.text, 'center', FONT);
    text('and the ship answers with three', x + w / 2, y + 124, 17, PALETTE.text, 'center', FONT);
    text('long blasts of her horn.', x + w / 2, y + 148, 17, PALETTE.text, 'center', FONT);
    const mem = memoriesFound(state);
    text(`Relit in ${formatTime(state.endSeconds)} · ${state.steps} steps`, x + w / 2, y + 196, 17, PALETTE.text, 'center', FONT_UI);
    text(`${mem}/3 memories`, x + w / 2, y + 222, 17, PALETTE.text, 'center', FONT_UI);
    text(mem === 3 ? 'All three memories rekindled —' : 'Some memories still sleep', x + w / 2, y + 256, 15, PALETTE.muted, 'center', FONT);
    text(mem === 3 ? 'the lighthouse remembers everything.' : 'in the lighthouse…', x + w / 2, y + 278, 15, PALETTE.muted, 'center', FONT);
    if (state.best > 0) text(`Fastest relighting: ${formatTime(state.best)}`, x + w / 2, y + 306, 14, PALETTE.muted, 'center', FONT_UI);
    context.fillStyle = PALETTE.gold;
    roundRect(220, 470, 300, 48, 10); context.fill();
    text('Play again', 370, 501, 19, '#221d16', 'center', FONT_UI, 'middle');
  }

  function drawLostPanel(state) {
    context.fillStyle = 'rgba(10,12,22,0.72)';
    context.fillRect(0, SCENE.top, FIELD.width, SCENE.bottom - SCENE.top);
    const x = 340; const y = 150; const w = 600; const h = 270;
    context.fillStyle = '#221d16';
    roundRect(x, y, w, h, 12); context.fill();
    context.strokeStyle = '#c93b2e';
    context.lineWidth = 2;
    roundRect(x, y, w, h, 12); context.stroke();
    text('THE MERIDIAN TURNED BACK', FIELD.width / 2, y + 62, 28, '#e8705e', 'center', FONT);
    text('Her lights fade into the fog. The lamp is still dark —', FIELD.width / 2, y + 110, 17, PALETTE.text, 'center', FONT);
    text('but everything you carry is still yours.', FIELD.width / 2, y + 136, 17, PALETTE.text, 'center', FONT);
    text('The tide turns again in ten minutes.', FIELD.width / 2, y + 172, 15, PALETTE.muted, 'center', FONT);
    context.fillStyle = PALETTE.gold;
    roundRect(490, 430, 300, 48, 10); context.fill();
    text('Keep trying', FIELD.width / 2, 461, 19, '#221d16', 'center', FONT_UI, 'middle');
  }

  function drawScene(state, time) {
    if (state.scene === 'dock') drawDockScene(state, time);
    else if (state.scene === 'cottage') drawCottageScene(state, time);
    else drawLampRoomScene(state, time);
    drawHotspotMarkers(state, time);
    drawWren(state, time);
  }

  /** Paint one frame: the scene, the HUD, the dialogue and the inventory. */
  function draw(state, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (state.screen === 'title') {
      drawDockScene(state, time);
      drawWren(state, time);
      drawTitlePanel(state, time);
    } else if (state.screen === 'ending') {
      drawScene(state, time);
      drawEndingPanel(state);
    } else if (state.screen === 'lost') {
      drawScene(state, time);
      drawLostPanel(state);
    } else {
      drawScene(state, time);
      if (state.journalOpen) drawJournal(state);
    }
    drawHud(state);
    drawDialogue(state);
    drawInventory(state);
    if (state.fade > 0) {
      context.fillStyle = `rgba(8,9,16,${state.fade})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, drawItemIcon };
}
