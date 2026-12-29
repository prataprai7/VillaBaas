import {
  Camera,
  createView,
  decodeHeights,
  drawnPeakHeights,
  projectPoint,
  Terrain,
  TerrainScene,
  View,
} from "./terrain-scene";

export interface MapLabel {
  id: string;
  kind: "peak" | "place" | "villa";
  element: HTMLElement;
  x: number;
  y: number;
  z: number;
  visible: boolean;
  selected?: boolean;
}

export type CameraGoal = Omit<Camera, "lift"> & {
  /** 1 leaves room for the text on the left, 0 doesn't. */
  shift: number;
};

interface Rect { left: number; right: number; top: number; bottom: number }

interface Options {
  box: HTMLElement;
  /** Text that names on the map must not cover. */
  avoid: HTMLElement[];
  /** Height of the row of cards at the bottom. */
  cards: HTMLElement;
  onHour: (hour: number) => void;
  onNight: (night: boolean) => void;
  onArrived: () => void;
}

const FLIGHT_SECONDS = 4.2;
const FIRST_HOUR = 6.15;
const LAST_HOUR = 8;
/** The flight starts low over the hills west of the capital. */
const START: Camera = { x: -0.95, y: 0.1, z: -0.55, distance: 0.75, yaw: 0.55, pitch: 0.17, lift: 0 };
/** Shape of the design's map. Narrower screens move the camera back to show the same land. */
const DESIGN_ASPECT = 1.71;

const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const overlaps = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** Draws the map, moves its camera and keeps the names on it from covering each other. */
export class MapController {
  private scene: TerrainScene | null = null;
  private readonly canvas = document.createElement("canvas");
  private readonly heights: Uint16Array;
  private readonly peakHeights: number[];
  private readonly calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly weak = innerWidth <= 760;
  private readonly observers: { disconnect: () => void }[] = [];

  private labels: MapLabel[] = [];
  private close = false; // looking at one place or villa
  private camera: CameraGoal = { x: 0, y: 0.03, z: 0, distance: 1, yaw: 0, pitch: 0.5, shift: 0 };
  private goal: CameraGoal = { ...this.camera };
  private flight = this.calm ? 1 : 0;
  private hour = this.calm ? LAST_HOUR : FIRST_HOUR;
  private hourChosen = this.calm;
  private night = false;
  private turn = 0;
  private turnGoal = 0;

  private visible = false;
  private seen = false;
  private running = false;
  private dirty = true;
  private destroyed = false;
  private lastFrame = 0;
  private frames = 0;
  private sharpness = 1;
  private slowness = { frames: 0, time: 0 };

  constructor(private terrain: Terrain, private options: Options) {
    const heights = decodeHeights(terrain.heights);
    this.peakHeights = drawnPeakHeights(terrain, heights);
    this.heights = heights;
  }

  async start() {
    const { box } = this.options;
    box.prepend(this.canvas);
    const scene = await TerrainScene.create(this.canvas, this.terrain, this.heights, this.weak);
    if (this.destroyed) return scene.dispose();
    this.scene = scene;
    this.listen();
    this.wake();
  }

  peakPoint(index: number) {
    const peak = this.terrain.peaks[index];
    return { x: peak.x, y: this.peakHeights[index] + 0.008, z: peak.z };
  }

  setLabels(labels: MapLabel[], close: boolean) {
    this.labels = labels;
    this.close = close;
    this.wake();
  }

  lookAt(goal: CameraGoal) {
    this.goal = goal;
    this.turnGoal = 0;
    if (this.flight === 0 && !this.seen) this.camera = { ...goal };
    this.wake();
  }

  setHour(hour: number) {
    this.hour = hour;
    this.hourChosen = true;
    this.wake();
  }

  destroy() {
    this.destroyed = true;
    this.visible = false;
    this.observers.forEach((o) => o.disconnect());
    this.scene?.dispose();
    this.canvas.remove();
  }

  private listen() {
    const { box } = this.options;
    const onSight = new IntersectionObserver(
      (entries) => {
        const last = entries[entries.length - 1];
        this.visible = last.isIntersecting;
        if (last.intersectionRatio >= 0.3) this.seen = true;
        if (this.visible) this.wake();
      },
      { threshold: [0, 0.1, 0.3] }
    );
    onSight.observe(box);
    const onSize = new ResizeObserver(() => this.wake());
    onSize.observe(box);
    this.observers.push(onSight, onSize);

    let drag: { x: number; turn: number } | null = null;
    this.canvas.addEventListener("pointerdown", (event) => {
      drag = { x: event.clientX, turn: this.turnGoal };
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener("pointermove", (event) => {
      if (!drag) return;
      this.turnGoal = clamp(drag.turn - ((event.clientX - drag.x) / box.clientWidth) * 2.2, -1.3, 1.3);
      this.wake();
    });
    const release = () => { drag = null; };
    this.canvas.addEventListener("pointerup", release);
    this.canvas.addEventListener("pointercancel", release);
  }

  private wake() {
    this.dirty = true;
    if (!this.visible || this.running || !this.scene) return;
    this.running = true;
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    if (!this.visible || this.destroyed) {
      this.running = false;
      return;
    }
    const gap = now - this.lastFrame;
    this.lastFrame = now;
    this.frames++;
    this.watchSpeed(gap);

    const moving = this.move(Math.min(0.05, gap / 1000));
    // The mist drifts slowly, unless the device is weak or the visitor asked for less motion.
    const drifting = !this.calm && !this.weak && this.sharpness === 1;
    if (moving || this.dirty || (drifting && this.frames % 3 === 0)) {
      this.dirty = false;
      this.draw(now / 1000);
    }
    if (moving || drifting || this.dirty) requestAnimationFrame(this.frame);
    else this.running = false;
  };

  /** Slow computers get fewer pixels before they get fewer frames. */
  private watchSpeed(gap: number) {
    if (gap > 400 || document.hidden) return;
    this.slowness.frames++;
    this.slowness.time += gap;
    if (this.slowness.frames < 50) return;
    if (this.slowness.time / 50 > 30 && this.sharpness > 0.5) {
      this.sharpness = Math.max(0.5, this.sharpness * 0.8);
      this.dirty = true;
    }
    this.slowness = { frames: 0, time: 0 };
  }

  /** Moves everything one step towards where it should be. True while something still moves. */
  private move(seconds: number): boolean {
    if (this.flight < 1 && this.seen) {
      this.flight = Math.min(1, this.flight + seconds / FLIGHT_SECONDS);
      if (smooth(this.flight) > 0.6) this.options.onArrived();
    } else if (this.flight === 1 && this.calm) {
      this.options.onArrived();
    }

    const step = this.calm ? 1 : Math.min(1, (1 - Math.exp(-seconds * 2.6)) * 1.1);
    let left = 0;
    for (const key of Object.keys(this.goal) as (keyof CameraGoal)[]) {
      const difference = this.goal[key] - this.camera[key];
      this.camera[key] += difference * step;
      left = Math.max(left, Math.abs(difference));
    }
    this.turn += (this.turnGoal - this.turn) * (this.calm ? 1 : Math.min(1, seconds * 7));

    if (!this.hourChosen) {
      const hour = mix(FIRST_HOUR, LAST_HOUR, smooth(this.flight));
      if (Math.abs(hour - this.hour) > 0.004) {
        this.hour = hour;
        this.options.onHour(hour);
      }
    }
    return (this.seen && this.flight < 1) || left > 4e-4 || Math.abs(this.turnGoal - this.turn) > 1e-3;
  }

  private draw(seconds: number) {
    if (!this.scene) return;
    const { box } = this.options;
    const width = box.clientWidth;
    const height = box.clientHeight;
    const aspect = width / height;
    const arrived = smooth(this.flight);

    const { shift, ...to } = this.camera;
    const narrow = clamp(DESIGN_ASPECT / aspect, 1, 2.2);
    const wide = aspect > 1.2;
    const camera: Camera = { ...to, lift: 0 };
    camera.distance *= this.close ? 1 : narrow;
    for (const key of ["x", "y", "z", "distance", "yaw", "pitch"] as const) {
      camera[key] = mix(START[key], camera[key], arrived);
    }
    camera.distance *= 1 + 0.5 * Math.sin(arrived * Math.PI) * (1 - arrived);
    camera.yaw += this.turn;
    camera.lift = 0.1 * (wide ? shift : 0.2) * camera.distance * arrived;
    if (wide) camera.x -= 0.07 * shift * arrived * camera.distance;

    const view = createView(camera, aspect);
    const fog = mix(0.36, 0.42, arrived) / clamp(camera.distance * 1.2, 0.55, 1) / (this.close ? 1 : narrow);
    this.scene.resize(width, height, Math.min(devicePixelRatio || 1, 1.8) * this.sharpness);
    const light = this.scene.draw(view, this.hour, this.calm ? 0 : seconds % 1000, fog);

    if (light.night > 0.45 !== this.night) {
      this.night = !this.night;
      this.options.onNight(this.night);
    }
    this.placeLabels(view, width, height, arrived > 0.8);
  }

  /** Names step up on a longer line until none of them overlap. */
  private placeLabels(view: View, width: number, height: number, arrived: boolean) {
    const box = this.options.box.getBoundingClientRect();
    const taken: Rect[] = this.options.avoid.map((element) => {
      const r = element.getBoundingClientRect();
      return { left: r.left - box.left - 8, right: r.right - box.left + 8, top: r.top - box.top - 8, bottom: r.bottom - box.top + 8 };
    });
    const floor = height - this.options.cards.offsetHeight;
    const hide = (label: MapLabel, hidden: boolean) => label.element.classList.toggle("vk-map-hidden", hidden);

    const spots = this.labels
      .map((label) => ({ label, ...projectPoint(view, [label.x, label.y, label.z], width, height) }))
      .sort((a, b) => Number(b.label.selected ?? false) - Number(a.label.selected ?? false) || b.top - a.top);

    for (const { label, left, top, inFront } of spots.filter((s) => s.label.kind === "peak")) {
      const rect = { left: left - 60, right: left + 60, top: top - 44, bottom: top };
      const shown =
        arrived && label.visible && inFront && left > 60 && left < width - 60 && top > 50 && top < height * 0.75 &&
        !taken.some((other) => overlaps(other, rect));
      hide(label, !shown);
      if (!shown) continue;
      taken.push(rect);
      label.element.style.transform = `translate(${left}px, ${top}px) translate(-50%, -100%)`;
    }

    for (const { label, left, top, inFront } of spots.filter((s) => s.label.kind !== "peak")) {
      if (!arrived || !label.visible || !inFront) {
        hide(label, true);
        continue;
      }
      const half = (label.element.firstElementChild as HTMLElement).offsetWidth / 2 + 2;
      // A place outside the picture gets its name at the edge, without a line.
      const outside = left < 14 || left > width - 14 || top > floor - 4;
      if (outside && this.close) {
        hide(label, true);
        continue;
      }
      const x = clamp(left, half + 8, Math.max(half + 8, width - half - 8));
      const y = outside ? clamp(top, height * 0.4, floor - 30) : top;
      let line = outside ? -20 : 30;
      let tries = 0;
      let rect: Rect;
      do {
        rect = { left: x - half, right: x + half, top: y - line - 40, bottom: y - line + 2 };
        if (!taken.some((other) => overlaps(other, rect))) break;
        line += outside ? 44 : 22;
      } while (++tries < 14);

      const noRoom = tries >= 14 || rect.top < 8;
      hide(label, noRoom && !label.selected);
      if (noRoom && !label.selected) continue;
      taken.push(rect);

      const { style, classList } = label.element;
      classList.toggle("vk-map-pin-edge", outside);
      style.transform = `translate(${(outside ? x : left).toFixed(1)}px, ${(outside ? y - line : y).toFixed(1)}px)`;
      style.setProperty("--line", `${outside ? 0 : line}px`);
      style.setProperty("--aside", `${outside ? 0 : (x - left).toFixed(1)}px`);
      style.zIndex = String(30 - tries);
    }
  }
}
