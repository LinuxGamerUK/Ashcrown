# Nine further camps. f01 is the Parish kit and is not rebuilt here.
#   blender --background --python art/source/factions/build_camps.py

import os

import bpy

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", ".."))
EXPORT = os.path.join(ROOT, "art", "export", "glb")


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.materials):
        for item in list(block):
            if item.users == 0:
                block.remove(item)


def material(name, color, rough=0.55):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = (*color, 1)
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


def export(obj, folder, name):
    os.makedirs(folder, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(folder, f"{name}.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )


def camp(fid, hearth_parts, person_parts):
    folder = os.path.join(EXPORT, fid)
    export(join(hearth_parts, "hearth"), folder, "hearth")
    export(join(person_parts, "person"), folder, "person")


def furnish(fid, primary, secondary):
    folder_pieces = {
        "wall": [
            add("cube", primary, size=1, location=(0, 0, 0.45), scale=(2.0, 0.35, 0.8)),
            add("cube", secondary, size=1, location=(0, 0, 0.95), scale=(2.1, 0.4, 0.16)),
        ],
        "shelter": [
            add("cube", primary, size=1, location=(-0.7, -0.45, 0.6), scale=(0.14, 0.14, 1.2)),
            add("cube", primary, size=1, location=(0.7, -0.45, 0.6), scale=(0.14, 0.14, 1.2)),
            add("cube", secondary, size=1, location=(0, 0, 1.35), rotation=(0.7, 0, 0), scale=(1.7, 0.9, 0.08)),
        ],
        "stake": [
            add("cylinder", primary, radius=0.08, depth=1.2, vertices=5, location=(0, 0, 0.6)),
            add("cone", secondary, radius1=0.12, radius2=0.0, depth=0.28, vertices=5, location=(0, 0, 1.3)),
        ],
        "crop": [
            add("cylinder", secondary, radius=0.55, depth=0.1, vertices=6, location=(0, 0, 0.05)),
            add("cone", primary, radius1=0.08, radius2=0.0, depth=0.7, vertices=4, location=(0, 0, 0.4)),
        ],
    }
    folder = os.path.join(EXPORT, fid)
    for name, parts in folder_pieces.items():
        export(join(parts, name), folder, name)


def main():
    clear_scene()
    glass = material("glass", (0.75, 0.9, 0.95), 0.15)
    ice = material("ice", (0.85, 0.92, 0.95), 0.2)
    iron = material("iron", (0.22, 0.18, 0.16), 0.4)
    soot = material("soot", (0.12, 0.1, 0.09), 0.7)
    paper = material("paper", (0.82, 0.78, 0.68), 0.85)
    moth = material("moth", (0.55, 0.48, 0.62), 0.8)
    shell = material("shell", (0.7, 0.62, 0.5), 0.45)
    brine = material("brine", (0.25, 0.4, 0.42), 0.35)
    cable = material("cable", (0.15, 0.35, 0.32), 0.6)
    dish = material("dish", (0.55, 0.58, 0.6), 0.3)
    veil = material("veil", (0.55, 0.12, 0.14), 0.5)
    suit = material("suit", (0.75, 0.72, 0.62), 0.4)
    visor = material("visor", (0.15, 0.35, 0.55), 0.15)
    staff = material("staff", (0.4, 0.32, 0.22), 0.7)
    cloth = material("cloth", (0.35, 0.28, 0.22), 0.8)

    camp(
        "f02",
        [
            add("cylinder", glass, radius=0.35, depth=2.4, vertices=6, location=(0, 0, 1.2)),
            add("cone", ice, radius1=0.5, radius2=0.02, depth=0.8, vertices=6, location=(0, 0, 2.6)),
        ],
        [
            add("cone", ice, radius1=0.22, radius2=0.04, depth=1.5, vertices=5, location=(0, 0, 0.75)),
            add("uv_sphere", glass, radius=0.16, segments=6, ring_count=4, location=(0, 0, 1.6)),
        ],
    )
    camp(
        "f03",
        [
            add("cylinder", iron, radius=1.6, depth=0.28, vertices=10, location=(0, 0, 0.14)),
            add("cylinder", soot, radius=0.7, depth=0.45, vertices=8, location=(0, 0, 0.4)),
        ],
        [
            add("cube", iron, size=1, location=(0, 0, 0.45), scale=(0.7, 0.5, 0.7)),
            add("cube", soot, size=1, location=(0, 0, 0.95), scale=(0.35, 0.35, 0.28)),
        ],
    )
    camp(
        "f04",
        [
            add("cube", paper, size=1, location=(-0.5, 0, 0.9), rotation=(0.3, 0, 0.5), scale=(1.3, 0.08, 0.9)),
            add("cube", paper, size=1, location=(0.5, 0, 0.9), rotation=(-0.3, 0, -0.5), scale=(1.3, 0.08, 0.9)),
        ],
        [
            add("cone", moth, radius1=0.7, radius2=0.12, depth=1.1, vertices=8, location=(0, 0, 0.7)),
            add("uv_sphere", paper, radius=0.16, segments=6, ring_count=4, location=(0, 0, 1.35)),
        ],
    )
    camp(
        "f05",
        [
            add("uv_sphere", shell, radius=1.1, segments=8, ring_count=6, location=(0, 0, 0.45), scale=(1.2, 1.2, 0.7)),
            add("cylinder", brine, radius=0.8, depth=0.2, vertices=8, location=(0, 0, 0.1)),
        ],
        [
            add("uv_sphere", brine, radius=0.38, segments=8, ring_count=5, location=(0, 0, 0.55)),
            add("uv_sphere", shell, radius=0.22, segments=6, ring_count=4, location=(0, 0, 1.05)),
        ],
    )
    camp(
        "f06",
        [
            add("cylinder", cable, radius=0.06, depth=1.8, vertices=5, location=(-0.6, -0.6, 0.9)),
            add("cylinder", cable, radius=0.06, depth=1.8, vertices=5, location=(0.6, 0.6, 0.9)),
            add("cylinder", cable, radius=0.05, depth=1.8, vertices=5, location=(0, 0, 1.3), rotation=(1.57, 0.4, 0)),
        ],
        [
            add("cylinder", cable, radius=0.08, depth=1.3, vertices=5, location=(0, 0, 0.7)),
            add("uv_sphere", cable, radius=0.16, segments=6, ring_count=4, location=(0, 0, 1.45)),
        ],
    )
    camp(
        "f07",
        [
            add("cylinder", dish, radius=0.08, depth=2.0, vertices=6, location=(0, 0, 1.0)),
            add("cone", dish, radius1=0.7, radius2=0.15, depth=0.35, vertices=10, location=(0, 0, 2.1), rotation=(0.6, 0, 0)),
        ],
        [
            add("cylinder", dish, radius=0.16, depth=1.3, vertices=6, location=(0, 0, 0.65)),
            add("cylinder", dish, radius=0.03, depth=0.6, vertices=4, location=(0, 0, 1.5)),
        ],
    )
    camp(
        "f08",
        [
            add("cube", veil, size=1, location=(0, 0, 0.7), scale=(1.8, 0.35, 1.2)),
            add("cube", veil, size=1, location=(0, 0, 1.15), scale=(1.2, 0.3, 0.35)),
        ],
        [
            add("cube", veil, size=1, location=(0, 0, 0.4), rotation=(0.6, 0, 0), scale=(0.45, 0.7, 0.35)),
            add("uv_sphere", veil, radius=0.16, segments=6, ring_count=4, location=(0, 0.25, 0.75)),
        ],
    )
    camp(
        "f09",
        [
            add("uv_sphere", suit, radius=1.0, segments=10, ring_count=6, location=(0, 0, 1.0)),
            add("cylinder", visor, radius=0.25, depth=0.4, vertices=8, location=(0.85, 0, 1.1), rotation=(0, 1.57, 0)),
        ],
        [
            add("uv_sphere", suit, radius=0.4, segments=8, ring_count=5, location=(0, 0, 0.7)),
            add("uv_sphere", visor, radius=0.16, segments=6, ring_count=4, location=(0, -0.28, 0.85)),
        ],
    )
    camp(
        "f10",
        [
            add("cylinder", staff, radius=0.08, depth=2.4, vertices=6, location=(-0.7, 0, 1.2)),
            add("cylinder", staff, radius=0.08, depth=2.4, vertices=6, location=(0.7, 0, 1.2)),
            add("torus", staff, major_radius=0.7, minor_radius=0.05, major_segments=10, minor_segments=4, location=(0, 0, 2.2)),
        ],
        [
            add("cylinder", cloth, radius=0.18, depth=1.6, vertices=6, location=(0, 0, 0.8)),
            add("cylinder", staff, radius=0.04, depth=1.5, vertices=5, location=(0.28, 0, 1.1), rotation=(0.2, 0, 0.4)),
            add("uv_sphere", cloth, radius=0.16, segments=6, ring_count=4, location=(0, 0, 1.7)),
        ],
    )
    furnish("f02", glass, ice)
    furnish("f03", iron, soot)
    furnish("f04", paper, moth)
    furnish("f05", shell, brine)
    furnish("f06", cable, cable)
    furnish("f07", dish, dish)
    furnish("f08", veil, veil)
    furnish("f09", suit, visor)
    furnish("f10", staff, cloth)
    print("camps", "f02-f10")


if __name__ == "__main__":
    main()
