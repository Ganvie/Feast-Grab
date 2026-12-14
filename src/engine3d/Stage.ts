import * as T from "three";
import type { Item } from "../core/types";
import type { GameRules } from "../core/GameRules";
import type { FoodStyle } from "../data/foods";
import { type Actor, Board, cameraForBoard, span } from "./Board";
import { scaleOf } from "./profile";
import { light, model, releasePool } from "./models";
import { vessel } from "./vessel";
import type { Pose } from "../engine/Feedback";

const white = new T.Color(1, 1, 1),
  dim = new T.Color(0.44, 0.42, 0.44),
  smoke = new T.Color(-1, -1, -1);
const gold = new T.Color(1, 0.58, 0.004),
  cyan = new T.Color(0.06, 1, 0.89);
export class Stage {
  scene = new T.Scene();
  camera = cameraForBoard();
  key = light(this.scene, 8.8);
  renderer: T.WebGLRenderer;
  pan: T.Mesh;
  private batches = new Map<T.BufferGeometry, T.InstancedMesh>();
  private halos: T.Mesh[] = [];
  private haloMaterial = new T.ShaderMaterial({
    uniforms: { tint: { value: gold } },
    side: T.BackSide,
    vertexShader: `void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 p.xy+=normalize(normalMatrix*normal).xy*.113;
 p.z-=.065;
 gl_Position=projectionMatrix*p;
 }`,
    fragmentShader: `uniform vec3 tint;
 void main(){ gl_FragColor=vec4(tint,1.);
 #include <colorspace_fragment>
 }`,
  });
  private guides = new T.InstancedMesh(
    new T.TorusGeometry(1.12, 0.076, 7, 48),
    new T.MeshBasicMaterial({
      color: 0x6bff48,
      depthTest: false,
      transparent: true,
    }),
    3,
  );
  private flights = new Map<number, Actor>();
  private captured = new Map<number, T.Quaternion>();
  private viewport!: DOMRect;

  private observer: ResizeObserver;
  private density = Math.max(1.25, Math.min(2, devicePixelRatio));
  private unit = 1;
  private frames = 0;
  private sample = 0;
  stats = { calls: 0, peakCalls: 0, triangles: 0, fps: 0, dpr: 0 };
  constructor(
    private canvas: HTMLCanvasElement,
    private box: HTMLElement,
    context: WebGL2RenderingContext,
    theme: number,
  ) {
    this.renderer = new T.WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: true,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.pan = vessel(theme);
    this.guides.frustumCulled = false;
    this.guides.material.depthWrite = false;
    this.scene.add(this.pan, this.guides);
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    this.observer.observe(box);
    this.resize();
  }
  resize = () => {
    const v = (this.viewport = this.canvas.getBoundingClientRect()),
      b = this.box.getBoundingClientRect();
    const u = (this.unit = b.width / span),
      cx = b.left - v.left + b.width / 2,
      cy = b.top - v.top + b.height / 2;
    Object.assign(this.camera, {
      left: -cx / u,
      right: (v.width - cx) / u,
      top: cy / u,
      bottom: (cy - v.height) / u,
    });
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(this.density);
    this.renderer.setSize(v.width, v.height, false);
    this.stats.dpr = this.density;
  };
  pick(board: Board, e: PointerEvent) {
    const b = this.box.getBoundingClientRect();
    return board.hit(
      (2 * (e.clientX - b.left)) / b.width - 1,
      1 - (2 * (e.clientY - b.top)) / b.height,
    );
  }
  private append(
    a: Actor,
    style: FoodStyle,
    color: T.Color,
    highlight = false,
  ) {
    let index = 0;
    for (const part of a.parts) {
      if (style !== "goose" && part !== a.food) continue;
      const geo = part.geometry;
      let mesh = this.batches.get(geo);
      if (!mesh) {
        mesh = new T.InstancedMesh(geo, part.material, 92);
        mesh.count = 0;
        mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.castShadow = mesh.receiveShadow = true;
        this.batches.set(geo, mesh);
        this.scene.add(mesh);
      }
      mesh.material = part.material;
      mesh.setMatrixAt(mesh.count, part.matrixWorld);
      mesh.setColorAt(mesh.count++, color);
      if (highlight) {
        let halo = this.halos[index];
        if (!halo) {
          halo = new T.Mesh(geo, this.haloMaterial);
          halo.matrixAutoUpdate = false;
          this.halos.push(halo);
          this.scene.add(halo);
        }
        halo.geometry = geo;
        halo.matrix.copy(part.matrixWorld);
        halo.matrixWorldNeedsUpdate = true;
        halo.visible = true;
        index++;
      }
    }
  }
  origin = (board: Board, item: Item): Pose => {
    const a = board.actors.get(item.id)!;
    const p = a.root.position.clone().project(this.camera);
    this.captured.set(item.id, a.root.quaternion.clone());
    return {
      x: ((1 + p.x) * this.viewport.width) / 2,
      y: ((1 - p.y) * this.viewport.height) / 2,
      size: 3.45 * this.unit * scaleOf(item.foodType),
      angle: 0,
    };
  };
  // Screen endpoints are projected onto an elevated plane of the same orthographic scene.
  fly = (
    item: Item,
    p: Pose,
    t: number,
    cheer: number,
    style: FoodStyle,
    now: number,
  ) => {
    let a = this.flights.get(item.id);
    if (!a) {
      a = model(item.foodType);
      this.flights.set(item.id, a);
    }
    const arc = 4 * t * (1 - t);
    a.root.position
      .set(
        (2 * p.x) / this.viewport.width - 1,
        1 - (2 * p.y) / this.viewport.height,
        -0.31 - 0.21 * arc,
      )
      .unproject(this.camera);
    const destination = new T.Quaternion().setFromEuler(
      new T.Euler(0.57, 0.98, p.angle),
    );
    a.root.quaternion
      .copy(this.captured.get(item.id) ?? destination)
      .slerp(destination, t);
    a.root.scale.setScalar(
      p.size / (this.unit * (style === "goose" ? 3.45 : 2.55)),
    );
    a.pose(
      style,
      now / 1000,
      t < 1 || cheer > 0,
      Math.sin(Math.PI * t) + cheer,
    );
    a.root.updateMatrixWorld();
    this.append(a, style, white);
  };
  fogged = new Set<number>();
  private fogAt = 0;
  private marked = 0;
  private fog(board: Board, now: number) {
    if (!board.physics.level.hell || !board.physics.level.layers) return;
    if (now < this.fogAt && board.items.length === this.marked) return;
    this.fogAt = now + 125;
    this.marked = board.items.length;
    this.fogged.clear();
    // Local overlap in camera space. Tall, distant piles should not darken exposed pieces.
    const pts = board.items
      .filter((i) => board.actors.has(i.id))
      .map((i) => ({
        id: i.id,
        p: board.point(i),
        y: board.actors.get(i.id)!.root.position.y,
      }));
    for (const { p, y, id } of pts) {
      let cover = 0;
      for (const other of pts) {
        if (other.y < y + 0.52 || other.p.z >= p.z) continue;
        const d = Math.hypot(other.p.x - p.x, other.p.y - p.y);
        cover += Math.max(0, 1 - d / 0.235);
      }
      if (cover >= 0.55) this.fogged.add(id);
    }
  }
  begin(
    board: Board,
    g: GameRules,
    style: FoodStyle,
    now: number,
    selected?: number,
    peek = false,
  ) {
    for (const m of this.batches.values()) m.count = 0;
    for (const h of this.halos) h.visible = false;
    this.guides.count = 0;
    this.haloMaterial.uniforms.tint.value = peek ? cyan : gold;
    const shake = g.phase === "shuffling";
    this.pan.rotation.z = shake ? 0.056 * Math.sin(now * 0.025) : 0;
    this.pan.position.y = shake ? 0.24 * Math.cos(now * 0.019) : 0;
    this.pan.position.x = shake ? 0.23 * Math.sin(now * 0.033) : 0;
    board.sync(style, now / 1000, selected, shake);
    this.fog(board, now);
    for (const item of board.items) {
      const a = board.actors.get(item.id);
      if (!a) continue;
      const active = selected === item.id;
      const tint =
        this.fogged.has(item.id) && !(active && peek)
          ? smoke
          : g.guide && !g.guided(item)
            ? dim
            : white;
      this.append(a, style, tint, active);
      if (g.guided(item) && this.guides.count < 3) {
        const mat = new T.Matrix4()
          .makeRotationFromQuaternion(this.camera.quaternion)
          .setPosition(a.root.position);
        this.guides.setMatrixAt(this.guides.count++, mat);
      }
    }
    this.guides.instanceMatrix.needsUpdate = true;
    this.guides.visible = !!this.guides.count;
  }
  render(now: number, moving: boolean) {
    for (const m of this.batches.values()) {
      m.visible = !!m.count;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
    if ((moving && this.frames % 3 === 0) || this.frames % 16 === 0)
      this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
    const { calls, triangles } = this.renderer.info.render;
    this.stats.calls = calls;
    this.stats.triangles = triangles;
    this.stats.peakCalls = Math.max(calls, this.stats.peakCalls);
    if (!this.sample) this.sample = now;
    if (++this.frames >= 45) {
      this.stats.fps = Math.round(
        (1000 * (this.frames - 1)) / (now - this.sample),
      );
      const next = T.MathUtils.clamp(
        this.density +
          (this.stats.fps < 46 ? -0.25 : this.stats.fps >= 58 ? 0.25 : 0),
        1.25,
        Math.max(1.25, Math.min(2, devicePixelRatio)),
      );
      if (next !== this.density) {
        this.density = next;
        this.resize();
      }
      this.frames = this.sample = 0;
    }
  }
  resetFlights() {
    this.flights.clear();
    this.captured.clear();
  }
  destroy() {
    this.observer.disconnect();
    for (const m of this.batches.values()) m.dispose();
    this.pan.geometry.dispose();
    (this.pan.material as T.Material).dispose();
    this.guides.dispose();
    this.guides.geometry.dispose();
    this.guides.material.dispose();
    this.key.shadow.dispose();
    this.haloMaterial.dispose();
    releasePool();
    this.renderer.dispose();
  }
}
