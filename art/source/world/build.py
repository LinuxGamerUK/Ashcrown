# World props. Original. No lineup render.
#   blender --background --python art/source/world/build.py

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
EXPORT = os.path.join(ROOT, "art", "export", "glb", "world")
os.makedirs(EXPORT, exist_ok=True)


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()


def material(name, color, rough=0.7):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = rough
    return mat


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


def main():
    clear_scene()
    rust = material("rust", (0.45, 0.22, 0.12, 1), 0.8)
    iron = material("iron", (0.25, 0.27, 0.28, 1), 0.35)
    stone = material("stone", (0.35, 0.33, 0.30, 1), 0.9)
    leaf = material("leaf", (0.22, 0.36, 0.16, 1), 0.7)
    kits = {
        "hull": join([
            add("cube", rust, size=1, location=(0, 0, 0.35), scale=(2.4, 0.9, 0.55)),
            add("cube", iron, size=1, location=(0.7, 0, 0.7), rotation=(0, 0.4, 0.2), scale=(1.1, 0.7, 0.18)),
        ], "hull"),
        "relay": join([
            add("cylinder", iron, radius=0.08, depth=2.2, vertices=6, location=(0, 0, 1.1)),
            add("cylinder", iron, radius=0.55, depth=0.08, vertices=8, location=(0, 0, 2.15)),
        ], "relay"),
        "silo": join([
            add("cylinder", rust, radius=0.7, depth=2.0, vertices=8, location=(0, 0, 1.0)),
            add("cone", iron, radius1=0.75, radius2=0.05, depth=0.7, vertices=8, location=(0, 0, 2.3)),
        ], "silo"),
        "scrub": join([
            add("uv_sphere", leaf, radius=0.45, segments=6, ring_count=4, location=(0, 0, 0.35), scale=(1.2, 1.0, 0.7)),
            add("uv_sphere", leaf, radius=0.28, segments=6, ring_count=4, location=(0.4, 0.2, 0.28)),
        ], "scrub"),
        "rock": join([
            add("cube", stone, size=1, location=(0, 0, 0.35), rotation=(0.2, 0.4, 0.1), scale=(0.9, 0.7, 0.55)),
            add("cube", stone, size=1, location=(0.35, -0.1, 0.25), rotation=(0.5, 0.2, 0), scale=(0.4, 0.35, 0.3)),
        ], "rock"),
    }
    for name, obj in kits.items():
        export(obj, name)
    print("world", ", ".join(sorted(os.listdir(EXPORT))))


if __name__ == "__main__":
    main()
