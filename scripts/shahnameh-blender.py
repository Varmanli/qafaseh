import bpy, math, random
from pathlib import Path
from mathutils import Vector,noise
root=Path(__file__).resolve().parents[1]
folder=root/'public/classics/shahnameh-hero'
bpy.ops.wm.read_factory_settings(use_empty=True)
noise.seed_set(33)
for i in range(4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=4,radius=1)
    obj=bpy.context.object
    obj.name='Crag'+str(i)
    mesh=obj.data
    for v in mesh.vertices:
        x,y,z=v.co
        pos=Vector((x,y,z))
        p=pos*1.72+Vector((i*4.32,3.86,0))
        a=noise.fractal(p,1.0,2.1,4)
        seam=abs(math.sin((z+x*.26+a*.16)*9))
        radius=1+.26*a-.1*(1-seam)**3
        v.co.x=radius*(math.copysign(abs(x)**.69,x)+.21*z)
        v.co.y=radius*math.copysign(abs(y)**.77,y)
        v.co.z=radius*math.copysign(abs(z)**(.6+i*.1),z)
    mesh.update()
    colors=mesh.color_attributes.new(name='Strata',type='FLOAT_COLOR',domain='POINT')
    for v in mesh.vertices:
        x,y,z=v.co
        n=noise.fractal(v.co*4,1,2.3,4)
        s=.5+.19*n+.14*math.sin((z+x*.27+n*.07)*19)+.14*z
        colors.data[v.index].color=(s*.91,s*.82,s*.76,1)
    bpy.ops.object.shade_smooth_by_angle(angle=.54)
bpy.ops.export_scene.gltf(filepath=str(folder/'strata.glb'),export_format='GLB',export_all_vertex_colors=True,export_materials='NONE')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder/'court.glb'))
tex=bpy.data.images.load(str(folder/'epic.webp'))
tex.pack()
mat=bpy.data.materials.new('Painted court')
mat.use_nodes=True
node=mat.node_tree.nodes.new('ShaderNodeTexImage')
node.image=tex
mat.node_tree.links.new(node.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
for o in bpy.context.scene.objects:
    if o.type=='MESH':
        print(o.name,len(o.data.polygons),tuple(round(x,3) for x in o.dimensions),o.data.validate())
        o.data.materials.clear()
        o.data.materials.append(mat)
        if o.name not in ['Rostam','Rakhsh']:o.location.x={'Jamshid':-3,'Zahhak':-1,'Fereydun':-2,'Ferdowsi':1,'Kaveh':2}[o.name]
bpy.ops.wm.save_as_mainfile(filepath=str(root/'artifacts/phase3/court.blend'))

