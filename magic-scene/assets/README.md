# 魔方素材库

从场景实验室点「素材库」，或直接打开 `dist/index.html#assets`。目前有 45 个内置素材。搜索「基金分红」可找到[投教长图](../DIVIDEND.md)的主图、背景和贴纸。「艺术字」可筛选[五种可改文案的标题](../TYPE.md)。「动态特效」收录五种可实时调色和改变流速的 [WebGL 材质](../SHADER.md)。搜索「星光宝藏」可找到星币和两种宝箱，见[交互工坊](../INTERACTION.md)。点「图片合成」可找到两套[可编辑的光色方案](../COMPOSER.md)。点「节点素材」可筛选 10 个支持[分层编辑](../GRAPHICS.md)的图形。蓝银骏马使用本地透明图片，支持调整缩放、旋转和透明度。冰晶骏马等预设是此原型的原创图形，尚未导入魔方仓库中的 graphicsRender 配置。

| 分类 | 预设 |
| --- | --- |
| 金融 | 鎏金金币、水晶地球、拾级向上、金融殿堂、蓝银骏马、冰蓝骏马、分红日历与火箭 |
| 节日 | 冰晶骏马、福满灯笼、新春红包、繁星烟花、鎏金骏马、星币、星光宝箱、满载星光、红包 |
| 科技 | 星核引力、数字芯片、未来之城、星轨环、星河潮汐、赛博地平线 |
| 装饰 | 日升山海、流金光带、山形等高线、星芒分割线、星尘扫光、薄暮群山、赤金浮雕、冰蓝银铬、霓虹灯管、山水墨印、撞色漫画、暖橙晨光、星星贴纸、小红熊 |
| 材质 | 全息镭射、碧海丝绸、冰晶切面、熔金流沙、液态金属、流体渐变、动态丝绸、星空隧道、能量漩涡 |

## 在浏览器里复用

1. 在搜索框输入「马年」或「金融 horse」。空格表示所有词都要命中，匹配名称、编号、分类、标签、渲染器。点击素材下方的心形即可收藏。
2. 点开缩略图试配色、旋转、透明度、缩放，选择容器和插入位置。装饰层可设置九点锚位，具体偏移在插入后的属性面板修改。背景已有内容时禁止替换。预览底色仅供查看，不随图形插入。半透明光效在深色背景上更清楚。
3. 插入后得到独立图层，重复插入会分配新 ID。可用画布的撤销和重做。点「组合示例」加载 [骏启新程](../examples/gallop.json)，可撤销。试着分别隐藏前后两条光带，或改变主题色 blue。
4. 在画布选中已有文字、图形或整个分组，点属性面板「存为素材」。副本会保留嵌套和断点规则，主题色引用会解析为当时的实际色值。保存时根层的锚点作为下次插入的推荐位置，去除外部偏移和隐藏状态。多图层组合插入后仍可逐个编辑。
5. 「我的素材」与收藏使用浏览器 localStorage，按站点和浏览器隔离，清缓存可能丢失。单文件浏览器如限制本地存储，可使用主 README 中的本地 HTTP 方式。点详情里的 JSON 下载带当前参数的素材条目，点「导入素材」可选一个或多个 JSON。支持单条或数组，单次共 4 MB，编号冲突时生成副本。导出画布得到的完整场景应在画布的 JSON 面板应用。
6. 单个 creativeText、art、imageComposer、shaderRender 或 graphicsRender 素材可从详情下载 780 × 540 PNG。切换「透明底」去掉预览底色。材质本身是不透明的。运行 `python export_assets.py 输出目录` 可重建 45 张 1560 × 1080 PNG、目录以及 effects 和 lettering 下各五组独立 H5 与场景 JSON。建议以 JSON 作为后续编辑的母版。

## Agent 使用方式

依照[主 README](../README.md)启动本地 stdio MCP。以下参数名适用于工具调用。除 save_asset 外，调用均不改动文件。每次场景操作都传入完整 scene，不依赖前一次调用保留的会话状态。

| 工具 | 关键参数 | 返回 |
| --- | --- | --- |
| search_assets | query、category、limit、offset，均可省略 | total 与 items，不含原始节点 |
| get_asset | asset_id | 完整目录条目和 source 节点 |
| preview_asset | asset_id、可选 params 与 transparent | PNG |
| insert_asset | scene、asset_id、可选 parent_id、role、anchor、offset、params、width | 新 scene、insertedId、layers、issues |
| save_asset | scene、layer_id、name、tags、可选 category | 新建 assets/custom/local-….json 并返回条目，下次搜索立即可见 |

例如用 `search_assets({"query":"金融 骏马"})` 得到 crystal-horse-001。调用 preview_asset 时可传入下列对象。

```json
{
  "asset_id": "crystal-horse-001",
  "params": { "color": "#226CEF", "accent": "#B8F9FF", "scale": 0.9, "rotate": -6 },
  "transparent": true
}
```

插入时将 transparent 换成 scene，传入 get_example_scene 的完整返回对象，并传入 `parent_id="cover"`、`role="decorations"`、`anchor="bottom"`、`offset=[0,-18]`。再将返回的 scene 和 insertedId 传给 preview_component（id 参数）查看合成效果。若需保存整个封面，用 save_asset 指定 layer_id 为 cover。预览会受容器裁剪影响，布局检测允许装饰叠放，仍需查看实际截图。

## 数据与接入边界

- [catalog.json](catalog.json) 是内置目录，文件名与 PNG 的对应规则为 assetId 加 .png。source 是声明式图层，renderer 对应 source.component，editable 是参数白名单，palettes 的颜色顺序对应 editable 里的颜色字段。role 的取值是 children、decorations、background。缩略图使用源节点实时生成。
- 浏览器收藏与 MCP 目录独立。将下载的素材文件放入 assets/custom/ 可供 MCP 读取，编号必须唯一。若是内置项改色的副本，先给 assetId 一个新值。重新运行 python build.py 会将该目录内的自定义素材一起打包进 HTML。分享 HTML 前请检查该目录。浏览器也可以直接导入 save_asset 写出的文件。
- 当前支持本原型的 art、text、sceneContainer、graphicsRender。不能把外部 JavaScript、任意 SVG 或未适配的 graphicsRender JSON 直接当成素材。接入真实仓库后，应先适配组件注册与参数约束，再导入 wealth.json 和 energy.json，保留源配置及资源依赖。
