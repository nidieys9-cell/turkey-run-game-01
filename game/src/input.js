// Keyboard and mouse input, read once per frame. Arrow keys / WASD move the
// turkey, Space (or a click / tap) jumps and flaps, P pauses, M mutes. The
// canvas keeps focus, and the page never scrolls on game keys.
export const ACTION_CONFIRM = 1;
export const ACTION_JUMP = 2;
export const ACTION_SLIDE = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;

const KEYS = {
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  Space: ACTION_JUMP | ACTION_CONFIRM,
  ArrowDown: ACTION_SLIDE,
  KeyS: ACTION_SLIDE,
  ArrowLeft: 32,
  ArrowRight: 64,
  Enter: ACTION_CONFIRM,
  KeyR: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyM: ACTION_MUTE,
};

export function createInput(canvas) {
  let held = 0;
  let pressed = 0;
  let pointerJump = false;

  function onKeyDown(event) {
    const action = KEYS[event.code];
    if (action === undefined) return;
    event.preventDefault();
    if (!event.repeat) pressed |= action;
    held |= action;
  }

  function onKeyUp(event) {
    const action = KEYS[event.code];
    if (action === undefined) return;
    held &= ~action;
  }

  function onPointerDown(event) {
    event.preventDefault();
    pointerJump = true;
    pressed |= ACTION_JUMP | ACTION_CONFIRM;
  }

  function onBlur() {
    held = 0;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    /** Bitmask of actions held down right now (slide, left, right). */
    held() {
      return held;
    },
    /** Bitmask of actions pressed since the last call; each press is reported once. */
    takePressed() {
      const out = pressed | (pointerJump ? ACTION_JUMP | ACTION_CONFIRM : 0);
      pressed = 0;
      pointerJump = false;
      return out;
    },
    /** -1 / 0 / 1 from the left and right keys: nudges the turkey's speed. */
    steer() {
      if (held & 64) return 1;
      if (held & 32) return -1;
      return 0;
    },
  };
}
