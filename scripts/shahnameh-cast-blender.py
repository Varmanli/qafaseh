"""Import the character pack in Blender, check skinning and save an editable lineup."""
from pathlib import Path
import bpy

root = Path(__file__).resolve().parents[1]
folder = root / "public/classics/shahnameh-hero"
output = root / "artifacts/portrait"
output.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(output / "master.glb"))
scene = bpy.context.scene
mat = bpy.data.materials["Court inlay"]
tree = mat.node_tree
pbr = tree.nodes.get("Principled BSDF")
packed = next(n for n in tree.nodes if n.type == 'TEX_IMAGE' and n.image.colorspace_settings.name == "Non-Color")
bump = tree.nodes.new("ShaderNodeBump")
bump.inputs["Strength"].default_value = .35
bump.inputs["Distance"].default_value = .001
bump.location = (-280,-540)
split = tree.nodes.new("ShaderNodeSeparateColor")
split.location = (-510,-540)
tree.links.new(packed.outputs[0], split.inputs[0])
tree.links.new(split.outputs[0], bump.inputs["Height"])
tree.links.new(bump.outputs["Normal"], pbr.inputs["Normal"])
for img in bpy.data.images:
    if img.source == "FILE" and not img.packed_file:
        img.pack()
order = ["Jamshid","Kaveh","Fereydun","Zahhak","Rakhsh","Ferdowsi"]
for o in scene.objects:
    if o.type == "ARMATURE":
        print(o.name,len(o.data.bones),o.animation_data.action)
        if not o.animation_data.action:
            o.animation_data.action = o.animation_data.nla_tracks[0].strips[0].action
        o.data.display_type = "STICK"
        for curve in o.animation_data.action.fcurves:
            curve.modifiers.new("CYCLES")
    if o.type != "MESH" or o.name not in order + ["Rostam"]:
        continue
    print(o.name, o.parent, len(o.data.polygons))
    assert not o.data.validate()
    if o.name != "Ferdowsi":
        assert o.find_armature()
        assert all(abs(sum(g.weight for g in v.groups)-1)<1e-4 for v in o.data.vertices)
    o.data.materials.clear()
    o.data.materials.append(mat)
    owner = o.find_armature() or o
    owner.location.x = .86 * (order.index("Rakhsh" if o.name == "Rostam" else o.name)-2.5)
assert len([o for o in scene.objects if o.type == "ARMATURE"]) == 6
scene.frame_end = scene.render.fps*8
scene.frame_set(1)
bpy.context.preferences.filepaths.save_version = 0
for frame in (1, 21, 54, 100):
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    for ob in scene.objects:
        if ob.type == "ARMATURE":
            assert ob.animation_data.action.name.startswith(ob.name[:-5])
        if ob.name in order + ["Rostam"]:
            ev = ob.evaluated_get(deps)
            assert all(.05 < size < 1.25 for size in ev.dimensions), (frame, ob.name, ev.dimensions)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(output/"Court-Master.blend"), compress=True)
# Save regular Blender documents with a workspace and centred origins.
for name in ["Rakhsh"]:
    bpy.ops.wm.open_mainfile(filepath=str(output/"Court-Master.blend"))
    active = bpy.context.scene
    keep = {name}
    if name == "Rakhsh":
        keep.add("Rostam")
    for item in list(active.objects):
        if item.name not in order + ["Rostam"]:
            continue
        armature = item.find_armature()
        if item.name in keep:
            (armature or item).location.x = 0
        else:
            bpy.data.objects.remove(item, do_unlink=True)
            if armature:
                bpy.data.objects.remove(armature, do_unlink=True)
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active.region_3d
            view.view_distance = 1.65
            view.view_location = (0,0,.5)
            view.view_rotation = (.7071068,.7071068,0,0)
            area.spaces.active.shading.color_type = "TEXTURE"
            area.spaces.active.overlay.show_overlays = False
    file = name if name != "Rakhsh" else "Rostam-Rakhsh"
    bpy.ops.wm.save_as_mainfile(filepath=str(output/(file + ".blend")), compress=True)
