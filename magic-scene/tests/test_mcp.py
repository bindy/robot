"""End-to-end over stdio, using the MCP SDK client rather than Python imports."""
import asyncio
import base64
import json
import struct
import sys
import tempfile
import shutil
from pathlib import Path

from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

ROOT = Path(__file__).resolve().parents[1]


async def main():
    with tempfile.TemporaryDirectory() as temporary:
        copy = Path(temporary)
        for name in ('server.py','bundle.py'):
            shutil.copy(ROOT / name,copy)
        for name in ('src','assets','examples'):
            shutil.copytree(ROOT / name,copy/name)
        await test_server(copy)


async def test_server(copy):
    params = StdioServerParameters(command=sys.executable, args=[str(copy / 'server.py')])
    async with stdio_client(params) as streams, ClientSession(*streams) as client:
        await client.initialize()
        names = [tool.name for tool in (await client.list_tools()).tools]
        print(names)

        async def call(tool_name, **kwargs):
            result = await client.call_tool(tool_name, kwargs)
            assert not result.isError, result.content[0].text
            if result.content[0].type == 'image':
                data = base64.b64decode(result.content[0].data)
                assert data.startswith(b'\x89PNG')
                return struct.unpack('>II', data[16:24])
            return result.structuredContent

        scene = await call('get_example_scene')
        assert scene == json.loads((ROOT/'examples/cycle.json').read_text())
        lesson = await call('get_example_scene',name='dividend')
        assert (await call('search_assets',query='基金分红'))['total'] == 5
        assert await call('preview_asset',asset_id='fund-calendar',transparent=True)==(390,270)
        study = await call('get_layout_info',scene=lesson)
        assert not study['issues']
        longer = await call('patch_scene_layer',scene=lesson,id='lead',
                            changes={'text':'分红规则以公告为准。'*12, 'marks':[{'match':'公告','style':'circle'}]})
        assert not longer['issues'] and longer['layers'][0]['height']>study['layers'][0]['height']
        assert (await call('preview_scene',scene=lesson,width=313))[0]==313
        print('Lesson assets, marks and content-driven cards OK')
        poster = await call('get_example_scene', name='type-gold')
        schema = await call('list_text_effects')
        assert len(schema['materials']) == 5 and 'path' in schema['shapes']
        updated = await call('patch_creative_text', scene=poster, layer_id='lettering',
                             changes={'text':'年度财富观察与全球市场策略','shape':'line','maxLines':2})
        info = next(l for l in updated['layers'] if l['id']=='lettering')['typography']
        assert info['lineCount']==2 and not info['clipped']
        assert (await call('preview_asset',asset_id='type-silver',transparent=True)) == (390,270)
        frames = await client.call_tool('capture_animation',dict(scene=poster,times_ms=[0,1400,0]))
        assert not frames.isError and len(frames.content)==3
        assert frames.content[0].data==frames.content[-1].data!=frames.content[1].data
        assert (await client.call_tool('patch_creative_text',dict(scene=poster,layer_id='lettering',changes={'path':[[3,2]]}))).isError
        print('Creative text fitting, timed rendering, validation, assets and patching OK')
        surface = await call('get_example_scene', name='spectra')
        effects = await call('list_shader_effects')
        assert len(effects['names']) == 5 and effects['ranges']['octaves'] == [1, 6, 1]
        updated = await call('patch_shader_effects', scene=surface, layer_id='surface',
                             changes={'noise':{'scale':3.4}, 'speed':.5})
        assert updated['scene']['background']['noise'] == {'scale':3.4,'octaves':5}
        assert updated['shaders'][0]['backend'] in ('canvas','webgl')
        assert (await call('search_assets', query='shaderRender'))['total'] >= 5
        assert (await call('preview_asset', asset_id='fx-energyVortex',time_ms=560)) == (390,270)
        assert (await call('preview_scene',scene=updated['scene'],width=768,time_ms=500)) == (768,480)
        frames = await client.call_tool('capture_animation',dict(scene=surface, times_ms=[0,1200,0]))
        assert not frames.isError and len(frames.content)==3
        assert frames.content[0].data==frames.content[-1].data!=frames.content[1].data
        assert (await client.call_tool('patch_shader_effects',dict(scene=surface,layer_id='surface',changes={'fragment':'bad'}))).isError
        print('Shader schema, timed sampling, asset render, parameter patch, rejection and replay OK')
        vault = await call('get_example_scene', name='treasure')
        schema = await call('list_interaction_types')
        assert 'drag' in schema['triggers'] and 'burst' in schema['animations']
        events = [dict(type='longPress', target='chest', duration=1000),
                  dict(type='drag', target='coin1', dropTarget='wrong'),
                  dict(type='drag', target='coin1', dropTarget='chest'),
                  dict(type='tap', target='coin1'),
                  dict(type='tap', target='coin2'),
                  dict(type='tap', target='coin3'),
                  dict(type='longPress', target='chest', duration=750)]
        trial = await call('simulate_interactions', scene=vault, events=events)
        assert [s['accepted'] for s in trial['steps']] == [False, False, True, False, True, True, False]
        assert trial['state']['count'] == 3 and not trial['state']['opened']
        updated = await call('patch_interaction_rule', scene=vault, rule_id='openVault', changes={'duration': 700})
        game = updated['scene']
        win = await call('simulate_interactions', scene=game, events=events)
        assert win['state']['opened'] and win['bindings']['prize.visible'] and not win['issues']
        assert (await call('preview_scene', scene=game, events=events)) == (390, 700)
        assert (await call('preview_component', scene=game, events=events, id='prize'))[0] > 100
        assert (await client.call_tool('patch_interaction_rule', dict(scene=game, rule_id='openVault', changes={'duration': 0}))).isError
        print('MCP interaction rules, replay and screenshots OK')
        hits = await call('search_assets', query='金融 骏马', category='节日')
        item = 'crystal-horse-001'
        assert hits['items'][0]['assetId'] == item
        assert (await call('search_assets', query='not_found_anywhere'))['total']==0
        horse = await call('get_asset', asset_id=item)
        assert horse['source']['preset']=='crystal-horse'
        assert await call('preview_asset', asset_id=item, params={'color':'#3468ff'},transparent=True)==(390,270)
        first=await call('insert_asset',scene=scene,asset_id=item,parent_id='cover',params={'color':'#FF1122'})
        second=await call('insert_asset',scene=first['scene'],asset_id=item,parent_id='cover',offset=[10,20])
        assert first['insertedId']!=second['insertedId']
        nodes=second['scene']['children'][0]['decorations']
        assert nodes[0]['color']=='#FF1122' and nodes[1]['color']==horse['source']['color']
        assert nodes[1]['offset']==[10,20]
        assert (await call('preview_scene',scene=second['scene']))[0]==390
        for invalid in [{'asset_id':'bogus'},{'params':{'onclick':'not allowed'}},{'parent_id':'copy'}]:
            error=await client.call_tool('insert_asset',dict({'asset_id':item,'scene':scene},**invalid))
            assert error.isError
        saved=await call('save_asset',scene=scene,layer_id='heading',name='主标题组',tags=['saved-group'])
        saved_file=copy/'assets/custom'/(saved['assetId']+'.json')
        assert json.loads(saved_file.read_text())==saved
        assert (await call('search_assets',query='saved-group'))['items'][0]['assetId']==saved['assetId']
        reused=await call('insert_asset',scene=scene,asset_id=saved['assetId'])
        assert len(reused['scene']['children'][-1]['children'])==3
        print('Asset save and reuse OK')
        print('Asset search, retrieval, PNG preview, repeated insertion and error handling OK')
        weekly=json.loads((ROOT/'examples/weekly.json').read_text())
        assert await call('preview_asset',asset_id='chrome-horse-001')==(390,270)
        w,h=await call('preview_scene',scene=weekly)
        assert w==390 and 1960<h<2020
        print('Weekly MCP preview OK')
        assert len((await call('list_graphic_nodes'))['names'])==12
        assert (await call('search_assets',query='graphicsRender'))['total']>=10
        graph=await call('insert_asset',scene=scene,asset_id='ribbon-001',parent_id='cover')
        updated=await call('patch_graphic_node',scene=graph['scene'],layer_id=graph['insertedId'],
                           node_id='flow',changes={'particles':77,'colors':['#AABBCC','#493752']})
        modified=updated['scene']['children'][0]['decorations'][0]
        assert next(n for n in modified['nodes'] if n['id']=='flow')['particles']==77
        assert (await call('preview_component',scene=updated['scene'],id=graph['insertedId'],time_ms=1000))[0]==320
        async def get_frame(time):
            result=await client.call_tool('preview_asset',{'asset_id':'tide-002','time_ms':time})
            assert not result.isError
            return result.content[0].data
        still=await get_frame(0)
        assert still!=await get_frame(1500) and still==await get_frame(0)
        print('Node schema, lookup, patch and reproducible time sampling OK')
        settings=await call('list_image_effects')
        assert set(settings['styles'])=={'冰川','鎏金','原色','极光'}
        assert (await call('search_assets',query='imageComposer'))['total']==3
        assert await call('preview_asset',asset_id='solar-001',transparent=True)==(390,270)
        solar=json.loads((ROOT/'examples/solar.json').read_text())
        layer=solar['children'][0]
        revised=await call('patch_image_effects',scene=solar,layer_id='stallion',
                           changes={'tone':0,'rimStrength':None,'fade':'linear','fadeStart':45})
        new=revised['scene']['children'][0]['effects']
        assert 'rimStrength' not in new and new['tone']==0 and new['zoom']==layer['effects']['zoom']
        assert not revised['issues']
        async def shot(s):
            r=await client.call_tool('preview_scene',{'scene':s})
            assert not r.isError
            return r.content[0].data
        original=await shot(solar)
        assert original!=await shot(revised['scene']) and original==await shot(solar)
        for change in [{'rimStrength':120},{'fadeEnd':20},{'image':'bad'},{'maskChannel':'rgb'}]:
            assert (await client.call_tool('patch_image_effects',dict(scene=solar,layer_id='stallion',changes=change))).isError
        assert (await client.call_tool('patch_scene_layer',dict(scene=solar,id='stallion',changes={'image':'https://invalid.example/test.png'}))).isError
        saved=await call('save_asset',scene=revised['scene'],layer_id='stallion',name='合成案例',tags=['composer-test'])
        restored=await call('insert_asset',scene=scene,asset_id=saved['assetId'])
        assert restored['scene']['children'][-1]['effects']==new
        print('Composer schema, alpha export, deterministic preview, partial patch, validation and reuse OK')
        director=json.loads((ROOT/'examples/weekly-director.json').read_text())
        schema=await call('list_motion_properties')
        assert len(schema['properties'])==8 and len(schema['eases'])==5
        change=await call('patch_motion_track',scene=director,track_id='horse-translateX',changes={'from':-240})
        assert change['scene']['motionDirector']['tracks'][0]['from']==-240
        assert director['motionDirector']['tracks'][0]['from']==-126
        info=await call('get_layout_info',scene=change['scene'],time_ms=0)
        assert info['motion']['horse']['translateX']==-240 and info['motion']['horse']['opacity']==0
        assert (await call('get_layout_info',scene=director,time_ms=8000))['motion']['horse']['scale']==1.07
        frames=await client.call_tool('capture_animation',dict(scene=director,times_ms=[2000,0,2000],layer_id='cover'))
        assert not frames.isError,frames.content[0].text
        assert len(frames.content)==3 and all(x.type=='image' for x in frames.content)
        assert frames.content[0].data==frames.content[2].data!=frames.content[1].data
        standalone=await client.call_tool('preview_component',dict(scene=director,id='cover',time_ms=2000))
        assert frames.content[0].data==standalone.content[0].data
        assert (await client.call_tool('capture_animation',dict(scene=director,times_ms=[]))).isError
        assert (await client.call_tool('patch_motion_track',dict(scene=director,track_id='horse-push',changes={'start':.1}))).isError
        print('Motion schema, patch, layout, multi-frame capture and deterministic seeking OK')
        layout = await call('get_layout_info', scene=scene)
        print('layout', layout['layers'][0])
        assert len(layout['layers']) == 13 and not layout['issues']
        assert (await call('preview_scene', scene=scene))[0] == 390
        w, h = await call('preview_component', scene=scene, id='mountains')
        assert w == 390 and h in (270,271)
        result = await call('patch_scene_layer', scene=scene, id='copy', changes={'text':'长期视角。'*60})
        assert result['layers'][0]['height'] > layout['layers'][0]['height'] + 100
        assert not result['issues'] and result['scene'] != scene
        result = await call('patch_scene_layer', scene=scene, id='copy', changes={'height':15})
        assert {'id':'copy','type':'text-clipped'} in (await call('check_overlap', scene=result['scene']))['issues']
        for changes in [{'id':'forged'}, {'onclick':'bad'}, {'color':'url(test)'}, {'width':-1}]:
            err = await client.call_tool('patch_scene_layer', {'scene':scene,'id':'copy','changes':changes})
            assert err.isError, changes
        print('stdio preview, crop, measurement, patch, clipping and invalid inputs OK')


if __name__=='__main__':
    asyncio.run(main())
