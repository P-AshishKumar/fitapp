"""FitTrack pipeline smoke test; this is not an exercise demonstration."""
import bpy, math
from pathlib import Path
from mathutils import Vector
root = Path(__file__).resolve().parent
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 4
scene.render.resolution_x = 480
scene.render.resolution_y = 270
scene.render.resolution_percentage = 100
scene.render.fps = 24
scene.frame_start, scene.frame_end = 1, 24
scene.world.color = (0.04, 0.04, 0.04)
scene.render.image_settings.file_format = 'PNG'
obj = bpy.data.objects.get('Cube')
obj.name = 'FitTrack_Test_Object'
mat = bpy.data.materials.new('FitTrack_Test_Lime')
mat.diffuse_color = (0.55, 0.85, 0.14, 1)
obj.data.materials.append(mat)
for frame, angle in [(1,0),(25,2*math.pi)]:
    obj.rotation_euler.z = angle
    obj.keyframe_insert(data_path='rotation_euler',frame=frame)
action = obj.animation_data.action
try:
    curves = action.layers[0].strips[0].channelbag(action.slots[0]).fcurves
except (AttributeError, IndexError):
    curves = action.fcurves
for curve in curves:
    for key in curve.keyframe_points:
        key.interpolation = 'LINEAR'
bpy.ops.wm.save_as_mainfile(filepath=str(root / 'pipeline-test.blend'))
for frame in range(1,25):
    scene.frame_set(frame)
    scene.render.filepath = str(root / 'frames' / f'{frame:04d}.png')
    bpy.ops.render.render(write_still=True)
print('FITTRACK_TEST_RENDERED', bpy.app.version_string, scene.frame_end)
