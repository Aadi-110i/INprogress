"""
Read the real vertex bounds out of a .glb.

Blender's glTF exporter writes degenerate accessor min/max for skinned
meshes, so the bounds have to come from the binary buffer itself.

    python scripts/glb-bounds.py public/models/skeleton.glb
"""

import json
import struct
import sys

COMP = {5120: ("b", 1), 5121: ("B", 1), 5122: ("h", 2), 5123: ("H", 2), 5125: ("I", 4), 5126: ("f", 4)}
NCOMP = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT4": 16}


def load(path):
    with open(path, "rb") as fh:
        fh.read(12)
        chunks = {}
        while True:
            head = fh.read(8)
            if len(head) < 8:
                break
            length, ctype = struct.unpack("<II", head)
            chunks[ctype] = fh.read(length)
    return json.loads(chunks[0x4E4F534A].decode("utf-8")), chunks.get(0x004E4942, b"")


def main():
    for path in sys.argv[1:]:
        gltf, binary = load(path)
        accessors = gltf["accessors"]
        views = gltf["bufferViews"]
        print("== %s" % path)

        for mi, mesh in enumerate(gltf.get("meshes", [])):
            for pi, prim in enumerate(mesh.get("primitives", [])):
                acc = accessors[prim["attributes"]["POSITION"]]
                view = views[acc["bufferView"]]
                offset = view.get("byteOffset", 0) + acc.get("byteOffset", 0)
                code, size = COMP[acc["componentType"]]
                n = NCOMP[acc["type"]]
                stride = view.get("byteStride") or size * n
                lo = [1e9] * 3
                hi = [-1e9] * 3
                for i in range(acc["count"]):
                    vals = struct.unpack_from("<" + code * n, binary, offset + i * stride)
                    for k in range(3):
                        lo[k] = min(lo[k], vals[k])
                        hi[k] = max(hi[k], vals[k])
                print(
                    "   mesh %d prim %d verts=%d  min=%s max=%s size=%s"
                    % (
                        mi,
                        pi,
                        acc["count"],
                        [round(v, 3) for v in lo],
                        [round(v, 3) for v in hi],
                        [round(hi[k] - lo[k], 3) for k in range(3)],
                    )
                )

        for ni, node in enumerate(gltf.get("nodes", [])):
            if "mesh" in node:
                print(
                    "   node %d %r  T=%s R=%s S=%s skin=%s"
                    % (
                        ni,
                        node.get("name"),
                        [round(v, 3) for v in node.get("translation", [0, 0, 0])],
                        [round(v, 3) for v in node.get("rotation", [0, 0, 0, 1])],
                        [round(v, 3) for v in node.get("scale", [1, 1, 1])],
                        node.get("skin"),
                    )
                )


if __name__ == "__main__":
    main()
