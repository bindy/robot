# 动画导演 · motionDirector

[编辑滚动周报](dist/index.html#director) · [体验滚动周报](dist/weekly-director.html) · [编辑《逐日》](dist/index.html#solar-director) · [播放《逐日》](dist/solar-director.html)

![带轨道编辑器的滚动周报](examples/screens/director.png)

## 试做一次分镜

1. 打开 `dist/index.html`，点击顶部「动画导演」载入周报。左侧选择「冰蓝骏马」，点时间轴的「筛选」只看它的轨道。编辑器初始停在 1.98 秒，点击回到开头后再播放即可看全片。
2. 点击某一行的图层名，定位到这一段中间。拖动色块平移时间，拖动两端改变长度。右侧「动效」面板可输入精确秒数、起始值、结束值，也可以更换目标图层和缓动曲线。关闭「启用」可临时排除这条轨道。
3. 点击标尺跳转，或拖动播放头逐帧检查。时间轴播放时，滚动型页面会跟着进度移动。点击「预览 H5」体验实际滚动效果，点「重播」重新载入当前版本。手机屏幕底部可切换图层、画布和属性。
4. 给已有场景加动画时，选中一个图层，进入右侧「动效」并点「新建时间轴」，再点「＋ 轨道」。可以用「属性」继续改文案、图片和图形。发生误操作可撤销或重做。
5. 点「导出 JSON」保存可编辑配置，或点「导出 H5」保存独立网页。预览进度与暂停状态不写入文件。自定义图片会随导出文件保留。将局部图层存入素材库时只提取素材本身，整页时间轴随场景 JSON 保存。

## 滚动版周报

![四个开场时间点的画面](examples/screens/storyboard.png)

| 进度 | 页面行为 |
| --- | --- |
| 0–2.08 秒 | 自动开场。骏马向右上方进场，蓝金光带展开，标题去模糊，市场回顾和宏观事件依次出现。 |
| 2.08–2.80 秒 | 页面前 160 px 的滚动控制首屏停驻。骏马和星空放大，金色光带下移。 |
| 2.80–8.00 秒 | 实际剩余滚动距离映射到后续时间轴。资产配置、策略及 5 个栏目卡片依次展开。到底保持终帧。 |

滚动到一半时可以反向拖回。回到顶部会保留已完成的开场，重新加载页面可重播。开启系统「减少动态效果」时，导出页面使用原始静态排版，取消停驻和图形动画。周报延用原有演示按钮和风险提示，未连接真实业务。

## 最小示例

复制到编辑器 JSON 面板并应用，即可得到一段 3 秒的标题入场动画。

```json
{
  "version": 1,
  "id": "scene",
  "component": "sceneContainer",
  "designWidth": 390,
  "color": "#060F3A",
  "padding": [80, 30],
  "clip": true,
  "children": [
    {"id": "heading", "component": "text", "text": "一周财富点睛", "size": 32, "weight": 900, "align": "center", "color": "#FFFFFF"}
  ],
  "motionDirector": {
    "trigger": "auto",
    "duration": 3000,
    "tracks": [
      {"id": "move", "target": "heading", "property": "translateY", "from": 45, "to": 0, "start": 0, "end": 0.5, "ease": "easeOut"},
      {"id": "fade", "target": "heading", "property": "opacity", "from": 0, "to": 1, "start": 0, "end": 0.4},
      {"id": "focus", "target": "heading", "property": "scale", "from": 1, "to": 1.1, "start": 0.5, "end": 1, "ease": "sine"}
    ]
  }
}
```

## 时间轴规则

- 场景根节点可选填 motionDirector。trigger 为 auto 或 scroll。duration 取 100–120000 间的整数毫秒。auto 播放一次，停在终帧。scroll 使用 duration 换算图形时钟与预览帧，实际快慢由读者滚动决定。
- intro 是自动开场占比，默认 0，范围 0–0.95。滚动会跳过未播完的开场。pin 打开后，pinDistance 是停驻的 CSS 像素数，默认 520。pinUntil 决定滚动到哪个时间点后释放页面，默认 1，须大于 intro。
- 内容短于一屏时，有停驻距离的场景用这段距离走完剩余动画。没有可滚动距离且未启用停驻时，会自动播放。编辑器内标尺、MCP 和 H5 使用同一帧采样函数。
- tracks 至多 100 条。target 必须是场景内子图层的 ID。轨道 id 建议唯一并显式填写，使用英数字、下划线或短横线，最长 64 个字符。省略时 MCP 按数组位置使用 @0、@1 等编号。
- start 和 end 是 0–1 比例，起点必须早于终点。首段前保持 from，尾段后保持 to。相同目标与属性可有多个不重叠的区间，间隙沿用上一段终值，后一个区间开始时使用自己的起始值。不同属性会叠加。disabled 为 true 时忽略该段。
- ease 可选 linear、easeIn、easeOut、easeInOut、sine。未填时使用 linear。图形节点共享时间轴，暂停、跳转或反向滚动时光带与粒子也会同步定位。页面自带的布局位置和编辑参数保持不变。

| property | 单位与范围 |
| --- | --- |
| translateX、translateY | 图层原有位置上的位移，−4096 到 4096 设计像素 |
| rotate | 相对旋转，−1080° 到 1080° |
| scale | 原缩放的倍数，0.01–6 |
| opacity | 原不透明度的倍数，0–1 |
| revealX、revealY | 分别从左向右、从上向下显示图层的比例，0–1 |
| blur | 叠加模糊半径，0–40 设计像素 |

轨道目标是图层。若希望分别控制同一张图里的光束和粒子，请先放入独立图层。时间轴不改变文档流高度。图层被裁剪时检查父容器的 clip 和自身尺寸。动画中的短暂交叠由设计者判断。

## Agent 使用方法

完整配置见 [weekly-director.json](examples/weekly-director.json) 和 [solar-director.json](examples/solar-director.json)。按 [主说明](README.md) 运行本地 stdio MCP。

| 工具 | 示例与结果 |
| --- | --- |
| list_motion_properties | 查询属性名、范围、建议起止值、缓动与触发方式。 |
| patch_motion_track | 传入 scene、track_id 为 horse-translateX、changes 为 `{"from":-180,"ease":"sine"}`。使用返回值中的新 scene 继续预览。 |
| patch_scene_layer | 对场景根 id 整体替换 motionDirector，可新增、删除轨道或改变触发方式。 |
| capture_animation | 传入 scene、layer_id 为 cover、times_ms 为 `[350,750,1200,2080]`，按顺序返回 PNG。每次 1–6 帧。省略 layer_id 截取整页。 |
| get_layout_info | 省略 time_ms 获取基础排版。传入 750 可读取该时刻的实际图层矩形和 motion 中的动画值。 |
| preview_component、preview_scene | time_ms 直接指定时间轴毫秒。省略时取第 0 帧，可能有图层尚未入场。 |

MCP 截取内容坐标中的场景或图层。首屏停驻和视口滚动属于 H5 播放行为，在「预览 H5」中检查。导出为离线 HTML、JSON，逐帧采样为 PNG。当前版本运行在独立场景实验室，尚未适配生产魔方编辑器。
