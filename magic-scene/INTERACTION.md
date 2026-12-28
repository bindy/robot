# 交互工坊 · interactionLayer

[试玩星光宝藏](dist/treasure.html) · [编辑示例](dist/index.html#interaction) · [完整配置](examples/treasure.json) · [手机界面](examples/screens/interaction-mobile.png) · [开箱画面](examples/screens/treasure-open.png)

![交互工坊](examples/screens/interaction.png)

## 改一条规则

1. 打开 `dist/index.html`，点「交互工坊」载入星光宝藏。若已有作品，先导出 JSON 保存。想给已有作品加规则，可以直接选中子图层，点右侧「交互 → 添加交互」。手机从底栏「属性」进入。
2. 在「场景交互」选「长按开启宝箱」，将时长从 800 改为 500，切出输入框。可用撤销和重做比较。
3. 点「画布试玩」。将三枚星币逐个拖进宝箱，或轻点星币。看底栏的 count 递增。按住宝箱，等光条走满，观察 opened 变成 true。点「再玩一次」恢复初始值。键盘用户可按 Tab 聚焦目标，再用 Enter 或空格完成操作。
4. 点「结束试玩」回到初始画面。在右侧可换拖放目标、移动方向、动画对象和效果，增删动作或向上移动动作。条件、初始状态和全页绑定使用面板底部的 JSON 编辑框。修改后先点「应用条件与绑定」再切换图层，未应用的草稿不会写入场景。
5. 点「预览 H5」在独立页面中测试。导出 H5 得到可离线运行的单文件。导出 JSON 供后续编辑。在「JSON」页签粘贴配置并点「应用配置」即可恢复。只有当前页面保存试玩进度，调整窗口大小会保留进度，刷新、重播或退出试玩会清空。
6. 搜索素材库中的「星光宝藏」可复用 `vault-coin`、`vault-closed`、`vault-open`。素材携带图层外观，交互由所在场景负责。复用完整玩法请复制场景 JSON。

## 最小示例

把这段完整场景粘到编辑器的「JSON」页签。点击标题可切换第二行文字的显隐，再点恢复。动画与显隐共用同一条规则。

```json
{
  "id": "sample",
  "component": "sceneContainer",
  "version": 1,
  "layout": "vertical",
  "gap": 14,
  "padding": [24],
  "color": "#151C55",
  "children": [
    {"id": "button", "component": "text", "text": "点击查看提示", "size": 21, "color": "#FFE39A"},
    {"id": "tip", "component": "text", "text": "再点一次即可收起", "size": 16, "color": "#FFFFFF"}
  ],
  "interactionLayer": {
    "state": {"expanded": false},
    "rules": [{
      "id": "toggleTip", "target": "button", "trigger": "tap",
      "actions": [
        {"type": "toggle", "key": "expanded"},
        {"type": "playAnimation", "target": "button", "effect": "pulse"}
      ]
    }],
    "bindings": [
      {"target": "tip", "property": "visible", "when": [{"key": "expanded", "value": true}]}
    ]
  }
}
```

## 协议范围

根节点的 `interactionLayer` 包含初始状态 `state`、规则 `rules` 和可选的绑定 `bindings`。目标使用场景子图层的 id。内部绘图节点不能作为独立触发目标。每个图层同时只启用一条规则，可用 disabled 停用。label 用于辅助朗读。

| 触发 | 行为 |
| --- | --- |
| tap | 点击热点，执行 actions |
| longPress | 持续按压 duration 毫秒，默认 700，允许 200–5000 的整数。提前松开、移动超过 14 CSS 像素、窗口失焦或触控中断会取消 |
| drag | 松开时以拖动图层中心是否落进 onDrop.target 的轴对齐矩形判断命中。命中才执行 onDrop.actions。拖放结束恢复原坐标。tapToDrop 可允许轻点代替拖放 |

拖拽范围由 constraints.bounds 控制，可选 parent 或 none。方向 constraints.axis 可选 both、x、y，使用屏幕坐标轴。默认限制在直接父层内并允许双轴移动。旋转或不规则元素的命中范围为包围矩形。内容裁剪仍然有效。

- 状态值为布尔、数值或字符串。最多 40 个状态、80 条规则和 100 个绑定。每条规则可有 1–16 个动作。状态名和规则 id 以英文字母开头，后续允许字母、数字、下划线或连字符，最长 48 字符。避开对象原型属性名。
- when 中最多八个条件，全部满足才触发。op 默认 eq，也可用 ne、gte、lte，后两项仅用于数值。条件与赋值必须匹配初始类型。数值限制在 ±1000000，字符串不超过 160 字符。
- setState 赋值，increment 累加并限制范围，toggle 反转布尔值，reset 恢复初值。状态依次更新后统一刷新绑定，再执行 playAnimation。支持 pulse、pop、shake 和 burst 四种反馈。系统偏好减少动态效果时跳过装饰动画。
- visible 依据 when 隐藏或显示已渲染图层，隐藏后保留占位，布局检查跳过隐藏层。静态 hidden 或响应式规则移除的图层不能由绑定重新创建。text 只绑定文字层，template 支持 `{count}` 等占位符并作为纯文字写入。
- 支持单指、鼠标、键盘。尚未提供双指缩放、陀螺仪或物理碰撞。动画反馈使用内置效果。规则不能注入脚本、调用业务接口或发奖。此版本为独立原型，未连接魔方生产运行时。

## MCP 回放

按[本地 MCP 安装步骤](README.md#本地-mcp)启动。先调用 get_example_scene 并传入 `{"name":"treasure"}`，把返回对象作为 scene。list_interaction_types 返回触发、动作及动画字典。

把下面的数组作为 events 传给 simulate_interactions。返回的 steps 可以逐步检查 accepted、reason、state 和 effects。预期最终 count 为 3，opened 为 true，bindings 中 prize.visible 为 true。

```json
[
  {"type":"drag","target":"coin1","dropTarget":"chest"},
  {"type":"tap","target":"coin2"},
  {"type":"tap","target":"coin3"},
  {"type":"longPress","target":"chest","duration":850}
]
```

- preview_scene 和 preview_component 可接收相同 events 返回最终状态的 PNG。后者另传 id，如 prize。每次调用都从初始值开始，最多 80 步。回放使用逻辑事件，拖放传目标 id，不模拟指针轨迹。短暂动画记录在 effects，截图显示稳定状态。
- patch_interaction_rule 接收 scene、rule_id 和 changes。将 openVault 的 duration 改为 1000，取返回的 scene 再次传入相同 events，最后一步应返回 tooShort。嵌套对象和数组整体替换。切换触发类型若需删除字段，可用 patch_scene_layer 在根节点替换整份 interactionLayer。
- 开发复验运行 `python build.py`、`python tests/test_interaction.py`、`python tests/test_mcp.py`。浏览器脚本覆盖拖放、取消、误触、重复计数、长按、触屏模拟、键盘、界面编辑及导出。
