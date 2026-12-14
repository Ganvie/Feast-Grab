// Run after npm.cmd run build with node src/showcase/export.mjs.
import { chromium } from "playwright-core";
import { preview } from "vite";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const server = await preview({ preview: { host: "127.0.0.1", port: 5381 } });
const url = server.resolvedUrls.local[0] + "showcase.html";
const errors = [];
const directory = "docs/evidence/showcase";
let browser;
async function open(options) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(12000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (message) => {
    if (message.type() === "error" || message.type() === "warning")
      errors.push(message.text());
  });
  return page;
}
async function visit(page, query = "") {
  await page.goto(url + query);
  await page.waitForSelector("canvas[data-ready=true]");
  assert.equal(await page.locator("canvas").count(), 1);
  assert.equal(await page.locator(".error").count(), 0);
  assert.equal(
    await page.evaluate(() =>
      document.querySelector("canvas").getContext("webgl2").getError(),
    ),
    0,
  );
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
}
async function snapshot(page, query, name) {
  await visit(page, query);
  const png = await page.screenshot({ path: directory + "/" + name + ".png" });
  assert(png.readUInt32BE(16) >= 1600);
  // Inspect the composited Chrome pixels, including every scissored viewport.
  const painted = await page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(
      new Blob([bytes], { type: "image/png" }),
    );
    const context = new OffscreenCanvas(80, 80).getContext("2d", {
      willReadFrequently: true,
    });
    return Array.from(document.querySelectorAll(".window"), (node) => {
      const r = node.getBoundingClientRect(),
        d = devicePixelRatio;
      context.drawImage(
        image,
        r.x * d,
        r.y * d,
        r.width * d,
        r.height * d,
        0,
        0,
        80,
        80,
      );
      const pixels = context.getImageData(0, 0, 80, 80).data;
      let orange = 0;
      for (let i = 0; i < pixels.length; i += 4)
        if (pixels[i] > pixels[i + 2] + 94) orange++;
      return orange;
    });
  }, png.toString("base64"));
  assert.equal(painted.length, query.includes("style") ? 8 : 5);
  assert(
    painted.every((n) => n > 12),
    name + " has a blank panel " + painted,
  );
  console.log(
    name,
    png.readUInt32BE(16) + "x" + png.readUInt32BE(20),
    (await page.locator(".metrics").allTextContents()).slice(0, 4).join(" | "),
  );
}
async function exercise(width, height) {
  const mobile = width < 600;
  const page = await open({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
  });
  await visit(page);
  const cards = page.locator(".card");
  const press = async (name) => {
    const button = page.getByRole("button", { name, exact: true });
    if (mobile) await button.tap();
    else await button.click();
  };
  assert.equal(await cards.count(), 5);
  for (const name of ["蛋挞", "三文鱼寿司", "脆皮烧鹅王", "叉烧包"]) {
    await press(name);
    assert.equal(
      await page.locator("nav [aria-pressed=true]").innerText(),
      name,
    );
  }
  const first = page.locator(".window").first();
  await first.scrollIntoViewIfNeeded();
  const rect = await first.boundingBox(),
    x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2;
  if (mobile) {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, offsets) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: offsets.map((delta, id) => ({ x: x + delta, y, id })),
      });
    await touch("touchStart", [-14, 14]);
    await touch("touchMove", [-42, 42]);
    await touch("touchEnd", []);
    await touch("touchStart", [0]);
    await touch("touchMove", [48]);
    await touch("touchEnd", []);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 165, y + 32, { steps: 6 });
    await page.mouse.up();
    await page.mouse.wheel(0, -120);
  }
  assert.equal(await cards.count(), 5);
  await press("转台");
  await press("重置");
  assert.equal(
    await page
      .getByRole("button", { name: "转台" })
      .getAttribute("aria-pressed"),
    "false",
  );
  await press("放大 经典白鹅融食款");
  assert.equal(await cards.count(), 1);
  for (const name of [
    "金色外发光",
    "扇翼踢脚",
    "嘎！",
    "三消欢呼",
    "待机呼吸",
  ]) {
    await press(name);
    assert.equal(
      await page.locator(".actions [aria-pressed=true]").innerText(),
      name,
    );
    await page.waitForTimeout(150);
  }
  await press("静音");
  await press("嘎！");
  await press("取消静音");
  await press("返回五款对比");
  assert.equal(await cards.count(), 5);
  for (const name of ["盘面俯视", "7 格槽", "45° 英雄视角"]) {
    await press(name);
    assert.equal(
      await page.locator(".window i").count(),
      name.startsWith("45") ? 0 : 5,
    );
  }
  assert.equal(
    await page.evaluate(() =>
      document.querySelector("canvas").getContext("webgl2").getError(),
    ),
    0,
  );
  if (!mobile) {
    await page.evaluate(() => {
      const gl = document.querySelector("canvas").getContext("webgl2");
      const extension = gl.getExtension("WEBGL_lose_context");
      if (!extension) throw new Error("Chrome cannot simulate context loss");
      gl.canvas.addEventListener(
        "webglcontextlost",
        () => setTimeout(() => extension.restoreContext(), 250),
        { once: true },
      );
      extension.loseContext();
    });
    await page.locator(".error").waitFor();
    await page.locator(".error").waitFor({ state: "hidden" });
    assert.equal(
      await page.evaluate(() =>
        document.querySelector("canvas").getContext("webgl2").getError(),
      ),
      0,
    );
  }
  await page.close();
  console.log(width + "x" + height + " interactions passed");
}

try {
  await mkdir(directory, { recursive: true });
  browser = await chromium.launch({
    channel: "chrome",
    headless: true,
    args: ["--enable-unsafe-swiftshader"],
  });
  for (const viewport of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ])
    await exercise(...viewport);
  const page = await open({
    viewport: { width: 1560, height: 496 },
    deviceScaleFactor: 2,
  });
  const foods = ["bun", "tart", "sushi", "goose_king"];
  for (const [i, food] of foods.entries())
    await snapshot(page, "?compare=" + i, "compare_" + food);
  await page.setViewportSize({ width: 1280, height: 952 });
  for (const style of [
    "A_clay",
    "B_glossy",
    "C_gourmet",
    "D_toon3d",
    "E_sleek",
  ])
    await snapshot(page, "?style=" + style[0], "style_" + style);
  assert.deepEqual(errors, []);
  console.log("Chrome completed with no console or WebGL errors.");
} finally {
  await browser?.close();
  await server.close();
}
