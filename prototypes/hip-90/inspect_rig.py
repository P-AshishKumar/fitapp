"""Inspect the CC0 source rig before authoring an exercise movement."""
from pathlib import Path
import bpy, json
root = Path(__file__).resolve().parents[1]
source = root / 'human-model-source/assets/human.glb'
bpy.ops.import_scene.gltf(filepath=str(source))
rigs = [o for o in bpy.context.scene.objects if o.type == 'ARMATURE']
assert len(rigs) == 1, 'Expected exactly one human armature'
rig = rigs[0]
required = ['Hips', 'Spine', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot']
missing = [name for name in required if name not in rig.pose.bones]
assert not missing, f'Missing required bones: {missing}'
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' and m.object == rig for m in o.modifiers)]
assert meshes, 'No mesh bound to the armature'
report = {'source': 'human-model-source/assets/human.glb', 'license': 'CC0-1.0; Quaternius / UMRAM-Bilkent', 'blender': bpy.app.version_string, 'rig': rig.name, 'bones': [b.name for b in rig.data.bones], 'bound_meshes': [o.name for o in meshes], 'limitations': 'Low-poly stylized model; not an anatomically accurate final demonstration.'}
(root / 'hip-90/rig-report.json').write_text(json.dumps(report, indent=2) + '\n')
print('RIG INSPECTION PASSED:', len(rig.data.bones), 'bones,', len(meshes), 'skinned meshes')
