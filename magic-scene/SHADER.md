# 特效工坊 · shaderRender

[打开光谱展厅](dist/shader.html) · [编辑液态金属](dist/index.html#shader) · [星轨版周报](dist/weekly-shader.html) · [编辑周报头图](dist/index.html#weekly-shader) · [查看手机截图](examples/screens/shader-mobile.png)

![光谱 · 特效展厅](examples/screens/shader-gallery.png)

## 从选材到导出

1. 在展厅底部点缩略图，或按左右方向键切换。移动指针或手指可以扰动光影。右上角可暂停、隐藏界面或下载可见区域的 PNG。按 Esc 或点右上角的还原按钮可恢复界面。
2. 点「编辑特效」打开选中的材质。离线使用请解压完整目录，保留同目录的 `dist/shader.html` 和 `dist/index.html`。在手机上点击底栏「属性」即可调参。
3. 点击色块修改配色，拖动滑块调整尺度、层数、扭曲、高光、速度和颗粒。修改会进入撤销历史。「恢复默认」恢复该效果的默认参数。「随机变化」改变种子，保存 JSON 后可重现。
4. 点「套用到周报头图」可把当前特效放到骏马与光带后面。操作会载入一份新的示例场景，支持撤销。周报仅用于排版测试。标题、主体、光带和程序化背景都是独立图层。
5. 要在自己的场景中使用，选中容器并点「添加特效图层」，或在「素材库 → 动态特效」里搜索和插入。已有背景的容器可选择内容层或装饰层。调好参数后可「存为素材」复用。
6. 「保存当前帧」下载所选材质的原始画布，不含其他图层、位移和外层蒙版。精细截图请先暂停，再拖动时间条。「导出 H5」生成当前场景的独立网页。「导出 JSON」保存可编辑的场景，后续可在 JSON 面板中粘贴并应用。

![编辑器](examples/screens/shader-editor.png)

## 五个内置效果

| 效果 | effect | 素材编号 | 适合的画面 |
| --- | --- | --- | --- |
| [液态金属](dist/index.html#shader/liquidMetal) | liquidMetal | fx-liquidMetal | 冷色金属、科技封面、产品主视觉 |
| [流体渐变](dist/index.html#shader/fluidGradient) | fluidGradient | fx-fluidGradient | 氛围底色、柔和光晕 |
| [动态丝绸](dist/index.html#shader/silk) | silk | fx-silk | 节日海报、舞台背景 |
| [星空隧道](dist/index.html#shader/starTunnel) | starTunnel | fx-starTunnel | 星空、加速、穿梭 |
| [能量漩涡](dist/index.html#shader/energyVortex) | energyVortex | fx-energyVortex | 黑洞、旋转星云、开场视觉 |

每个特效还可单独使用。素材包的 `effects` 目录包含五对同名 `.html` 和 `.json` 文件。打开 HTML 即可离线播放，把场景 JSON 粘贴到编辑器可继续改动。素材条目本身保存在 `catalog.json` 中。

## 最小配置

下面是一份可直接粘贴到编辑器的场景。完整示例见 [spectra.json](examples/spectra.json)，多层组合见 [weekly-shader.json](examples/weekly-shader.json)。

```json
{
  "version": 1,
  "component": "sceneContainer",
  "id": "cover",
  "designWidth": 768,
  "height": 480,
  "clip": true,
  "background": {
    "id": "surface",
    "component": "shaderRender",
    "effect": "liquidMetal",
    "colors": ["#071448", "#147CFF", "#A3EFFF", "#FFFFFF"],
    "noise": {"scale": 2.8, "octaves": 5},
    "distortion": 0.35,
    "metallic": 0.9,
    "speed": 0.25,
    "interaction": "pointer"
  }
}
```

effect 必填。其余特效参数缺省时使用对应预设。可把多个特效放在背景、内容或装饰层，通过 opacity 合成，叠加文字、graphicsRender 和 imageComposer。每个场景最多六个特效图层。缩放图层使用外层 scale，调整材质纹理使用 noise.scale。

| 字段 | 范围和含义 |
| --- | --- |
| colors | 4 个 #RRGGBB 颜色，按暗部、中间色、亮部、高光排列 |
| noise.scale | 0.5–6，影响纹理密度或径向尺度 |
| noise.octaves | 1–6 的整数，控制细节迭代或星轨层数 |
| distortion | 0–1，扭曲幅度 |
| metallic | 0–1，镜面反射或高光强度 |
| speed | 0–2，设为 0 时停止自动变化 |
| grain | 0–0.2，细粒噪点幅度 |
| seed | 0–999 的整数，控制起始相位 |
| interaction | pointer 或 none，后者关闭指针和触摸扰动 |

## MCP 操作

按 [本地 MCP 说明](README.md#本地-mcp)启动服务。所有操作按次传入完整 scene。

- list_shader_effects 返回效果名、预设、范围及交互枚举。get_example_scene 传入 `{"name":"spectra"}` 即可取得示例。
- search_assets 传入 `{"query":"shaderRender"}` 检索内置特效。preview_asset 可传 asset_id、params 和 time_ms。insert_asset 默认插入背景，不会覆盖已有背景。
- patch_shader_effects 传入 scene、layer_id 和 changes。例如对 surface 传入 `{"noise":{"scale":3.4},"speed":0.5}`，原来的层数会保留。colors 需一次传四个颜色，顶层可选字段传 null 恢复默认。仅修改 effect 会保留显式参数。要换成另一套完整预设，同时传入该预设的参数。
- preview_scene、preview_component 和 capture_animation 均可采样时间。给 capture_animation 传 `times_ms` 为 `[0,1200,0]` 可以核对首尾画面。get_layout_info 在有特效时返回 shaders 数组，backend 为 webgl 或 canvas。
- 使用已有动画导演时，特效与其他图层共用时间轴。用户选择减少动态效果后，独立 H5 和展厅默认静止，仍可手动播放或编辑。MCP 截图不附带鼠标扰动。

## 实现与限制

固定的 GLSL 程序位于 src/shader-code.js。JSON 只允许预设名称和经过校验的数据，不能传入自定义着色器源码。各图层共享一个 WebGL 上下文。播放时限制内部渲染像素量，暂停和定时截图时按画布分辨率绘制。WebGL 不可用时自动改用低分辨率 Canvas 近似算法，部分细节和参数效果会有差异。不同 GPU 的浮点运算也可能产生细微差别。

这是离线实验室的协议提案，未接入生产魔方编辑器、业务接口或服务端素材库。复验可运行 `python build.py`、`python tests/test_shader.py` 和 `python tests/test_mcp.py`。
