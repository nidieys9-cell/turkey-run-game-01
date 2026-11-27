// The run itself: a turkey sprinting right across the farm while the world
// scrolls left, the farmer closing in from behind, and ovens, knives, fences
// and mud in the way. Fixed-step, seeded, no wall clock: the same seed and
// the same inputs always play the same run.
import {
  ESCAPE_METRES, FARMER, FIELD, LEVEL, LIVES, PX_PER_METRE, RUNNER, SCORE, SPAWN, TURKEY,
} from './config.js';
import { createRandom, intBetween, pick } from './random.js';

export const EVENT_HIT = 1;
export const EVENT_CORN = 2;
export const EVENT_GOLDEN = 4;
export const EVENT_CHILI = 8;
export const EVENT_LEVEL = 16;
export const EVENT_OVER = 32;

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_HIGH = 'knifeHigh';
export const KIND_KNIFE_LOW = 'knifeLow';
export const KIND_MUD = 'mud';

const OBSTACLE_SHAPES = {
  fence: { w: 26, h: 66 },
  hay: { w: 64, h: 52 },
  oven: { w: 96, h: 108 },
  knifeHigh: { w: 74, h: 28 },
  knifeLow: { w: 74, h: 16 },
  mud: { w: 120, h: 12 },
};

/** Knife bands, as the top of the blade above the ground: high knives sweep at head
 * height (slide under them), low knives skim the ground (jump over them). */
const KNIFE_HIGH_Y = 80;
const KNIFE_LOW_Y = 14;

function makeTurkey() {
  return {
    y: FIELD.groundY - TURKEY.standHeight,
    vy: 0,
    onGround: true,
    sliding: false,
    flapped: false,
    invuln: 0,
    runPhase: 0,
    height: TURKEY.standHeight,
  };
}

export function createWorld(seed) {
  const random = createRandom(seed);
  const state = {
    seed,
    time: 0,
    distancePx: 0,
    distanceM: 0,
    score: 0,
    cornScore: 0,
    cornCount: 0,
    goldenCount: 0,
    lives: LIVES,
    level: 1,
    speed: RUNNER.baseSpeed,
    farmerGap: FARMER.startGap,
    chiliTime: 0,
    over: null,
    toast: '',
    toastTime: 0,
    turkey: makeTurkey(),
    obstacles: [],
    pickups: [],
    particles: [],
    decor: [],
    clouds: [],
    nextSpawnAt: 900,
    lastKind: null,
    mudSlow: false,
    shake: 0,
  };

  function seedClouds() {
    state.clouds = [];
    for (let i = 0; i < 7; i += 1) {
      state.clouds.push({
        x: random() * FIELD.width,
        y: 95 + random() * 115,
        scale: 0.6 + random() * 0.9,
        speed: 6 + random() * 10,
      });
    }
  }

  function seedDecor() {
    // Fixed landmarks: the barn the turkey flees, then a long farm of trees,
    // pumpkins and fences, then the forest gate where the run ends.
    state.decor = [{ kind: 'barn', x: 620 }];
    let x = 1000;
    const endX = ESCAPE_METRES * PX_PER_METRE;
    while (x < endX + 600) {
      const roll = random();
      if (roll < 0.34) state.decor.push({ kind: 'tree', x, s: 0.8 + random() * 0.7 });
      else if (roll < 0.55) state.decor.push({ kind: 'pumpkin', x, s: 0.8 + random() * 0.5 });
      else if (roll < 0.8) state.decor.push({ kind: 'fenceRun', x, len: 120 + random() * 160 });
      else state.decor.push({ kind: 'haystack', x, s: 0.9 + random() * 0.4 });
      x += 260 + random() * 420;
    }
    state.decor.push({ kind: 'gate', x: endX + 140 });
    state.decor.push({ kind: 'forest', x: endX + 700 });
  }

  function burst(x, y, kind, n) {
    for (let i = 0; i < n; i += 1) {
      if (state.particles.length > 140) return;
      state.particles.push({
        kind,
        x,
        y,
        vx: (random() - 0.5) * 260,
        vy: -40 - random() * 180,
        life: 0.5 + random() * 0.6,
        age: 0,
        size: 3 + random() * 5,
      });
    }
  }

  function spawnObstacle(kind, x) {
    const shape = OBSTACLE_SHAPES[kind];
    const y = kind === KIND_KNIFE_HIGH
      ? FIELD.groundY - KNIFE_HIGH_Y
      : kind === KIND_KNIFE_LOW
        ? FIELD.groundY - KNIFE_LOW_Y
        : FIELD.groundY - shape.h;
    state.obstacles.push({
      kind, x, y, w: shape.w, h: shape.h, passed: false, hit: false,
    });
    // Corn arcs over anything jumpable; knives get a ground line instead.
    if (kind !== KIND_KNIFE_HIGH && kind !== KIND_MUD && random() < SPAWN.cornChance) {
      const n = 5;
      for (let i = 0; i < n; i += 1) {
        const t = i / (n - 1);
        state.pickups.push({
          kind: 'corn',
          x: x - 90 + t * (shape.w + 180),
          y: FIELD.groundY - 60 - Math.sin(t * Math.PI) * 110,
          taken: false,
        });
      }
    } else if (kind === KIND_KNIFE_HIGH && random() < 0.5) {
      for (let i = 0; i < 4; i += 1) {
        state.pickups.push({ kind: 'corn', x: x + 130 + i * 34, y: FIELD.groundY - 26, taken: false });
      }
    }
    if (random() < SPAWN.goldenChance) {
      state.pickups.push({
        kind: 'golden', x: x + 260 + random() * 200, y: FIELD.groundY - 210 - random() * 60, taken: false,
      });
    }
    if (random() < SPAWN.chiliChance) {
      state.pickups.push({ kind: 'chili', x: x + 420 + random() * 260, y: FIELD.groundY - 30, taken: false });
    }
  }

  function pickKind() {
    const level = state.level;
    const bag = [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_HAY, KIND_MUD];
    if (level >= 2) bag.push(KIND_KNIFE_HIGH, KIND_OVEN);
    if (level >= 3) bag.push(KIND_KNIFE_LOW, KIND_OVEN);
    // Levels 4-6 raise speed, not hazard density: the run must stay passable.
    let kind = pick(random, bag);
    // Never stack two ovens or two knives: a run must always stay passable.
    if ((kind === KIND_OVEN || kind.startsWith('knife')) && state.lastKind === kind) kind = KIND_FENCE;
    if (kind === KIND_MUD && state.lastKind === KIND_MUD) kind = KIND_HAY;
    return kind;
  }

  function spawnAhead() {
    const horizon = state.distancePx + FIELD.width + 60;
    while (state.nextSpawnAt < horizon) {
      const kind = pickKind();
      spawnObstacle(kind, state.nextSpawnAt);
      state.lastKind = kind;
      // The gap must leave room to land from one jump before the next
      // obstacle arrives: at least 1.05 s of travel at the current speed, so
      // a fast late game never spawns an unjumpable pair.
      const minPx = Math.max(SPAWN.minGap, Math.round(state.speed * 1.05));
      const gap = Math.max(
        minPx,
        intBetween(random, SPAWN.gapMin, SPAWN.gapMax) - (state.level - 1) * SPAWN.gapPerLevel,
      );
      state.nextSpawnAt += gap + OBSTACLE_SHAPES[kind].w;
    }
  }

  function reset() {
    state.time = 0;
    state.distancePx = 0;
    state.distanceM = 0;
    state.score = 0;
    state.cornScore = 0;
    state.cornCount = 0;
    state.goldenCount = 0;
    state.lives = LIVES;
    state.level = 1;
    state.speed = RUNNER.baseSpeed;
    state.farmerGap = FARMER.startGap;
    state.chiliTime = 0;
    state.over = null;
    state.toast = '';
    state.toastTime = 0;
    state.turkey = makeTurkey();
    state.obstacles = [];
    state.pickups = [];
    state.particles = [];
    state.nextSpawnAt = 900;
    state.lastKind = null;
    state.mudSlow = false;
    state.shake = 0;
    seedClouds();
    seedDecor();
    spawnAhead();
  }

  function stumble() {
    const t = state.turkey;
    state.lives -= 1;
    state.farmerGap = Math.max(20, state.farmerGap - FARMER.stumbleGain);
    t.invuln = TURKEY.invulnerable;
    state.shake = 0.35;
    burst(TURKEY.x + 30, t.y + 20, 'feather', 14);
    if (state.lives <= 0) {
      state.over = 'caught';
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  /**
   * Advance the run one fixed step.
   * @param {number} dt seconds (STEP)
   * @param {object} input { jump: pressed-this-step, slide: held, steer: -1|0|1 }
   * @param {boolean} demo true on the title screen: the turkey runs, nothing can hurt it.
   */
  function step(dt, input, demo) {
    if (state.over) return 0;
    let events = 0;
    state.time += dt;
    const t = state.turkey;

    // Difficulty: speed and level grow with distance.
    const level = Math.min(LEVEL.max, Math.floor(state.distanceM / LEVEL.metres) + 1);
    if (level !== state.level) {
      state.level = level;
      state.toast = `LEVEL ${level} — THE FARMER SPEEDS UP!`;
      state.toastTime = 2.2;
      events |= EVENT_LEVEL;
    }
    let speed = Math.min(RUNNER.maxSpeed, RUNNER.baseSpeed + (state.level - 1) * RUNNER.speedPerLevel);
    if (state.chiliTime > 0) {
      speed *= 1.28;
      state.chiliTime -= dt;
    }
    if (input.steer === 1) speed *= 1.12;
    if (input.steer === -1) speed *= 0.88;
    if (state.mudSlow) speed *= 0.55;
    state.speed = speed;

    // Jump / flap / slide.
    if (input.jump) {
      if (t.onGround) {
        t.vy = -TURKEY.jumpSpeed;
        t.onGround = false;
        t.flapped = false;
        t.sliding = false;
      } else if (!t.flapped) {
        t.vy = -TURKEY.flapSpeed;
        t.flapped = true;
        burst(TURKEY.x + 10, t.y + t.height, 'feather', 4);
      }
    }
    t.sliding = Boolean(input.slide) && t.onGround;
    t.height = t.sliding ? TURKEY.slideHeight : TURKEY.standHeight;
    if (!t.onGround) {
      t.vy = Math.min(TURKEY.maxFall, t.vy + TURKEY.gravity * dt);
      t.y += t.vy * dt;
      const rest = FIELD.groundY - t.height;
      if (t.y >= rest) {
        t.y = rest;
        t.vy = 0;
        t.onGround = true;
        burst(TURKEY.x + 20, FIELD.groundY, 'dust', 5);
      }
    } else {
      t.y = FIELD.groundY - t.height;
    }
    if (t.invuln > 0) t.invuln -= dt;
    if (state.shake > 0) state.shake -= dt;
    if (state.toastTime > 0) state.toastTime -= dt;
    t.runPhase += dt * (t.onGround ? speed / 34 : 4);

    // Scroll the world.
    state.distancePx += speed * dt;
    state.distanceM = state.distancePx / PX_PER_METRE;
    state.score = Math.floor(state.distanceM) * SCORE.metre + state.cornScore;
    spawnAhead();

    // Clouds drift; leaves fall.
    for (const c of state.clouds) {
      c.x -= c.speed * dt;
      if (c.x < -160) { c.x = FIELD.width + 40; c.y = 95 + random() * 115; }
    }
    if (random() < dt * 6 && state.particles.length < 140) {
      state.particles.push({
        kind: 'leaf', x: FIELD.width + 10, y: random() * 300, vx: -60 - random() * 60,
        vy: 30 + random() * 40, life: 6, age: 0, size: 4 + random() * 4,
      });
    }
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life || p.x < -20) state.particles.splice(i, 1);
    }

    // Knives fly toward the turkey; everything else rides the scroll.
    for (const ob of state.obstacles) {
      if (ob.kind === KIND_KNIFE_HIGH || ob.kind === KIND_KNIFE_LOW) ob.x -= 240 * dt;
    }

    // The farmer: gains on every stumble and in mud, falls back on a clean run.
    state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.recover * dt);
    state.mudSlow = false;

    const tx = TURKEY.x;
    const ty = t.y;
    const th = t.height;

    // Obstacles: pass, collide, or fall behind.
    for (let i = state.obstacles.length - 1; i >= 0; i -= 1) {
      const ob = state.obstacles[i];
      const sx = ob.x - state.distancePx;
      if (sx + ob.w < -80) { state.obstacles.splice(i, 1); continue; }
      if (sx > FIELD.width + 80) continue;
      if (!ob.passed && sx + ob.w < tx) {
        ob.passed = true;
      }
      if (ob.kind === KIND_MUD) {
        if (sx < tx + TURKEY.width && sx + ob.w > tx && ty + th > FIELD.groundY - 14) {
          state.mudSlow = true;
          state.farmerGap = Math.max(10, state.farmerGap - FARMER.mudGain * dt);
        }
        continue;
      }
      if (demo || t.invuln > 0 || ob.hit) continue;
      const overlap = sx < tx + TURKEY.width - 8 && sx + ob.w > tx + 8
        && ob.y < ty + th - 4 && ob.y + ob.h > ty + 6;
      if (overlap) {
        ob.hit = true;
        events |= stumble();
        if (state.over) return events;
      }
    }

    // The farmer catches the turkey if the gap ever closes to nothing.
    if (!demo && state.farmerGap <= 12) {
      state.farmerGap = 150;
      events |= stumble();
      if (state.over) return events;
    }

    // Pickups.
    for (let i = state.pickups.length - 1; i >= 0; i -= 1) {
      const p = state.pickups[i];
      const sx = p.x - state.distancePx;
      if (sx < -60) { state.pickups.splice(i, 1); continue; }
      if (p.taken || demo) continue;
      const hit = sx < tx + TURKEY.width && sx + 26 > tx && p.y < ty + th && p.y + 26 > ty;
      if (!hit) continue;
      p.taken = true;
      if (p.kind === 'corn') {
        state.cornCount += 1;
        state.cornScore += SCORE.corn;
        events |= EVENT_CORN;
      } else if (p.kind === 'golden') {
        state.goldenCount += 1;
        state.cornScore += SCORE.goldenCorn;
        events |= EVENT_GOLDEN;
      } else {
        state.chiliTime = 3;
        state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + 50);
        events |= EVENT_CHILI;
      }
    }

    // Escape: reach the forest gate.
    if (state.distanceM >= ESCAPE_METRES) {
      state.over = 'escaped';
      state.score += SCORE.escapeBonus;
      return events | EVENT_OVER;
    }
    return events;
  }

  reset();
  return { state, step, reset };
}
