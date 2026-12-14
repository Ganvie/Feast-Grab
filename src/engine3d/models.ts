import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { Sculpt, surface, mix, pivot, pores } from "../showcase/sculpt";
import { face } from "../showcase/goose";
import { meal } from "./food";
import { profiles, centerOf } from "./profile";
import type { FoodStyle } from "../data/foods";
const { sin, cos, PI } = Math;
const white = "#fffefa";
const realistic = new T.MeshStandardMaterial({
  vertexColors: true,
  map: pores,
  bumpMap: pores,
  bumpScale: 0.009,
  roughness: 0.44,
});
const toon = new T.MeshToonMaterial({ vertexColors: true, color: 0xfff3ed });
const ivory = new T.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.37,
});
// A negative instance tint marks a buried item. Override its grain and vertex paint.
for (const m of [realistic, ivory, toon])
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
 #ifdef USE_COLOR
 if(vColor.r<0.0) diffuseColor.rgb=vec3(.067,.05,.086)*(1.+.17*sin(gl_FragCoord.x*.09+sin(gl_FragCoord.y*.07)*2.));
 #endif`,
    );
  };
function merge(group: T.Group) {
  const list = group.children
    .filter((o): o is T.Mesh => o instanceof T.Mesh)
    .map((o) => o.geometry);
  const geo = mergeGeometries(list);
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}
function plumage(compact: boolean) {
  const s = new Sculpt(4, compact),
    root = s.body;
  const n = compact ? 12 : 36,
    rows = compact ? 18 : 52;
  // Sweep the chest and nape in the plane normal to the spine, with a continuous radius spline.
  const spine = new T.CatmullRomCurve3(
    [
      [0, -0.414, -0.38],
      [0, -0.34, -0.17],
      [0, -0.2, -0.02],
      [0, 0.016, 0.111],
      [0, 0.237, 0.173],
      [0, 0.437, 0.159],
      [0, 0.687, 0.04],
      [0, 0.89, 0.008],
      [0, 1.104, 0.08],
      [0, 1.253, 0.214],
      [0, 1.334, 0.354],
      [0, 1.39, 0.465],
    ].map((p) => new T.Vector3(...p)),
  );
  const radii = new T.CatmullRomCurve3(
    [
      0.003, 0.325, 0.435, 0.428, 0.35, 0.257, 0.186, 0.164, 0.153, 0.162,
      0.195, 0.206,
    ].map((r, i) => new T.Vector3(i, r, 0)),
  );
  const neck = pivot("neck", root, [0, 0, 0]);
  s.add(
    neck,
    surface(n, rows, (a, j) => {
      const t = j / rows,
        p = spine.getPoint(t),
        v = spine.getTangent(t),
        r = radii.getPoint(t).y;
      return [
        r * sin(a) * (1 + 0.23 * (1 - t) ** 4),
        p.y - v.z * r * cos(a),
        p.z + v.y * r * cos(a),
        mix(white, "#d8e4f1", 0.45 * (1 - t)),
      ];
    }),
  );
  const head = pivot("head", neck, [0, 1.402, 0.463]);
  const jaw = face(s, false, head, 0.357);
  const royal = pivot("royal", neck, [0, 1.402, 0.463]);
  face(s, true, royal, 0.357);
  // Wrap the underside with a shallow, rolled edge, rising into the breast, shoulders and tail.
  s.add(
    root,
    surface(n * 2, 9, (a, j) => {
      const t = [0.001, 0.45, 0.65, 0.81, 0.93, 0.985, 1, 0.956, 0.86, 0.002][
        j
      ];
      const h = [0, 0.018, 0.063, 0.129, 0.257, 0.41, 0.55, 0.608, 0.55, 0.31][
        j
      ];
      return [
        t * sin(a),
        h * (0.82 + 0.28 * cos(a) ** 4),
        t * cos(a) * 1.14,
        mix("#c9d7e3", white, j / 5),
      ];
    }),
  );
  const plumes = pivot("tail", root, [0, 0, 0]);
  for (const side of [-1, 0, 1]) {
    s.add(
      plumes,
      surface(n, compact ? 9 : 21, (a, j) => {
        const t = j / (compact ? 9 : 21),
          r = sin(t * PI) ** 0.76 * (0.432 - 0.337 * t);
        return [
          r * sin(a) + side * (0.105 + 0.12 * t),
          0.31 + 0.34 * t + t * t * (0.73 - 0.24 * Math.abs(side)) + r * cos(a),
          -0.62 - 0.903 * t,
          mix(white, "#ccd7ed", 0.4 - 0.4 * t),
        ];
      }),
    );
  }
  for (const side of [-1, 1]) {
    const wing = pivot(side < 0 ? "wingL" : "wingR", root, [0, 0, 0]);
    s.add(
      wing,
      surface(n, compact ? 10 : 26, (a, j) => {
        const t = j / (compact ? 10 : 26),
          r = sin(PI * t) ** 0.61 * (1.32 - 0.78 * t);
        const relief = Math.max(0, cos(7 * a)) ** 4 * t * r;
        return [
          side * (0.046 + 0.12 * sin(t * PI) - 0.12 * t) +
            (0.253 * r - 0.036 * relief) * sin(a),
          -0.155 + 0.455 * t * t + (0.347 * r - 0.028 * relief) * cos(a),
          0.33 - 1.31 * t,
          mix(white, "#adc4da", relief),
        ];
      }),
    );
    const foot = pivot(side < 0 ? "footL" : "footR", root, [0, 0, 0]);
    s.oval(foot, "#f47d0f", [0, 0.08, 0], [0.11, 0.186, 0.115]);
    s.oval(foot, "#ff750d", [0, -0.045, 0.175], [0.204, 0.09, 0.275]);
    for (const j of [-1, 0, 1])
      s.oval(
        foot,
        "#ff8109",
        [j * 0.123, -0.05, 0.31 - 0.046 * Math.abs(j)],
        [0.097, 0.071, 0.193],
        [0, j * 0.33, 0],
        "base",
        10,
      );
  }
  s.bake();
  return [
    root,
    neck,
    head,
    jaw,
    royal,
    ...root.children.filter(
      (o): o is T.Group => o instanceof T.Group && o !== neck,
    ),
  ].map(merge);
}
const shared = new Map<boolean, T.BufferGeometry[]>();
const meals = new Map<number, T.BufferGeometry>();
export function model(type: number, compact = true) {
  const key = type + (compact ? 0 : 22);
  if (!meals.has(key)) meals.set(key, merge(meal(type, compact)));
  if (!shared.has(compact)) shared.set(compact, plumage(compact));
  const [x, y, z] = profiles[type];
  const long = [5, 7, 11, 12, 13, 14, 15, 16, 17, 18].includes(type);
  const root = new T.Group(),
    food: T.Mesh = new T.Mesh(meals.get(key), realistic);
  root.add(food);
  food.position.y = -centerOf(type);
  const bird = new T.Group();
  root.add(bird);
  bird.position.y = food.position.y;
  const [belly, neck, head, jaw, royal, tail, wingL, footL, wingR, footR] =
    shared.get(compact)!.map((g) => new T.Mesh(g, ivory));
  const skull = type === 21 ? royal : head;
  bird.add(belly, tail, neck, wingL, wingR, footL, footR);
  belly.scale.set(
    x * (long ? 1.116 : 1.005),
    0.645 + y * 0.58,
    z * (long ? 1.08 : 1),
  );
  if (long) {
    food.scale.set(0.94, 0.96, 0.93);
    food.position.y += 0.139;
    food.position.z = -0.07;
  }
  if ([6, 8, 19].includes(type)) belly.visible = false;
  tail.scale.set(1, 0.73 + y * 0.37, z);
  neck.add(skull);
  neck.position.set(0, 0.45 + y * 0.23, (long ? 0.925 : 0.84) * z);
  skull.position.set(0, 1.402, 0.463);
  skull.add(jaw);
  jaw.position.set(0, -0.0685, 0.303);
  for (const [side, wing, foot] of [
    [-1, wingL, footL],
    [1, wingR, footR],
  ] as const) {
    wing.position.set(
      side * x * (long ? 0.997 : 0.885),
      0.45 + y * 0.5,
      0.33 * z,
    );
    wing.scale.set(0.86, Math.min(1, 0.61 + 0.63 * y), z);
    foot.position.set(side * 0.38 * x, 0.132, 0.4 * z);
    foot.rotation.y = 0.31 * side;
  }
  const joints = { neck, head: skull, jaw, wingL, wingR, footL, footR };
  for (const [name, mesh] of Object.entries(joints)) mesh.name = name;
  const parts = [
    food,
    tail,
    ...(belly.visible ? [belly] : []),
    neck,
    skull,
    jaw,
    wingL,
    wingR,
    footL,
    footR,
  ];
  function pose(style: FoodStyle, t: number, active = false, open = 0) {
    food.material = style === "cartoon" ? toon : realistic;
    bird.visible = style === "goose";
    if (!bird.visible) return;
    const breath = sin(2.75 * t),
      beat = active ? 0.51 + 0.44 * sin(t * 25) : 0.035 + 0.03 * breath;
    neck.rotation.x = 0.033 * breath - 0.105 * open;
    skull.rotation.set(
      -0.14 + 0.03 * breath - 0.12 * open,
      0.18 + 0.11 * breath,
      0.06 * breath,
    );
    jaw.rotation.x = 0.92 * open;
    wingL.rotation.set(0.33 * beat, beat, -beat);
    wingR.rotation.set(0.33 * beat, -beat, beat);
    footL.rotation.x = (active ? 0.71 : 0.105) * sin(t * (active ? 19 : 3));
    footR.rotation.x = -footL.rotation.x;
  }
  return { root, food, bird, parts, joints, pose };
}
export function light(scene: T.Scene, size: number) {
  const key = new T.DirectionalLight(0xfff4eb, 1.98);
  key.position.set(-0.62 * size, 1.64 * size, 0.41 * size);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -size,
    right: size,
    top: size,
    bottom: -size,
    near: 0.1,
    far: size * 4,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(1024);
  key.shadow.normalBias = 0.021;
  key.shadow.bias = -0.00026;
  const back = new T.DirectionalLight(0xffeacc, 1.09);
  back.position.set(4, 3, -5);
  scene.add(key, back, new T.HemisphereLight(0xfffaff, 0xffddd7, 1.52));
  return key;
}

export function releasePool() {
  for (const g of [...meals.values(), ...[...shared.values()].flat()])
    g.dispose();
  for (const m of [realistic, ivory, toon]) m.dispose();
  pores.dispose();
}
export { T as THREE };
