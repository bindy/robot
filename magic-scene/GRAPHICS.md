# 魔方图形工坊 · 节点协议草案

[编辑星河潮汐](dist/index.html#graphics) · [播放 H5](dist/tide.html) · [周报流光版](dist/weekly-motion.html) · [编辑周报头图](dist/index.html#weekly-motion)

这是运行在独立场景实验室中的 Canvas 2D 原型。graphicsRender 是拟议组件名。未核对魔方仓库的同名组件协议，尚不能直接导入生产编辑器。

## 第一次编辑

1. 从编辑器右上角打开「图形工坊」。默认选中「流光主带」。在属性面板下方点「编辑路径」，拖动画布上的四个控制点。超出画布的点在边缘显示手柄，面板保留原始坐标，可直接输入精确数值。
2. 改变颜色、宽度、辉光范围、细丝数量和粒子数量，关闭「流动动画」可停用当前节点的动画。底部时间轴可暂停、定位或回到开头。静态素材不显示时间轴。
3. 在图层面板选中容器，点「＋ 图形」新建绘图层。选中绘图层或其节点，点「＋ 节点」添加一个绘制步骤。属性面板顶部可隐藏、上移、下移、复制、删除，点节点名称可改名。删除时至少保留一个节点。左侧列表中最上方的节点最后绘制。
4. 点「保存整组素材」得到一份独立副本。打开「素材库 → 节点素材」，可直接「编辑节点」或插入当前画布。图形工坊会载入示例，编辑素材会载入单独的临时场景，均可撤销。编辑器内刷新前请导出 JSON。导出 H5 可得到独立 HTML，不含编辑器界面。独立图形 H5 用空格暂停和继续。
5. 「周报示例」根节点可切换原版与流光版。流光版把头图中的星空、蓝色光带和金色光带换成三个独立绘图层。可单独改主光束、细丝、环境光和星点，马仍是透明图片。页面仅供测试，没有接入真实业务服务。

## 一个可以直接粘贴的场景

复制以下完整对象到编辑器的 JSON 面板并点击「应用配置」。[另存的示例文件](examples/ribbon.json)与下方配置一致。

```json
{
  "version": 1,
  "component": "sceneContainer",
  "id": "page",
  "designWidth": 390,
  "color": "#080D30",
  "children": [
    {
      "component": "graphicsRender",
      "id": "rays",
      "height": 270,
      "nodes": [
        {
          "id": "beam",
          "type": "lightRibbon",
          "path": [[0, 180], [150, 240], [300, 120], [390, 60]],
          "colors": ["#FF7300", "#FFD86B", "#FFFFFF"],
          "width": 12,
          "glow": 28,
          "strands": 36,
          "particles": 120,
          "animation": {"type": "flow", "speed": 0.6}
        }
      ]
    }
  ]
}
```

## 节点字段

每个图层的 nodes 包含 1–48 个节点。节点必须有 type 和图层内唯一的 id（1–48 个英数字、下划线或连字符）。数组按从底到顶的顺序绘制。下列字段均可省略，实际默认值和取值区间来自 src/graphics.js，也可通过 list_graphic_nodes 读取。

| type | 功能 | 主要参数 |
| --- | --- | --- |
| rect | 圆角矩形 | x、y 是左上角。width、height、radius |
| circle | 径向着色圆形 | x、y 是圆心。radius |
| bezier | 三次贝塞尔描边 | path、width |
| gradient | 线性渐变填充 | angle 为度数，0 向右，90 向下 |
| lightRibbon | 主光束、辉光、细丝与沿线粒子 | path、width、glow、strands、particles、fadeIn、animation |
| starburst | 星芒 | x、y、radius、rays、glow |
| particles | 沿路径分布的微粒 | path、count、size、spread、animation |
| sweep | 斜向扫光 | angle、width、position、animation |
| starfield | 星空闪烁 | count、size、animation |
| mountains | 多层山脊 | y、height、layers、roughness |
| techGrid | 透视网格 | y、spacing、width、perspective、animation |
| energyPlanet | 行星光晕及边缘流光 | x、y、radius、glow、angle、animation |

- 节点路径处于 390 × 270 的局部坐标系，path 为四个 [x,y] 点。图层 fit 可选 stretch（默认）、contain、cover。节点 width 为绘制单位，图层 width 由外部布局解释。
- 所有节点支持 name、hidden、opacity、blend、seed、colors。颜色表允许 1–8 个六位十六进制颜色，或 @primary 和 @accent，分别指向图层的 color 与 accent。图层色可引用场景主题。混合模式包括 normal、screen、lighter、multiply。混合只作用于同一个 Canvas 内的元素。
- 支持动画的节点在省略 animation 时使用内置默认值。设为 null 关闭，或使用 {"type":"flow","speed":0.2}。speed 范围为 −4 到 4，负数反向。路径光带的 fadeIn 范围为 0 到 0.75。seed 为 0–2147483647 整数。相同输入、时间和浏览器环境可复现同一帧。浏览器遵循减少动态效果设置。
- 节点只能使用列出的参数，不能传入脚本、任意 CSS 或外部资源。复杂度过高的图形会被拒绝。图层布局检查读取外部矩形，不评估内部光束、粒子之间的遮挡。图形动画仅覆盖节点本身，暂不包含跨组件时间线。

## 让 Agent 修改一条光带

1. 调用 list_graphic_nodes 读取 names、defaults、ranges。范围数组第三个值为 1 时要求整数。通过 search_assets 搜索 lightRibbon 或 graphicsRender。get_asset 可获取完整 source.nodes。
2. 用 insert_asset 把 ribbon-001 插入指定场景。返回的 insertedId 就是下一步的 layer_id。相同素材可多次插入，图层 ID 各不相同，内部节点 ID 复用。
3. 调用 patch_graphic_node，传入上一步的 scene、layer_id、node_id 为 flow，以及 changes 为 {"width":8,"glow":32,"particles":95}。新场景保存在返回值的 scene 字段。数组和 animation 按字段整体替换，节点 id 和 type 不允许局部改动。要增删或重排节点，用 patch_scene_layer 整体更新 nodes。
4. 用 preview_scene 或 preview_component 分别在 time_ms 为 0 和 1500 时预览。preview_asset 也支持 time_ms。范围为 0–3600000 毫秒，省略时固定在起始帧。返回 PNG，不修改场景。需要沉淀时通过 save_asset 保存整个图形图层。
5. [星河潮汐场景](examples/tide.json)可用 layer_id 为 tide、node_id 为 ribbon 复验。[流光版周报](examples/weekly-motion.json)可用 layer_id 为 wake2、node_id 为 beam 调整金色主光束。

对应的自动化检查在 tests/test_graphics.py 和 tests/test_mcp.py。前者检查拖动控制点、图层操作、全部 12 种节点、离线导出和再次编辑，后者通过真实 stdio 会话检查节点查询、修改和定时渲染。
