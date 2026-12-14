import * as T from "three";
import { model } from "./models";
import type { Item } from "../core/types";
import type { FoodStyle } from "../data/foods";
import { Physics3D } from "./Physics3D";
import { scaleOf } from "./profile";
export const span = 14.85;
export function cameraForBoard() {
  const cam = new T.OrthographicCamera(
    -span / 2,
    span / 2,
    span / 2,
    -span / 2,
    0.1,
    65,
  );
  cam.position.set(0, 28, 10.8);
  cam.lookAt(0, 1.18, 0);
  cam.updateMatrixWorld();
  return cam;
}
export type Actor = ReturnType<typeof model>;
export function place(
  actor: Actor,
  world: Physics3D,
  item: Item,
  style: FoodStyle,
  time: number,
  active = false,
) {
  const b = world.bodies.get(item.id)!;
  actor.root.position.copy(b.position);
  actor.root.quaternion.copy(b.quaternion);
  actor.root.scale.setScalar(scaleOf(item.foodType));
  actor.pose(style, time + item.id * 2.31, active);
  actor.root.updateMatrixWorld();
}
// Render batching never changes selection geometry. Intersect the corresponding visible source meshes.
export class Board {
  actors = new Map<number, Actor>();
  camera = cameraForBoard();
  ray = new T.Raycaster();
  constructor(
    public physics: Physics3D,
    public items: Item[],
    public rim?: T.Mesh,
  ) {}
  sync(style: FoodStyle, t: number, selected?: number, toss = false) {
    for (const item of this.items) {
      if (!this.physics.bodies.has(item.id)) continue;
      let a = this.actors.get(item.id);
      if (!a) {
        a = model(item.foodType);
        this.actors.set(item.id, a);
        for (const mesh of a.parts) mesh.userData.id = item.id;
      }
      place(a, this.physics, item, style, t, selected === item.id || toss);
    }
  }
  hit(x: number, y: number) {
    this.ray.setFromCamera(new T.Vector2(x, y), this.camera);
    const candidates: T.Mesh[] = [];
    for (const item of this.items) {
      const a = this.actors.get(item.id);
      if (
        !a ||
        !this.physics.bodies.has(item.id) ||
        this.ray.ray.distanceSqToPoint(a.root.position) > 10
      )
        continue;
      candidates.push(...(a.bird.visible ? a.parts : [a.food]));
    }
    if (this.rim) candidates.push(this.rim);
    return this.ray.intersectObjects(candidates, false)[0]?.object.userData
      .id as number | undefined;
  }
  point(item: Item) {
    return this.actors.get(item.id)!.root.position.clone().project(this.camera);
  }
  visible(item: Item, tries = 17) {
    const center = this.point(item);
    for (let i = 0; i < tries; i++) {
      const r = 0.029 * Math.sqrt(i),
        x = center.x + Math.sin(i * 2.4) * r,
        y = center.y + Math.cos(i * 2.4) * r;
      if (Math.max(Math.abs(x), Math.abs(y)) < 1 && this.hit(x, y) === item.id)
        return { x, y };
    }
  }
}
