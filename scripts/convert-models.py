"""
Convert the uploaded Blender files into web-ready glTF/GLB.

Run with Blender's own Python:

    blender --background --python scripts/convert-models.py -- \
        --in "3dmodels/Hands Rigged/Hands + armature.blend" \
        --out "public/models/hands.glb" --scale 0.01 --center

What it does
------------
* Opens the .blend, keeps the mesh and the armature.
* Exports a single .glb with the rig, every animation action as its own clip,
  and the materials.
* Optionally centres the model on the world origin and scales it down to a
  sane real-world size (Blender units are usually centimetres).
* Prints the mesh / bone / animation inventory so you can see what you got.

Flags
-----
--in      path to the .blend file (required)
--out     path for the .glb (default: public/models/<name>.glb)
--scale   uniform scale applied to the objects (default 0.01)
--center  move the model so its bounding-box centre sits on the origin
--no-anim skip animation export (single static pose)
--reset-pose  clear the armature pose so the rig exports in its rest pose
--only    regex; export only objects whose name matches (e.g. one hand of a pair)
--report  write the inventory (bones, actions, bounds) as JSON here
"""

import os
import sys
import json
import argparse


def script_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    p = argparse.ArgumentParser()
    p.add_argument("--in", dest="infile", required=True)
    p.add_argument("--out", dest="outfile")
    p.add_argument("--scale", dest="scale", type=float, default=0.01)
    p.add_argument("--center", dest="center", action="store_true")
    p.add_argument("--no-anim", dest="noanim", action="store_true")
    p.add_argument("--reset-pose", dest="resetpose", action="store_true")
    p.add_argument("--only", dest="only", default="")
    p.add_argument("--keep-modifiers", dest="keepmods", action="store_true",
                   help="do not apply modifiers before export (the exporter handles most of them)")
    p.add_argument("--clean-rig", dest="cleanrig", action="store_true",
                   help="rebuild the deform bones as a proper chain before export")
    p.add_argument("--decimate", dest="decimate", type=float, default=0.0,
                   help="collapse the mesh to this ratio of its triangles")
    p.add_argument("--report", dest="report", help="write the inventory as JSON here")
    return p.parse_args(argv)


def build_skin_rig(armatures, meshes):
    """Rebuild the deform bones as a clean, properly nested armature.

    Returns the new armature object, or None when there is nothing to do.
    """
    from mathutils import Vector
    import bpy

    # the armature the mesh is actually bound to
    bound = None
    for obj in meshes:
        for mod in obj.modifiers:
            if mod.type == "ARMATURE" and mod.object:
                bound = mod.object
                break
        if bound:
            break
    if bound is None:
        print("   (clean rig: no armature modifier found)")
        return None

    defs = [b for b in bound.data.bones if b.name.startswith("DEF-")]
    if len(defs) < 5:
        print("   (clean rig: no DEF bones, keeping the rig as it is)")
        return None

    # Snapshot everything we need as plain Python values: Blender invalidates
    # bone references when the armature is re-evaluated (switching modes).
    info = []
    for b in defs:
        info.append(
            {
                "name": b.name,
                "head": b.head_local.copy(),
                "tail": b.tail_local.copy(),
                "matrix": b.matrix_local.copy(),
            }
        )

    arm_data = bpy.data.armatures.new("skin")
    arm_obj = bpy.data.objects.new("skin", arm_data)
    bpy.context.scene.collection.objects.link(arm_obj)
    arm_obj.matrix_world = bound.matrix_world.copy()

    # copy the bones across
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    edit_bones = {}
    for entry in info:
        try:
            nb = arm_data.edit_bones.new(entry["name"])
        except Exception as exc:
            print("   (clean rig: could not add %r: %s)" % (entry["name"], exc))
            continue
        m = entry["matrix"]
        nb.head = m.translation
        nb.tail = m @ Vector((0.0, 1.0, 0.0))
        # keep the bone's own orientation (Blender 5 has no Bone.roll)
        try:
            nb.align_roll((m.to_3x3() @ Vector((0.0, 0.0, 1.0))).normalized())
        except Exception:
            pass
        nb.use_deform = True
        edit_bones[entry["name"]] = nb
    bpy.ops.object.mode_set(mode="OBJECT")

    # parent them by proximity: a bone's parent is the one whose tail sits on
    # its head
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    for entry in info:
        eb = edit_bones.get(entry["name"])
        if eb is None:
            continue
        best = None
        best_d = 1e9
        for other in info:
            if other is entry:
                continue
            d = (other["tail"] - entry["head"]).length
            if d < best_d:
                best_d = d
                best = other
        if best is not None and best_d < 0.12:
            parent = edit_bones.get(best["name"])
            if parent is not None:
                eb.parent = parent
                eb.use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")
    arm_obj.select_set(False)

    # point the mesh at the new rig
    for obj in meshes:
        for mod in obj.modifiers:
            if mod.type == "ARMATURE":
                mod.object = arm_obj

    # drop the old rigs
    for arm in list(armatures):
        if arm is arm_obj:
            continue
        bpy.data.objects.remove(arm, do_unlink=True)

    # drop Rigify's bone-shape helpers — they are rig furniture, not part of
    # the model, and they export as stray geometry floating around the scene
    helpers = [o for o in bpy.data.objects if o.name.startswith("WGT")]
    for obj in helpers:
        try:
            bpy.data.objects.remove(obj, do_unlink=True)
        except Exception:
            pass
    if helpers:
        print("   clean rig: removed %d bone-shape helpers" % len(helpers))

    print("   clean rig: rebuilt %d deform bones" % len(defs))
    return arm_obj


def main():
    args = script_args()

    import bpy  # only available inside Blender

    infile = os.path.abspath(args.infile)
    if not os.path.exists(infile):
        print("!! no such file: %s" % infile)
        sys.exit(1)

    outfile = args.outfile
    if not outfile:
        base = os.path.splitext(os.path.basename(infile))[0]
        base = "".join(c if c.isalnum() else "-" for c in base).strip("-").lower()
        outfile = os.path.join("public", "models", base + ".glb")
    outfile = os.path.abspath(outfile)
    os.makedirs(os.path.dirname(outfile), exist_ok=True)

    print("== opening %s" % infile)
    bpy.ops.wm.open_mainfile(filepath=infile)
    print("   blender   : %s" % bpy.app.version_string)

    # The file may have been saved in Pose or Edit mode, which breaks the
    # object operators below.
    try:
        if bpy.context.mode != "OBJECT":
            bpy.ops.object.mode_set(mode="OBJECT")
    except Exception as exc:
        print("   (mode switch skipped: %s)" % exc)

    def deselect_all():
        for obj in bpy.context.view_layer.objects:
            try:
                obj.select_set(False)
            except RuntimeError:
                pass

    def select_all():
        for obj in bpy.context.view_layer.objects:
            try:
                obj.select_set(True)
            except RuntimeError:
                pass

    # ── inventory ──────────────────────────────────────────────────────────
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
    actions = list(bpy.data.actions)
    print("   meshes    : %d" % len(meshes))
    print("   armatures : %d" % len(armatures))
    print("   actions   : %d" % len(actions))

    bones = []
    for a in armatures:
        print("   armature  : %s (%d bones)" % (a.name, len(a.data.bones)))
        for b in a.data.bones:
            bones.append(b.name)
        for pb in a.pose.bones:
            pb.rotation_mode = "XYZ"

    # ── optional: export the rig in its rest pose ─────────────────────────
    if args.resetpose and armatures:
        print("   resetting pose")
        for arm in armatures:
            for pb in arm.pose.bones:
                pb.location = (0.0, 0.0, 0.0)
                pb.rotation_euler = (0.0, 0.0, 0.0)
                pb.scale = (1.0, 1.0, 1.0)

    for act in actions:
        print(
            "   action    : %s (frames %d-%d)"
            % (act.name, act.frame_range[0], act.frame_range[1])
        )

    # ── optional: keep only the objects we want ──────────────────────────
    if args.only:
        import re

        pattern = re.compile(args.only, re.IGNORECASE)
        keep = set()
        for obj in bpy.data.objects:
            if pattern.search(obj.name):
                keep.add(obj)
                continue
            # keep the armatures that drive a kept mesh
            if obj.type == "ARMATURE":
                for child in obj.children:
                    if child in keep:
                        keep.add(obj)
                        break
        removed = 0
        for obj in list(bpy.data.objects):
            if obj in keep:
                continue
            bpy.data.objects.remove(obj, do_unlink=True)
            removed += 1
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
        print("   --only    : kept %d, removed %d" % (len(keep), removed))

    # ── optional: rebuild a clean deform-only armature ─────────────────────
    # A Rigify rig exports with the deform bones (DEF-) hanging off their
    # control bones (ORG-) as leaves, so rotating a control bone would not
    # carry the limb with it and the skeleton comes apart. Rebuilding the
    # deform bones as a proper chain — parented by proximity, exactly how
    # they are laid out in the mesh — fixes that and keeps the export small.
    if args.cleanrig and armatures:
        build_skin_rig(armatures, meshes)

    # ── optional: drop the unused control rig ──────────────────────────────
    # A Rigify file ships two armatures: the metarig it was generated from and
    # the generated rig. The mesh is bound to the rig, but the exporter still
    # writes a skin for the metarig, and the two bone orders disagree — so
    # some vertices end up weighted to the wrong bones and fly off. Removing
    # the unused armature (and its bone-shape helpers) fixes the skin.
    if len(armatures) > 1:
        bound = None
        for obj in meshes:
            for mod in obj.modifiers:
                if mod.type == "ARMATURE" and mod.object:
                    bound = mod.object
                    break
            if bound:
                break
        dropped = 0
        for arm in list(armatures):
            if arm is bound:
                continue
            for child in list(arm.children):
                bpy.data.objects.remove(child, do_unlink=True)
            bpy.data.objects.remove(arm, do_unlink=True)
            dropped += 1
        armatures = [o for o in bpy.data.objects if o.type == "ARMATURE"]
        meshes = [o for o in bpy.data.objects if o.type == "MESH"]
        if dropped:
            print("   dropped %d unused armature(s)" % dropped)

    # ── optional: decimate ───────────────────────────────────────────────
    # The stock assets are dense (300k+ triangles). For the web, a collapse
    # modifier keeps the silhouette while cutting the file size.
    if args.decimate and args.decimate < 1.0:
        for obj in meshes:
            if not obj.modifiers:
                continue
            try:
                mod = obj.modifiers.new(name="Decimate", type="DECIMATE")
                mod.ratio = args.decimate
                mod.use_collapse_triangulate = True
            except Exception as exc:
                print("   (decimate skipped on %s: %s)" % (obj.name, exc))
        print("   decimation ratio: %s" % args.decimate)

    # ── optional: bake modifiers into the mesh ────────────────────────────
    # The glTF exporter's "apply modifiers" path flattens Multires meshes
    # into a single point, so the modifiers are applied here instead. The
    # Armature modifier is kept — it carries the skinning.
    if not args.keepmods:
        for obj in meshes:
            if not obj.modifiers:
                continue
            try:
                bpy.context.view_layer.objects.active = obj
            except RuntimeError:
                continue
            for mod in list(obj.modifiers):
                if mod.type == "ARMATURE":
                    continue
                try:
                    bpy.ops.object.modifier_apply(modifier=mod.name)
                    print("   applied %-10s on %s" % (mod.type, obj.name))
                except RuntimeError as exc:
                    print("   (could not apply %s on %s: %s)" % (mod.type, obj.name, exc))
            meshes = [o for o in bpy.data.objects if o.type == "MESH"]

    # ── transform ──────────────────────────────────────────────────────────
    # NOTE: never use bpy.ops.object.transform_apply() on a skinned mesh — it
    # bakes the scale into the vertices, but the armature modifier rebuilds
    # every vertex from the bones, so the mesh collapses into a blob.
    #
    # The rigged meshes are *parented* to their armature, so scaling the mesh
    # and the armature separately squares the scale (0.01 x 0.01 = 0.0001)
    # and collapses them just the same. Only the parentless roots are scaled;
    # the parented meshes inherit the scale from them.
    if args.scale != 1.0:
        roots = [o for o in meshes + armatures if o.parent is None]
        for obj in roots:
            obj.scale = tuple(s * args.scale for s in obj.scale)
        print("   scaled %d root object(s) by %s" % (len(roots), args.scale))

    bounds = {}
    if args.center:
        depsgraph = bpy.context.evaluated_depsgraph_get()
        lo = [1e9] * 3
        hi = [-1e9] * 3
        found = False
        for obj in meshes:
            ev = obj.evaluated_get(depsgraph)
            try:
                me = ev.to_mesh()
            except RuntimeError:
                continue
            if me is None:
                continue
            for v in me.vertices:
                world = ev.matrix_world @ v.co
                for i in range(3):
                    lo[i] = min(lo[i], world[i])
                    hi[i] = max(hi[i], world[i])
            ev.to_mesh_clear()
            found = True
        if found:
            mid = [(lo[i] + hi[i]) / 2 for i in range(3)]
            for obj in meshes + armatures:
                obj.location = tuple(obj.location[i] - mid[i] for i in range(3))
            bounds = {"min": lo, "max": hi, "center": mid}
            print("   centred on: %s" % ", ".join("%.4f" % m for m in mid))
            print("   size      : %s" % ", ".join("%.4f" % (hi[i] - lo[i]) for i in range(3)))

    # ── export ─────────────────────────────────────────────────────────────
    select_all()

    kwargs = {
        "filepath": outfile,
        "export_format": "GLB",
        "export_apply": True,
        "export_yup": True,
        "export_animations": not args.noanim,
        "export_frame_range": not args.noanim,
        "export_force_sampling": True,
        "export_animation_mode": "ACTIONS",
        "export_skins": True,
        "export_morph": True,
        "export_materials": "EXPORT",
        "export_image_format": "AUTO",
        "export_texture_dir": "",
        # Keep the whole rig tree: with export_def_bones the glTF exporter
        # flattens the deform bones under the armature root, which breaks
        # posing (a rotated chest would no longer carry the arms with it).
        "export_def_bones": False,
        "export_rest_position_armature": True,
        "export_leaf_bone": False,
        "export_optimize_animation_size": True,
        "export_anim_single_armature": True,
    }

    # Older/newer Blender builds do not accept every keyword — keep only the
    # ones this build actually exposes, then export.
    try:
        valid = set(bpy.ops.export_scene.gltf.get_rna_type().properties.keys())
    except Exception:
        valid = None
    if valid is not None:
        dropped = [k for k in list(kwargs) if k not in valid]
        for k in dropped:
            print("   (unsupported option dropped: %s)" % k)
            kwargs.pop(k, None)

    try:
        bpy.ops.export_scene.gltf(**kwargs)
    except TypeError as exc:
        print("!! export failed: %s" % exc)
        sys.exit(1)

    size = os.path.getsize(outfile) if os.path.exists(outfile) else 0
    print("== wrote %s (%.2f MB)" % (outfile, size / (1024 * 1024)))

    if args.report:
        inventory = {
            "source": infile,
            "output": outfile,
            "blender": bpy.app.version_string,
            "scale": args.scale,
            "centered": bool(args.center),
            "meshes": [o.name for o in meshes],
            "armatures": [o.name for o in armatures],
            "bones": bones,
            "actions": [
                {"name": a.name, "frame_start": a.frame_range[0], "frame_end": a.frame_range[1]}
                for a in actions
            ],
            "bounds": bounds,
        }
        with open(args.report, "w", encoding="utf-8") as fh:
            json.dump(inventory, fh, indent=2)
        print("== wrote inventory %s" % args.report)


if __name__ == "__main__":
    main()
