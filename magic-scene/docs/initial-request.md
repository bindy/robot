# 最初的魔方创作需求

[回到开发对话](chat-history.md) · [查看 v2.6 说明](../README.md)

以下为用户首条长消息的公开整理版，保留原有优先级、设计示例和提议的 JSON。已将内部仓库名、统计目录和绝对路径简化为模块角色，统一了标题、表格和代码排版。文中关于原项目的判断来自当时的用户观察，协议是设计提案，当前实现请以源码和示例为准。

---

我现在远端电脑离线了，我给你最新的信息，看看可以先做什么。我看了一下整个魔方项目，包括〔三个模块名已省略〕。

我觉得你现在已经有了相当不错的基础。特别是 graphicsRender、threeRender、svgRender 和 supertext，已经覆盖了二维图形、三维场景、矢量绘制和艺术文字。

如果目标是让 Agent 拥有接近专业设计师和前端开发者的创作自由度，我会重点补下面这些能力。

## 一、最值得开发的组件

| 优先级 | 建议组件名 | 能力 | 创意价值 |
| --- | --- | --- | --- |
| P0 | sceneContainer | 自由布局、图层叠加、自适应排版 | ⭐⭐⭐⭐⭐ |
| P0 | motionDirector | 跨组件动画编排、滚动分镜 | ⭐⭐⭐⭐⭐ |
| P0 | imageComposer | 图片合成、蒙版、抠图、光影融合 | ⭐⭐⭐⭐⭐ |
| P0 | assetLibrary | 可检索、可组合的视觉素材库 | ⭐⭐⭐⭐⭐ |
| P1 | shaderRender | 程序化材质、动态背景、像素特效 | ⭐⭐⭐⭐⭐ |
| P1 | interactionLayer | 热点、手势、拖拽、状态联动 | ⭐⭐⭐⭐ |
| P1 | dataVisual | 具有设计感的数据可视化 | ⭐⭐⭐⭐ |
| P1 | creativeText | 高级艺术排版和文字动画 | ⭐⭐⭐⭐⭐ |
| P2 | physicsScene | 物理模拟、碰撞、重力 | ⭐⭐⭐⭐ |
| P2 | pageTransition | 转场、翻页、空间切换 | ⭐⭐⭐ |

其中部分能力可以通过升级已有组件实现。

## 二、我最想要的六个组件

### 1. sceneContainer — 自由创作容器

这是我认为当前最应该先做的。

现在 Agent 创建长页面，需要计算大量坐标、宽高、定位和层级。文案一旦变化，后面的布局就容易受到影响。

希望拥有类似 Figma Frame 的能力。

- 自由定位与自动布局混合
- Flex、Grid 布局
- 子组件相对锚点定位
- 背景层、内容层、前景装饰层
- 内容自动撑高
- 图层裁剪、旋转、缩放
- 组件分组和嵌套
- 响应式布局

例如，未来 Agent 可以表达这样的布局意图。

```json
{
  "layout": "vertical",
  "height": "auto",
  "padding": [40, 32],
  "gap": 24,
  "background": {
    "component": "graphicsRender",
    "fit": "cover"
  },
  "decorations": [
    {
      "component": "svgRender",
      "anchor": "top-right",
      "offset": [-20, 16]
    }
  ]
}
```

以上是建议协议。

已有的 row、column、card 可以作为基础。内部继续使用真实的魔方子组件，确保运营人员能逐项编辑。

### 2. motionDirector — 动画导演

这个组件可以让 Agent 真正开始创作具有叙事感的 H5。

目前 graphicsRender 可以控制自己的动画，但是如果我要实现

- 页面滚动时，背景星球逐渐放大
- 主标题向两边分开
- 3D 模型旋转
- 金色光带向下一屏延伸
- 数据图表逐渐出现
- 最后进入下一章节

就需要一个统一的动画编排组件。

建议支持类似以下 JSON。

```json
{
  "trigger": "scroll",
  "duration": 3000,
  "pin": true,
  "tracks": [
    {
      "target": "planet",
      "property": "scale",
      "from": 1,
      "to": 2.5,
      "start": 0,
      "end": 0.6
    },
    {
      "target": "mainTitle",
      "property": "opacity",
      "from": 1,
      "to": 0,
      "start": 0.2,
      "end": 0.4
    },
    {
      "target": "chapterTwo",
      "property": "translateY",
      "from": 200,
      "to": 0,
      "start": 0.5,
      "end": 1
    }
  ]
}
```

可以参考 GSAP Timeline、ScrollTrigger 的设计思路。

有了它，Agent 就能创作

- 苹果官网风格的滚动展示
- 沉浸式品牌宣传页
- 动态年度报告
- 产品发布会
- 交互式投教故事

### 3. imageComposer — 高级图片合成

之前生成骏马的案例说明了这个组件的重要性。

对于人物、动物、建筑、产品实物等复杂主体，完全依赖 Agent 编写路径，成本和质量都不够稳定。

建议支持

| 能力 | 用途 |
| --- | --- |
| 主体分离 | 人物、产品、动物抠图 |
| Alpha 蒙版 | 精细轮廓与透明边缘 |
| 智能裁剪 | 保持主体处于最佳构图位置 |
| 渐变消隐 | 图片与背景自然融合 |
| 边缘光 | 模拟环境光照 |
| 投影 | 增强空间感 |
| 色彩映射 | 统一不同素材的色调 |
| 透视变形 | 产品展示、倾斜卡片 |
| 景深 | 前景与背景分离 |

其中主体识别和抠图可以由服务端模型完成，组件负责展示与合成。

理想情况下，一张商业海报可以这样组合。

```text
前景粒子和光效       graphicsRender
艺术标题             supertext
前景环绕光带         graphicsRender
透明骏马素材         imageComposer
背后环绕光带         graphicsRender
环境星云             shaderRender
深蓝渐变背景         sceneContainer
```

这样既能保持主体质量，也能让装饰、动效、文字独立修改。

### 4. assetLibrary — 可组合视觉素材库

这是我认为投入产出比非常高的一项能力。

它可以做成供 Agent 调用的 MCP 工具或者素材服务，不一定需要成为页面组件。

现在我已经绘制了一匹骏马，未来 Agent 再需要骏马时，应该能够直接检索出来使用。

例如建立以下素材分类。

| 分类 | 素材 |
| --- | --- |
| 金融 | 金币、水晶地球、上升箭头、行情柱状图、金融建筑 |
| 节日 | 骏马、灯笼、红包、烟花 |
| 科技 | 能量星球、数字芯片、星轨、科技城市 |
| 装饰 | 标题装饰、分割线、光带、边框 |
| 材质 | 冰晶、黄金、玻璃、镭射 |

每个素材包含缩略图、关键词、原始 JSON、可修改参数、推荐配色、定位锚点。

```json
{
  "assetId": "crystal-horse-001",
  "renderer": "graphicsRender",
  "tags": ["骏马", "腾跃", "冰晶", "金融"],
  "editable": [
    "primaryColor",
    "highlightColor",
    "scale",
    "rotation"
  ]
}
```

Agent 可以先搜索素材，再组合、修改、重新设计。

已有的 wealth.json 和 energy.json 就可以作为第一批素材来源。

### 5. shaderRender — 程序化视觉特效

这个组件可以进一步突破 graphicsRender 的视觉上限。

graphicsRender 适合绘制具体的几何图形和场景，Shader 适合生成连续变化的材质和像素级视觉效果。

我希望支持

- 流体渐变
- 液态金属
- 动态丝绸
- 全息镭射
- 水面折射
- 体积光
- 星空隧道
- 动态云雾
- 水墨扩散
- 能量漩涡
- 玻璃折射
- 鼠标或触摸扰动

建议提供可组合的程序化效果节点，通过 JSON 配置参数。

```json
{
  "effect": "liquidMetal",
  "colors": [
    "#071448",
    "#147CFF",
    "#A3EFFF",
    "#FFFFFF"
  ],
  "noise": {
    "scale": 2.8,
    "octaves": 5
  },
  "distortion": 0.35,
  "metallic": 0.9,
  "speed": 0.25,
  "interaction": "pointer"
}
```

底层可以使用 WebGL 或 WebGPU，优先开放经过验证的效果节点，避免 Agent 直接向运行环境注入任意代码。

### 6. interactionLayer — 自由交互组件

目前大多数魔方组件的交互集中在点击、跳转和业务事件。

如果要扩大 Agent 的创作空间，希望支持更自由的交互方式。

| 触发方式 | 可以实现的效果 |
| --- | --- |
| 点击热点 | 星球探索、地图交互 |
| 拖拽 | 拼图、资产配置模拟 |
| 长按 | 能量积累、点亮仪式 |
| 滑动 | 刮刮卡、擦除效果 |
| 双指缩放 | 地图、细节探索 |
| 鼠标移动 | 视差、光效跟随 |
| 陀螺仪 | 空间感海报 |
| 碰撞检测 | 收集金币、趣味互动 |

```json
{
  "trigger": "drag",
  "target": "goldCoin",
  "constraints": {
    "axis": "both",
    "bounds": "parent"
  },
  "onDrop": {
    "target": "treasureBox",
    "actions": [
      {
        "type": "playAnimation",
        "target": "celebration"
      },
      {
        "type": "setState",
        "key": "collected",
        "value": true
      }
    ]
  }
}
```

项目已有 event2actionParser 等运行时机制，可以在现有基础上扩展。

## 三、现有组件也值得继续升级

我检查了实际源码，有几项可以直接提升。

| 现有组件 | 建议升级 |
| --- | --- |
| graphicsRender | 场景片段复用、图层热点、外部时间轴控制 |
| threeRender | 模型动画、镜头路径、环境贴图、材质预设 |
| supertext | 弧形文字、路径文字、逐字动画、自动字号适配 |
| baseChart | 多系列图表、数据标注、动态绘制、金融图表 |
| svgRender | 可替换颜色变量、动态描边、SVG 素材复用 |
| smartImg | 主体分离、透明图生成、智能焦点 |
| card | 多层背景、装饰锚点、内容驱动高度 |

其中 baseChart 还有一个具体问题，当前编辑器提供了柱状图、折线图、散点图、饼图四种选项，但运行时源码实际只处理了柱状图和折线图。

## 四、比新增组件更重要的三项基础设施

我在查看项目时发现了一个值得关注的现象。

对当前本地仓库非 PC 的 configs/editor.js 做了静态统计。

| 目录（概称） | 配置文件数量 | 声明 skills 的数量 |
| --- | --- | --- |
| 通用组件 | 59 | 2 |
| 投教模板 | 30 | 29 |

目前通用组件对 Agent 的使用说明覆盖率还很低。

### 1. 完善所有组件的 Agent 描述

除了现有字段定义，我希望每个组件都有

```json
{
  "skills": {
    "summary": "组件功能",
    "useCases": [],
    "capabilities": [],
    "limitations": [],
    "examples": [],
    "designGuidelines": [],
    "compatibleComponents": [],
    "performanceCost": "medium"
  }
}
```

尤其需要提供真实渲染截图和对应的配置示例，让 Agent 可以根据视觉结果选择组件。

### 2. 全局设计系统

让 Agent 创建页面时，先定义整页的设计语言。

```json
{
  "theme": {
    "primary": "#176AFF",
    "secondary": "#FFCC66",
    "background": "#030837",
    "text": "#FFFFFF",
    "radius": 24,
    "spacing": 16,
    "headingWeight": 900,
    "bodyWeight": 400
  }
}
```

所有组件可以引用这些设计变量，支持统一换肤。

项目中已有部分 themeTokens 和 aiStylePatch 实现，例如〔投教模板名称略〕，可以进一步推广到整个页面。

### 3. Agent 实时渲染和视觉反馈

这是我非常希望拥有的工具能力。

```text
Agent 生成组件 JSON
        ↓
局部渲染预览
        ↓
获取实际截图和布局信息
        ↓
Agent 查看视觉效果
        ↓
修改指定图层或组件
        ↓
重新渲染对比
        ↓
组合成完整页面
```

建议提供以下 MCP 工具，这些是拟议接口。

| 工具 | 功能 |
| --- | --- |
| preview_component | 单个组件即时预览 |
| preview_scene | 直接渲染场景 JSON |
| search_assets | 搜索可组合素材 |
| get_layout_info | 获取实际尺寸、坐标、字重 |
| check_overlap | 检查遮挡、越界和截字 |
| capture_animation | 获取动画不同时间点的截图 |
| patch_scene_layer | 局部修改指定图层 |

这样我在绘制一匹马的时候，可以先独立绘制、观察、修正，再放进活动页面，减少反复修改整个活动的成本。

## 五、如果让我决定开发顺序

### 第一阶段 · 提高 Agent 的设计质量

- 完善组件 skills 和示例库
- 建立可组合素材库
- 实现局部实时预览 MCP
- 开发 sceneContainer

### 第二阶段 · 提高视觉表现力

- 开发 imageComposer
- 开发 shaderRender
- 升级 supertext 和 threeRender

### 第三阶段 · 提高动态创作能力

- 开发 motionDirector
- 开发 interactionLayer
- 开发 physicsScene

最终希望魔方具备类似 Figma 的布局能力、Photoshop 的图像合成能力、After Effects 的动画编排能力，以及 Three.js 的空间表现能力，并且都能通过声明式 JSON 交给 Agent 控制。

如果现在只能选一个新组件开发，我会选 sceneContainer。如果可以同时建设一个平台能力，我会选 Agent 局部实时渲染预览 MCP。

这两项对现有所有组件都有价值，也最有利于 Agent 自由组合、反复试验和持续优化设计。

---

[继续阅读后续开发对话](chat-history.md)
