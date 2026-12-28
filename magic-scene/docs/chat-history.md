# 魔方场景实验室开发对话

[项目说明](../README.md) · [最初的需求与示例（脱敏整理）](initial-request.md) · [v2.6 代码提交](https://github.com/bindy/robot/commit/e9a4327ed14008b533c9f0efc7d2cb577b329269)

这份记录覆盖从最初的创作需求到 v2.6 的 Git 交接。用户与助手的引文按对话顺序摘录。早期缺失的回复不作还原，文中另标「项目补注」或「答复整理」的段落用于补足上下文。重复的「继续」合并记录。省略了会话标识、本机路径、原始截图附件、临时链接和操作日志。文中的截图链接指向项目生成的样稿。

**本地接手时可先读这里。** v2.6 已有 45 个内置素材和 25 个 MCP 工具，代码位于 `magic-scene/`。Rust、WASM、金融计算和正式魔方主仓接入仍在讨论中。仓库根目录的 Rust 布偶猫示例是另一个项目。

| 对话 | 主要内容 |
| --- | --- |
| [01 需求与素材库](#start) | Agent 创作能力、素材复用、骏马周报 |
| [02 艺术字工坊](#type) | 五套预设、自动排版和周报标题 |
| [03 投教长图](#lesson) | 参考图、图层拆分、圈注与 PNG 导出 |
| [04 技术栈](#stack) | 浏览器运行时、编辑器和 MCP |
| [05 还缺什么](#gaps) | 已有原型、待开发组件和未定的路线 |
| [06 Rust 与 WASM](#wasm) | 候选计算模块及实验建议 |
| [07 本地交接和 Git](#git) | 仓库、分支、目录和提交 |

<a id="start"></a>

## 01 需求与素材库

**用户 · 首条消息节选**

> 如果目标是让 Agent 拥有接近专业设计师和前端开发者的创作自由度，我会重点补下面这些能力。
>
> ……
>
> 已有的 row、column、card 可以作为基础。内部继续使用真实的魔方子组件，确保运营人员能逐项编辑。
>
> ……
>
> 如果现在只能选一个新组件开发，我会选 sceneContainer。如果可以同时建设一个平台能力，我会选 Agent 局部实时渲染预览 MCP。

[阅读首条消息的详细整理，含十个组件的优先级、六项重点能力和七份 JSON 示例](initial-request.md)

**用户**

> 做一下素材库吧

**用户**

> 看看能不能搭这个出来

用户随消息提供了蓝金色《一周财富点睛》长图。图中有骏马、光带、分节标题、策略说明、五个栏目入口和底部按钮。

**用户**

> 这里面都是文字和图片吗

**用户**

> 接下来可以做什么

**用户**

> 可以

**用户 · 随后多次回复**

> 继续

**项目补注 · 这一阶段缺少逐轮助手原文**

仓库中可查到的周报实现把页面拆成了可编辑的文字、图形、图片和容器。蓝银骏马使用透明图片。星光和光带来自绘图层，正文由浏览器排版。替换文案后，后续内容随容器高度移动。各个版本的成品可以通过下列文件追溯。

| 版本或主题 | 场景 | 说明 |
| --- | --- | --- |
| 自动布局与局部预览 | [短文案](../examples/cycle.json) · [长文案](../examples/cycle-long.json) | [场景说明](../README.md) |
| 素材库及周报 | [骏马组合](../examples/gallop.json) · [整页周报](../examples/weekly.json) · [周报截图](../examples/screens/weekly.png) | [素材库](../assets/README.md) |
| 图形工坊 | [流光周报](../examples/weekly-motion.json) | [绘图节点](../GRAPHICS.md) |
| 图片合成 | [合成周报](../examples/weekly-image.json) | [蒙版与光影](../COMPOSER.md) |
| 动画导演 | [滚动周报](../examples/weekly-director.json) | [时间轴](../DIRECTOR.md) |
| 交互工坊 | [星光宝藏](../examples/treasure.json) | [规则与状态](../INTERACTION.md) |
| 特效工坊 | [星轨周报](../examples/weekly-shader.json) | [着色器预设](../SHADER.md) |

<a id="type"></a>

## 02 艺术字工坊

**助手 · 开发过程节选**

> 我会继续做 `creativeText`，把弧形字、路径文字、金属立体字、逐字动画和自动排版接进现有工坊，并用骏马周报验证改标题后的效果。

> 刚才实测发现，金属高光在混色时会报错，导致金字和银字消失。已经修好并重新渲染了五套样稿。周报里的「一周财富点睛」现在能完整显示，下面的副标题和卡片位置也保留了。

> 工坊现在能拖动四个控制点调曲线，也能保留你输入的标题来切换五种风格。

**助手 · v2.5 交付答复节选**

> 继续完成了 **魔方 v2.5「字造」艺术字工坊**，并接入了素材库和骏马周报。
>
> - 五种字效，赤金浮雕、冰蓝银铬、霓虹灯管、山水墨印、撞色漫画。
> - 弧形文字、可拖动的贝塞尔曲线排版、自动字号适配。
> - 流光扫字、逐字波浪、跃起和缩放动画。
> - 透明 PNG、独立 H5、可编辑 JSON 导出。
> - 两个艺术字 MCP 工具，素材库扩充至 **40 个素材**。
>
> 所有标题均可修改文案，字效由 Canvas 实时绘制。
>
> ……
>
> 已通过桌面、手机触屏、离线渲染及 MCP 测试。目前仍是独立原型，尚未接入远端魔方仓库，字体效果会随设备略有差异。
>
> **下一步我建议做 `dataVisual`**，让周报中的金融数据能够生成可编辑、有动画的专业图表，进一步丰富整页的表现力。

[工坊实测图](../examples/screens/type-studio.png) · [艺术字周报场景](../examples/weekly-type.json) · [艺术字协议](../TYPE.md)

<a id="lesson"></a>

## 03 投教长图

**用户**

> 忽略这个按钮的位置，这个长图的样式也可以支持吗

用户附上《基金分红知多少》的手机长截图。画面包含暖橙色头图、日历和金币、三张知识卡片、关键词圈注和遮挡正文的悬浮按钮。

**助手 · 开发过程节选**

> 可以。这张长图适合做成一套暖橙色投教模板，主视觉、章节标题和正文都能分开编辑。我会先接着现有工坊搭一版，忽略截图里的悬浮按钮、手机状态栏和底部拼图水印。

> 日历、火箭和金币已经做成透明主图，可以单独替换。正文会用可编辑文字，橙色重点和手绘圈线会跟着关键词移动。截图里被按钮挡住的几行，我会用示例文案补齐，方便你之后替换。

> 第一版长图已经渲染出来了。按参考图的 313 像素宽度检查时，我发现「盈利情况」被拆到了两行，圈线也跟着断开。我会让短关键词尽量整组换行，再验证改长正文后，下方卡片能不能自动顺延。

> 8 种屏幕宽度都通过了布局检查。我还把第一张卡片的正文加长，确认后两张卡片会自动下移，撤销后能恢复原位。

**助手 · v2.6 交付答复节选**

> 可以，已经按这张参考图搭出了一版 **暖橙色 3D 投教长图模板**，并接入魔方场景实验室 v2.6。
>
> ……
>
> 整页共 **47 个图层**，素材库也扩充到了 **45 个素材**。
>
> 已忽略截图中的悬浮按钮和手机界面。被遮挡的文字使用了示例文案，正式使用前需要核对。当前仍为独立原型，尚未接入远端魔方仓库。

**项目补注**

这里的「3D」描述主图的视觉风格。日历、火箭和金币共用一张透明 WebP，红包、星星和小熊可分别移动或隐藏。投教及税务文字仅供排版测试。

[长图样稿](../examples/screens/dividend-mobile.png) · [场景 JSON](../examples/dividend.json) · [主图](../assets/dividend-calendar.webp) · [圈注实现](../src/inline-marks.js) · [长图说明](../DIVIDEND.md)

<a id="stack"></a>

## 04 技术栈

**用户**

> 列一下现在都用了哪些技术栈

**助手 · 答复节选**

> 我核对了一下目前 v2.6 的实际源码，现在这套魔方场景实验室主要采用 **原生 JavaScript + 声明式 JSON + Canvas 2D + WebGL + Python MCP** 的技术架构。

**答复整理**

| 领域 | 使用技术 | 作用 |
| --- | --- | --- |
| 前端与场景 | JavaScript、HTML5、CSS、声明式 JSON | 编辑器、组件树、图层属性、主题色 |
| 页面布局 | DOM、Flexbox、Grid、定位、ResizeObserver | 自适应、锚点、嵌套、内容自动撑高 |
| 二维图形 | Canvas 2D、Path2D、SVG、贝塞尔曲线 | 图形节点、粒子、圈注、图标 |
| GPU 渲染 | WebGL、GLSL | 五种程序化材质和动态背景，支持 Canvas 降级 |
| 图片合成 | Canvas、ImageData、Alpha 蒙版 | 调色、投影、边缘光、透视 |
| 艺术文字 | Canvas Text API、Intl.Segmenter | 字素划分、字形测量、弧形与路径排版 |
| 动效和交互 | requestAnimationFrame、自研时间轴、Pointer Events | 滚动、拖拽、点击和状态联动 |
| 素材存储 | localStorage、JSON 文件 | 个人素材、收藏、MCP 素材目录 |
| 构建与 Agent | Python 3.12、FastMCP、stdio | 打包、自定义工具与场景操作 |
| 自动化渲染 | Playwright、Chromium | 测量、截图、动画采样和回归验证 |
| 插画制作 | ImageGen | 制作骏马与日历等透明图片素材 |

**助手 · 答复节选**

> 其中，具有立体质感的骏马和日历目前是预先生成的透明图片，尚未使用实时三维模型渲染。
>
> ……
>
> 目前前端没有依赖 Vue、React、Node.js 或大型第三方渲染框架。导出的 H5 可以独立离线运行，Python 主要承担开发构建、Agent 接口和自动化测试。
>
> 我认为后续最值得保留的是**统一的 JSON 场景协议和多种渲染引擎共存的架构**。

[场景运行时](../src/scene.js) · [构建入口](../build.py) · [MCP 服务](../server.py) · [依赖版本](../requirements.txt)

<a id="gaps"></a>

## 05 还缺什么

**用户**

> 还有哪些待实现的

**助手 · 答复节选**

> 对照我们最初规划的能力清单，目前 **v2.6 已完成 7 个核心模块的原型，仍有 3 个核心模块尚未开发**，另外还有不少已有能力值得深化。

**答复整理 · 按最初的十项清单**

| 模块 | 当时已有能力及后续方向 |
| --- | --- |
| sceneContainer | 有自动布局和相对锚点。可加吸附、辅助线、复杂约束 |
| motionDirector | 有图层属性轨道及滚动时间轴。可加路径动画、组合、3D 镜头联动 |
| imageComposer | 支持已有透明图或蒙版合成。自动分割、景深分离待开发 |
| assetLibrary | 可以本地搜索和复用。在线服务、语义检索、版本管理待开发 |
| shaderRender | 五种预设可调参。可扩展效果节点和材质组合 |
| interactionLayer | 支持点击、长按、拖拽。滑动、双指缩放、陀螺仪和物理碰撞待开发 |
| creativeText | 可编辑艺术字。任意 SVG 路径、自定义字体及字形变形待开发 |
| dataVisual | 待开发。净值、收益对比、K 线、资产配置、热力图等 |
| physicsScene | 待开发。重力、碰撞、弹簧、金币堆积等 |
| pageTransition | 待开发。翻页、遮罩、空间切换和跨页面共享元素等 |

**助手 · 答复节选**

> 目前已有 **25 个 MCP 工具和 45 个内置素材**，最初提出的七个基础预览及编辑工具均已覆盖。
>
> ……
>
> **我最推荐下一步开发 dataVisual。** 目前已经可以制作两种风格的商业长图，再加上专业金融图表，就能覆盖基金宣传、市场周报、投教文章、资产配置和年度报告等更多实际业务场景。

**项目补注**

同一轮还讨论了富文本和智能排版、全局设计变量、三维与矢量编辑、AI 图片服务、相似度检查和组件使用说明。建议过的版本顺序没有成为正式排期。现有主题仅支持颜色。接入正式魔方时，还要核对原组件协议、业务事件和图表类型的运行时分支。

<a id="wasm"></a>

## 06 Rust 与 WASM

**用户**

> 如果引入rust或者wasm，可以做什么

**助手 · 答复节选**

> 我觉得非常值得考虑。尤其是你的目标是让魔方成为一个 **Agent 驱动的专业视觉创作引擎**，Rust + WebAssembly（WASM）可以进一步提升图形计算、图片处理、数据分析和复杂动画的能力。
>
> Rust 可以同时编译为浏览器运行的 WASM 和服务端运行的原生程序，让前端编辑器、H5 页面和 Agent 工具共享同一套计算逻辑。

**答复整理 · 八个候选模块**

| 候选模块 | 讨论过的应用 | 当时列出的候选技术 |
| --- | --- | --- |
| imageEngine | 缩放、去噪、锐化、Alpha 边缘优化、色彩映射、LUT、透视和多层融合 | image、imageproc、fast_image_resize、palette、tiny-skia |
| vectorEngine | 布尔运算、描边转轮廓、简化、偏移、变形、命中检测、SVG 光栅化 | lyon、kurbo、i_overlay、resvg、tiny-skia |
| typographyEngine | 字形轮廓、可变字体、封套变形、沿路径排版、立体挤出、粒子化 | ttf-parser、rustybuzz、fontdue、cosmic-text、lyon |
| quantEngine | 收益、回撤、波动率、风险指标、持仓模拟、行情聚合及降采样 | rust_decimal、ndarray、nalgebra、服务端 Polars |
| layoutEngine | Flexbox、Grid、对齐、碰撞避让、留白平衡、布局方案生成 | Taffy 加自定义约束，浏览器测量最终文字 |
| physicsEngine | 二维和三维刚体、重力、碰撞、弹簧、金币堆积 | Rapier 2D / 3D 的 WASM 包 |
| particleEngine | 文字和图片粒子化、星空、流体、吸附、触摸扰动 | Rust 更新粒子状态，WebGL 或 WebGPU 绘制 |
| renderEngine | 超长图分片、批量海报、缩略图、透明 PNG、矢量 PDF 和逐帧生成 | WASM、Rust Native、CLI、Web Worker、Chromium |

**助手 · 骏马合成方案节选**

> 例如之前的蓝银骏马，可以通过以下处理流程进一步提升融合效果。

```text
透明骏马素材
      ↓
Alpha 边缘优化
      ↓
环境色映射
      ↓
方向性边缘光
      ↓
局部高光增强
      ↓
投影与环境融合
      ↓
最终商业海报
```

**助手 · 提议的 JSON 示例**

以下四段保留讨论中的原始设想。它们没有在 v2.6 中注册为可执行的配置。

<details>
<summary>矢量布尔运算与路径偏移</summary>

```json
{
  "component": "vectorRender",
  "operations": [
    {
      "type": "union",
      "targets": ["body", "neck", "head"]
    },
    {
      "type": "subtract",
      "target": "body",
      "mask": "cutout"
    },
    {
      "type": "offsetPath",
      "distance": 8
    }
  ]
}
```

</details>

<details>
<summary>基金净值、收益及回撤</summary>

```json
{
  "component": "dataVisual",
  "type": "fundPerformance",
  "dataSource": "fundNav",
  "calculations": [
    "cumulativeReturn",
    "maxDrawdown",
    "volatility"
  ],
  "benchmark": "CSI300",
  "animation": {
    "type": "drawLine",
    "duration": 1800
  }
}
```

> 金融计算需要额外统一交易日、复权、分红、精度及舍入规则，确保前后端计算口径一致。

</details>

<details>
<summary>智能布局约束</summary>

```json
{
  "layout": "vertical",
  "constraints": {
    "minGap": 16,
    "avoidOverlap": true,
    "keepTitleVisible": true,
    "balanceWhitespace": true
  }
}
```

> 其中自动避让、留白平衡等高级能力需要我们自行开发算法。
>
> 这对刚才那种投教长图尤其有价值。浏览器仍负责最终文字渲染和尺寸验证。

</details>

<details>
<summary>金币掉落的物理场景</summary>

```json
{
  "component": "physicsScene",
  "gravity": [0, 9.8],
  "objects": [
    {
      "asset": "goldCoin",
      "count": 120,
      "shape": "circle",
      "restitution": 0.65,
      "friction": 0.3
    }
  ]
}
```

> 这部分可以直接评估 `@dimforge/rapier2d` 和 `@dimforge/rapier3d`，减少自主开发物理算法的成本。

</details>

**助手 · 建议的职责划分与工程结构**

> 各个技术层负责自己最擅长的工作，Agent 始终通过统一 JSON 协议控制创作。
>
> WASM 也有加载成本、内存管理和跨语言调用开销。引入后需要有明确的性能收益。

| 功能 | 当时建议的技术 |
| --- | --- |
| DOM 操作、编辑器、网络请求、简单动画 | JavaScript、CSS |
| 已有业务组件 | 魔方主仓的技术栈 |
| GPU 特效 | WebGL / WebGPU |
| 大规模像素处理、几何、字体、金融计算、物理模拟 | Rust / WASM |
| 整页 HTML 渲染与字体布局 | 保留 Chromium |

```text
magic-creative-engine/
├── Cargo.toml
├── crates/
│   ├── magic-core/          基础数据结构
│   ├── magic-image/         图片处理
│   ├── magic-vector/        矢量图形
│   ├── magic-text/          字体与排版
│   ├── magic-layout/        布局计算
│   ├── magic-physics/       物理模拟
│   ├── magic-particle/      粒子计算
│   ├── magic-finance/       金融计算
│   ├── magic-render/        渲染与导出
│   ├── magic-wasm/          浏览器接口
│   └── magic-cli/           命令行工具
├── sdk/
│   └── javascript/
├── benchmarks/
└── examples/
```

当时列出的候选工具有 Cargo Workspace、wasm-bindgen、wasm-pack、serde、Web Worker、wasm-opt、Criterion。

**助手 · 当时的建议**

> 需要保留按需加载和 JS 降级机制，保证普通 H5 不必加载全部计算模块。
>
> ……
>
> **如果让我现在选择，我会先做一个 Rust + WASM 的图片与矢量计算引擎。**
>
> 直接拿现有的骏马海报和基金分红长图作为测试场景，对比 JavaScript 和 WASM 的处理耗时、内存占用、加载体积及渲染质量。
>
> 这样既能验证这条技术路线的实际价值，也能为后续字体、金融计算和物理引擎建立共同基础。
>
> 目前 v2.6 尚未引入 Rust 或 WASM，以上是建议的下一阶段技术方案。

**项目补注**

若继续这项讨论，现有对照实现可从 [composer.js](../src/composer.js) 的 `grade` 和 `tilt` 入手。可用[蓝银骏马](../assets/chrome-horse.png)和[分红日历](../assets/dividend-calendar.webp)作输入，参考[合成测试](../tests/test_composer.py)。这轮对话未确定实际开发顺序。

<a id="git"></a>

## 07 本地交接和 Git

**用户**

> 当前这个的链接或者Id有吗，我要发给本地继续工作

**助手 · 答复节选**

> 交接包已重新构建验证，35 个输出文件全部一致。

> 注意，云端 Thread ID 不保证本地 Codex 能直接恢复会话，**建议把开发交接包一起传过去**，里面已经整理好项目上下文和后续方向。

**用户**

> 能不能提交代码到我的git

**助手 · 答复节选**

> 可以，代码已经完成本地 Git 提交。

**项目补注**　由于目标仓库是公开的，助手先询问了用户希望使用的仓库和分支。

**用户 · 确认目标**

> 推到 bindy/robot 的新分支，放在 magic-scene/ 目录

**助手 · 答复节选**

> 已成功推送到你的 GitHub 仓库，远端验证通过。

> 共提交 135 个文件，包含完整源码、45 个素材、25 个 MCP 工具、测试及开发文档。原有 `main` 分支保持不变。

**项目补注**

独立工作区的提交为 `706d75c`。导入到 `bindy/robot` 后，GitHub 上对应的提交为 [`e9a4327`](https://github.com/bindy/robot/commit/e9a4327ed14008b533c9f0efc7d2cb577b329269)。两者的项目文件树相同。下面是当时给出的本地获取命令。

```sh
git clone -b codex/magic-scene-v2.6 https://github.com/bindy/robot.git
cd robot/magic-scene
python3 build.py
```

**用户 · 归档请求**

> 能否把聊天记录在放到仓库里

本次公开整理到此为止。[返回项目说明](../README.md) · [查看第一轮需求](initial-request.md)
