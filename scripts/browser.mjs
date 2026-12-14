// Run against an ephemeral local Vite instance, with real Chrome touch events.
import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5199 },
});
await server.listen();
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  await mkdir(".local", { recursive: true });
  await mkdir("docs/evidence", { recursive: true });
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    const p = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: width === 390 ? 2 : 1,
      isMobile: true,
      hasTouch: true,
    });
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (["error", "warning"].includes(e.type())) errors.push(e.text());
    });
    await p.goto(server.resolvedUrls.local[0]);
    const snap = async (name, evidence = false) => {
      await p.waitForTimeout(100);
      assert.deepEqual(
        await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "main,section,header,button,article,article div",
            ),
          ]
            .filter(
              (n) =>
                n.scrollWidth > n.clientWidth + 4 ||
                (n.tagName !== "ARTICLE" &&
                  n.scrollHeight > n.clientHeight + 2),
            )
            .map((n) => [
              n.className,
              n.scrollWidth,
              n.clientWidth,
              n.scrollHeight,
              n.clientHeight,
            ]),
        ),
        [],
        name + " overflow",
      );
      await p.screenshot({
        path: ".local/" + width + name + ".png",
        scale: "css",
      });
      if (evidence && width === 390)
        await p.screenshot({
          path: "docs/evidence/" + name + ".png",
          scale: name.startsWith("model3d") ? "device" : "css",
        });
    };
    const click = async (text) =>
      p.getByText(text, { exact: true }).first().tap();
    const button = (name) =>
      p.getByRole("button", { name, exact: true }).first().tap();
    const wait = async () => {
      await p.waitForTimeout(900);
    };
    const positions = async (id) =>
      p.evaluate(async (id) => {
        const { levels } = await import("/src/data/levels.ts");
        const { verify } = await import("/src/core/verify.ts");
        const { generate } = await import("/src/core/LevelGenerator.ts");
        const { coverage, hit, fog, target } =
          await import("/src/core/geometry.ts");
        const l = levels[id - 1],
          board = generate(l)[0],
          smoke = board.filter((b, i) =>
            fog(l.hell, b.layer, coverage(board, i)),
          );
        let edge;
        outer: for (const b of smoke)
          for (let dx = -25; dx < 26; dx += 2)
            for (let dy = -25; dy < 26; dy += 2) {
              const pt = { x: b.x + dx, y: b.y + dy };
              if (
                [
                  [0, 0],
                  [1, 0],
                  [0, 1],
                  [-1, 0],
                  [0, -1],
                ].every(
                  ([x, y]) => hit(board, { x: pt.x + x, y: pt.y + y }) === b,
                )
              ) {
                edge = pt;
                break outer;
              }
            }
        const r = document.querySelector("canvas").getBoundingClientRect();
        const point = ({ x, y }) => [
          r.x + (x * r.width) / 360,
          r.y + (y * r.height) / 360,
        ];
        const distinct = new Map();
        for (const b of board.slice().reverse()) {
          if (hit(board, target(b)) === b && !distinct.has(b.foodType))
            distinct.set(b.foodType, point(target(b)));
        }
        return {
          edge: edge && point(edge),
          path: verify(l).path.map(point),
          waves: l.waves,
          mistakes: [...distinct.values()].slice(0, 7),
        };
      }, id);
    const tap = async (pt) => {
      await p.touchscreen.tap(...pt);
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
    };
    const leave = async () => {
      await p.keyboard.press("Escape");
      await click("退出本局");
    };
    const level = async (name) =>
      p.locator("article button").filter({ hasText: name }).tap();
    const stored = async () =>
      p.evaluate(() => localStorage.getItem("feast-grab.v1"));
    const checkTheme = async (id) => {
      await p.locator(`html[data-theme="${id}"]`).waitFor();
      assert.equal(JSON.parse(await stored()).theme, id);
    };
    const run = async (id) => {
      await wait();
      const { path, waves } = await positions(id);
      await snap("level" + id);
      if (id === 7) await snap("model3d_board_l7", true);
      let n = 0;
      for (const count of waves) {
        for (let i = 0; i < count; i++) await tap(path[n++]);
        if (n !== path.length) {
          await wait();
          await snap("level" + id + "wave" + n);
          if (id === 15 && n + waves.at(-1) === path.length)
            await snap("model3d_board_l15", true);
        }
      }
      await p.getByText("再来一局").waitFor();
      await snap("won" + id);
      await click("返回地图");
    };
    await p.getByText("开始闯关").waitFor();
    await checkTheme("cozy");
    assert.equal(JSON.parse(await stored()).foodStyle, "model3d");
    await button("主题");
    const firstFood = () => p.locator("svg image").first().getAttribute("href");
    const modelIcon = await firstFood();
    await button("Q 版卡通");
    assert.notEqual(await firstFood(), modelIcon);
    await p.reload();
    await button("设置");
    assert.equal(JSON.parse(await stored()).foodStyle, "cartoon");
    await button("3D 立体建模");
    assert.equal(await firstFood(), modelIcon);
    await button("关闭");
    const { themes } = await p.evaluate(async () => {
      const { themes } = await import("/src/data/themes.ts");
      return { themes };
    });
    for (const { id, name } of themes) {
      const prefix = "theme_" + id;
      await button("主题");
      await snap(prefix + "_picker", id === "cozy");
      await button(name);
      await checkTheme(id);
      await snap(prefix, true);
      await p.reload();
      await checkTheme(id);
      await button("设置");
      assert.equal(
        await p.getByRole("button", { name, pressed: true }).count(),
        1,
      );
      await snap(prefix + "_settings");
      await button("关闭");
      await click("美食图鉴");
      await snap(prefix + "_locked");
      await button("关闭");
      await click("开始闯关");
      await snap(prefix + "_map", id === "porcelain");
      await p.getByRole("checkbox").check();
      await level("广式初体验");
      await wait();
      await snap(prefix + "_game", true);
      const { path } = await positions(1);
      await tap(path[0]);
      await tap(path[1]);
      assert.equal(await p.locator("[data-slot] img").count(), 2);
      await p.waitForFunction(() => !document.querySelector("canvas + img"));
      await snap(prefix + "_slots", id === "sakura");
      await button("暂停");
      await snap(prefix + "_pause", id === "cyber");
      await click("继续游戏");
      for (const pt of path.slice(2)) await tap(pt);
      await p.getByText("再来一局").waitFor();
      await snap(prefix + "_result", id === "cyber");
      await click("返回地图");
      await p.getByRole("checkbox").uncheck();
      await button("首页");
    }
    await button("设置");
    await button("暖心食肆");
    await checkTheme("cozy");
    await button("关闭");
    await snap("home");
    await button("设置");
    await click("游戏音效");
    await button("关闭");
    await click("开始闯关");
    await snap("map");
    await level("广式初体验");
    await run(1);
    await button("首页");
    await click("美食图鉴");
    await snap("album");
    await button("关闭");
    await p.reload();
    await click("开始闯关");
    assert.equal(await p.locator("article button").nth(1).isEnabled(), true);
    await p.getByRole("checkbox").check();
    const initial = await stored();
    await level("巷口炭火");
    await wait();
    const { path } = await positions(7);
    await tap(path[0]);
    await p.getByText("撤回", { exact: false }).first().tap();
    await tap(path[1]);
    await p.getByText("移出", { exact: false }).first().tap();
    await tap(path[0]);
    await p.waitForTimeout(450);
    await button("暂停");
    const snapshotStyle = () =>
      p.evaluate(() => [
        document.querySelector("canvas").toDataURL(),
        document.querySelector("[data-slot] img").src,
        document.querySelector("[data-stage] img").src,
      ]);
    const model = await snapshotStyle();
    await button("Q 版卡通");
    const cartoon = await snapshotStyle();
    model.forEach((data, i) => assert.ok(data !== cartoon[i]));
    await button("3D 立体建模");
    const restored = await snapshotStyle();
    model.forEach((data, i) =>
      assert.ok(data === restored[i], "style round-trip " + i),
    );
    await click("继续游戏");
    await p.locator("[data-stage]").first().tap();
    await p.getByText("凑齐", { exact: false }).first().tap();
    await p.getByText("颠勺", { exact: false }).first().tap();
    await wait();
    await snap("tools");
    assert.equal(await p.locator("[data-slot] img").count(), 1);
    await leave();
    if (width === 390) {
      await level("巷口炭火");
      await run(7);
      await level("烧鹅压轴宴");
      await wait();
      const mistakes = (await positions(15)).mistakes;
      assert.equal(mistakes.length, 7);
      for (const pt of mistakes) await tap(pt);
      await p.getByText("暂存槽满了").waitFor();
      await snap("full");
      await p.getByText(/复活一次/).tap();
      assert.equal(await p.locator("[data-slot] img").count(), 4);
      await leave();
      await level("烧鹅压轴宴");
      await run(15);
    }
    assert.equal(await stored(), initial);
    await button("首页");
    await button("设置");
    await button("赛博夜市");
    await checkTheme("cyber");
    await button("关闭");
    await click("地狱模式");
    await wait();
    await p.locator('html[data-theme="cozy"][data-hell]').waitFor();
    assert.equal(JSON.parse(await stored()).theme, "cyber");
    await snap("hell");
    await snap("model3d_hell", true);
    const hell = await positions(16);
    const [x, y] = hell.edge;
    const canvas = p.locator("canvas");
    const before = await canvas.screenshot();
    await p.mouse.move(x, y);
    await p.mouse.down();
    await p.waitForTimeout(320);
    assert.notDeepEqual(await canvas.screenshot(), before);
    await p.mouse.up();
    assert.equal(await p.locator("[data-slot] img").count(), 0);
    for (const pt of hell.path.slice(0, 13)) await tap(pt);
    await p.getByText("3/88 组").waitFor();
    assert.equal(await p.getByText("85s", { exact: true }).count(), 1);
    await p.keyboard.press("Escape");
    await p.getByText("继续游戏").waitFor();
    await p.keyboard.press("Escape");
    if (width === 390) {
      let n = 13;
      for (let w = 0; w < hell.waves.length; w++) {
        const end = hell.waves.slice(0, w + 1).reduce((a, b) => a + b);
        while (n < end) await tap(hell.path[n++]);
        if (w + 1 < hell.waves.length) await wait();
      }
      await p.getByText("再来一局").waitFor();
      await snap("hellwon");
      const result = JSON.parse(await stored());
      assert.equal(result.hell.wins, 1);
      assert.equal(result.hell.groups, 88);
      assert.deepEqual(result.stars, JSON.parse(initial).stars);
      await click("回到首页");
    } else await leave();
    await checkTheme("cyber");
    // Seed a complete album in this disposable browser context only.
    await p.evaluate(async () => {
      const { foods, contours } = await import("/src/data/foods.ts");
      const { sprite } = await import("/src/engine/FoodSprites.ts");
      const key = "feast-grab.v1";
      const data = JSON.parse(localStorage.getItem(key));
      data.collection = foods.map((_, i) => i);
      for (const i of data.collection) {
        const model = sprite(i, false, "model3d");
        if (
          model.width !== 256 ||
          model.height !== 256 ||
          model === sprite(i, false, "cartoon")
        )
          throw Error("invalid model: " + foods[i][0]);
        if (!contours[i].holes.length) continue;
        for (const style of ["model3d", "cartoon"])
          for (const smoke of [true, false]) {
            const canvas = sprite(i, smoke, style);
            const { width, height } = canvas;
            const { data: pixels } = canvas
              .getContext("2d")
              .getImageData(0, 0, width, height);
            for (const [x, y] of contours[i].holes) {
              const u = Math.round((0.5 + x / 72) * width);
              const v = Math.round((0.5 + y / 72) * height);
              if (pixels[(v * width + u) * 4 + 3])
                throw new Error("Filled hole in " + foods[i][0]);
            }
          }
      }
      localStorage.setItem(key, JSON.stringify(data));
    });
    await p.reload();
    await click("美食图鉴");
    assert.equal(await p.locator("article img").count(), 22);
    await snap("theme_cyber_album", true);
    await button("关闭");
    await button("主题");
    await button("暖心食肆");
    await click("美食图鉴");
    await snap("model3d_foods", true);
    await button("关闭");
    await button("主题");
    await button("Q 版卡通");
    await button("樱花茶寮");
    await click("美食图鉴");
    await snap("cartoon_foods", true);
    console.log(width, height, "passed");
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log("No console warnings or errors");
} finally {
  await browser.close();
  await server.close();
}
