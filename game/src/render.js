// Everything the eye sees: a warm autumn farm at dusk, drawn on one canvas
// in a fixed 1280x720 logical space and scaled to the window. The world
// scrolls; the sky deepens toward dusk as the turkey nears the forest gate.
import { ESCAPE_METRES, FIELD, FONT, PALETTE, PX_PER_METRE, TURKEY } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

function mix(c1, c2, t) {
  const a = hexRgb(c1);
  const b = hexRgb(c2);
  return `rgb(${Math.round(lerp(a[0], b[0], t))}, ${Math.round(lerp(a[1], b[1], t))}, ${Math.round(lerp(a[2], b[2], t))})`;
}

function panel(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 700} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color || PALETTE.text;
  ctx.fillText(str, x, y);
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-8, -3, -4, -9, 0, -4);
  ctx.bezierCurveTo(4, -9, 8, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5340' : 'rgba(255,255,255,0.25)';
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * (window.devicePixelRatio || 1));
    canvas.height = Math.round(FIELD.height * scale * (window.devicePixelRatio || 1));
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
  }

  function drawSky(state) {
    const p = Math.min(1, state.distanceM / ESCAPE_METRES);
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, mix(PALETTE.skyTopDay, PALETTE.skyTopDusk, p));
    grad.addColorStop(0.62, mix(PALETTE.skyMidDay, PALETTE.skyMidDusk, p));
    grad.addColorStop(1, mix('#e8a35a', '#7a3a52', p));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low sun sinking as the run goes on.
    const sunX = 980 - p * 260;
    const sunY = 150 + p * 160;
    ctx.save();
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.15;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Clouds.
    ctx.fillStyle = 'rgba(255, 240, 210, 0.85)';
    for (const c of state.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 52 * c.scale, 16 * c.scale, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 34 * c.scale, c.y + 6, 36 * c.scale, 13 * c.scale, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(state) {
    const p = Math.min(1, state.distanceM / ESCAPE_METRES);
    ctx.fillStyle = mix(PALETTE.hillFar, '#6e3a6e', p * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 470);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + state.distancePx * 0.15;
      ctx.lineTo(x, 470 - Math.sin(wx * 0.004) * 42 - Math.sin(wx * 0.011) * 18);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix(PALETTE.hillNear, '#5b2a55', p * 0.6);
    ctx.beginPath();
    ctx.moveTo(0, 540);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + state.distancePx * 0.35;
      ctx.lineTo(x, 540 - Math.sin(wx * 0.006 + 2) * 30 - Math.sin(wx * 0.017) * 12);
    }
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.lineTo(0, FIELD.groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawTree(x, s) {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(x - 5 * s, FIELD.groundY - 74 * s, 10 * s, 74 * s);
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(x, FIELD.groundY - 96 * s, 34 * s, 0, Math.PI * 2);
    ctx.arc(x - 24 * s, FIELD.groundY - 74 * s, 22 * s, 0, Math.PI * 2);
    ctx.arc(x + 24 * s, FIELD.groundY - 74 * s, 22 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e07b28';
    ctx.beginPath();
    ctx.arc(x - 12 * s, FIELD.groundY - 84 * s, 4 * s, 0, Math.PI * 2);
    ctx.arc(x + 14 * s, FIELD.groundY - 100 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawBarn(x) {
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x - 90, FIELD.groundY - 150, 180, 150);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 104, FIELD.groundY - 150);
    ctx.lineTo(x, FIELD.groundY - 208);
    ctx.lineTo(x + 104, FIELD.groundY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x - 90, FIELD.groundY - 150);
    ctx.lineTo(x + 90, FIELD.groundY - 150);
    ctx.stroke();
    ctx.fillStyle = '#3a1c10';
    ctx.fillRect(x - 26, FIELD.groundY - 84, 52, 84);
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 26, FIELD.groundY - 84);
    ctx.lineTo(x + 26, FIELD.groundY);
    ctx.moveTo(x + 26, FIELD.groundY - 84);
    ctx.lineTo(x - 26, FIELD.groundY);
    ctx.stroke();
    ctx.fillStyle = '#ffe9a8';
    ctx.fillRect(x - 66, FIELD.groundY - 122, 26, 26);
    ctx.fillRect(x + 40, FIELD.groundY - 122, 26, 26);
  }

  function drawGate(x) {
    // The forest gate: two posts, a garland, and the dark trees beyond.
    ctx.fillStyle = '#1d3a1e';
    ctx.fillRect(x + 40, FIELD.groundY - 260, 260, 260);
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(x - 8, FIELD.groundY - 170, 16, 170);
    ctx.fillRect(x + 148, FIELD.groundY - 170, 16, 170);
    ctx.fillStyle = '#7a4a21';
    ctx.fillRect(x - 16, FIELD.groundY - 186, 180, 16);
    text(ctx, 'FREEDOM', x + 74, FIELD.groundY - 178, 15, '#fff6e0', 'center', 800);
    ctx.fillStyle = PALETTE.tree;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 60 + i * 48, FIELD.groundY - 210 - (i % 2) * 26, 30, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDecor(state) {
    for (const d of state.decor) {
      const sx = d.x - state.distancePx;
      if (sx < -320 || sx > FIELD.width + 320) continue;
      if (d.kind === 'tree') drawTree(sx, d.s);
      else if (d.kind === 'barn') drawBarn(sx);
      else if (d.kind === 'gate') drawGate(sx);
      else if (d.kind === 'forest') {
        ctx.fillStyle = '#16301a';
        ctx.fillRect(sx - 200, FIELD.groundY - 300, 700, 300);
        for (let i = 0; i < 8; i += 1) drawTree(sx - 160 + i * 80, 1.4);
      } else if (d.kind === 'pumpkin') {
        ctx.fillStyle = PALETTE.pumpkin;
        ctx.beginPath();
        ctx.ellipse(sx, FIELD.groundY - 12 * d.s, 20 * d.s, 14 * d.s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4d7a2e';
        ctx.fillRect(sx - 2, FIELD.groundY - 30 * d.s, 4, 10 * d.s);
      } else if (d.kind === 'haystack') {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.arc(sx, FIELD.groundY, 44 * d.s, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#c9a13b';
        ctx.lineWidth = 2;
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(sx + i * 14 * d.s, FIELD.groundY - 40 * d.s);
          ctx.lineTo(sx + i * 18 * d.s, FIELD.groundY - 6 * d.s);
          ctx.stroke();
        }
      } else if (d.kind === 'fenceRun') {
        ctx.fillStyle = PALETTE.fence;
        for (let i = 0; i * 34 < d.len; i += 1) ctx.fillRect(sx + i * 34, FIELD.groundY - 44, 6, 44);
        ctx.fillRect(sx, FIELD.groundY - 40, d.len, 6);
        ctx.fillRect(sx, FIELD.groundY - 22, d.len, 6);
      }
    }
  }

  function drawGround(state) {
    const p = Math.min(1, state.distanceM / ESCAPE_METRES);
    ctx.fillStyle = mix(PALETTE.ground, '#4a2a3a', p * 0.5);
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = mix(PALETTE.grass, '#8a7a3a', p * 0.5);
    ctx.fillRect(0, FIELD.groundY, FIELD.width, 10);
    ctx.fillStyle = PALETTE.dirt;
    for (let x = 0; x < FIELD.width; x += 90) {
      const wx = x - (state.distancePx % 90);
      ctx.beginPath();
      ctx.ellipse(wx, FIELD.groundY + 52, 26, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Grass tufts scrolling past.
    ctx.strokeStyle = mix(PALETTE.grass, '#a89a4a', p * 0.4);
    ctx.lineWidth = 2;
    for (let x = 0; x < FIELD.width; x += 70) {
      const wx = x - (state.distancePx % 70);
      ctx.beginPath();
      ctx.moveTo(wx, FIELD.groundY + 2);
      ctx.lineTo(wx - 4, FIELD.groundY - 10);
      ctx.moveTo(wx + 4, FIELD.groundY + 2);
      ctx.lineTo(wx + 8, FIELD.groundY - 8);
      ctx.stroke();
    }
  }

  function drawOven(ctx, ob, time) {
    const sx = ob.x;
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(sx, ob.y, ob.w, ob.h);
    ctx.fillStyle = '#1a1a1e';
    ctx.fillRect(sx + 14, ob.y + 46, 68, 46);
    // Glowing oven door: the turkey's fate, waiting inside.
    const glow = 0.65 + Math.sin(time * 6) * 0.25;
    ctx.fillStyle = `rgba(255, 122, 26, ${glow})`;
    ctx.fillRect(sx + 20, ob.y + 52, 56, 34);
    ctx.strokeStyle = '#888';
    ctx.lineWidth = 3;
    ctx.strokeRect(sx + 14, ob.y + 46, 68, 46);
    ctx.fillStyle = PALETTE.oven;
    ctx.fillRect(sx + 62, ob.y - 34, 18, 34);
    // Chimney smoke.
    ctx.fillStyle = 'rgba(220, 220, 220, 0.5)';
    for (let i = 0; i < 3; i += 1) {
      const ph = (time * 0.5 + i / 3) % 1;
      ctx.beginPath();
      ctx.arc(sx + 71 + Math.sin(ph * 9) * 8, ob.y - 40 - ph * 56, 6 + ph * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    text(ctx, 'OVEN', sx + ob.w / 2, ob.y + 18, 13, '#ffb37a', 'center', 800);
  }

  function drawKnife(ctx, ob, time) {
    const sx = ob.x;
    const cx = sx + ob.w / 2;
    const cy = ob.y + ob.h / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(time * 5 + sx * 0.01) * 0.12);
    ctx.fillStyle = PALETTE.knifeBlade;
    ctx.beginPath();
    ctx.moveTo(-36, -8);
    ctx.lineTo(18, -8);
    ctx.lineTo(36, 0);
    ctx.lineTo(18, 8);
    ctx.lineTo(-36, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-52, -6, 18, 12);
    ctx.restore();
  }

  function drawObstacles(state) {
    for (const ob of state.obstacles) {
      const sx = ob.x - state.distancePx;
      if (sx < -140 || sx > FIELD.width + 140) continue;
      if (ob.kind === 'fence') {
        ctx.fillStyle = PALETTE.fence;
        ctx.fillRect(sx, ob.y, 6, ob.h);
        ctx.fillRect(sx + 20, ob.y, 6, ob.h);
        ctx.fillRect(sx - 4, ob.y + 10, ob.w + 8, 7);
        ctx.fillRect(sx - 4, ob.y + 34, ob.w + 8, 7);
      } else if (ob.kind === 'hay') {
        ctx.fillStyle = PALETTE.hay;
        ctx.beginPath();
        ctx.arc(sx + ob.w / 2, ob.y + ob.h, ob.w / 2, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#c9a13b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(sx + 8, ob.y + 12);
        ctx.lineTo(sx + ob.w - 8, ob.y + 12);
        ctx.moveTo(sx + 14, ob.y + 28);
        ctx.lineTo(sx + ob.w - 14, ob.y + 28);
        ctx.stroke();
      } else if (ob.kind === 'oven') {
        drawOven(ctx, { ...ob, x: sx }, state.time);
      } else if (ob.kind === 'knifeHigh' || ob.kind === 'knifeLow') {
        drawKnife(ctx, { ...ob, x: sx }, state.time);
        // Motion streaks show the blade is flying, not resting.
        ctx.strokeStyle = 'rgba(215, 221, 230, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx + ob.w + 8, ob.y + 4);
        ctx.lineTo(sx + ob.w + 44, ob.y + 4);
        ctx.moveTo(sx + ob.w + 8, ob.y + ob.h - 4);
        ctx.lineTo(sx + ob.w + 34, ob.y + ob.h - 4);
        ctx.stroke();
      } else if (ob.kind === 'mud') {
        ctx.fillStyle = PALETTE.mud;
        ctx.beginPath();
        ctx.ellipse(sx + ob.w / 2, FIELD.groundY - 4, ob.w / 2, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(120, 84, 40, 0.8)';
        ctx.beginPath();
        ctx.ellipse(sx + ob.w / 2 - 20, FIELD.groundY - 5, 18, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPickups(state) {
    for (const p of state.pickups) {
      if (p.taken) continue;
      const sx = p.x - state.distancePx;
      if (sx < -40 || sx > FIELD.width + 40) continue;
      const bob = Math.sin(state.time * 4 + p.x * 0.05) * 3;
      if (p.kind === 'corn') {
        ctx.fillStyle = PALETTE.cornHusk;
        ctx.beginPath();
        ctx.moveTo(sx + 2, p.y + bob + 22);
        ctx.lineTo(sx + 12, p.y + bob + 2);
        ctx.lineTo(sx + 22, p.y + bob + 22);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = PALETTE.corn;
        ctx.beginPath();
        ctx.ellipse(sx + 12, p.y + bob + 10, 8, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#d9a92e';
        ctx.fillRect(sx + 8, p.y + bob + 4, 8, 2);
        ctx.fillRect(sx + 8, p.y + bob + 10, 8, 2);
        ctx.fillRect(sx + 8, p.y + bob + 16, 8, 2);
      } else if (p.kind === 'golden') {
        ctx.save();
        ctx.shadowColor = '#ffd94d';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#ffd94d';
        ctx.beginPath();
        ctx.ellipse(sx + 12, p.y + bob + 10, 10, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#8a6d00';
        text(ctx, '+50', sx + 12, p.y + bob - 12, 12, '#ffd94d', 'center', 800);
      } else {
        ctx.fillStyle = PALETTE.chili;
        ctx.beginPath();
        ctx.moveTo(sx + 4, p.y + bob + 6);
        ctx.quadraticCurveTo(sx + 26, p.y + bob + 2, sx + 30, p.y + bob + 20);
        ctx.quadraticCurveTo(sx + 18, p.y + bob + 26, sx + 4, p.y + bob + 6);
        ctx.fill();
        ctx.strokeStyle = '#4d7a2e';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx + 6, p.y + bob + 6);
        ctx.quadraticCurveTo(sx + 2, p.y + bob - 4, sx + 10, p.y + bob - 6);
        ctx.stroke();
      }
    }
  }

  function drawTurkey(state) {
    const t = state.turkey;
    if (t.invuln > 0 && Math.floor(state.time * 12) % 2 === 0) return; // Mercy blink.
    const x = TURKEY.x;
    const y = t.y;
    const h = t.height;
    const sliding = t.sliding;
    const air = !t.onGround;
    const legSwing = Math.sin(t.runPhase) * (sliding ? 0 : 10);
    ctx.save();
    // Legs.
    ctx.strokeStyle = '#e8a33c';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    if (air) {
      ctx.beginPath();
      ctx.moveTo(x + 22, y + h - 6);
      ctx.lineTo(x + 30, y + h + 12);
      ctx.moveTo(x + 36, y + h - 6);
      ctx.lineTo(x + 30, y + h + 14);
      ctx.stroke();
    } else if (sliding) {
      ctx.beginPath();
      ctx.moveTo(x + 16, y + h - 4);
      ctx.lineTo(x + 44, y + h + 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(x + 22, y + h - 8);
      ctx.lineTo(x + 22 + legSwing, FIELD.groundY);
      ctx.moveTo(x + 38, y + h - 8);
      ctx.lineTo(x + 38 - legSwing, FIELD.groundY);
      ctx.stroke();
    }
    // Fanned tail, five feathers.
    const tailX = x + 2;
    const tailY = y + h * 0.42;
    for (let i = 0; i < 5; i += 1) {
      const ang = (-70 + i * 35) * (Math.PI / 180);
      const len = 44 - Math.abs(i - 2) * 6;
      ctx.strokeStyle = PALETTE.tail[i];
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(tailX, tailY);
      ctx.lineTo(tailX + Math.cos(ang + Math.PI) * len * 0.9, tailY + Math.sin(ang + Math.PI) * len);
      ctx.stroke();
      ctx.fillStyle = '#7a2a1a';
      ctx.beginPath();
      ctx.arc(tailX + Math.cos(ang + Math.PI) * len, tailY + Math.sin(ang + Math.PI) * len, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(x + 30, y + h * 0.58, 30, h * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(x + 28, y + h * 0.6, 16, 10, air ? -0.7 : -0.25 + Math.sin(t.runPhase) * 0.08, 0, Math.PI * 2);
    ctx.fill();
    // Head, beak, wattle, eye.
    const hx = x + 52;
    const hy = y + (sliding ? 12 : 8);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(hx + 8, hy - 2);
    ctx.lineTo(hx + 22, hy + 3);
    ctx.lineTo(hx + 8, hy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy + 10, 4, 7, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const gap = state.farmerGap;
    const fx = TURKEY.x - gap - 66;
    if (fx < -110) return;
    const ground = FIELD.groundY;
    const ph = state.time * 11;
    const legSwing = Math.sin(ph) * 14;
    ctx.save();
    // Legs, running hard.
    ctx.strokeStyle = PALETTE.farmerOveralls;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 34, ground - 52);
    ctx.lineTo(fx + 34 + legSwing, ground);
    ctx.moveTo(fx + 46, ground - 52);
    ctx.lineTo(fx + 46 - legSwing, ground);
    ctx.stroke();
    // Body: shirt and overalls.
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(fx + 22, ground - 108, 36, 58);
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(fx + 22, ground - 66, 36, 18);
    // Reaching arms.
    ctx.strokeStyle = PALETTE.farmerShirt;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(fx + 52, ground - 96);
    ctx.lineTo(fx + 78, ground - 88 + Math.sin(ph) * 4);
    ctx.moveTo(fx + 52, ground - 84);
    ctx.lineTo(fx + 76, ground - 70 - Math.sin(ph) * 4);
    ctx.stroke();
    // Head, hat, beard, angry brow.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(fx + 40, ground - 122, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f0f0f0';
    ctx.beginPath();
    ctx.arc(fx + 40, ground - 110, 12, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(fx + 40, ground - 134, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fx + 28, ground - 152, 24, 20);
    ctx.fillStyle = '#1a1a1a';
    ctx.fillRect(fx + 46, ground - 122, 5, 3);
    ctx.restore();
    // Shout.
    if (gap < 120) {
      ctx.save();
      ctx.font = `800 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff';
      ctx.strokeStyle = '#7a1a10';
      ctx.lineWidth = 4;
      const shout = 'COME BACK HERE!';
      ctx.strokeText(shout, fx + 40, ground - 168);
      ctx.fillText(shout, fx + 40, ground - 168);
      ctx.restore();
    }
  }

  function drawParticles(state) {
    // All particles live in screen space: the turkey is screen-fixed, and
    // leaves drift across the screen.
    for (const p of state.particles) {
      const x = p.x;
      if (x < -20 || x > FIELD.width + 20) continue;
      if (p.kind === 'feather') {
        ctx.fillStyle = '#f2c94c';
        ctx.beginPath();
        ctx.ellipse(x, p.y, p.size, p.size * 0.55, p.age * 3, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'dust') {
        ctx.fillStyle = `rgba(210, 180, 140, ${1 - p.age / p.life})`;
        ctx.beginPath();
        ctx.arc(x, p.y, p.size * (1 + p.age), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#e07b28';
        ctx.save();
        ctx.translate(x, p.y);
        ctx.rotate(p.age * 2);
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      }
    }
  }

  function drawHud(state, best) {
    const p = Math.min(1, state.distanceM / ESCAPE_METRES);
    // Top bar.
    ctx.fillStyle = 'rgba(24, 14, 8, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, 64);
    text(ctx, 'SCORE', 20, 18, 13, PALETTE.muted, 'left', 800);
    text(ctx, String(state.score), 20, 42, 26, PALETTE.text, 'left', 800);
    text(ctx, `BEST ${best}`, 170, 42, 15, PALETTE.muted, 'left', 700);
    // Escape progress, centre.
    const bx = 400;
    const bw = 480;
    text(ctx, 'ESCAPE', bx, 18, 13, PALETTE.muted, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(bx, 30, bw, 16, 8);
    ctx.fill();
    ctx.fillStyle = p > 0.9 ? PALETTE.good : '#f2c94c';
    ctx.beginPath();
    ctx.roundRect(bx, 30, Math.max(16, bw * p), 16, 8);
    ctx.fill();
    // Turkey marker at the bar's start, pine tree at the gate.
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.arc(bx - 10, 38, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff6e0';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.moveTo(bx + bw + 18, 24);
    ctx.lineTo(bx + bw + 8, 44);
    ctx.lineTo(bx + bw + 28, 44);
    ctx.closePath();
    ctx.fill();
    text(ctx, `${Math.floor(state.distanceM)} m / ${ESCAPE_METRES} m`, bx + bw / 2, 56, 13, PALETTE.muted, 'center', 700);
    // Lives, corn, level, right.
    for (let i = 0; i < 3; i += 1) heart(ctx, 1000 + i * 30, 24, 22, i < state.lives);
    ctx.fillStyle = PALETTE.corn;
    ctx.beginPath();
    ctx.ellipse(1006, 50, 6, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${state.cornCount}`, 1018, 50, 16, PALETTE.text, 'left', 800);
    text(ctx, `LEVEL ${state.level}`, 1140, 24, 15, PALETTE.text, 'left', 800);
    text(ctx, `${Math.round(state.speed * 0.12)} km/h`, 1140, 48, 13, PALETTE.muted, 'left', 700);
    // Farmer proximity: the bar that makes the chase readable at a glance.
    const gapM = Math.max(0, Math.round(state.farmerGap / PX_PER_METRE));
    const danger = state.farmerGap < 120;
    ctx.fillStyle = 'rgba(24, 14, 8, 0.55)';
    ctx.fillRect(20, FIELD.height - 44, 300, 30);
    text(ctx, 'FARMER', 30, FIELD.height - 29, 13, danger ? PALETTE.danger : PALETTE.muted, 'left', 800);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.beginPath();
    ctx.roundRect(110, FIELD.height - 36, 150, 14, 7);
    ctx.fill();
    ctx.fillStyle = danger ? PALETTE.danger : '#7ee081';
    ctx.beginPath();
    ctx.roundRect(110, FIELD.height - 36, Math.max(10, 150 * (state.farmerGap / 260)), 14, 7);
    ctx.fill();
    text(ctx, `${gapM} m behind`, 268, FIELD.height - 29, 13, PALETTE.text, 'left', 700);
    if (danger) {
      text(ctx, 'HE IS RIGHT BEHIND YOU!', FIELD.width / 2, 92, 22, PALETTE.danger, 'center', 800);
    }
    if (state.chiliTime > 0) {
      text(ctx, 'CHILI BURST!', FIELD.width / 2, 118, 18, '#ff8a5c', 'center', 800);
    }
    if (state.toastTime > 0) {
      text(ctx, state.toast, FIELD.width / 2, 150, 20, PALETTE.panelEdge, 'center', 800);
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 8, 4, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Panel sits right of the running turkey so the bird stays visible.
    panel(ctx, 470, 96, 620, 470, 18);
    const cx = 780;
    text(ctx, 'GOBBLE DASH', cx, 158, 58, PALETTE.panelEdge, 'center', 900);
    text(ctx, "Turkey's Great Escape", cx, 206, 26, PALETTE.text, 'center', 700);
    text(ctx, 'Thanksgiving is coming. The farmer is coming faster.', cx, 246, 17, PALETTE.muted, 'center', 600);
    text(ctx, 'Outrun him for 1,200 m to the forest gate.', cx, 274, 17, PALETTE.muted, 'center', 600);
    text(ctx, '↑ / W / SPACE / CLICK — jump & flap    ↓ / S — slide', cx, 330, 18, PALETTE.text, 'center', 700);
    text(ctx, '← → — speed up / slow down    P — pause    M — sound', cx, 360, 18, PALETTE.text, 'center', 700);
    text(ctx, 'Corn +10    Golden corn +50    Chili = burst of speed', cx, 400, 17, PALETTE.text, 'center', 700);
    text(ctx, 'Jump fences, hay and ovens. Slide under high knives.', cx, 430, 17, PALETTE.text, 'center', 700);
    text(ctx, 'Jump low knives. Mud slows you down — and he gains.', cx, 458, 17, PALETTE.text, 'center', 700);
    if (best > 0) text(ctx, `BEST SCORE ${best}`, cx, 500, 18, PALETTE.panelEdge, 'center', 800);
    text(ctx, 'PRESS SPACE OR CLICK TO PLAY', cx, 540, 22, PALETTE.text, 'center', 800);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 8, 4, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 440, 260, 400, 160, 16);
    text(ctx, 'PAUSED', 640, 306, 40, PALETTE.text, 'center', 900);
    text(ctx, 'Press P or Space to keep running', 640, 356, 17, PALETTE.muted, 'center', 600);
    text(ctx, 'M — sound on / off', 640, 386, 15, PALETTE.muted, 'center', 600);
  }

  function drawOver(state, best) {
    const escaped = state.over === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(10, 30, 10, 0.55)' : 'rgba(40, 8, 4, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(ctx, 340, 110, 600, 470, 18);
    text(ctx, escaped ? 'ESCAPED!' : 'CAUGHT!', 640, 172, 60, escaped ? PALETTE.good : PALETTE.danger, 'center', 900);
    text(
      ctx,
      escaped ? 'You made it to the forest. No Thanksgiving dinner this year!' : 'The farmer got you. Dinner is served…',
      640, 224, 18, PALETTE.text, 'center', 700,
    );
    text(ctx, `SCORE  ${state.score}`, 640, 286, 26, PALETTE.text, 'center', 800);
    text(ctx, `DISTANCE  ${Math.floor(state.distanceM)} m`, 640, 326, 20, PALETTE.text, 'center', 700);
    text(ctx, `CORN  ${state.cornCount}  ·  GOLDEN  ${state.goldenCount}  ·  LEVEL ${state.level}`, 640, 362, 18, PALETTE.muted, 'center', 700);
    if (state.score >= best && state.score > 0) {
      text(ctx, '★ NEW BEST! ★', 640, 404, 22, PALETTE.panelEdge, 'center', 800);
    } else {
      text(ctx, `BEST  ${best}`, 640, 404, 18, PALETTE.muted, 'center', 700);
    }
    text(ctx, 'PRESS SPACE OR CLICK TO RUN AGAIN', 640, 470, 20, PALETTE.text, 'center', 800);
    text(ctx, 'R — restart    M — sound', 640, 516, 15, PALETTE.muted, 'center', 600);
  }

  function draw(state, screen, best) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * 10 * state.shake, (Math.random() - 0.5) * 8 * state.shake);
    }
    drawSky(state);
    drawHills(state);
    drawDecor(state);
    drawGround(state);
    drawObstacles(state);
    drawPickups(state);
    drawFarmer(state);
    drawTurkey(state);
    drawParticles(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize };
}
