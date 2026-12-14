import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const dir = "docs/evidence/v2";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199, hmr: false },
});
await server.listen();
const errors = [],
  metrics = [];
let browser;
try {
  await mkdir(dir, { recursive: true });
  browser = await chromium.launch({ channel: "chrome" });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.error(e.message);
    });
    p.on("console", (e) => {
      if (["warning", "error"].includes(e.type())) {
        errors.push(e.text());
        console.error(e.text());
      }
    });
    p.setDefaultTimeout(16000);
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first().tap();
    const click = (text) => p.getByText(text, { exact: true }).first().tap();
    const ready = async () => {
      await p.waitForFunction(() => window.game.g.phase === "playing");
      await p.waitForTimeout(460);
    };
    const snap = async (name) => {
      assert.deepEqual(
        await p.evaluate(() =>
          [...document.querySelectorAll("main,section,header,button,article")]
            .filter((e) => e.scrollWidth > e.clientWidth + 4)
            .map((e) => e.innerText),
        ),
        [],
        name,
      );
      if (width === 390)
        await p.screenshot({ path: dir + "/v2_" + name + ".png" });
    };
    const stats = async (label) => {
      const info = await p.evaluate(() => {
        const { g, board, stage } = window.game,
          gl = stage.renderer.getContext();
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        return {
          ...stage.stats,
          wave: g.wave,
          items: g.board.length,
          smoke: stage.fogged.size,
          height: board.physics.height,
          backend: ext
            ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
            : "unknown",
        };
      });
      console.log(width, label, info);
      assert.ok(info.calls > 0 && info.peakCalls <= 90);
      metrics.push({
        chrome: browser.version(),
        width,
        height,
        label,
        ...info,
      });
      return info;
    };
    const start = async () => {
      await p.locator("[aria-label=美食盘]").waitFor();
      await p.evaluate(async () => {
        const { games } = await import("/src/engine3d/GameEngine.ts");
        window.game = games.get(document.querySelector("canvas"));
        window.target = (want = "any") => {
          const { g, stage, board, box } = game;
          const rect = box.getBoundingClientRect();
          const rank = (i) =>
            g.dock.filter((d) => d.foodType === i.foodType).length;
          const items = g.board.filter(
            (i) =>
              (!g.guide || g.guided(i)) &&
              (want === "any" ||
                (want === "smoke" && stage.fogged.has(i.id)) ||
                (want === "king" && i.foodType === 21) ||
                (want === "unique" && !rank(i))),
          );
          items.sort(
            (a, b) =>
              rank(b) - rank(a) ||
              board.physics.bodies.get(b.id).position.y -
                board.physics.bodies.get(a.id).position.y,
          );
          for (const item of items) {
            const point = board.visible(item, 39);
            if (!point) continue;
            const x = rect.x + ((point.x + 1) * rect.width) / 2,
              y = rect.y + ((1 - point.y) * rect.height) / 2;
            if (
              board.hit(
                (2 * (Math.round(x) - rect.x)) / rect.width - 1,
                1 - (2 * (Math.round(y) - rect.y)) / rect.height,
              ) === item.id
            )
              return [x, y];
          }
          throw Error(
            "No visible " +
              want +
              " target, phase " +
              g.phase +
              " wave " +
              g.wave,
          );
        };
      });
      await ready();
    };
    const open = async (name) => {
      await p.locator("article button").filter({ hasText: name }).tap();
      await start();
    };
    const tap = async (want = "any") =>
      p.touchscreen.tap(...(await p.evaluate((w) => window.target(w), want)));
    async function clearWave(wave) {
      for (let n = 0; n < 85; n++) {
        const status = await p.evaluate(() => [game.g.wave, game.g.phase]);
        if (status[0] !== wave || status[1] === "won") return;
        assert.equal(status[1], "playing");
        await tap();
      }
      throw Error("Wave did not clear");
    }
    const leave = async () => {
      await button("暂停");
      await click("退出本局");
    };
    const tool = async (text) =>
      p.locator("button").filter({ hasText: text }).first().tap();
    const stored = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("feast-grab.v1")));
    await p.goto(server.resolvedUrls.local[0]);
    await p.getByText("开始闯关").waitFor();
    assert.equal((await stored()).foodStyle, "goose");
    const themes = await p.evaluate(
      async () => (await import("/src/data/themes.ts")).themes,
    );
    for (const { id, name } of themes) {
      await button("主题");
      await button(name);
      await p.locator("html[data-theme=" + id + "]").waitFor();
      assert.equal((await stored()).theme, id);
    }
    await button("主题");
    await button("暖心食肆");
    await click("开始闯关");
    await open("广式初体验");
    await stats("l1");
    await snap("board_l1");
    for (const style of ["model3d", "cartoon", "goose"]) {
      await button("切换美食画风");
      await p.waitForFunction(
        (s) => game.style === s && game.g.board.length === 24 && game.g.guide,
        style,
      );
    }
    for (let i = 0; i < 6; i++) await tap();
    assert.equal(await p.evaluate(() => game.g.groups), 2);
    await p.waitForTimeout(640);
    await tap();
    await tool("撤回");
    await tap();
    await tool("移出");
    await tap();
    await button("暂停");
    const poses = () =>
      p.evaluate(() => [
        game.g.left,
        game.g.dock.map((i) => i.id),
        game.g.staging.map((i) => i.id),
        [...game.board.physics.bodies.values()].map((b) => [
          ...b.position.toArray(),
          ...b.quaternion.toArray(),
        ]),
      ]);
    const before = await poses();
    for (const [name, style] of [
      ["Q 版卡通", "cartoon"],
      ["3D 立体", "model3d"],
      ["美食大鹅", "goose"],
    ]) {
      await button(name);
      await p.waitForFunction((s) => game.style === s && !game.repaint, style);
      assert.deepEqual(await poses(), before);
      for (const cell of ["[data-slot] img", "[data-stage] img"])
        assert.ok(
          (await p.locator(cell).first().getAttribute("src")).includes(style),
        );
    }
    await click("继续游戏");
    await p.locator("[data-stage]").first().tap();
    await tool("凑齐");
    await clearWave(1);
    await click("返回地图");
    assert.ok((await stored()).stars[0] > 0);
    await p.getByRole("checkbox").check();
    await open("巷口炭火");
    await p.mouse.move(...(await p.evaluate(() => target())));
    await p.waitForFunction(() => game.selected !== undefined);
    await snap("board_l7");
    await stats("l7");
    await tool("颠勺");
    await p.waitForFunction(
      () =>
        game.g.phase === "shuffling" &&
        [...game.board.physics.bodies.values()].some(
          (b) => b.angularVelocity.length() > 1,
        ),
    );
    await ready();
    assert.equal(await p.evaluate(() => game.g.tools.shuffle), 0);
    await p.evaluate(() => {
      const gl = game.stage.renderer.getContext();
      window.ext = gl.getExtension("WEBGL_lose_context");
      ext.loseContext();
    });
    await p.getByRole("alert").waitFor();
    const paused = await poses();
    await p.evaluate(() => ext.restoreContext());
    await p.getByRole("alert").waitFor({ state: "hidden" });
    assert.deepEqual(await poses(), paused);
    await click("继续游戏");
    await tap();
    await p.waitForSelector("[data-slot] img", { state: "attached" });
    await clearWave(1);
    await ready();
    await clearWave(2);
    await click("返回地图");
    await open("烧鹅压轴宴");
    for (let wave = 1; wave <= 3; wave++) {
      await clearWave(wave);
      await ready();
    }
    await p.evaluate(() => target("king"));
    await stats("l15");
    await snap("board_l15");
    for (let i = 0; i < 7; i++) await tap("unique");
    await p.getByText("暂存槽满了").waitFor();
    await tool("复活一次");
    assert.equal(await p.locator("[data-slot] img").count(), 4);
    await leave();
    await button("首页");
    for (const layers of [0, 10, 100]) {
      await click("地狱模式");
      const slider = p.getByRole("slider");
      if (layers === 0) {
        assert.equal(await slider.inputValue(), "10");
        await button("增加一层");
        assert.equal(await slider.inputValue(), "11");
        await button("减少一层");
        await snap("hell_picker");
      }
      await slider.fill(String(layers));
      await click("立即开战");
      await start();
      assert.equal((await stored()).hellLayers, layers);
      const info = await stats("hell" + layers);
      if (layers === 0) {
        assert.equal(info.items, 6);
        assert.equal(info.smoke, 0);
      } else {
        assert.ok(info.smoke > 0);
        if (layers === 10) await snap("hell_10");
        await p.mouse.move(...(await p.evaluate(() => target("smoke"))));
        await p.mouse.down();
        await p.waitForFunction(() => game.peek);
        await p.mouse.up();
        assert.equal(
          await p.evaluate(() => game.peek || game.g.dock.length),
          0,
        );
        await stats("hell" + layers + "-peek");
      }
      await tap();
      assert.equal(await p.locator("[data-slot] img").count(), 1);
      await tool("撤回");
      if (!layers) {
        await tool("颠勺");
        await ready();
      }
      await leave();
    }
    // A completed collection fixture exercises all 22 baked assets without mutating real saves.
    await p.evaluate(() => {
      const k = "feast-grab.v1";
      localStorage.setItem(
        k,
        JSON.stringify({
          ...JSON.parse(localStorage.getItem(k)),
          collection: Array.from({ length: 22 }, (_, i) => i),
        }),
      );
    });
    await p.reload();
    await click("美食图鉴");
    await p.waitForFunction(
      () =>
        [...document.querySelectorAll("article img")].filter(
          (img) => img.naturalWidth === 256,
        ).length === 22,
    );
    await snap("goose_album");
    await button("关闭");
    await p.evaluate(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (k, ...a) {
        return k === "webgl2" ? null : get.call(this, k, ...a);
      };
    });
    await click("开始闯关");
    await tool("广式初体验");
    await p
      .getByRole("alert")
      .getByText(/WebGL 2/)
      .waitFor();
    await button("返回");
    await p.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(
    dir + "/metrics.json",
    JSON.stringify({ errors, metrics }, null, 2) + "\n",
  );
  console.log("Chrome 3D E2E passed, zero warnings or errors");
} finally {
  await browser?.close();
  await server.close();
}
