# 字造 · 魔方艺术字工坊

[工坊](dist/index.html#type)　[场景编辑](dist/index.html#lettering)　[周报成品](dist/weekly-type.html)　[编辑周报](dist/index.html#weekly-type)

![工坊实测截图](examples/screens/type-studio.png)

## 试做一个标题

1. 打开工坊，输入「一周财富点睛」。换预设将保留手动输入的文字，重置会恢复当前预设的示例文字和参数。
2. 点「冰蓝银铬」和「平直」，切换字体和动画。长标题可以增加最多行数，观察右上角的实际行数和字号。切到「曲线」后，拖动四个点或用方向键调整曲线。
3. 按暂停并拖动进度条选帧。勾选「透明背景」可以单独导出文字，关闭后可导出整张海报。两者均为 1536 × 896 PNG。进入场景编辑后，选中艺术标题，可用属性面板下载该图层尺寸的透明 PNG。
4. 点「套用到骏马周报」将当前标题和字效放入周报副本。周报沿用 390 × 60 的标题区域，字号上限 50，按比例换算字距并开启自动适配。内容较多时请检查手机上的可读性。点击撤销可回到此前的场景。
5. 在场景编辑器可单独修改文字、背景、装饰，或在容器上点「添加艺术字」。手机点底部「属性」。选中艺术字后点「存为素材」，可供当前浏览器继续使用。用「导出 JSON」保留可编辑数据，用「导出 H5」保存可独立播放的网页。刷新会清除未保存的工坊草稿。

[手机截图](examples/screens/type-mobile.png)　[周报截图](examples/screens/weekly-type.png)　[周报场景](examples/weekly-type.json)

## 场景和素材

预设海报包含可独立隐藏的底纹。素材库中的同名条目只包含艺术字图层，方便叠加到其他组件上。海报文字图层 ID 为 `lettering`，周报主标题为 `title`。

| 名称 | 素材 ID | 预览 | 可编辑场景 |
| --- | --- | --- | --- |
| 赤金浮雕 | type-gold | [流金岁月](dist/lettering/type-gold.html) | [JSON](examples/type-gold.json) |
| 冰蓝银铬 | type-silver | [破浪而上](dist/lettering/type-silver.html) | [JSON](examples/type-silver.json) |
| 霓虹灯管 | type-neon | [霓虹夜游](dist/lettering/type-neon.html) | [JSON](examples/type-neon.json) |
| 山水墨印 | type-ink | [春日来信](dist/lettering/type-ink.html) | [JSON](examples/type-ink.json) |
| 撞色漫画 | type-pop | [潮流玩家](dist/lettering/type-pop.html) | [JSON](examples/type-pop.json) |

## creativeText 配置提案

下面的节点可加入 sceneContainer 的 children。样例运行时用 Canvas 绘制，文字原文保存在 JSON 及画布的无障碍标签中。

```json
{
  "id": "headline",
  "component": "creativeText",
  "text": "一周财富点睛",
  "width": "100%",
  "height": 60,
  "material": "silver",
  "color": "#66BBFF",
  "accent": "#FFFFFF",
  "shape": "line",
  "font": "sans",
  "weight": 900,
  "size": 50,
  "tracking": 2,
  "slant": 12,
  "outline": 1.1,
  "depth": 6,
  "autoFit": true,
  "maxLines": 1,
  "motion": "shine",
  "speed": 1
}
```

| 字段 | 取值及行为 |
| --- | --- |
| text | 1–100 个字素，最多 300 个 UTF-16 码元，手动换行最多 4 行。每个场景合计最多 500 个字素 |
| material | gold、silver、neon、ink、pop。霓虹使用辉光，忽略厚度 |
| color、accent | 主色和辅助色，可用六位十六进制颜色或场景主题变量，如 `$primary` |
| font、weight、size | serif 或 sans，字重 100–900，字号上限 6–256 设计像素 |
| tracking、slant | 字距 −10 至 40，倾角 −24° 至 24°。字距按实际字号比例缩放，限制在 −0.14 至 0.8 em |
| depth、outline | 立体厚度 0–16，描边 0–5，均按字号百分比设置 |
| shape | line 平直、arc 弧形、path 三次贝塞尔曲线。弧形和曲线仅支持一行，换行符转为空格 |
| bend | 弧形总角度 −150° 至 150° |
| path | 例如 `[[0.02,0.62],[0.31,0.04],[0.66,0.99],[0.98,0.33]]`。依次为起点、两个控制点和终点。坐标 0–1，x 不递减且首尾至少相差 0.1。按弧长分配字形，再以字形包围盒居中 |
| autoFit、maxLines | 默认开启缩放。平直文字可在 1–4 行内择取能保留最大字号的排法，手动换行优先。关闭缩放时使用指定字号，越界报告 text-clipped |
| motion | none 静止、shine 流光、wave 波浪、lift 跃起、pulse 缩放。启用系统减少动态效果偏好时，工坊和独立海报初始暂停 |
| speed、stagger | 速度倍率 0.1–3，逐字动画的相邻起始间隔 0–0.5 秒 |

## Agent 调用

1. 调用 `list_text_effects` 读取材质、形状、动效、默认值和范围。用 `search_assets` 搜索「艺术字」，再用 `insert_asset` 插入，也可用 `get_example_scene` 打开上述五套示例或 `weekly-type`。
2. 用 `patch_creative_text` 传入完整 scene、layer_id 和 changes，例如 `{"text":"全球市场周报","shape":"line","material":"silver","maxLines":2}`。切换材质时若未指定色值，则采用该材质的默认配色。原场景保持不变。
3. 用返回的新 scene 继续编辑。layers 中对应图层的 typography 提供字形数、行数、字号、边界与截字状态。typography 使用图层内设计像素，外层 fontSize 计入画布设计宽度缩放。
4. 用 `preview_component` 检查局部效果，用 `capture_animation` 在 0、700、1400 毫秒采样核对字效。手动核查弧度过大、负字距、复杂组合字符、装饰遮挡及配色对比。

## 边界和复验

这是独立原型，尚未对接真实魔方编辑器。字体使用本地系统回退，平台差异可能改变字宽和字重。支持 Intl.Segmenter 的浏览器按字素切分，其他浏览器按 Unicode 码点切分。逐字排版适合短标题，暂不支持复杂连写、双向段落、任意 SVG 路径或可编辑的字体轮廓。自动适配按外框估算，不检测单字间互相遮挡。

运行 `python build.py` 重建离线文件。执行 `python tests/test_type.py` 验证工坊、导出、手机触屏和独立页面，执行 `python tests/test_mcp.py` 验证协议。测试依赖见[主说明](README.md)。
