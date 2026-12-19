"""JC-88. Build the injection-moulded parts, in centimetres, Y up on export.
Run only in Blender background mode with --factory-startup.
"""
import bpy
import json
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError('Background mode required')
bpy.ops.wm.read_factory_settings(use_empty=True)
parts = {}
def part(name, x, depth, height, cut, bevel, taper=0.0):
    a, b = x/2, depth/2
    rim = [(a-cut,-b),(a,-b+cut),(a,b-cut),(a-cut,b),
           (-a+cut,b),(-a,b-cut),(-a,-b+cut),(-a+cut,-b)]
    verts = [(u*k,v*k,z) for k,z in [(1,-height/2),(1-taper,height/2)] for u,v in rim]
    faces = [list(reversed(range(8))),list(range(8,16))]
    for i in range(8):
        j=(i+1)%8
        faces.append([i,j,j+8,i+8])
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mod=obj.modifiers.new('Tool radius','BEVEL')
    mod.width=bevel
    mod.segments=1
    mod.limit_method='ANGLE'
    mod.angle_limit=0.84
    mould=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    mould.calc_loop_triangles()
    parts[name]={
        'points':[round(v,4) for p in mould.vertices for v in (p.co.x,p.co.z,-p.co.y)],
        'indices':[i for f in mould.loop_triangles for i in f.vertices],
        'size':[x,height,depth]
    }

part('foot',11.65,19.7,0.44,0.76,0.09)
part('body',11.75,19.7,0.88,0.68,0.14,0.018)
part('head',11.5,6.32,1.5,0.52,0.16,0.036)
part('deck',11.47,5.34,0.81,0.48,0.14,0.022)
part('rail',1.61,8.18,0.72,0.19,0.075,0.035)
part('hood',7.95,4.36,0.54,0.39,0.12,0.026)
part('key',1.66,1.55,0.56,0.14,0.07,0.14)
part('glass',7.28,3.72,0.14,0.23,0.04)
part('switch',1.92,1.22,0.42,0.12,0.055,0.09)
out = Path(__file__).resolve().parents[1]/'lab'/'machine'/'moulds.json'
out.write_text(json.dumps(parts,separators=(',',':'))+'\n',encoding='utf-8')
print('Built',len(parts),'parts,',sum(len(o['indices'])//3 for o in parts.values()),'triangles')
