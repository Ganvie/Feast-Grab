import {
  Body,
  Box,
  ConvexPolyhedron,
  Sphere,
  Vec3,
  World,
  SAPBroadphase,
  GSSolver,
} from "cannon-es";
import type { Level } from "../data/levels";
import type { Item } from "../core/types";
import { profiles, radius, rimPoint, scaleOf } from "./profile";
const { sin, cos, PI, hypot } = Math;
export const step = 1 / 60;
const up = new Vec3(0, 1, 0);

// Chamfered support prism for rolls and nigiri. The corners follow the curved rice bed.
function prism(x: number, y: number, z: number) {
  const rim = [
    [0.68, 1],
    [1, 0.72],
    [1, -0.72],
    [0.68, -1],
    [-0.68, -1],
    [-1, -0.72],
    [-1, 0.72],
    [-0.68, 1],
  ];
  const vertices = [-y, y].flatMap((h) =>
    rim.map(([i, j]) => new Vec3(i * x, h, j * z)),
  );
  const faces = [
    rim.map((_, i) => 7 - i),
    rim.map((_, i) => i + 8),
    ...rim.map((_, i) => {
      const next = (i + 1) % 8;
      return [i, next, next + 8, i + 8];
    }),
  ];
  return new ConvexPolyhedron({ vertices, faces });
}
function piece(item: Item, flat: boolean) {
  const type = item.foodType,
    [x, y, z] = profiles[type].map((n) => n * scaleOf(type));
  const b = new Body({
    mass: 1,
    linearDamping: 0.39,
    angularDamping: 0.66,
    sleepSpeedLimit: 0.36,
    sleepTimeLimit: 0.32,
    fixedRotation: flat,
  });
  // Convex sections carry the weight. Rings keep a central aperture, skewers have rounded ends.
  const ball = (r: number, dx = 0, dz = 0) =>
    b.addShape(new Sphere(r), new Vec3(dx, 0, dz));
  if ([6, 19].includes(type)) {
    for (let i = 0; i < 6; i++)
      ball(y, (x - y) * sin((i * PI) / 3), (z - y) * cos((i * PI) / 3));
  } else if ([4, 10].includes(type)) ball(x);
  else if ([1, 12, 13, 14, 15].includes(type)) {
    for (const k of [-1, 0, 1])
      ball(Math.min(x, y) * (k && type === 14 ? 0.87 : 1), 0, k * (z - y));
  } else if ([5, 11, 16, 18].includes(type)) {
    b.addShape(prism(x * 0.94, y * 0.92, z * 0.94));
  } else {
    const round = [0, 2, 3, 8, 9, 20, 21].includes(type);
    b.addShape(
      new Box(
        new Vec3(
          x * (round ? 0.74 : 0.94),
          y * 0.96,
          z * (round ? 0.74 : 0.92),
        ),
      ),
    );
    if (round) ball(Math.min(x, y * 1.07));
    if (type === 7 || type === 17) ball(y, 0, z - y);
  }
  // A small upper-front lobe protects the shoulder, never reaching below the food.
  if (!flat && ![6, 19].includes(type))
    b.addShape(new Sphere(0.275), new Vec3(0, 0.27, z * 0.98));
  return b;
}
export class Physics3D {
  readonly world = new World({
    gravity: new Vec3(0, -22, 0),
    allowSleep: true,
  });
  readonly bodies = new Map<number, Body>();
  private queue: { item: Item; time: number; index: number }[] = [];
  private activeUntil = 0;
  private frame = 0;
  private flat: boolean;
  private peak = 0;
  constructor(
    readonly level: Level,
    items: Item[],
    readonly seed: number,
  ) {
    this.flat = level.layers === 0;
    const world = this.world;
    world.broadphase = new SAPBroadphase(world);
    (world.solver as GSSolver).iterations = 7;
    Object.assign(world.defaultContactMaterial, {
      friction: 0.37,
      restitution: 0.065,
      contactEquationStiffness: 1e6,
      contactEquationRelaxation: 4,
    });
    const base = new Body();
    base.addShape(new Box(new Vec3(12, 1, 12)), new Vec3(0, -1, 0));
    world.addBody(base);
    for (let i = 0; i < 20; i++) {
      const a = rimPoint(level.theme, (i * PI) / 10, radius + 0.35),
        b = rimPoint(level.theme, ((i + 1) * PI) / 10, radius + 0.35);
      const wall = new Body({
        position: new Vec3((a.x + b.x) / 2, 10, (a.z + b.z) / 2),
      });
      wall.addShape(
        new Box(new Vec3(hypot(a.x - b.x, a.z - b.z) / 2 + 0.18, 11, 0.35)),
      );
      wall.quaternion.setFromAxisAngle(up, -Math.atan2(b.z - a.z, b.x - a.x));
      world.addBody(wall);
    }
    items.forEach((item, index) =>
      this.queue.push({
        item,
        index,
        time: this.flat
          ? index * 2
          : Math.floor(index / 3) * 3 + Math.floor(item.layer * 0.12),
      }),
    );
    this.activeUntil = this.queue.at(-1)!.time + (this.flat ? 46 : 93);
  }
  get ready() {
    return !this.queue.length && this.frame >= this.activeUntil;
  }
  get sleeping() {
    return (
      this.ready &&
      [...this.bodies.values()].every((b) => b.sleepState === Body.SLEEPING)
    );
  }
  private drop(item: Item, index: number, returned = false) {
    const b = piece(item, this.flat),
      k = this.level.hell ? this.level.layers / 100 : 0;
    const slot = (item.id - 1) % 6;
    const a = this.flat ? (slot * PI) / 3 : this.seed * 0.732 + index * 2.4;
    let x = 3.75 * sin(a),
      z = 3.75 * cos(a),
      y = 1.6;
    if (!this.flat) {
      // Choose the lowest free entry band near the desired azimuth, avoiding vertical chains.
      let cost = Infinity;
      for (let i = 0; i < 19; i++) {
        const ring = i < 12 ? 12 : 6;
        const angle = this.seed * 0.732 + (i * 2 * PI) / ring;
        const r = (i === 18 ? 0 : i < 12 ? 4.69 : 2.5) * (1 - 0.17 * k);
        const px = r * sin(angle),
          pz = r * cos(angle) * (this.level.theme === 3 ? 0.86 : 1);
        let top = 0;
        for (const other of this.bodies.values()) {
          const p = other.position;
          if ((px - p.x) ** 2 + (pz - p.z) ** 2 < 4.4) top = Math.max(top, p.y);
        }
        const score = top - 0.28 * cos(angle - a) + 0.05 * k * r;
        if (score < cost) {
          x = px;
          z = pz;
          y = Math.max(4.1 + k * 1.5, top + 2.2);
          cost = score;
        }
      }
    }
    b.position.set(x, y, z);
    b.quaternion.setFromEuler(
      0,
      this.flat ? -0.88 : sin(a * 35) * 1.7 - 0.35,
      0,
    );
    if (!this.flat) {
      if (this.level.id === 1 && item.id > 18) {
        b.quaternion.setFromEuler(0, 1.04 + 0.41 * cos(a * 8), 0);
      }
      b.velocity.set(-0.24 * x, -5.3, -0.24 * z);
      b.angularVelocity.set(sin(a) * 0.43, cos(a * 3), sin(a * 9) * 0.54);
    }
    this.world.addBody(b);
    this.bodies.set(item.id, b);
    if (returned)
      this.activeUntil = Math.max(this.activeUntil, this.frame + 30);
  }
  tick() {
    while (this.queue.length && this.queue[0].time <= this.frame) {
      const { item, index } = this.queue.shift()!;
      this.drop(item, index);
    }
    if (this.ready && !this.world.hasActiveBodies && this.sleeping) return;
    this.frame++;
    const q = this.level.hell ? this.level.layers / 100 : 0;
    this.peak = 0;
    for (const b of this.bodies.values()) {
      const p = b.position;
      this.peak = Math.max(p.y, this.peak);
      if (b.sleepState === Body.SLEEPING || this.flat) continue;
      const r = hypot(p.x, p.z);
      const force = (2.6 + 3.6 * q) / Math.max(r, 2);
      b.force.set(-p.x * force, 0, -p.z * force);
      // A low centre of mass gives a gentle righting moment while the pile rolls.
      const axis = b.quaternion.vmult(up);
      const righting = this.level.id === 1 ? 5.5 : 2.4;
      b.torque.x -= axis.z * righting;
      b.torque.z += axis.x * righting;
    }
    this.world.step(step);
  }
  get height() {
    return this.peak;
  }
  remove(id: number) {
    const b = this.bodies.get(id);
    if (!b) return;
    this.world.removeBody(b);
    this.bodies.delete(id);
    for (const n of this.bodies.values()) {
      const p = n.position;
      if (
        hypot(p.x - b.position.x, p.z - b.position.z) < 3.8 &&
        p.y > b.position.y - 1.9
      )
        n.wakeUp();
    }
  }
  restore(items: Item[]) {
    items.forEach((item, i) =>
      this.drop(item, this.flat ? (item.id - 1) % 6 : this.frame + i, true),
    );
  }
  toss(seed: number) {
    for (const [id, b] of this.bodies) {
      const a = (seed + id) * 2.4;
      b.wakeUp();
      const lift = 7.8 + 1.6 * cos(a);
      b.applyImpulse(
        new Vec3(
          this.flat ? 0 : sin(a) * 2.9,
          lift,
          this.flat ? 0 : cos(a) * 2.9,
        ),
        new Vec3(0.41 * cos(a), 0, 0.37 * sin(a)),
      );
      if (this.flat) b.angularVelocity.set(0, 5 * sin(a), 0);
    }
    this.activeUntil = Math.max(this.activeUntil, this.frame + 95);
  }
}
