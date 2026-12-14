import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const styles = [
  "软陶圆润",
  "釉面手办",
  "写实美食 Q 版",
  "动画雕塑",
  "经典白鹅融食款",
];
export const dishes = [
  "叉烧包大鹅",
  "蛋挞大鹅",
  "三文鱼寿司大鹅",
  "脆皮烧鹅王",
];
export type XYZ = [number, number, number];
type Finish = "base" | "wet" | "gold" | "ink" | "light";
export const tau = 2 * Math.PI;
export const power = (x: number, p: number) => Math.sign(x) * Math.abs(x) ** p;
export const mix = (a: string, b: string, t: number) =>
  new T.Color(a).lerp(new T.Color(b), T.MathUtils.clamp(t, 0, 1));

// Tileable grain. Mipmaps keep C's pastry pores and
// speckled roast glaze stable when viewed at dock scale.
function grain() {
  const size = 256,
    data = new Uint8Array(size * size * 4);
  let seed = 675;
  for (let i = 0; i < size * size; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    const v = seed / 4294967296;
    data.set(
      [255 - 37 * v * v, 255 - 64 * v * v, 255 - 76 * v * v, 255],
      i * 4,
    );
  }
  const texture = new T.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipMapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
export const pores = grain();
const materials = new Map<string, T.Material>();
function paint(style: number, finish: Finish, food: boolean) {
  const key = style + finish + (food ? "food" : "");
  const saved = materials.get(key);
  if (saved) return saved;
  const vertexColors = true;
  let mat: T.Material;
  if (finish === "light") mat = new T.MeshBasicMaterial({ vertexColors });
  else if (finish === "gold")
    mat = new T.MeshStandardMaterial({
      vertexColors,
      metalness: 0.76,
      roughness: 0.2,
      envMapIntensity: 1.65,
    });
  else if (finish === "ink")
    mat = new T.MeshStandardMaterial({
      vertexColors,
      roughness: 0.24,
      envMapIntensity: 0.35,
    });
  else if (style === 4)
    mat = new T.MeshStandardMaterial({
      vertexColors,
      roughness: finish === "wet" ? 0.29 : 0.39,
      envMapIntensity: 0.83,
    });
  else if (style === 3) {
    const ramp = new T.DataTexture(
      new Uint8Array([42, 80, 165, 235, 255]),
      5,
      1,
      T.RedFormat,
    );
    ramp.needsUpdate = true;
    mat = new T.MeshToonMaterial({ vertexColors, gradientMap: ramp });
  } else if (style === 1)
    mat = new T.MeshPhysicalMaterial({
      vertexColors,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.3,
    });
  else
    mat = new T.MeshStandardMaterial({
      vertexColors,
      roughness:
        finish === "wet"
          ? style === 0
            ? 0.48
            : 0.23
          : style === 0
            ? 0.9
            : 0.59,
      envMapIntensity: style === 0 ? 0.35 : 0.75,
    });
  if (food && mat instanceof T.MeshStandardMaterial) {
    mat.map = pores;
    mat.bumpMap = pores;
    mat.bumpScale = finish === "wet" ? 0.005 : 0.011;
  }
  materials.set(key, mat);
  return mat;
}

const rim = new T.ShaderMaterial({
  side: T.BackSide,
  vertexShader: `void main(){
 vec4 p = modelViewMatrix * vec4(position,1.);
 p.xy += normalize(normalMatrix * normal).xy*.052;
 p.z -= 4.;
 gl_Position = projectionMatrix*p;
 }`,
  fragmentShader: `void main(){
 gl_FragColor=vec4(1.,.58,.018,1.);
 #include <colorspace_fragment>
 }`,
});

export function pivot(name: string, parent: T.Group, at: XYZ) {
  const group = new T.Group();
  group.name = name;
  group.position.set(...at);
  parent.add(group);
  return group;
}

// Wrapped horizontal rows, running from the underside up and over the silhouette.
export function surface(
  columns: number,
  rows: number,
  sample: (angle: number, row: number) => [...XYZ, T.ColorRepresentation],
) {
  const positions: number[] = [],
    indices: number[] = [],
    colors: number[] = [];
  const color = new T.Color();
  for (let j = 0; j <= rows; j++)
    for (let i = 0; i < columns; i++) {
      const [x, y, z, c] = sample((i * tau) / columns, j);
      positions.push(x, y, z);
      color.set(c);
      colors.push(color.r, color.g, color.b);
      if (j < rows) {
        const a = j * columns + i,
          b = j * columns + ((i + 1) % columns);
        indices.push(a, b, a + columns, b, b + columns, a + columns);
      }
    }
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export class Sculpt {
  readonly body = new T.Group();
  private parts = new Map<T.Group, Map<Finish, T.BufferGeometry[]>>();
  constructor(
    readonly style: number,
    readonly compact = false,
  ) {}
  add(
    parent: T.Group,
    g: T.BufferGeometry,
    color?: string,
    at: XYZ = [0, 0, 0],
    rot: XYZ = [0, 0, 0],
    finish: Finish = "base",
  ) {
    if (color) {
      const rgb = new T.Color(color);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
    }
    g.deleteAttribute("uv");
    g.applyMatrix4(
      new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)),
    ).translate(...at);
    if (!g.index)
      g.setIndex(
        Array.from({ length: g.attributes.position.count }, (_, i) => i),
      );
    if (!this.parts.has(parent)) this.parts.set(parent, new Map());
    const batches = this.parts.get(parent)!;
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish)!.push(g);
  }
  oval(
    parent: T.Group,
    c: string,
    at: XYZ,
    size: XYZ,
    rot: XYZ = [0, 0, 0],
    finish: Finish = "base",
    n = 16,
  ) {
    if (this.compact) n = n <= 12 ? 5 : n <= 18 ? 7 : 10;
    this.add(
      parent,
      new T.SphereGeometry(1, n, Math.ceil(n * 0.63)).scale(...size),
      c,
      at,
      rot,
      finish,
    );
  }
  stroke(
    parent: T.Group,
    c: string,
    pts: XYZ[],
    radius: number,
    finish: Finish = "base",
  ) {
    const path = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
    this.add(
      parent,
      new T.TubeGeometry(
        path,
        pts.length * (this.compact ? 1 : 2),
        radius,
        this.compact ? 4 : 7,
      ),
      c,
      undefined,
      undefined,
      finish,
    );
  }
  // Bake vertex paint and static transforms within each joint. Each batch is one draw.
  bake() {
    let triangles = 0,
      batches = 0;
    const rims: T.Mesh[] = [];
    for (const [parent, parts] of this.parts)
      for (const [finish, list] of parts) {
        const geo = mergeGeometries(list);
        const food = this.style === 2 && parent === this.body;
        if (food) {
          const p = geo.attributes.position,
            uv = new Float32Array(p.count * 2);
          for (let i = 0; i < p.count; i++) {
            uv[2 * i] = 0.46 * (p.getX(i) + p.getY(i) * 0.64);
            uv[2 * i + 1] = 0.46 * (p.getZ(i) - p.getY(i) * 0.87);
          }
          geo.setAttribute("uv", new T.BufferAttribute(uv, 2));
        }
        const mesh = new T.Mesh(geo, paint(this.style, finish, food));
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
        triangles += geo.index!.count / 3;
        batches++;
        const shell = new T.Mesh(geo, rim);
        shell.visible = false;
        shell.renderOrder = 2;
        mesh.add(shell);
        rims.push(shell);
      }
    this.parts.clear();
    return { body: this.body, triangles, batches, rims };
  }
}
