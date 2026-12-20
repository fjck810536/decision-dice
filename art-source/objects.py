"""Original still-life assets. blender -b --factory-startup -P art-source/objects.py"""
import bpy as b
import math
from mathutils import Vector, Euler, Quaternion
from pathlib import Path

out = Path(__file__).resolve().parents[1] / 'lab' / 'art'
out.mkdir(parents=True, exist_ok=True)
b.ops.wm.read_factory_settings(use_empty=True)
scene = b.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 28
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 5
scene.render.resolution_x, scene.render.resolution_y = 720, 480
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.world = b.data.worlds.new('Studio')
scene.world.color = (.18,.17,.17)
b.ops.object.camera_add(location=(0,-14,0),rotation=(math.pi/2,0,0))
cam = scene.camera = b.context.object
cam.data.type='ORTHO'
cam.data.ortho_scale=6.6

def light(pos,color,energy,size):
    b.ops.object.light_add(type='AREA',location=pos)
    o=b.context.object
    o.data.energy=energy
    o.data.color=color
    o.data.shape='DISK'
    o.data.size=size
    o.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return o

key=light((-4,-4,6),(1,.82,.58),780,4.8)
fill=light((4,-4,1),(.7,.85,1),170,4)
rim=light((1,3,4),(1,.71,.42),850,3)
low=light((-4,-1,-3),(.84,.42,.24),75,2)

def material(name,color,rough=.3,metal=0,grain=False):
    m=b.data.materials.new(name)
    m.use_nodes=True
    tree=m.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Roughness'].default_value=rough
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Coat Weight'].default_value=.31
    if grain:
        noise=tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value=105
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.19
        bump.inputs['Distance'].default_value=.014
        tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs[0],bs.inputs['Normal'])
    return m

cream=material('Aged bone',(.83,.69,.44),.28,0,True)
red=material('Vermilion lacquer',(.53,.024,.006),.24,0,True)
ink=material('Ink',(.009,.014,.012),.33)
blue=material('Cobalt enamel',(.035,.068,.76),.18,.35)
aqua=material('Indium',(.26,1,.94),.18,.22)
violet=material('Magenta glaze',(.75,.035,.36),.18,.15)
chrome=material('Brushed metal',(.68,.8,.94),.21,.82)

def die(location, angles, size, base, pip, one, face):
    b.ops.mesh.primitive_cube_add(size=2)
    o=b.context.object
    o.name='Rounded die'
    for m in [base,pip,one]: o.data.materials.append(m)
    mod=o.modifiers.new('Moulded radii','BEVEL')
    mod.width=.24
    mod.segments=8
    b.ops.object.modifier_apply(modifier=mod.name)
    patterns={1:[(0,0)],2:[(-1,1),(1,-1)],3:[(-1,1),(0,0),(1,-1)],
              4:[(-1,1),(-1,-1),(1,1),(1,-1)],5:[(-1,1),(-1,-1),(1,1),(1,-1),(0,0)],
              6:[(i,j) for i in [-1,1] for j in [-1,0,1]]}
    axes=[((0,-1,0),face),((0,1,0),7-face),((1,0,0),2),((-1,0,0),5),
          ((0,0,1),3 if face!=3 else 1),((0,0,-1),4 if face!=3 else 6)]
    if face==5: axes=[((0,-1,0),5),((0,1,0),2),((1,0,0),1),((-1,0,0),6),((0,0,1),3),((0,0,-1),4)]
    cutters=[]
    for axis,val in axes:
        n=Vector(axis)
        t=Vector((1,0,0)) if not n.x else Vector((0,1,0))
        for x,y in patterns[val]:
            radius=.41 if val==1 else .192
            p=n*(1+radius*.53)+(x*t+y*n.cross(t))*.474
            b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=16,radius=radius,location=p)
            s=b.context.object
            for m in [base,pip,one]: s.data.materials.append(m)
            for f in s.data.polygons: f.material_index=2 if val==1 else 1
            cutters.append(s)
    b.ops.object.select_all(action='DESELECT')
    for s in cutters:s.select_set(True)
    b.ops.object.join()
    tool=b.context.object
    b.context.view_layer.objects.active=o
    cut=o.modifiers.new('Inlaid pips','BOOLEAN')
    cut.object=tool
    cut.operation='DIFFERENCE'
    b.ops.object.modifier_apply(modifier=cut.name)
    b.data.objects.remove(tool,do_unlink=True)
    for f in o.data.polygons:f.use_smooth=True
    mod=o.modifiers.new('Edge glints','BEVEL')
    mod.width=.012
    mod.segments=2
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    o.location=location
    o.rotation_euler=Euler(tuple(map(math.radians,angles)),'ZXY')
    o.scale=(size,)*3
    return o

def render(name):
    scene.render.filepath=str(out / (name+'.png'))
    b.ops.render.render(write_still=True)
    for o in list(scene.objects):
        if o.type=='MESH': b.data.objects.remove(o,do_unlink=True)

die((-1.01,-.42,-.28),(29,-18,-32),1.04,cream,ink,red,1)
die((1.12,.77,.57),(26,22,30),.84,red,cream,cream,5)
render('counter')

key.data.color=(.94,1,1)
fill.data.color=(.5,.8,1)
fill.data.energy=510
rim.data.color=(1,.32,.79)
rim.data.energy=1400
low.data.color=(.28,.66,1)
low.data.energy=420
scene.world.color=(.29,.42,.86)
# Segmented diffractive band on an optical disc. The centre stays open.
tilt=Euler((math.radians(25),math.radians(-15),0))
def disc(inner,outer,materials,depth=.0):
    pts=[]; polys=[]
    count=192
    for i in range(count):
        a=2*math.pi*i/count
        for r in (inner,outer):
            pts.append((math.cos(a)*r, math.sin(a)*r,depth))
        j=i*2
        polys.append((j,j+1,(j+3)%(2*count),(j+2)%(2*count)))
    me=b.data.meshes.new('Optical disc')
    me.from_pydata(pts,[],polys)
    for m in materials: me.materials.append(m)
    for i,p in enumerate(me.polygons):p.material_index=i%len(materials)
    ob=b.data.objects.new('Reflector',me)
    scene.collection.objects.link(ob)
    ob.rotation_euler=tilt
    ob.location=(0,0,-.8)
    mod=ob.modifiers.new('Thickness','SOLIDIFY')
    mod.thickness=.048

import colorsys
spectrum=[]
for i in range(96):
    a=2*math.pi*i/96
    sat=.12+.83*max(0,math.sin(2*a+.75))**4
    v=.19+.76*abs(math.sin(2*a+.4))
    c=colorsys.hsv_to_rgb((a*.61+.2)%1,sat,v)
    spectrum.append(material('Diffraction',c,.29,.36))
disc(.35,2.61,spectrum)
for r,w,m in [(.28,.072,chrome),(.57,.11,chrome),(.68,.024,blue),(2.47,.013,aqua),(2.55,.06,chrome)]:
    disc(r,r+w,[m],.008)
die((0,-1.33,.41),(28,-16,34),1.0,blue,aqua,violet,5)
render('disc')
