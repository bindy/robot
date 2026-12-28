# 基金分红知多少 · 投教长图

[打开独立页面](dist/dividend.html) · [打开编辑器](dist/index.html#dividend) · [高清长图](examples/screens/dividend.png) · [原始场景](examples/dividend.json)

## 如何修改

1. 在场景实验室点「投教长图」，或用上方链接打开模板。手机小屏入口显示「长图」。点击主标题更改文案、颜色和倾斜角度，点击日历可替换图片。
2. 点击任意一段正文，在属性面板编辑文字。改完点输入框外或按 Tab 保存。卡片由正文撑高，下面的章节自动挪动。点击标题条即可修改小标题。
3. 在正文输入框里选择词语，或在「关键词标注」里输入关键词。选好样式后点加号。更改原文后，仍然存在的词语会继续着色或加圈。找不到的词会在面板中提示。
4. 点「导出长图」保存当前设计的双倍尺寸 PNG，小屏按钮显示「PNG」。点「导出 H5」保存内嵌资源的独立网页。「导出 JSON」可保留图层，之后把 JSON 粘贴到场景编辑器的 JSON 面板，点应用即可恢复。

## 模板结构

| 部分 | 组件与图层 | 修改方式 |
| --- | --- | --- |
| 封面 | cover、headline、topic | 390 像素设计宽度。大标题为自动缩放的 creativeText，副标题单独编辑 |
| 主插图 | calendar | 一张带透明度的 imageComposer 图层，含日历、火箭、金币、箭头和票据。可整体替换 |
| 独立装饰 | sunrise、envelope、star、pal | 暖色背景、红包、星星、小熊均为可移动的独立绘制图层。角标可从图层面板选择 |
| 知识卡片 | tax、payout、schedule | 三个纵向自动布局的容器，顶部橙色标签和各段正文按内容排版 |
| 行内重点 | text.marks | accent 强调色、marker 荧光笔、circle 手绘圈。每层至多 16 条规则，按原文匹配，同一位置取最长短语 |

原型采用系统字体，各平台换行略有差别。预览宽度随设备变化，独立 H5 最大宽度为 480 像素。建议使用新版 Chrome 导出 PNG。输出包含页面图层，不包含画布工具栏或选中框。

## 素材与 Agent 调用

素材库搜索「基金分红」即可找到 fund-calendar、fund-morning、fund-gift、fund-star、fund-pal。日历图使用本地资源别名 fundCalendar，构建时内嵌到网页。JSON 需要同版本运行时和素材。

MCP 工具 get_example_scene 的 name 传 dividend。用 patch_scene_layer 修改段落，例如 id 取 when，changes 可传以下对象。

```json
{
  "text": "分红时间以基金公告为准，分红条件可查阅基金合同。",
  "marks": [
    {"match": "基金公告", "style": "accent"},
    {"match": "基金合同", "style": "circle"}
  ]
}
```

用 get_layout_info 检查修改后的 layers 和 issues，再调用 preview_scene 取得长图。执行 python build.py 重建页面，python tests/test_dividend.py 测试多宽度、正文换行、撤销和导出。

本页按用户参考图重做版式，去掉了截图中的手机界面、悬浮入口和拼接水印。主图为新生成的插画，正文含根据遮挡部分补写的示例文案。未核验具体基金或现行税务规则，未对接真实业务。正式使用前需审核文案及合规要求。
