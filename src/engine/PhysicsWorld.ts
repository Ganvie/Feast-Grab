import Matter from "matter-js";
import { foods } from "../data/foods";
import type { Item } from "../core/types";
const { Bodies, Body, Engine, Composite } = Matter;
export const filter = (layer: number) => ({
  category: layer < 0 ? 1 : 2 << layer,
  mask: layer < 0 ? 126 : 1 | (2 << layer),
  group: 0,
});
export class PhysicsWorld {
  private engine = Engine.create({ gravity: { x: 0, y: 0, scale: 0 } });
  private pieces: { body: Matter.Body; item: Item }[] = [];
  private carry = 0;
  constructor(items: Item[], previous: Item[]) {
    const walls = Array.from({ length: 32 }, (_, i) => {
      const a = (i * Math.PI) / 16;
      return Bodies.rectangle(
        180 + 170 * Math.cos(a),
        180 + 170 * Math.sin(a),
        24,
        40,
        { isStatic: true, angle: a, collisionFilter: filter(-1) },
      );
    });
    this.pieces = items.map((item) => {
      const from = previous.find((p) => p.id === item.id) ?? item;
      const opts = {
        collisionFilter: filter(item.layer),
        angle: from.angle,
        frictionAir: 0.11,
        restitution: 0.55,
      };
      const shape = foods[item.foodType][1];
      const body =
        shape === "stick"
          ? Bodies.rectangle(from.x, from.y, 59, 21, {
              ...opts,
              chamfer: { radius: 7 },
            })
          : shape === "roll"
            ? Bodies.rectangle(from.x, from.y, 49, 40, {
                ...opts,
                chamfer: { radius: 12 },
              })
            : Bodies.circle(from.x, from.y, 25, opts);
      Body.setVelocity(body, {
        x: Math.sin(item.id) * 5,
        y: -3 - Math.cos(item.id) * 3,
      });
      Body.setAngularVelocity(body, Math.cos(item.id) * 0.12);
      return { body, item };
    });
    Composite.add(this.engine.world, [
      ...walls,
      ...this.pieces.map((p) => p.body),
    ]);
  }
  step(dt: number, t: number) {
    this.carry += Math.min(dt, 50);
    while (this.carry >= 1000 / 60) {
      this.carry -= 1000 / 60;
      for (const { body: b, item: p } of this.pieces) {
        const v = (d: number, s: number) =>
          Math.max(-7, Math.min(7, d * 0.064 + s * 0.76));
        Body.setVelocity(b, {
          x: v(p.x - b.position.x, b.velocity.x),
          y: v(p.y - b.position.y, b.velocity.y),
        });
        Body.setAngularVelocity(
          b,
          (p.angle - b.angle) * 0.09 + b.angularVelocity * 0.72,
        );
      }
      Engine.update(this.engine, 1000 / 60);
      for (const { body: b, item: p } of this.pieces) {
        if (b.vertices.some((v) => !(Math.hypot(v.x - 180, v.y - 180) < 160))) {
          Body.setPosition(b, p);
          Body.setVelocity(b, { x: 0, y: 0 });
          Body.setAngle(b, p.angle);
          Body.setAngularVelocity(b, 0);
        }
      }
    }
    // Finish at the certified poses even when the renderer dropped frames.
    const blend = Math.min(1, (1 - t) * 4);
    return this.pieces.map(({ item: p, body: b }) => ({
      ...p,
      x: p.x + (b.position.x - p.x) * blend,
      y: p.y + (b.position.y - p.y) * blend,
      angle: p.angle + (b.angle - p.angle) * blend,
    }));
  }
}
