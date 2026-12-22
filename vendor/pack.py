"""Rebuild hands.js from the npm tarball and the Hand Landmarker model."""
import base64
import json
import tarfile
from pathlib import Path

here = Path(__file__).resolve().parent


def encode(data):
    return base64.b64encode(data).decode("ascii")


with tarfile.open(here / "tasks-vision-0.10.21.tgz") as package:
    module = package.extractfile("package/vision_bundle.mjs").read()
    assets = {
        "module": "data:text/javascript;base64," + encode(module),
        "model": encode((here / "hand_landmarker.task").read_bytes()),
    }
    for suffix in ("", "_nosimd"):
        for ext in ("js", "wasm"):
            name = f"vision_wasm{suffix}_internal.{ext}"
            assets[name] = encode(package.extractfile("package/wasm/" + name).read())

payload = json.dumps(assets, separators=(",", ":"))
(here / "hands.js").write_bytes((
    "// MediaPipe Tasks Vision 0.10.21 + Hand Landmarker. See NOTICE.txt and LICENSE.txt.\n"
    "const noelHands=" + payload + ";\n"
).encode("ascii"))
