# 《抓大餐！》开发自测报告

2026-12-14 · Windows PowerShell · Node 26.15.0 · npm 11.21.3

## 交付范围

- 根目录为 Vite、React 18、TypeScript、CSS Modules 项目。执行 `npm.cmd run dev -- --host 127.0.0.1` 后打开终端显示的本机地址。用 `npm.cmd run preview` 可检查已有生产包。
- `src/core/` 和 `src/data/` 实现 15 个普通关卡、独立地狱模式、五态库存、同步结算、时钟、连击、四种道具、复活和星级。每个关卡使用可复现的固定波次布局。验证器按反向布局顺序，从同一几何轮廓寻找目标并重放真实命中与规则。无道具通关保证针对初始发布布局，玩家选错仍会失败。
- `src/engine/` 负责三至六层 Matter.js、落定冻结、六类容器、22 种离屏 Canvas 精灵（默认使用 256×256 立体模型，可切换至 Q 版卡通）、逆序拾取、油烟与长按、飞行和消除反馈、Web Audio。计分基数采用每组 100 分，倍率按定稿执行。
- `src/components/` 包含首页、图鉴、设置、关卡地图、引导、游戏、暂停和结算。预览开关在地图，重新加载默认关闭。主题、设置和局内暂停面板均可切换美食画风。普通闯关第一次消除该种食材即点亮图鉴，预览不写进度，地狱战绩独立。
- `src/platform/` 和 `src/storage/` 负责网页及原生存储、返回、生命周期、震动和可选摇动。摇动使用设备运动事件，按钮共用配额。Android 工程与操作步骤见 [构建指南](./ANDROID_BUILD.md)。

## 实跑结果

| 命令 | 结果 |
| --- | --- |
| `npm.cmd run typecheck` | `tsc --noEmit` 退出码 0，零错误 |
| `npm.cmd run test` | Vitest 4.1.12，6 个测试文件、62 项全部通过 |
| `npm.cmd run build` | Vite 7.3.8，1619 个模块，主 JS 304.65 kB，gzip 106.21 kB |
| `npx.cmd cap add android` | 首次生成成功，已将 minSdk 设为 26 并锁定 MainActivity 竖屏 |
| `npx.cmd cap sync android` | 同步成功。App 8.1.2、Haptics 8.0.2、Preferences 8.0.1、Status Bar 8.0.4。dist 内 7 个文件与原生 public 目录逐一核对 SHA-256 相同 |
| `npm.cmd run test:browser` | 本机 Chrome 无头触控回放，390×844 和 320×568 均通过，未观察到控制台错误或警告 |
| `.\android\gradlew.bat --version` | 失败。未设置 JAVA_HOME，PATH 无 java，未发现本机 Android SDK。未生成 APK/AAB |

## 验证细节与复核重点

1. 逐关验证种类、逐波三倍数、84 件上限、拾取首命中、每步 ID 与种类守恒、七格先消后判、无道具通关。普通关按五章分别以每件 1.4、1.3、1.1、1.05 和 0.95 秒进行回放。地狱共四波，每波 66 件、22 种，固定间隔每件 1.1 秒的模拟重放用时 290.4 秒。另测底部四层的 55% 油烟阈值、85 秒上限和三消加 2.5 秒、最后 1 ms 加时、暂停、满槽锁定、道具来源与次数、复活和存档隔离。
2. 100 和 150 件的独立 Matter.js 压力用例各运行 60 步，检查坐标有限且 ID 不丢失。第 15 关第三波另用 84 件实测颠勺，在 60 Hz 固定步长下检查容器边界和落定姿态。这项检查没有测量真机帧率。
3. `scripts/browser.mjs` 使用本机 Chrome 和临时 Vite 服务，结束时关闭。两种尺寸均检查首页、设置、地图、首关教学至通关、冷刷新进度、图鉴、四种道具、地狱油烟长按显色及松手不拾取、三消回满和暂停。390×844 额外实点通关第 7、15 关，验证满槽复活后剩 4 格占用，核对预览不改存档，并完成地狱 88 组和独立战绩断言。自动回放速度不代表玩家的实际难度。
4. 浏览器发现并修正了末击触发弹窗按钮、窄屏标题折行及教学高亮范围问题。复验时请重点关注长条食材和烧鹅的轮廓识别、地狱边缘长按手感、后期时间压力。离线启动、返回键、系统栏、Haptics、摇动传感器、Preferences 与热机性能仍需真机验收。

## 浏览器实测截图

[立体美食图鉴](evidence/model3d_foods.png) · [第 7 关炭火烤盘](evidence/model3d_board_l7.png) · [第 15 关末波](evidence/model3d_board_l15.png) · [地狱盘面](evidence/model3d_hell.png)

以下为早期版本截图。

[首页](evidence/390home.png) · [窄屏教学](evidence/320level1.png) · [第 7 关](evidence/390level7.png) · [第 15 关末波](evidence/390level15wave111.png) · [复活](evidence/390full.png) · [地狱盘面](evidence/390hell.png) · [地狱通关](evidence/390hellwon.png)

完整回放截图由 `npm.cmd run test:browser` 写入本机 `.local/`。
