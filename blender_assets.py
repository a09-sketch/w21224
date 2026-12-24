import bpy
import os
import math

OUTPUT_DIR = r"c:\1224\public\models"
os.makedirs(OUTPUT_DIR, exist_ok=True)

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def make_material(name, base_color, roughness=0.35, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
    if alpha < 1.0:
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else 'HASHED'
    return mat

def export_glb(filename):
    path = os.path.join(OUTPUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=False,
        export_apply=True
    )
    print(f"Exported: {path}")

# 1. 黑糖所飲料杯 (cup.glb)
clear_scene()
# 杯身
bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.36, radius2=0.52, depth=1.05, location=(0, 0, 0.525))
cup = bpy.context.active_object
cup.name = "CupBody"
cup.data.materials.append(make_material("MilkCream", (0.95, 0.90, 0.82), roughness=0.28))

# 黑糖虎紋腰帶
bpy.ops.mesh.primitive_cone_add(vertices=32, radius1=0.41, radius2=0.45, depth=0.30, location=(0, 0, 0.36))
band = bpy.context.active_object
band.name = "SugarBand"
band.data.materials.append(make_material("BrownSugar", (0.20, 0.10, 0.05), roughness=0.32))

# 杯蓋
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=0.54, depth=0.08, location=(0, 0, 1.07))
lid = bpy.context.active_object
lid.name = "CupLid"
lid.data.materials.append(make_material("DarkCocoa", (0.23, 0.14, 0.09), roughness=0.4))

# 吸管
bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.055, depth=0.72, location=(0.08, 0.0, 1.32))
straw = bpy.context.active_object
straw.name = "Straw"
straw.rotation_euler = (0.0, math.radians(-12), 0.0)
straw.data.materials.append(make_material("CaramelAmber", (0.64, 0.39, 0.20), roughness=0.35))

export_glb("cup.glb")

# 2. 黑糖珍珠 (boba.glb)
clear_scene()
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.30, location=(0, 0, 0))
boba = bpy.context.active_object
boba.name = "BobaPearl"
bpy.ops.object.shade_smooth()
boba.data.materials.append(make_material("GlossyBoba", (0.14, 0.07, 0.04), roughness=0.12))
export_glb("boba.glb")

# 3. 金黃黑糖塊 (sugar_cube.glb)
clear_scene()
bpy.ops.mesh.primitive_cube_add(size=0.52, location=(0, 0, 0))
sugar = bpy.context.active_object
sugar.name = "SugarCube"
bevel = sugar.modifiers.new(name="Bevel", type='BEVEL')
bevel.width = 0.06
bevel.segments = 3
bpy.ops.object.modifier_apply(modifier=bevel.name)
sugar.data.materials.append(make_material("GoldenSugar", (0.83, 0.56, 0.20), roughness=0.38, metallic=0.15))
export_glb("sugar_cube.glb")

# 4. 冰塊 (ice_cube.glb)
clear_scene()
bpy.ops.mesh.primitive_cube_add(size=0.50, location=(0, 0, 0))
ice = bpy.context.active_object
ice.name = "IceCube"
bevel = ice.modifiers.new(name="Bevel", type='BEVEL')
bevel.width = 0.07
bevel.segments = 2
bpy.ops.object.modifier_apply(modifier=bevel.name)
ice.data.materials.append(make_material("IceBlue", (0.72, 0.89, 0.96), roughness=0.1, alpha=0.82))
export_glb("ice_cube.glb")
