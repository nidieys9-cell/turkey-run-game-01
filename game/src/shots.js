// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one
// plays the real rules forward from a fresh world for a fixed time, steered
// by a simple autopilot (jump what can be jumped, slide under high knives),
// so the frame is what a short game really looks like and the same seed
// always gives the same frame.
import { FIELD, STEP, TURKEY } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 24;
const LIMIT_SECONDS = 600;

/** How far ahead, in seconds, the autopilot looks when it decides to jump. */
const HORIZON_GOOD = 0.2;
const HORIZON_BLIND = 0;

/** Every obstacle still ahead of the turkey, nearest first. */
function threatsAhead(state) {
  const list = [];
  for (const ob of state.obstacles) {
    const sx = ob.x - state.distancePx;
    if (sx < TURKEY.x - 20 || sx > TURKEY.x + 520) continue;
    list.push(ob);
  }
  list.sort((a, b) => a.x - b.x);
  return list;
}

function timeToReach(state, ob) {
  const sx = ob.x - state.distancePx;
  const gapPx = sx - (TURKEY.x + TURKEY.width);
  // Knives fly toward the turkey on top of the scroll, so they close faster.
  const closing = ob.kind.startsWith('knife') ? state.speed + 240 : state.speed;
  return Math.max(0, gapPx / Math.max(200, closing));
}

/** A pilot that reads the world and reacts in time; `horizon` shrinks it toward blind.
 * Jumps are late on purpose: a jump started 0.2 s out keeps the turkey above a
 * wide oven for the whole overlap, while an early jump lands on top of it. The
 * pilot watches every threat in range, not just the nearest: a high knife
 * arriving just after a fence must be slid under or flapped over, not ignored. */
function autopilot(state, horizon) {
  const t = state.turkey;
  const list = threatsAhead(state);
  if (list.length === 0) return { jump: false, slide: false, steer: 0 };
  const jumpable = list.find((ob) => ob.kind !== 'knifeHigh' && ob.kind !== 'mud');
  const knifeHigh = list.find((ob) => ob.kind === 'knifeHigh');
  if (t.onGround) {
    // A jumpable threat about to arrive beats a slide: airborne clears the knife too.
    if (jumpable && timeToReach(state, jumpable) < horizon) {
      return { jump: true, slide: false, steer: 0 };
    }
    if (knifeHigh && timeToReach(state, knifeHigh) < horizon + 0.15) {
      return { jump: false, slide: true, steer: 0 };
    }
    return { jump: false, slide: false, steer: 0 };
  }
  // Airborne and falling onto something: flap once to stay up until it has passed.
  if (!t.flapped && t.vy > 0) {
    const danger = list.find((ob) => timeToReach(state, ob) < horizon + 0.1);
    if (danger) return { jump: true, slide: false, steer: 0 };
  }
  return { jump: false, slide: false, steer: 0 };
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'caught' && name !== 'escaped') {
    for (let i = 0; i < TITLE_SECONDS / STEP; i += 1) {
      world.step(STEP, { jump: false, slide: false, steer: 0 }, true);
    }
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world.state, HORIZON_GOOD), false) & EVENT_OVER) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  const horizon = name === 'caught' ? HORIZON_BLIND : HORIZON_GOOD;
  for (let i = 0; i < LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
