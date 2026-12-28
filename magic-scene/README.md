# 魔方场景实验室 · 离线原型 v2.6

用于评估 sceneContainer 与 Agent 局部预览能否解决长文案改版问题。当前没有接入魔方源码或业务服务。所有配置都是提案，不应直接导入生产编辑器。

[开发聊天记录（公开整理版）](docs/chat-history.md) · [最初的创作需求与 JSON 提案](docs/initial-request.md) · [Rust 与 WASM 讨论](docs/chat-history.md#wasm)

## 从 Git 启动

在本目录用 Python 3.11 或更高版本执行以下命令。构建仅依赖标准库，生成的 `dist/` 目录由本地构建产生。

```sh
python3 build.py
python3 -m http.server 3000 --bind 127.0.0.1 --directory dist
```

打开 [场景编辑器](http://127.0.0.1:3000/) 或 [基金分红投教长图](http://127.0.0.1:3000/#dividend)。也可直接用浏览器打开 `dist/index.html`。要运行 Agent 工具或测试，请继续阅读下文的「本地 MCP」。

## 暖橙投教长图

[基金分红知多少](dist/dividend.html) · [编辑图层](dist/index.html#dividend) · [高清版 PNG](examples/screens/dividend.png) · [场景 JSON](examples/dividend.json) · [说明](DIVIDEND.md)

正文和小标题均可编辑。关键词支持强调色、荧光笔和手绘圈三种样式。卡片高度和下方章节位置随正文自动更新。在素材库搜索「基金分红」可找到五个配套素材。示例文案仅供排版测试。

## 字造 · 艺术字工坊

[打开工坊](dist/index.html#type) · [骏马周报](dist/weekly-type.html) · [编辑周报标题](dist/index.html#weekly-type) · [查看桌面截图](examples/screens/type-studio.png) · [操作、协议和 MCP](TYPE.md)

输入自己的标题，在五套预设之间试排。选「曲线」可以拖动控制点。勾选「透明背景」再导出 PNG，可以单独取出字效。点「场景编辑」可继续调整图层、存为素材或导出独立 H5 和 JSON。「套用到骏马周报」会带入当前文案和字效，按原周报标题区域重新排版。

## 特效工坊

[光谱 · 特效展厅](dist/shader.html) · [编辑特效](dist/index.html#shader) · [星轨版周报](dist/weekly-shader.html) · [编辑周报头图](dist/index.html#weekly-shader) · [使用说明、JSON 和 MCP](SHADER.md)

展厅可以切换五种实时效果、暂停、隐藏界面和保存 PNG。点击「编辑特效」进入工坊，修改配色和材质参数，也可以直接套用到周报头图。手机点底部「属性」即可调整。离线使用请把 dist 放在同一目录，便于展厅打开编辑器。

## 交互工坊

[试玩《星光宝藏》](dist/treasure.html) · [编辑规则](dist/index.html#interaction) · [交互协议、MCP 和测试](INTERACTION.md) · [场景 JSON](examples/treasure.json)

把三枚星币拖入宝箱或逐个点按，再按住宝箱直到光条充满。打开工坊可以修改触发方式、条件、状态绑定和动作，点击「画布试玩」查看状态变化。试玩进度只留在当前页面，导出的独立 H5 和 JSON 从配置中的初始状态开始。

## 动画导演

[编辑滚动周报](dist/index.html#director) · [滚动版 H5](dist/weekly-director.html) · [自动播放《逐日》](dist/solar-director.html) · [轨道协议与操作方法](DIRECTOR.md)

选中任意子图层，点击「动效」可创建时间轴。编辑器支持拖动轨道、调整缓动、按秒定位和预览导出效果。顶部「动画导演」可载入周报示例。手机可通过「属性 → 动效」进入。

## 图片合成

[编辑《逐日》](dist/index.html#composer) · [观看独立 H5](dist/solar.html) · [周报合成版](dist/weekly-image.html) · [编辑周报骏马](dist/index.html#weekly-image) · [协议与操作说明](COMPOSER.md)

打开图片合成即可试用原图对比、本地换图、蒙版、边缘光、投影、调色和透视构图。导出文件内嵌图片，分享前请检查隐私。周报示例均为测试页面，未接入真实业务。

## 素材库 2.0 与图形工坊

[打开图形工坊](dist/index.html#graphics) · [动态示例](dist/tide.html) · [周报流光版](dist/weekly-motion.html) · [节点协议和使用方法](GRAPHICS.md)

45 个内置素材中有 10 个支持节点级编辑，另有 3 个图片合成素材、5 个动态特效和 5 个艺术字预设。选择图形图层后，展开左侧图层面板可单独调整节点，或直接在画布拖动贝塞尔控制点。图形工坊支持导出独立 H5。原来使用 art 预设的场景仍可打开。

## 《一周财富点睛》长页

- 打开 [独立 H5](dist/weekly.html) 查看长页。打开 [场景实验室](dist/index.html#weekly) 或点击「周报示例」逐层编辑。点击「导出 H5」下载改好的单文件页面。使用「导出 JSON」保留后续编辑所需的场景数据，刷新前请先保存。
- [场景 JSON](examples/weekly.json) 包含 107 个节点。根 designWidth 为 390，移动端等比缩放，独立网页最大展示宽度 480 px。内容区高度由文案和内距决定。参考图宽度 252 px 时实测内容高度约 1279 px。编辑器缩放只影响观察比例。
- [原尺寸对照截图](examples/screens/weekly-reference-size.png) · [高清长图](examples/screens/weekly.png) · [编辑器截图](examples/screens/weekly-editor.png)
- 品牌字按参考图排版，使用系统字体。蓝银骏马为本次生成的透明图片，光带、星芒和栏目插图由本地 Canvas 分层绘制。预设及文字样式在 src/weekly-art.js 内，浏览器与 MCP 共用。此版本尚未接入真实 graphicsRender。
- 此页面仅供版式测试。五张卡片和「联系客服」打开本地说明，「查看更多」提供栏目定位。逻辑见 src/weekly.html。交互按 entry1 到 entry5、contact、more 等 ID 绑定。没有在线客服、行情或业务链接。请勿发布或用于对客宣传。

## 素材库

[查看使用说明和五个素材 MCP 工具](assets/README.md) · [浏览首批 20 个预设](examples/screens/library.png) · [骏马组合示例](examples/gallop.json)

在 dist/index.html 中点右上角「素材库」可以搜索、收藏、调色、插入或导入素材。点「组合示例」查看骏马海报。在画布属性区点「存为素材」可复用整组图层。内置目录与自定义目录由 bundle.py 读取。

## 先看效果

用现代浏览器打开 **dist/index.html** 即可。单文件内含全部样式、脚本与示例，无外部资源。浏览器若禁止本地页面，可在解压目录运行 `python -m http.server 3000 --bind 127.0.0.1 --directory dist`，访问 http://127.0.0.1:3000/ 。

1. 选中最上方的「穿越周期」，在属性区切换长文案。适应画布模式会自动改变缩放比例，点百分比可切换到实际尺寸。手机用底部「图层」「画布」「属性」切换面板。
2. 选择「正文」编辑内容，移开焦点提交。调整左上角画布宽度，观察导读在 640 px 以上变为两列。点左下角「布局检查」查看提示。
3. 在 JSON 面板粘贴完整配置并应用。错误草稿不会替换画布。可撤销最近 50 步。仅保留内存状态，刷新前请导出 JSON。海报中的阅读按钮仅演示排版。
4. [短文案](examples/cycle.json) 和 [长文案](examples/cycle-long.json) 只差正文。对应[截图一](examples/screens/short.png)、[截图二](examples/screens/long.png)和 [Agent 描述草案](examples/sceneContainer.skills.json)。山景和等高线采用本地 Canvas 程序绘制。

## 场景协议草案

根节点设 `version: 1`，每个节点有全局唯一 id（英数字、短横线、下划线，最多 64 字符）、component 和可选 name。最多 150 节点，根深度为 0，最大深度 12。支持的字段及数值范围见 src/scene.js 的 validate。拒绝未知字段，文字按纯文本处理。

| 结构 | 约定 |
| --- | --- |
| sceneContainer | layout 为 vertical（默认）、horizontal、grid 或 free。横排无宽度的子项均分剩余宽度。grid 按 columns 等分。padding 采用 CSS 的一、二、四值数组，gap 为像素。clip 裁剪溢出。 |
| 图层 | background 是一个铺满容器的节点。children 是内容数组。decorations 是前景装饰数组。层内依声明顺序绘制。背景和装饰不参与流式高度计算。 |
| 自由定位 | children 设置 anchor 即脱离文档流。free 的全部子节点都脱离文档流，应给容器明确高度。九点锚位见 Scene.anchors，相对父容器与自身同名位置对齐。offset 为 [x,y] 像素，右下为正。未设锚点的装饰默认左上。 |
| 尺寸与变换 | width、height 支持 CSS 像素数、整数百分比或 auto，百分比高度需要明确的参照高度。根宽由画布控制。rotate 为角度，scale 以中心缩放，opacity 在 0 到 1 之间。变换不改变文档流占位。 |
| text | text 为纯文本。size、tracking 用像素，lineHeight 为倍数。color 为字色，fill 为底色。 |
| art | 兼容原有 preset。fit 缺省拉伸，cover 等比裁切，contain 等比完整显示。没有外部图片加载。 |
| imageComposer | [图片合成](COMPOSER.md)可使用内置透明骏马或本地图片，支持独立图层效果和透明蒙版。 |
| shaderRender | [五种动态材质](SHADER.md)可作为容器背景或独立图层，支持指针扰动。 |
| graphicsRender | [12 种绘制节点](GRAPHICS.md)使用 390 × 270 局部坐标，支持多层混合和动画。 |
| 主题 | 根 theme 仅定义六位十六进制颜色，用 $名称 引用。容器的 color 是底色。属性区直接改某层颜色会用固定色替换引用。 |
| 响应式 | responsive 是基于画布 CSS 像素宽度的覆盖数组，min 必填，max 可选，均含边界。命中多条按顺序浅覆盖。属性区显示基础值，断点值在 JSON 面板修改。 |

## 本地 MCP

需 Python 3.11+、Chromium 和中文字体。单页预览无需安装这些依赖。按目标机器实际情况选择 Python 解释器，下面的命令适用于 macOS 或 Linux。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m playwright install chromium
```

若系统已有 chromium 命令可跳过最后一步，或设置 CHROMIUM_PATH 为可执行文件路径。在支持 stdio 的 MCP 客户端配置中填解压后的绝对路径。

```json
{
  "mcpServers": {
    "magic-scene-lab": {
      "command": "/absolute/path/magic-scene/.venv/bin/python",
      "args": ["/absolute/path/magic-scene/server.py"]
    }
  }
}
```

每次调用传完整 scene，省略 width 时用 390。没有共享编辑状态。仅 save_asset 新建本地素材文件，浏览器面板不会自动同步。原型只适合本机可信输入。服务复用一个无头浏览器，每次在新的离线上下文中执行，场景和参数合计最多 5 MB，宽度 240–1440 px，整页截图高度上限 8192 px。没有开放网络端口。

| 工具 | 参数 | 返回 |
| --- | --- | --- |
| get_example_scene | name | 默认返回 cycle，另可选 treasure、spectra、dividend、weekly-type 和五套 [type-* 海报](TYPE.md) |
| list_text_effects | 无 | 艺术字材质、排列、动画和取值范围 |
| patch_creative_text | scene, layer_id, changes, width | 返回新场景、排版测量和布局问题 |
| list_shader_effects | 无 | 五种程序化特效、各自初始值和调参范围 |
| patch_shader_effects | scene, layer_id, changes, width | 返回新场景和当前渲染后端，保留未修改的 noise 参数 |
| list_interaction_types | 无 | 可用触发方式、动作和动画预设 |
| patch_interaction_rule | scene, rule_id, changes, width | 按 id 更新规则并返回场景与布局 |
| simulate_interactions | scene, events, width | 每步结果、最终状态、绑定值、布局及问题 |
| preview_scene | scene, width, time_ms, events | 在指定时间和交互状态下的整页 PNG |
| preview_component | scene, id, width, time_ms, events | 所在场景区域的 PNG，保留背景和前景覆盖 |
| get_layout_info | scene, width, time_ms | layers 和 issues。坐标相对画布左上角，单位 CSS px |
| check_overlap | scene, width | issues |
| list_motion_properties | 无 | [动效属性、取值范围与缓动](DIRECTOR.md) |
| patch_motion_track | scene, track_id, changes, width | 返回修改单条轨道后的场景 |
| capture_animation | scene, times_ms, width, layer_id | 返回 1–6 个时间点的 PNG |
| list_image_effects | 无 | 图片合成参数范围、可选值和预设 |
| patch_image_effects | scene, layer_id, changes, width | 合并指定效果字段，保留其他效果 |
| patch_scene_layer | scene, id, changes, width | 新的 scene、layers、issues。字段浅替换，null 删除可选字段。禁止改 id、组件类型、版本及子树结构 |

建议用 S 调用 preview_component，id 选 copy。再用 patch_scene_layer 修改 copy 的 text，取返回的 scene 重新预览。用一份长文案分别在 320、390、768 px 检查。遇到 text-clipped 先检查固定高度，遇到 outside 检查父级约束，遇到 overlap 再看截图判断是否有意叠放。

检测采用渲染后的轴对齐矩形，检查内容层同级相交和直接父级越界，容差 1 px。文字以自身滚动尺寸检查截断。零尺寸会提示 empty。背景、装饰允许与内容叠放。无法判断所有祖先裁剪、真实像素遮挡、对比度或字体缺字。旋转元素可能误报。不同平台字体会改变换行。

## 开发与复验

```sh
.venv/bin/python build.py
.venv/bin/python tests/test_studio.py
.venv/bin/python tests/test_mcp.py
.venv/bin/python tests/test_assets.py
.venv/bin/python tests/test_weekly.py
.venv/bin/python tests/test_graphics.py
.venv/bin/python tests/test_composer.py
.venv/bin/python tests/test_director.py
.venv/bin/python tests/test_interaction.py
.venv/bin/python tests/test_shader.py
.venv/bin/python tests/test_shader_exports.py
.venv/bin/python tests/test_type.py
.venv/bin/python tests/test_dividend.py
```

build.py 用标准库将 src、示例及本地素材打包到 dist 目录。修改源码后需重新构建。设置 CAPTURE_DIR=examples/screens 可更新界面测试截图。云端实测使用 Chromium、中文字体和 Python 3.12。下表为相同文字在本次环境下量到的根高度，单位为 CSS px。

| 宽度 | 短文 | 长文 | 按钮位移 |
| ---: | ---: | ---: | ---: |
| 320 | 630.30 | 785.64 | +155.34 |
| 390 | 619.17 | 748.63 | +129.46 |
| 768 | 675.66 | 805.11 | +129.45 |
| 1024 | 675.66 | 779.22 | +103.56 |

## 拿到源码后的接入顺序

1. 查清 row、column、card 的子节点存储、稳定标识、选中和撤销机制，以及 H5 单位换算。把本例 heading、story 两个分组映射到现有组件树，保留运营逐项编辑。若已有节点协议，优先适配它。
2. 用真实的文字组件和 graphicsRender 替换示例叶子。复用官方组件挂载、卸载和资源就绪信号，处理字体、图片与画布的异步加载。不要把测试用的整树重建或 Canvas 预设当作生产组件注册机制。
3. 让编辑器和 MCP 使用同一预览入口，再复跑长文案、锚点、切屏及异常场景。首个验收条件是编辑器保存重开后依然能单独修改正文，封面不移动，按钮随正文移动，预览结果和发布页一致。
4. 对照实际 themeTokens、aiStylePatch 和 skills 字段后再推广协议。检查 wealth.json、energy.json 的资源依赖及复用权限，再做素材索引。单独复现 baseChart 的四种图表类型和运行时分支，避免把转述的行号当作当前版本结论。
