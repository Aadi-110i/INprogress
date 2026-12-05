"""
Inspect a .glb without a browser: prints the scene graph, meshes, materials,
bones, animations and embedded textures.

    python scripts/inspect-glb.py public/models/skeleton.glb
    python scripts/inspect-glb.py public/models/skeleton.glb --bones
"""

import json
import struct
import sys


def read_glb(path):
    with open(path, "rb") as fh:
        magic, version, _length = struct.unpack("<III", fh.read(12))
        if magic != 0x46546C67:
            raise SystemExit("not a GLB: %s" % path)
        chunks = {}
        while True:
            head = fh.read(8)
            if len(head) < 8:
                break
            clen, ctype = struct.unpack("<II", head)
            data = fh.read(clen)
            chunks[ctype] = data
    gltf = json.loads(chunks[0x4E4F534A].decode("utf-8"))
    return gltf, chunks.get(0x004E4942, b"")


def main():
    path = sys.argv[1]
    want_bones = "--bones" in sys.argv
    gltf, bin_chunk = read_glb(path)

    print("=" * 62)
    print("GLB: %s  (bin %.2f MB)" % (path, len(bin_chunk) / 1048576))
    print("=" * 62)

    asset = gltf.get("asset", {})
    print("generator : %s" % asset.get("generator", "?"))
    print("version    : %s" % asset.get("version", "?"))

    scenes = gltf.get("scenes", [])
    roots = scenes[0].get("nodes", []) if scenes else []
    nodes = gltf.get("nodes", [])
    meshes = gltf.get("meshes", [])
    mats = gltf.get("materials", [])

    def node_label(i):
        n = nodes[i]
        out = n.get("name", "node_%d" % i)
        if "mesh" in n:
            out += "  [mesh %s]" % meshes[n["mesh"]].get("name", "?")
        if "skin" in n:
            out += "  [skin %d]" % n["skin"]
        return out

    print("\n-- scene graph --")
    seen = set()

    def walk(i, depth=0):
        if i in seen:
            return
        seen.add(i)
        n = nodes[i]
        extra = []
        if "children" in n:
            extra.append("%d children" % len(n["children"]))
        if "skin" in n:
            extra.append("SKIN")
        if "mesh" in n:
            prim = meshes[n["mesh"]].get("primitives", [])
            extra.append("%d prims" % len(prim))
            for p in prim:
                if "targets" in p:
                    extra.append("%d morphs" % len(p["targets"]))
        if "translation" in n:
            extra.append("t=%s" % [round(v, 3) for v in n["translation"]])
        if "rotation" in n:
            extra.append("r=%s" % [round(v, 3) for v in n["rotation"]])
        if "scale" in n:
            extra.append("s=%s" % [round(v, 3) for v in n["scale"]])
        print("  %s%s  %s" % ("  " * depth, node_label(i), " ".join(extra)))
        for c in n.get("children", []):
            walk(c, depth + 1)

    for r in roots:
        walk(r)

    accessors = gltf.get("accessors", [])
    print("\n-- meshes --")
    total_v = total_t = 0
    for i, m in enumerate(meshes):
        prims = m.get("primitives", [])
        mats_used = sorted({p.get("material") for p in prims if "material" in p})
        print(
            "  [%d] %-28s prims=%d materials=%s"
            % (i, m.get("name", "?"), len(prims), [mats[x].get("name", str(x)) for x in mats_used])
        )
        for p in prims:
            pos = p.get("attributes", {}).get("POSITION")
            idx = p.get("indices")
            v = accessors[pos]["count"] if pos is not None else 0
            ic = accessors[idx]["count"] if idx is not None else 0
            total_v += v
            total_t += ic // 3
            attrs = sorted(p.get("attributes", {}).keys())
            extra = [a for a in attrs if a not in ("POSITION", "NORMAL", "TEXCOORD_0", "JOINTS_0", "WEIGHTS_0")]
            print(
                "       prim: verts=%d tris=%d attrs=%s%s"
                % (v, ic // 3, attrs, (" extra=%s" % extra) if extra else "")
            )
        # world-ish bounds straight off the POSITION accessor (glTF is metres)
        lo = [1e9] * 3
        hi = [-1e9] * 3
        for p in prims:
            pos = p.get("attributes", {}).get("POSITION")
            if pos is None or pos >= len(accessors):
                continue
            acc = accessors[pos]
            if "min" not in acc or "max" not in acc:
                continue
            for k in range(3):
                lo[k] = min(lo[k], acc["min"][k])
                hi[k] = max(hi[k], acc["max"][k])
        if lo[0] < 1e9:
            size = [hi[k] - lo[k] for k in range(3)]
            print(
                "       bounds min=%s max=%s  size=%s"
                % (
                    [round(v, 3) for v in lo],
                    [round(v, 3) for v in hi],
                    [round(v, 3) for v in size],
                )
            )
    print("  TOTAL verts=%d tris=%d" % (total_v, total_t))

    print("\n-- materials --")
    for i, m in enumerate(mats):
        pbr = m.get("pbrMetallicRoughness", {})
        base = pbr.get("baseColorFactor", [1, 1, 1, 1])
        tex = pbr.get("baseColorTexture")
        texname = ""
        if tex is not None:
            ti = tex.get("index")
            if ti is not None and ti < len(gltf.get("textures", [])):
                src = gltf["textures"][ti].get("source")
                if src is not None and src < len(gltf.get("images", [])):
                    texname = gltf["images"][src].get("uri", "embedded:%d" % src)
        print(
            "  [%d] %-26s base=%s rough=%s metal=%s tex=%s"
            % (
                i,
                m.get("name", "?"),
                [round(c, 2) for c in base],
                round(pbr.get("roughnessFactor", 1.0), 2),
                round(pbr.get("metallicFactor", 1.0), 2),
                texname or "-",
            )
        )

    skins = gltf.get("skins", [])
    for si, s in enumerate(skins):
        joints = s.get("joints", [])
        names = [nodes[j].get("name", "?") for j in joints]
        print("\n-- skin %d -- joints=%d" % (si, len(joints)))
        if want_bones:
            for j, nm in enumerate(names):
                print("   [%2d] %s" % (j, nm))
        else:
            print("   " + ", ".join(names[:24]) + (" ..." if len(names) > 24 else ""))

    anims = gltf.get("animations", [])
    print("\n-- animations -- %d" % len(anims))
    for ai, a in enumerate(anims):
        chans = a.get("channels", [])
        targets = set()
        for c in chans:
            t = c.get("target", {})
            tn = nodes[t.get("node", 0)].get("name", "?")
            targets.add("%s:%s" % (tn, t.get("path", "?")))
        print("  [%d] %-24s channels=%d duration=?" % (ai, a.get("name", "?"), len(chans)))
        if want_bones:
            for t in sorted(targets):
                print("        %s" % t)

    imgs = gltf.get("images", [])
    print("\n-- images -- %d" % len(imgs))
    for im in imgs:
        print("   %s  (%s)" % (im.get("uri", "bufferView:%s" % im.get("bufferView")), im.get("mimeType", "?")))


if __name__ == "__main__":
    main()
