import { chromium } from "playwright-core";
import { createServer } from "vite";
import { mkdir, writeFile } from "node:fs/promises";
const dir = "public/icons/v2";
const server = await createServer({
  optimizeDeps: { entries: ["src/engine3d/models.ts"] },
  server: { hmr: false, host: "127.0.0.1", port: 5239 },
});
await server.listen();
let browser;
try {
  await mkdir(dir, { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage();
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.route("**/bake", (route) =>
    route.fulfill({ body: "<html></html>", contentType: "text/html" }),
  );
  await p.goto(server.resolvedUrls.local[0] + "bake");
  await p.exposeFunction("saveIcon", async (name, data) =>
    writeFile(
      dir + "/" + name + ".png",
      Buffer.from(data.split(",")[1], "base64"),
    ),
  );
  await p.evaluate(async () => {
    const { model, light, THREE: T } = await import("/src/engine3d/models.ts");

    const renderer = new T.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(256, 256);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    const scene = new T.Scene(),
      cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 30);
    light(scene, 3);
    for (let i = 0; i < 22; i++) {
      const m = model(i, false);
      scene.add(m.root);
      for (const style of ["goose", "model3d", "cartoon"]) {
        m.pose(style, 0.32);
        m.root.traverse((o) => {
          o.castShadow = o.receiveShadow = true;
        });
        const bird = style === "goose";
        cam.position.set(-8, bird ? 6.8 : 8.6, 5.4);
        cam.lookAt(0, bird ? 0.37 : 0, 0);
        cam.updateMatrixWorld();
        const bounds = new T.Box3();
        m.root.updateMatrixWorld();
        m.root.traverseVisible((o) => {
          if (!o.geometry) return;
          const mat = new T.Matrix4().multiplyMatrices(
            cam.matrixWorldInverse,
            o.matrixWorld,
          );
          const pos = o.geometry.attributes.position,
            v = new T.Vector3();
          for (let j = 0; j < pos.count; j++)
            bounds.expandByPoint(
              v.fromBufferAttribute(pos, j).applyMatrix4(mat),
            );
        });
        const c = bounds.getCenter(new T.Vector3()),
          size = bounds.getSize(new T.Vector3()),
          r = Math.max(size.x, size.y) * 0.53;
        Object.assign(cam, {
          left: c.x - r,
          right: c.x + r,
          bottom: c.y - r,
          top: c.y + r,
        });
        cam.updateProjectionMatrix();
        renderer.render(scene, cam);
        await window.saveIcon(style + "-" + i, renderer.domElement.toDataURL());
      }
      scene.remove(m.root);
    }
  });
} finally {
  await browser?.close();
  await server.close();
}
