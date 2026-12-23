/** Keys and gamepads. Each angler has one hand: it points at the water and holds one button. */
export interface Hand {
  /** where the arrows push the aim, −1 … 1 */
  x: number;
  y: number;
}
export type MenuAction = 'left' | 'right' | 'up' | 'down' | 'press' | 'back';

/** key → hand, direction; hand 0 is the angler on the left */
const AIM: Record<string, [hand: 0 | 1, x: number, y: number]> = {
  KeyA: [0, -1, 0], KeyD: [0, 1, 0], KeyW: [0, 0, -1], KeyS: [0, 0, 1],
  ArrowLeft: [1, -1, 0], ArrowRight: [1, 1, 0], ArrowUp: [1, 0, -1], ArrowDown: [1, 0, 1],
};
const HOLD: Record<string, 0 | 1> = { Space: 0, KeyF: 0, Enter: 1, NumpadEnter: 1 };

export class Input {
  /** somebody fishes; otherwise keys belong to the menus */
  playing = false;
  /** two people share the keyboard */
  two = false;
  readonly hands: [Hand, Hand] = [{ x: 0, y: 0 }, { x: 0, y: 0 }];
  onHold: (hand: 0 | 1, down: boolean) => void = () => {};
  onKey: (k: 'pause' | 'feed' | `bait${number}`) => void = () => {};
  onMenu: (a: MenuAction) => void = () => {};
  private down = new Set<string>();
  private pads: { held: boolean[]; stick: string }[] = [];

  constructor(target: Window = window) {
    target.addEventListener('keydown', this.press, { capture: true });
    target.addEventListener('keyup', this.lift, { capture: true });
    target.addEventListener('blur', () => this.reset());
  }

  private hand(h: 0 | 1): 0 | 1 {
    return this.two ? h : 0;
  }

  private press = (e: KeyboardEvent): void => {
    if (!this.playing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyP' && !e.repeat) return this.onKey('pause');
    if (e.code === 'KeyK' && !e.repeat) return this.onKey('feed');
    if (/^Digit[1-5]$/.test(e.code) && !e.repeat) return this.onKey(`bait${Number(e.code.slice(5))}`);
    if (AIM[e.code] || HOLD[e.code] !== undefined) e.preventDefault();
    if (e.repeat || this.down.has(e.code)) return;
    this.down.add(e.code);
    const h = HOLD[e.code];
    if (h !== undefined) this.onHold(this.hand(h), true);
    this.sum();
  };

  private lift = (e: KeyboardEvent): void => {
    if (!this.down.delete(e.code)) return;
    const h = HOLD[e.code];
    if (h !== undefined) this.onHold(this.hand(h), false);
    this.sum();
  };

  private sum(): void {
    for (const h of this.hands) h.x = h.y = 0;
    for (const k of this.down) {
      const a = AIM[k];
      if (!a) continue;
      const h = this.hands[this.hand(a[0])];
      h.x += a[1];
      h.y += a[2];
    }
  }

  reset(): void {
    for (const k of this.down) {
      const h = HOLD[k];
      if (h !== undefined) this.onHold(this.hand(h), false);
    }
    this.down.clear();
    this.sum();
  }

  /** Gamepads are asked once per frame: the first one is the left angler, the second one the right. */
  tick(): void {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    let n = 0;
    for (const p of pads) {
      if (!p?.connected || n > 1) continue;
      const i = n++ as 0 | 1;
      const was = (this.pads[i] ??= { held: [], stick: '' });
      const b = p.buttons.map((x) => x.pressed);
      const hit = (k: number) => !!b[k] && !was.held[k];
      const x = Math.abs(p.axes[0] ?? 0) > 0.25 ? p.axes[0]! : (b[15] ? 1 : 0) - (b[14] ? 1 : 0);
      const y = Math.abs(p.axes[1] ?? 0) > 0.25 ? p.axes[1]! : (b[13] ? 1 : 0) - (b[12] ? 1 : 0);
      if (this.playing) {
        const h = this.hands[this.hand(i)];
        if (x || y || was.stick) {
          h.x = x;
          h.y = y;
        }
        was.stick = x || y ? 'on' : '';
        for (const k of [0, 7]) if (!!b[k] !== !!was.held[k]) this.onHold(this.hand(i), !!b[k]);
        if (hit(9) || hit(1)) this.onKey('pause');
        if (hit(3)) this.onKey('feed');
      } else {
        if (hit(0)) this.onMenu('press');
        if (hit(1)) this.onMenu('back');
        const way = Math.abs(x) > 0.55 ? (x > 0 ? 'right' : 'left') : Math.abs(y) > 0.55 ? (y > 0 ? 'down' : 'up') : '';
        if (way && way !== was.stick) this.onMenu(way);
        was.stick = way;
      }
      was.held = b;
    }
  }
}
