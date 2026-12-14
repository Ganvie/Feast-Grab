import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { build, pose, type Model } from "./goose";
const foodScale = (id: number) => (id === 21 ? 1.18 : 1.12);

export const ids = [0, 3, 16, 21];
export const hero = -Math.PI / 4;
export const angle = 0.43;
export type Panel = { model: Model; top: boolean; food: number };
export type Controls = {
  yaw: number;
  pitch: number;
  zoom: number;
  spin: boolean;
  view: number;
  action: number;
  start: number;
};
const cache = new Map<number, Model>();
export function modelFor(style: number, food: number) {
  const id = style * 4 + food;
  if (!cache.has(id)) cache.set(id, build(style, food));
  return cache.get(id)!;
}

// Same 360-unit board, 72-unit sprite box and seven equal dock cells as GameScreen.
export function previewSize(view: number, food: number) {
  const inner = Math.min(innerWidth, 500) - 24;
  const rack = innerHeight <= 650 ? Math.min(inner, 356) : inner;
  const cell = (rack - 16 - 6 * 3) / 7;
  const clamp = T.MathUtils.clamp,
    h = innerHeight;
  const gaps = h <= 650 ? 4 : clamp(0.0125 * h, 6, 14);
  const tools = h <= 650 ? 51 : clamp(0.08 * h, 55, 76);
  const fixed =
    clamp(0.02 * h, 9, 18) +
    clamp(0.024 * h, 12, 24) +
    6 * gaps +
    42 +
    18 +
    26 +
    8 +
    clamp(0.05 * h, 33, 48) +
    16 +
    cell +
    7 +
    tools;
  const board = h <= 450 ? 260 : Math.min(inner, h - fixed);
  return view === 1 ? (board / 360) * 72 * foodScale(ids[food]) : cell;
}

export function studio(
  canvas: HTMLCanvasElement,
  controls: Controls,
  report: boolean,
  notice: (message: string) => void,
) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) {
    notice(
      "此设备无法开启 WebGL 2，请启用硬件加速或使用支持 WebGL 2 的浏览器。",
    );
    return;
  }
  const renderer = new T.WebGLRenderer({
    canvas,
    context,
    alpha: true,
    antialias: true,
  });
  renderer.toneMapping = T.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 32);
  const key = new T.DirectionalLight(0xfff5e9, 1.96);
  key.position.set(-4.5, 6, 3.5);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(report ? 1024 : 512);
  key.shadow.normalBias = 0.018;
  key.shadow.bias = -0.00035;
  key.shadow.radius = 3;
  Object.assign(key.shadow.camera, {
    left: -2.4,
    right: 2.4,
    top: 2.9,
    bottom: -1.9,
    near: 1,
    far: 13,
  });
  key.shadow.camera.updateProjectionMatrix();
  const back = new T.DirectionalLight(0xfff5e0, 1.12);
  back.position.set(2, 3, -4);
  scene.add(key, back, new T.HemisphereLight(0xf5f8ff, 0xffceb9, 0.87));
  const contact = new T.Mesh(
    new T.PlaneGeometry(3.8, 3.65),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;
 void main(){ v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec2 v;
 void main(){
 float r=length((v-.5)*2.);
 gl_FragColor=vec4(.24,.105,.06,.41*(1.-smoothstep(.13,.91,r)));
 }`,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  scene.add(contact);
  const up = new T.Vector3(0, 1, 0);
  const footprints = [contact.clone(), contact.clone()];
  scene.add(...footprints);
  let env: T.WebGLRenderTarget;
  function light() {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    const generator = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment();
    env = generator.fromScene(room, 0.02);
    room.dispose();
    generator.dispose();
    scene.environment = env.texture;
    scene.environmentIntensity = 0.32;
    renderer.autoClear = false;
  }
  light();
  let lost = false,
    frame = 0,
    previous = performance.now();
  const lostHandler = (event: Event) => {
    event.preventDefault();
    lost = true;
    env.dispose();
    key.shadow.dispose();
    key.shadow.map = null;
    notice("图形连接中断，正在恢复…");
  };
  const restored = () => {
    light();
    lost = false;
    notice("");
    resize();
  };
  canvas.addEventListener("webglcontextlost", lostHandler);
  canvas.addEventListener("webglcontextrestored", restored);
  let cells: { panel: Panel; x: number; y: number; w: number; h: number }[] =
    [];
  let panels: Panel[] = [];
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = T.MathUtils.clamp(devicePixelRatio, 1.25, 2);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (
      canvas.width !== Math.floor(rect.width * ratio) ||
      canvas.height !== Math.floor(rect.height * ratio)
    )
      renderer.setSize(rect.width, rect.height, false);
    cells = Array.from(
      canvas.parentElement!.querySelectorAll(".window"),
      (node, i) => {
        const r = node.getBoundingClientRect();
        return {
          panel: panels[i],
          x: r.x - rect.x,
          y: rect.bottom - r.bottom,
          w: r.width,
          h: r.height,
        };
      },
    );
    draw(performance.now());
  }
  function draw(now: number) {
    if (lost || !cells.length) return;
    if (controls.spin) controls.yaw -= Math.min(100, now - previous) * 0.00068;
    previous = now;
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setScissorTest(true);
    for (const { panel, x, y, w, h } of cells) {
      if (!panel || !w || !h) continue;
      const { model: m, top, food } = panel;
      pose(
        m,
        report ? 0 : now / 1000,
        controls.action,
        (now - controls.start) / 1000,
      );
      m.body.rotation.y = controls.yaw;
      scene.add(m.body);
      for (const [i, print] of footprints.entries()) {
        print.position
          .set((i ? 1 : -1) * 0.47, 0.001, food === 2 ? 0.86 : 0.69)
          .multiplyScalar(m.scale)
          .applyAxisAngle(up, controls.yaw);
        print.scale.set(0.22, 0.32, 1);
        print.rotation.order = "YXZ";
        print.rotation.y = controls.yaw;
        print.visible = m.body.position.y < 0.04;
      }
      const pitch = top ? Math.PI * 0.49 : controls.pitch;
      // Leave room for the raised head when looking from the side or back.
      const facing = Math.max(0, Math.SQRT1_2 - Math.cos(controls.yaw));
      const offset = 0.57 * facing * Math.sin(pitch);
      const target =
        ((food === 3 ? 1.13 : food === 1 ? 0.83 : 0.95) + offset) *
        Math.cos(pitch);
      camera.position.set(
        0,
        target + 10 * Math.sin(pitch),
        10 * Math.cos(pitch),
      );
      camera.lookAt(0, target, 0);
      const span = controls.view
        ? previewSize(controls.view, food)
        : Math.min(w, h * (cells.length === 1 ? 1.14 : 1.1));
      const margin = report
        ? 1
        : 1 + 0.13 * facing + 0.07 * Math.max(0, Math.sin(pitch) - 0.42);
      const units =
        (margin * (food === 3 ? 4.1 : food === 2 ? 3.55 : 3.32)) /
        span /
        controls.zoom;
      camera.left = (-w * units) / 2;
      camera.right = -camera.left;
      camera.top = (h * units) / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setViewport(x, y, w, h);
      renderer.setScissor(x, y, w, h);
      renderer.render(scene, camera);
      scene.remove(m.body);
    }
    canvas.dataset.ready = "true";
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function loop(now: number) {
    if (
      !document.hidden &&
      now - previous >= (controls.spin || now - controls.start < 1500 ? 0 : 32)
    )
      draw(now);
    frame = requestAnimationFrame(loop);
  }
  if (!report) frame = requestAnimationFrame(loop);
  return {
    show(next: Panel[]) {
      panels = next;
      resize();
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", lostHandler);
      canvas.removeEventListener("webglcontextrestored", restored);
      env.dispose();
      key.shadow.dispose();
      contact.geometry.dispose();
      contact.material.dispose();
      renderer.dispose();
    },
  };
}
