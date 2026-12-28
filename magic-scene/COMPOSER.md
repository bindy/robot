# 图片合成 · imageComposer

[编辑《逐日》](dist/index.html#composer) · [播放成片](dist/solar.html) · [编辑周报头图](dist/index.html#weekly-image) · [合成版周报](dist/weekly-image.html)

![从蓝银到鎏金的原图对比](examples/screens/comparison.png)

## 第一次使用

1. 在浏览器打开 `dist/index.html`，点「图片合成」。默认选中「鎏金骏马」。手机上点底部「属性」打开面板。
2. 点画布上方的「原图对比」按钮，拖动分界线。左侧显示原图，右侧显示当前合成结果。两侧共用图内缩放、焦点、外层几何和场景。再次点击可关闭。
3. 试选原色、冰川、鎏金或极光。这四种预设只改光影和调色，保留构图和蒙版。「重置效果」会一并清除蒙版和构图参数。操作可以撤销。
4. 点「更换图片」选择本地 PNG、JPEG 或 WebP，原有光色参数会保留，旧的图片蒙版会移除。要保留原图层，可以先选择容器，再点「添加图片图层」。
5. 在「蒙版」中导入透明图或黑白图。切换到「构图」后，用「按透明轮廓取景」按可见像素居中取景，调节倾斜、焦点和虚化。图层边界会裁掉超出的光影，缩小图内缩放可为边缘留白。
6. 点「存为素材」保存可再次编辑的副本。在「素材库 → 图片合成」中选择素材，点「编辑合成」单独编辑，或点「插入画布」重复使用。素材库内置了 `solar-001` 和 `frost-001` 两种光色方案，共用一张透明骏马底图。

## 导出和隐私

- 「导出 PNG」保存当前图片图层的画布，包含蒙版、透视和光影，保留透明背景。图层外部的旋转、缩放、不透明度以及其他图层由页面布局处理，使用「导出 H5」可保留整页效果。对比分界线不会导出。
- 「导出 JSON」保留图片、蒙版和编辑参数。刷新前请先保存。用编辑器的 JSON 面板粘贴并应用即可恢复。下载的素材条目用素材库的「导入素材」恢复。
- 浏览器在本机处理图片，编辑器没有上传接口。导出的 JSON 和 HTML 会包含可恢复的完整图片数据，即使某区域已被蒙版遮住。分享前请移除敏感内容。自定义素材使用浏览器本地存储，请另存备份。
- 本原型按透明通道或用户提供的蒙版合成。未接入服务端人物或物体分割模型。普通实底照片需要先准备蒙版才能沿主体轮廓打光。虚化作用于整张图片，前后景可分层控制。建议使用新版 Chromium。

## 场景协议

以下场景可直接应用。完整示例见 [solar.json](examples/solar.json) 和 [weekly-image.json](examples/weekly-image.json)。同一份配置由编辑器、单文件 H5 和本地 MCP 读取。

```json
{
  "id": "poster",
  "version": 1,
  "component": "sceneContainer",
  "designWidth": 390,
  "color": "#111028",
  "children": [
    {
      "id": "stallion",
      "component": "imageComposer",
      "image": "chromeHorse",
      "height": 270,
      "fit": "contain",
      "effects": {
        "zoom": 80,
        "shadows": "#300E25",
        "middle": "#D97132",
        "lights": "#FFE590",
        "tone": 98,
        "rimColor": "#FFF4BB",
        "rimStrength": 82,
        "rimWidth": 1.55,
        "rimAngle": -45,
        "glow": 9,
        "shadowStrength": 70,
        "shadowY": 6
      }
    }
  ]
}
```

| 字段 | 用途 |
| --- | --- |
| image、mask | image 必填，mask 可省略。值为内置 chromeHorse 或内嵌 PNG data URI。仅接收本地像素来源。 |
| fit | contain 等比完整显示，cover 等比裁剪，stretch 铺满。默认 contain。 |
| effects.zoom、focusX、focusY | 图内缩放 10–300%，焦点 0–100%，中心为 50。cover 在图片足够大时限制焦点以免露底。 |
| effects.maskChannel、invert | alpha 使用透明度，luma 使用亮度乘透明度。invert 反转蒙版。蒙版与原图矩形对齐，相乘后仍保留原图透明边缘。 |
| effects.fade、fadeStart、fadeEnd、fadeAngle | none、linear 或 radial。起止值是 0–100 的百分比，起点须小于终点。线性渐隐 0° 向右、90° 向下。 |
| effects.rimColor、rimStrength、rimAngle、rimWidth、glow | 方向性内缘光，角度 0° 从右侧照入。外发光沿整个轮廓扩散。强度 0–100。 |
| effects.shadowColor、shadowStrength、shadowX、shadowY、shadowBlur | 轮廓投影的颜色、强度、位移和柔化。光影长度以 390 × 270 为基准，随图层大小等比缩放。 |
| effects.brightness、contrast、saturation | 亮度和对比度 −100 到 100，饱和度 0–200。 |
| effects.shadows、middle、lights、tone | 暗部、中间调、高光的六位十六进制颜色。最亮处过渡至白色，tone 控制映射混合比例 0–100。 |
| effects.tiltX、tiltY、blur | 绕水平或竖直轴透视倾斜 −45° 到 45°，虚化 0–20。 |

导入时单张原图最多 12 MB、3200 万像素。浏览器转为静态 PNG，长边至多 1536 像素，并按需缩小至每个数据 URI 最多 100 万字符。场景允许至多 32 个图片图层，图片与蒙版合计最多 360 万字符。输出精度取决于图层的实际渲染分辨率。请保留高分辨率原件。

## Agent 调用

1. 用 `list_image_effects` 查询默认值、范围、可选值和四套预设。用 `search_assets` 搜索 imageComposer，或用 `get_asset` 读取 solar-001。
2. 调用 `insert_asset` 插入素材，使用返回的 scene 和 insertedId。也可直接读取 solar.json，图层 ID 为 stallion。周报合成版的 ID 为 horse。
3. 调用 `patch_image_effects`，传入 scene、layer_id 和 `changes`，例如 `{"rimStrength":65,"fade":"linear","fadeStart":68}`。其他参数保留，单个字段传 null 可恢复默认值。替换 image、mask 或 fit 用 `patch_scene_layer`。
4. 用 `preview_scene` 或 `preview_component` 查看结果。动态背景可通过 time_ms 固定画面。确认后用 `save_asset` 写入本地素材目录。浏览器和本地 MCP 的自定义素材存储彼此独立。

图像处理代码位于 `src/composer.js`，界面逻辑位于 `src/composer-editor.js`。回归验证见 `tests/test_composer.py` 和 `tests/test_mcp.py`。本协议尚未和正式魔方仓库核对。
