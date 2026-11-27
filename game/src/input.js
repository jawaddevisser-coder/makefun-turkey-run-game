// Gobble Dash — keyboard and mouse input, one small object.
// Space / ArrowUp / W / click = jump. ArrowDown / S = duck and hide.
// P pauses, M mutes, R restarts, Enter starts.

export class Input {
  constructor(canvas) {
    this.jumpPressed = false;
    this.jumpHeld = false;
    this.duckHeld = false;
    this.anyPressed = false;
    this._jumpQueue = 0;
    this._keys = new Set();
    this._fresh = new Set();

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this._keys.add(e.code);
      this._fresh.add(e.code);
      this.anyPressed = true;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        this._jumpQueue++;
        this.jumpHeld = true;
        e.preventDefault();
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        this.duckHeld = true;
        e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      this._keys.delete(e.code);
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') this.jumpHeld = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.duckHeld = false;
    });
    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.anyPressed = true;
      this._jumpQueue++;
      this.jumpHeld = true;
    });
    window.addEventListener('pointerup', () => {
      this.jumpHeld = false;
    });
    // Never let the page scroll while playing.
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    });
  }

  pressed(code) {
    return this._keys.has(code);
  }

  /** True once, on the frame the key went down. */
  pressedOnce(code) {
    if (this._fresh.has(code)) {
      this._fresh.delete(code);
      return true;
    }
    return false;
  }

  /** True once per queued jump press; call once per frame. */
  consumeJump() {
    if (this._jumpQueue > 0) {
      this._jumpQueue--;
      return true;
    }
    return false;
  }

  consumeAny() {
    const v = this.anyPressed;
    this.anyPressed = false;
    return v;
  }

  /** Drop every queued press: used when an end screen appears, so a
   * key pressed just before the catch does not instantly skip it. */
  clearQueue() {
    this._jumpQueue = 0;
    this.anyPressed = false;
  }
}
