import { expect, it } from "vitest";
import * as T from "three";
import { foods } from "../src/data/foods";
import { model } from "../src/engine3d/models";

it.each(foods.map(([name], i) => ({ name, i })))(
  "$name has a shared food mesh and seven independently moving joints",
  ({ i }) => {
    const a = model(i),
      copy = model(i);
    expect(Object.keys(a.joints)).toEqual([
      "neck",
      "head",
      "jaw",
      "wingL",
      "wingR",
      "footL",
      "footR",
    ]);
    expect(a.joints.jaw.parent).toBe(a.joints.head);
    expect(a.joints.head.parent).toBe(a.joints.neck);
    expect(a.joints.neck.geometry).toBe(copy.joints.neck.geometry);
    a.pose("goose", 0);
    const before = Object.values(a.joints).map((j) => j.quaternion.clone());
    a.pose("goose", 0.41, true, 1);
    Object.values(a.joints).forEach((j, n) =>
      expect(j.quaternion.equals(before[n])).toBe(false),
    );
    for (const m of a.parts)
      expect(Number.isFinite(m.geometry.boundingSphere!.radius)).toBe(true);
    a.pose("cartoon", 0);
    expect(a.food.material).toBeInstanceOf(T.MeshToonMaterial);
    expect(a.bird.visible).toBe(false);
    a.pose("model3d", 0);
    expect(a.food.geometry).toBe(copy.food.geometry);
    expect(a.bird.visible).toBe(false);
    expect(a.food.material).toBeInstanceOf(T.MeshStandardMaterial);
  },
);
it.each([6, 8, 19])("hole in type %i transmits a vertical ray", (i) => {
  const a = model(i);
  a.root.updateMatrixWorld();
  const ray = new T.Raycaster(new T.Vector3(0, 4, 0), new T.Vector3(0, -1, 0));
  expect(ray.intersectObjects(a.parts, false)).toHaveLength(0);
  ray.ray.origin.x = 0.79;
  expect(ray.intersectObject(a.food, false).length).toBeGreaterThan(0);
});
