"""Local stdio MCP. One browser per session, isolated contexts per request."""
import asyncio
import json
import os
import shutil
from contextlib import asynccontextmanager
from uuid import uuid4
from bundle import DEMO, ENGINE, ROOT, read_assets

from mcp.server.fastmcp import Context, FastMCP, Image
from playwright.async_api import async_playwright

HTML = """<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<style>body{margin:0}#host{overflow:clip}</style></head><body><div id="host"></div></body></html>"""


@asynccontextmanager
async def lifespan(_server):
    async with async_playwright() as playwright:
        executable = os.environ.get('CHROMIUM_PATH') or shutil.which('chromium')
        browser = await playwright.chromium.launch(executable_path=executable)
        try:
            yield browser, asyncio.Semaphore(2)
        finally:
            await browser.close()


mcp = FastMCP('Magic Scene Lab', lifespan=lifespan,
              instructions='离线原型。先用 get_example_scene 获取示例，再预览、检查或按 id 修改。使用 search_assets 搜索，preview_asset 查看，insert_asset 插入。仅 save_asset 会在本地创建文件。')


async def run(ctx, scene, width, patch=None, screenshot=False, target=None, action=None, time_ms=0, frames=None, sample_motion=False, events=None):
    if not 0 <= time_ms <= 3600000:
        raise ValueError("time_ms 应在 0 至 3600000 之间")
    if not 240 <= width <= 1440:
        raise ValueError('width 需要在 240 到 1440 之间')
    data = json.dumps([scene, width, patch, action, time_ms, screenshot or sample_motion, events], ensure_ascii=False, allow_nan=False)
    if len(data.encode()) > 5_000_000:
        raise ValueError('场景及补丁合计超过 5 MB')
    browser, limit = ctx.request_context.lifespan_context
    async with limit, asyncio.timeout(20):
        context = await browser.new_context(viewport={'width': width, 'height': 900},
                                            offline=True, service_workers='block')
        try:
            page = await context.new_page()
            await page.set_content(HTML)
            # Pass untrusted JSON as an argument only. The engine is local, fixed source.
            result = await page.evaluate("""async ([data, catalog]) => {
              """ + ENGINE + """
              const builtins=Library.catalog(JSON.parse(catalog));
              const [original,width,patch,op,timeMs,sampleMotion,events]=JSON.parse(data);
              if(op?.method==='save'){
                const asset=Library.extract(original,op.layer,op.id,op.name,op.tags,op.category);
                const images = new Set();
                Scene.walk(asset.source,n=>{if(n.image)images.add(n.image);if(n.mask)images.add(n.mask)});
                await Promise.all([...images].map(Composer.load));
                return asset;
              }
              if(op?.method==='typeSchema')return {defaults:CreativeText.defaults,materials:CreativeText.materials,shapes:CreativeText.shapes,motions:CreativeText.motions,ranges:CreativeText.ranges};
              if(op?.method==='shaderSchema')return {names:ShaderRender.names,defaults:ShaderRender.defaults,ranges:ShaderRender.ranges,interactions:['none','pointer']};
              if(op?.method==='schema')return {names:Graphics.names,defaults:Graphics.defaults,ranges:Graphics.ranges};
              if(op?.method==='imageSchema')return {defaults:Composer.defaults,ranges:Composer.ranges,choices:Composer.choices,styles:Composer.styles};
              if(op?.method==='motionSchema')return {properties:MotionDirector.properties,eases:MotionDirector.eases,triggers:['auto','scroll']};
              if(op?.method==='interactions')return {triggers:InteractionLayer.triggers,actions:InteractionLayer.actions,animations:InteractionLayer.animations};
              let scene=original;
              if(patch)scene=patch.lettering ? CreativeText.patch(original,patch.id,patch.changes) : patch.shader ? ShaderRender.patch(original,patch.id,patch.changes) : patch.interaction ? InteractionLayer.patch(original,patch.id,patch.changes) : patch.motion ? MotionDirector.patch(original,patch.id,patch.changes) : patch.image ? Composer.patch(original,patch.id,patch.changes) : patch.nodeId!==undefined
                ? Graphics.patch(original,patch.id,patch.nodeId,patch.changes)
                : Scene.patch(original,patch.id,patch.changes);
              let insertedId;
              if(op?.method==='search'){
                const matches=Library.search(builtins,op.query,op.category);
                const items=matches.slice(op.offset,op.offset+op.limit).map(({source,...meta})=>({...meta,...(source.nodes?{nodeCount:source.nodes.length}: {})}));
                return {total:matches.length, items};
              }
              if(op){
                const asset=builtins.find(a=>a.assetId===op.id);
                if(!asset) throw Error('未找到素材 '+op.id);
                if(op.method==='get')return asset;
                if(op.method==='preview')scene=Library.preview(asset,op.params,op.transparent);
                if(op.method==='insert'){
                  const result=Library.insert(scene,asset,op);
                  scene=result.scene; insertedId=result.id;
                }
              }
              const host=document.getElementById('host');
              Scene.render(host,scene,width,renderArt);
              let states;
              if(scene.motionDirector && sampleMotion){
                const director=MotionDirector.create(host,scene.motionDirector);
                window.captureAt=ms=>director.seek(ms);
                states=window.captureAt(timeMs);
              } else{
                window.captureAt=ms=>Graphics.play(host,ms/1000);
                window.captureAt(timeMs);
              }
              await waitForArt();
              const replay=events===null?null:InteractionLayer.simulate(host,scene.interactionLayer,events);
              const report=Scene.measure(host);
              const shaders=[...host.querySelectorAll('canvas[data-backend]')].map(c=>({id:c.parentElement.dataset.id,backend:c.dataset.backend}));
              return {...report,...(shaders.length?{shaders}:{}),...replay, ...(states?{motion:states}:{}), ...(patch || insertedId ? {scene,insertedId} : {})};
            }""", [data, json.dumps(read_assets() if action else [], ensure_ascii=False)])
            if not screenshot:
                return result
            layers = result['layers']
            if not 0 < layers[0]['height'] <= 8192:
                raise ValueError('截图需要非零场景高度且不超过 8192 px')
            locator = page.locator('#host')
            if target is not None:
                layer = next((r for r in layers if r['id'] == target), None)
                if not layer or layer['height'] <= 0 or layer['width'] <= 0:
                    raise ValueError('图层不存在、隐藏或没有可见尺寸')
                if layer['height'] > 8192 or layer['width'] > 2048:
                    raise ValueError('图层超过截图尺寸限制')
                # Only validated scene IDs (ASCII letters, digits, hyphens, underscores).
                locator = page.locator(f'[data-id="{layer["id"]}"]')
            if frames is not None:
                pictures = []
                for ms in frames:
                    await page.evaluate('ms=>{ window.captureAt(ms); }', ms)
                    pictures.append(Image(data=await locator.screenshot(timeout=6000, omit_background=True), format='png'))
                return pictures
            return Image(data=await locator.screenshot(timeout=6000, omit_background=True), format='png')
        finally:
            await context.close()


@mcp.tool()
def get_example_scene(name: str = 'cycle') -> dict[str, object]:
    """获取完整示例 JSON。cycle 为穿越周期，treasure 为星光宝藏互动场景，spectra 为光谱特效。dividend 为基金分红长图。艺术字可选 type-gold、type-silver、type-neon、type-ink、type-pop、weekly-type。"""
    if name in ('treasure','spectra','dividend','weekly-type','type-gold','type-silver','type-neon','type-ink','type-pop'):
        return json.loads((ROOT / 'examples' / (name + '.json')).read_text())
    if name != 'cycle':
        raise ValueError('示例名称可选 cycle、treasure、spectra、dividend、weekly-type 或 type-gold 等艺术字预设')
    return DEMO


@mcp.tool()
async def list_text_effects(ctx: Context) -> dict[str, object]:
    """列出艺术字材质、形状、动画及参数范围。path 为四个从左到右的归一化坐标点。"""
    return await run(ctx, None, 390, action={'method': 'typeSchema'})


@mcp.tool()
async def patch_creative_text(scene: dict, layer_id: str, changes: dict, ctx: Context,
                              width: int = 390) -> dict[str, object]:
    """修改 creativeText 文案、字形或动效。切换材质时同步恢复对应配色。返回新场景及实际排版信息。"""
    return await run(ctx, scene, width, patch=dict(lettering=True, id=layer_id, changes=changes))


@mcp.tool()
async def list_shader_effects(ctx: Context) -> dict[str, object]:
    """返回五种特效、默认配色和参数范围 [最小值, 最大值, 步长]。scale 和 octaves 位于 noise 对象内。"""
    return await run(ctx, None, 390, action={'method': 'shaderSchema'})


@mcp.tool()
async def patch_shader_effects(scene: dict, layer_id: str, changes: dict, ctx: Context,
                               width: int = 390) -> dict[str, object]:
    """修改 shaderRender 特效，noise 部分合并，colors 四色整体替换，顶层可选字段传 null 恢复默认。"""
    return await run(ctx, scene, width, patch=dict(shader=True, id=layer_id, changes=changes))


@mcp.tool()
async def list_interaction_types(ctx: Context) -> dict[str, object]:
    """返回交互触发方式、可用动作及动画预设。"""
    return await run(ctx, None, 390, action={'method': 'interactions'})


@mcp.tool()
async def patch_interaction_rule(scene: dict, rule_id: str, changes: dict, ctx: Context,
                                 width: int = 390) -> dict[str, object]:
    """按 id 浅替换交互规则字段，嵌套对象和数组整体替换。返回 scene、layers 和 issues。"""
    return await run(ctx, scene, width, patch=dict(interaction=True, id=rule_id, changes=changes))


@mcp.tool()
async def simulate_interactions(scene: dict, events: list[dict], ctx: Context,
                                width: int = 390) -> dict[str, object]:
    """按序回放最多 80 个逻辑事件，返回 steps、state、bindings 和布局。每项填 type 与 target。drag 另填 dropTarget，longPress 另填 duration 毫秒。"""
    return await run(ctx, scene, width, events=events)


@mcp.tool(structured_output=False)
async def preview_scene(scene: dict, ctx: Context, width: int = 390, time_ms: int = 0,
                        events: list[dict] | None = None) -> Image:
    """以 CSS 像素指定宽度，返回场景 PNG。支持 sceneContainer、text、art、graphicsRender、imageComposer、shaderRender、creativeText。time_ms 指定动画时间点。events 可回放逻辑事件后截取最终状态。"""
    return await run(ctx, scene, width, screenshot=True, time_ms=time_ms, events=events)


@mcp.tool(structured_output=False)
async def preview_component(scene: dict, id: str, ctx: Context, width: int = 390, time_ms: int = 0,
                            events: list[dict] | None = None) -> Image:
    """按 id 截取场景中的图层区域，保留实际排版、背景和覆盖层。"""
    return await run(ctx, scene, width, screenshot=True, target=id, time_ms=time_ms, events=events)


@mcp.tool()
async def get_layout_info(scene: dict, ctx: Context, width: int = 390,
                          time_ms: int | None = None) -> dict[str, object]:
    """返回原始布局或指定毫秒时的图层矩形、样式与当前轨道值。"""
    return await run(ctx, scene, width, time_ms=time_ms or 0, sample_motion=time_ms is not None)


@mcp.tool()
async def check_overlap(scene: dict, ctx: Context, width: int = 390) -> dict[str, object]:
    """检查内容兄弟节点矩形相交、直接越界、空尺寸及文本截断。装饰与背景允许叠放。"""
    return {'issues': (await run(ctx, scene, width))['issues']}


@mcp.tool()
async def patch_scene_layer(scene: dict, id: str, changes: dict, ctx: Context, width: int = 390) -> dict[str, object]:
    """浅替换指定节点的非结构字段，null 删除可选字段。返回新的 scene、layers 和 issues，原场景不变。"""
    return await run(ctx, scene, width, patch={'id': id, 'changes': changes})



@mcp.tool()
async def list_motion_properties(ctx: Context) -> dict[str, object]:
    """返回属性表 [名称,最小,最大,建议起值,建议终值]、缓动与触发方式。"""
    return await run(ctx, None, 390, action={'method':'motionSchema'})


@mcp.tool()
async def patch_motion_track(scene: dict, track_id: str, changes: dict, ctx: Context,
                             width: int = 390) -> dict[str, object]:
    """按轨道 id 修改 motionDirector 轨道，起止位置为 0–1。省略 id 的轨道用 @0、@1 指定。"""
    return await run(ctx, scene, width, patch=dict(motion=True, id=track_id, changes=changes))


@mcp.tool(structured_output=False)
async def capture_animation(scene: dict, times_ms: list[int], ctx: Context,
                            width: int = 390, layer_id: str | None = None) -> list[Image]:
    """按输入顺序返回 1–6 张指定毫秒的 PNG，可截取指定图层区域。时间轴结束后保持终帧。"""
    if not 1 <= len(times_ms) <= 6 or any(not 0 <= ms <= 3600000 for ms in times_ms):
        raise ValueError('需 1–6 个 0 至 3600000 毫秒的时间点')
    return await run(ctx, scene, width, screenshot=True, target=layer_id, time_ms=times_ms[0], frames=times_ms)


@mcp.tool()
async def list_image_effects(ctx: Context) -> dict[str, object]:
    """获取 imageComposer 的默认效果、范围、枚举和预设。内置图为 chromeHorse，也支持内嵌 PNG。"""
    return await run(ctx, None, 390, action={'method':'imageSchema'})


@mcp.tool()
async def patch_image_effects(scene: dict, layer_id: str, changes: dict, ctx: Context,
                              width: int = 390) -> dict[str, object]:
    """仅合并 imageComposer.effects 中指定的参数，null 恢复默认值。修改 image、mask、fit 请用 patch_scene_layer。"""
    return await run(ctx, scene, width, patch=dict(id=layer_id, image=True, changes=changes))


@mcp.tool()
async def list_graphic_nodes(ctx: Context) -> dict[str, object]:
    """获取 12 种绘制节点的中文名、默认字段、数值范围。节点需加唯一 id 和 type，画布坐标 390 × 270。"""
    return await run(ctx, None, 390, action={'method':'schema'})


@mcp.tool()
async def patch_graphic_node(scene: dict, layer_id: str, node_id: str, changes: dict, ctx: Context,
                             width: int = 390) -> dict[str, object]:
    """按图层和节点 id 修改 graphicsRender 内部参数。返回新 scene、layers 和 issues，数组及 animation 整体替换。"""
    patch = dict(id=layer_id,nodeId=node_id,changes=changes)
    return await run(ctx,scene,width,patch=patch)


@mcp.tool()
async def search_assets(ctx: Context, query: str = '', category: str = '', limit: int = 20,
                        offset: int = 0) -> dict[str, object]:
    """搜索标题、标签、渲染器和编号，空格分词且全部匹配。分类可选金融、节日、科技、装饰、材质、自定义。"""
    if not 1 <= limit <= 100 or offset < 0:
        raise ValueError('limit 应在 1–100 之间，offset 不可为负数')
    return await run(ctx, None, 390, action=dict(method='search',query=query,category=category,
                                                limit=limit,offset=offset))


@mcp.tool()
async def get_asset(asset_id: str, ctx: Context) -> dict[str, object]:
    """按编号返回完整素材，含原始 source 节点、editable、palettes、anchor 和 role。"""
    return await run(ctx, None, 390, action=dict(method='get',id=asset_id))


@mcp.tool(structured_output=False)
async def preview_asset(asset_id: str, ctx: Context, params: dict | None = None, transparent: bool = False, time_ms: int = 0) -> Image:
    """渲染素材 PNG。params 仅可设置 editable 中的字段，transparent 可去掉预览底色。"""
    return await run(ctx, None, 390, screenshot=True, time_ms=time_ms, action=dict(method='preview',id=asset_id,
                                                               params=params or {},transparent=transparent))


@mcp.tool()
async def insert_asset(scene: dict, asset_id: str, ctx: Context, parent_id: str | None = None,
                       role: str | None = None, anchor: str | None = None, offset: list[int] | None = None,
                       params: dict | None = None, width: int = 390) -> dict[str, object]:
    """插入素材副本，返回 scene、insertedId、layers、issues。parent_id 默认根。role 可选 decorations、children、background，不覆盖已有背景。"""
    return await run(ctx, scene, width, action=dict(method='insert',id=asset_id,parentId=parent_id,
                     role=role,anchor=anchor,offset=offset,params=params or {}))


@mcp.tool()
async def save_asset(scene: dict, layer_id: str, name: str, tags: list[str], ctx: Context,
                     category: str = '自定义') -> dict[str, object]:
    """将指定图层及其子树保存为新素材。在 assets/custom 下新建独立 JSON，返回完整条目，绝不覆盖旧素材。"""
    new_id = 'local-' + uuid4().hex
    item = await run(ctx, scene, 390, action=dict(method='save', id=new_id, layer=layer_id,
                                                 name=name, tags=tags, category=category))
    folder = ROOT / 'assets/custom'
    folder.mkdir(exist_ok=True)
    content = json.dumps(item, indent=2, ensure_ascii=False, allow_nan=False)
    with (folder / (new_id + '.json')).open('x', encoding='utf-8') as target:
        target.write(content + '\n')
    return item


if __name__ == '__main__':
    mcp.run(transport='stdio')
