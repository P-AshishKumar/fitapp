"""Inspect a locally supplied Écorché model before rigging; no source file is modified."""
from pathlib import Path
import json
import bpy

root = Path(__file__).resolve().parents[1]
source = root / 'ecorche-source/model/ecorche.glb'
if not source.is_file():
    raise FileNotFoundError(f'Anatomical model not found: {source}')
bpy.ops.import_scene.gltf(filepath=str(source))
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
if not meshes:
    raise RuntimeError('Model contains no meshes')
report = {
    'source': str(source.relative_to(root)),
    'blender': bpy.app.version_string,
    'mesh_count': len(meshes),
    'armature_count': len(rigs),
    'structures': [{'name': o.get('name', o.name), 'layer': o.get('layer', ''), 'group': o.get('group', '')} for o in meshes],
}
(root / 'bench-press/model-inspection.json').write_text(json.dumps(report, indent=2) + '\n')
print('MODEL INSPECTED', len(meshes), 'meshes,', len(rigs), 'armatures')
