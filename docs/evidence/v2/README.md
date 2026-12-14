# 抓大餐 · Milestone 2 本机验收

2026-12-15 在 Windows 桌面 Chrome 158.0.8127.108 验收。使用 NVIDIA GeForce RTX 5060、ANGLE D3D11、WebGL 2，两个移动视口的 DPR 均为 2。

## 交付范围

- `src/engine3d/food.ts`、`models.ts`、`profile.ts`、`icons.ts` 与 `src/showcase/` 共用雕塑工具和四种样品的食物形体。22 种食材共用白鹅颈、头、下喙、双翼与双脚，颈部沿 Catmull-Rom 曲线法向变径放样。图标采用高精度网格，盘面使用同源简化网格。可用 `npm.cmd run icons` 重新烘焙 `public/icons/v2/` 中的 66 张 256×256 透明 PNG。
- `Physics3D.ts`、`Board.ts`、`Stage.ts`、`vessel.ts` 和 `GameEngine.ts` 管理六种餐具、碰撞、三维拾取、关节实例、飞行、颠勺、透视和上下文恢复。飞行与盘面共用 WebGL 场景，`src/engine/Feedback.ts` 负责槽位轨迹、气泡、文字和粒子，`SoundManager.ts` 提供音效。已移除旧二维盘面和 Matter.js 依赖。
- `src/core/` 仅持有规则和库存，`src/data/levels.ts` 集中配置分波和地狱难度，`src/storage/saveStore.ts` 沿用原存储键。旧战绩保留在全局汇总中，各档新纪录按规则版本和层数分别保存。未指定的 0 层计时沿用 85 秒、每组加 2.5 秒，1～10 层件数按整组线性递增。层数表示全局投放层，实际堆高随碰撞变化。
- `src/App.tsx` 与 `src/components/` 接入主题、图鉴、分档战绩、局中画风按钮、暂停菜单和 WebGL 2 降级页。构建同时保留 `showcase.html`。

## 测试结果

| 验证 | 实测结果 |
| --- | --- |
| `npm.cmd run typecheck` | 通过，0 个类型错误 |
| `npm.cmd run test` | 8 个文件、231 项通过。覆盖纯规则、存档迁移、101 档参数、模型关节与穿孔射线、无 DOM 刚体、69 件退回压力测试，以及 15 个普通关和 9 个地狱代表档的真实可见网格无道具重放 |
| `npm.cmd run test:release` | 地狱 0～100 全部 101 档通过。每波初始种子为关卡号 × 100 + 波次 − 1。使用正式投放器、1/60 秒刚体步长和默认大鹅网格，每次移除后重新模拟并射线拾取。普通关重放间隔 950 ms，地狱 1100 ms。验证范围为固定种子的可行路径 |
| `npm.cmd run test:browser` | Chrome 390×844 和 320×568 均通过，0 警告、0 错误。实际触控覆盖第 1、7 关通关，第 15 关进末波、满槽和复活，地狱 0、10、100 层，颠勺、长按透视松手不拾取、画风切换、四主题、上下文丢失与恢复、WebGL 2 不可用提示 |
| `npm.cmd run build` | 生产构建成功，另用 Chrome 打开本地 dist 主游戏和样品页，WebGL 2 正常，0 警告、0 错误 |
| `npx.cmd cap sync android` | 同步成功。对照 dist 与 Android assets/public，80 个文件 SHA-256 全部一致 |

## 截图与性能

| 实测截图 | 390×844 峰值绘制次数 | 320×568 峰值绘制次数 |
| --- | ---: | ---: |
| [蒸笼教学](v2_board_l1.png) | 29 | 29 |
| [炭火铁板金边](v2_board_l7.png) | 50 | 50 |
| [烧鹅压轴宴第四波](v2_board_l15.png) | 58 | 58 |
| [地狱 10 层](v2_hell_10.png) | 66 | 66 |
| 地狱 100 层 | 66 | 66 |
| 地狱长按透视 | 76 | 76 |

另有[全 22 尊图鉴](v2_goose_album.png)及[地狱设定弹窗](v2_hell_picker.png)。六张截图均为 780×1688 原始屏幕像素。图鉴使用独立浏览器测试存档点亮全部条目。

[原始采样](metrics.json)记录了 Three.js 绘制次数、三角数和 45 帧窗口帧率。各检查点窗口为 99～180 fps，峰值绘制 76 次。实际终端性能仍需在 Android 设备上验证。承重碰撞体近似食物主体，鹅颈、翅膀、尾羽等装饰关节不独立参与刚体求解，密集翻滚时可能有局部交叠。本次仅完成本机同步，未构建或发布新 APK。
