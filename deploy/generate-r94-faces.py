"""Offline, optional reproducibility script. Run from repo:
blender -b -t 2 -P deploy/generate-r94-faces.py
Uses only the four preexisting civilian face assets. Does not modify originals.
"""
import bpy
from pathlib import Path
root=Path(__file__).resolve().parent.parent/'assets'/'people'
for f in sorted(root.glob('*-head.glb')):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=str(f))
 o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 mod=o.modifiers.new('R94 compact face geometry','DECIMATE');mod.ratio=.16
 bpy.ops.object.modifier_apply(modifier=mod.name)
 for im in bpy.data.images:
  if im.size[0]>768:im.scale(768,768)
 bpy.ops.export_scene.gltf(filepath=str(root/(f.stem+'-r94.glb')),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=86)
 print(f.stem,len(o.data.polygons))
