# Parish of Ember, faction 01. Original low-poly kits. Run headless:
#   blender --background --python art/source/factions/f01/build.py

import math
import os

from mathutils import Vector

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", ".."))
EXPORT = os.path.join(ROOT, "art", "export", "glb", "f01")
BLEND = os.path.join(ROOT, "art", "source", "factions", "f01", "parish.blend")
os.makedirs(EXPORT, exist_ok=True)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def material(name, color, rough=0.62, emit=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    for socket, value in (
        ("Base Color", color),
        ("Roughness", rough),
    ):
        if socket in bsdf.inputs:
            bsdf.inputs[socket].default_value = value
    if emit:
        for socket in ("Emission Color", "Emission"):
            if socket in bsdf.inputs:
                bsdf.inputs[socket].default_value = color
                break
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emit
    return mat


def palette():
    return {
        "stone": material("stone", (0.34, 0.31, 0.27, 1), 0.78),
        "soot": material("soot", (0.10, 0.09, 0.08, 1), 0.7),
        "ember": material("ember", (0.95, 0.32, 0.08, 1), 0.35, emit=4.0),
        "ash": material("ash", (0.55, 0.48, 0.40, 1), 0.85),
        "timber": material("timber", (0.32, 0.18, 0.09, 1), 0.72),
        "cloth": material("cloth", (0.22, 0.34, 0.46, 1), 0.8),
        "skin": material("skin", (0.62, 0.42, 0.30, 1), 0.55),
        "leaf": material("leaf", (0.28, 0.48, 0.16, 1), 0.6),
        "soil": material("soil", (0.28, 0.18, 0.10, 1), 0.9),
        "stalker": material("stalker", (0.42, 0.13, 0.10, 1), 0.45),
        "bone": material("bone", (0.72, 0.66, 0.52, 1), 0.4),
        "iron": material("iron", (0.16, 0.16, 0.17, 1), 0.28),
    }


def add(kind, mat, **kwargs):
    getattr(bpy.ops.mesh, f"primitive_{kind}_add")(**kwargs)
    obj = bpy.context.active_object
    obj.data.materials.append(mat)
    bpy.ops.object.shade_flat()
    return obj


def join(parts, name):
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return obj


def export(obj, name):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(EXPORT, f"{name}.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )


def hearth(m):
    parts = [
        add("cylinder", m["stone"], radius=1.45, depth=0.5, vertices=12, location=(0, 0, 0.25)),
        add("cylinder", m["soot"], radius=0.85, depth=0.22, vertices=12, location=(0, 0, 0.55)),
        add("torus", m["iron"], major_radius=0.95, minor_radius=0.08, major_segments=14, minor_segments=6, location=(0, 0, 0.62)),
    ]
    for angle, height in ((0.2, 0.7), (2.2, 0.95), (4.0, 0.55)):
        parts.append(add(
            "cone", m["ember"],
            radius1=0.18, radius2=0.0, depth=height, vertices=6,
            location=(math.cos(angle) * 0.22, math.sin(angle) * 0.22, 0.7 + height / 2),
        ))
    parts.append(add("cylinder", m["stone"], radius=0.28, depth=1.15, vertices=6, location=(1.15, 0.2, 0.55)))
    return join(parts, "hearth")


def person(m):
    parts = [
        add("cone", m["cloth"], radius1=0.42, radius2=0.16, depth=1.15, vertices=8, location=(0, 0, 0.7)),
        add("uv_sphere", m["skin"], radius=0.2, segments=8, ring_count=6, location=(0, -0.02, 1.38)),
        add("cone", m["cloth"], radius1=0.28, radius2=0.02, depth=0.28, vertices=8, location=(0, 0.02, 1.62)),
        add("cylinder", m["timber"], radius=0.04, depth=0.9, vertices=6, location=(0.28, -0.05, 0.85), rotation=(0.4, 0, 0.5)),
    ]
    return join(parts, "person")


def stalker(m):
    parts = [
        add("cube", m["stalker"], size=1, location=(0, 0, 0.48), scale=(1.5, 0.48, 0.42)),
        add("cube", m["stalker"], size=1, location=(0.9, 0, 0.58), scale=(0.42, 0.32, 0.3)),
        add("cube", m["bone"], size=1, location=(1.15, 0, 0.5), scale=(0.28, 0.14, 0.12)),
        add("cube", m["stalker"], size=1, location=(-1.0, 0, 0.58), rotation=(0, math.radians(28), 0), scale=(0.75, 0.1, 0.1)),
    ]
    for along in (-0.45, 0.35):
        for side in (-0.2, 0.2):
            parts.append(add("cube", m["stalker"], size=1, location=(along, side, 0.18), scale=(0.12, 0.12, 0.36)))
    return join(parts, "stalker")


def crop(m):
    parts = [add("cylinder", m["soil"], radius=0.7, depth=0.12, vertices=8, location=(0, 0, 0.06))]
    for index in range(5):
        angle = index * 1.25
        parts.append(add(
            "cone", m["leaf"],
            radius1=0.05, radius2=0.0, depth=0.85, vertices=4,
            location=(math.cos(angle) * 0.18, math.sin(angle) * 0.18, 0.5),
            rotation=(0.15, 0, angle),
        ))
    return join(parts, "crop")


def wall(m):
    parts = [
        add("cube", m["stone"], size=1, location=(0, 0, 0.45), scale=(2.1, 0.38, 0.9)),
        add("cube", m["ash"], size=1, location=(0, 0, 0.95), scale=(2.2, 0.46, 0.16)),
        add("cube", m["stone"], size=1, location=(-0.95, 0, 0.7), scale=(0.28, 0.42, 1.4)),
        add("cube", m["stone"], size=1, location=(0.95, 0, 0.7), scale=(0.28, 0.42, 1.4)),
    ]
    return join(parts, "wall")


def shelter(m):
    parts = []
    for x in (-0.9, 0.9):
        for y in (-0.65, 0.65):
            parts.append(add("cube", m["timber"], size=1, location=(x, y, 0.8), scale=(0.16, 0.16, 1.6)))
    parts.append(add("cube", m["timber"], size=1, location=(0, -0.34, 1.78), rotation=(math.radians(40), 0, 0), scale=(2.05, 1.05, 0.08)))
    parts.append(add("cube", m["timber"], size=1, location=(0, 0.34, 1.78), rotation=(math.radians(-40), 0, 0), scale=(2.05, 1.05, 0.08)))
    return join(parts, "shelter")


def stake(m):
    parts = [
        add("cylinder", m["timber"], radius=0.08, depth=1.3, vertices=6, location=(0, 0, 0.65)),
        add("cone", m["ember"], radius1=0.1, radius2=0.0, depth=0.22, vertices=5, location=(0, 0, 1.35)),
    ]
    return join(parts, "stake")


def main():
    clear_scene()
    m = palette()
    built = {
        "hearth": hearth(m),
        "person": person(m),
        "stalker": stalker(m),
        "crop": crop(m),
        "wall": wall(m),
        "shelter": shelter(m),
        "stake": stake(m),
    }
    for name, obj in built.items():
        export(obj, name)

    # Lineup for a still. Not exported.
    order = ["hearth", "person", "crop", "wall", "shelter", "stake", "stalker"]
    for index, name in enumerate(order):
        built[name].location.x = (index - 3) * 2.15
    bpy.ops.mesh.primitive_plane_add(size=28, location=(0, 0, 0))
    ground = bpy.context.active_object
    ground.data.materials.append(m["soil"])
    sun_data = bpy.data.lights.new("sun", "SUN")
    sun_data.energy = 3.5
    sun_data.color = (1.0, 0.86, 0.7)
    sun = bpy.data.objects.new("sun", sun_data)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(50), 0, math.radians(35))
    bpy.ops.object.camera_add(location=(0, -16, 8))
    cam = bpy.context.active_object
    cam.data.lens = 32
    aim = Vector((0, 0, 0.5)) - cam.location
    cam.rotation_euler = aim.to_track_quat("-Z", "Y").to_euler()
    scene = bpy.context.scene
    scene.camera = cam
    world = scene.world or bpy.data.worlds.new("world")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.08, 0.07, 0.06, 1)
        bg.inputs[1].default_value = 0.4
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 788
    scene.render.filepath = os.path.join(EXPORT, "lineup.png")
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 32
    scene.cycles.use_denoising = True
    bpy.ops.wm.save_as_mainfile(filepath=BLEND)
    bpy.ops.render.render(write_still=True)
    print("exported", ", ".join(sorted(os.listdir(EXPORT))))


if __name__ == "__main__":
    main()
