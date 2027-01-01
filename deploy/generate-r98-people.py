"""Rebake the existing photo-derived head assets into continuous axial UVs,
then weld and simplify geometry. Original fragmented UVs are NOT propagated
through mesh decimation, which previously created visible facial cracking.
Run: blender -b -t 2 -P deploy/generate-r98-people.py -- /tmp/r98-face-bakes
     python deploy/generate-r98-people-atlas.py /tmp/r98-face-bakes
"""
import bpy, math, sys
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parent.parent/'assets'/'people'
out=Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else '/tmp/r98-face-bakes');out.mkdir(parents=True,exist_ok=True)
keys=['east-asian-man','southeast-asian-man','east-asian-woman','southeast-asian-woman']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=1;scene.render.bake.margin=8;scene.render.bake.use_clear=True
def bounds(o):
 p=[v.co for v in o.data.vertices];return [(min(v[i] for v in p),max(v[i] for v in p)) for i in range(3)]
def axial(o,bb,name='continuous'):
 # Blender's glTF importer maps +Y (up) to +Z and authored forward +Z to -Y.
 cx=(bb[0][0]+bb[0][1])/2;cy=(bb[1][0]+bb[1][1])/2
 z0,z1=bb[2];m=o.data;uv=m.uv_layers.get(name) or m.uv_layers.new(name=name)
 for poly in m.polygons:
  coords=[]
  for loop_idx in poly.loop_indices:
   p=m.vertices[m.loops[loop_idx].vertex_index].co
   u=.5+math.atan2(p.x-cx,-(p.y-cy))/(2*math.pi)
   v=0.008+.984*(p.z-z0)/(z1-z0)
   coords.append((u,v))
  # Seam is on the back of the head: no triangle jumps across the face.
  seam=max(u for u,v in coords)-min(u for u,v in coords)>.5
  high=sum(u>.5 for u,v in coords)>len(coords)/2
  for i,(u,v) in zip(poly.loop_indices,coords):
   if seam:u=(u if u>.5 else .999) if high else (u if u<.5 else .001)
   uv.data[i].uv=(.008+.984*u,v)
 m.uv_layers.active=uv
 for q in m.uv_layers:q.active_render=q==uv
 return uv
for key in keys:
 bpy.ops.import_scene.gltf(filepath=str(root/(key+'-head.glb')))
 src=next(o for o in bpy.context.selected_objects if o.type=='MESH')
 bpy.context.view_layer.objects.active=src
 print(key,'source',len(src.data.polygons),bounds(src),flush=True)
 orig_uv=src.data.uv_layers.active.name;bb=bounds(src);axial(src,bb)
 old=src.active_material
 old_tree=old.node_tree
 base=next(n for n in old_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color']
 source_img=base.links[0].from_node.image if base.is_linked else next(n.image for n in old_tree.nodes if n.type=='TEX_IMAGE' and n.image)
 bake=bpy.data.images.new(key+'-continuous',width=768,height=768,alpha=False,float_buffer=False)
 bake.colorspace_settings.name='sRGB'
 mat=bpy.data.materials.new(key+' bake');mat.use_nodes=True;src.data.materials.clear();src.data.materials.append(mat)
 nt=mat.node_tree;nt.nodes.clear();outnode=nt.nodes.new('ShaderNodeOutputMaterial');emit=nt.nodes.new('ShaderNodeEmission')
 source=nt.nodes.new('ShaderNodeTexImage');source.image=source_img;oldmap=nt.nodes.new('ShaderNodeUVMap');oldmap.uv_map=orig_uv
 dest=nt.nodes.new('ShaderNodeTexImage');dest.image=bake
 nt.links.new(oldmap.outputs['UV'],source.inputs['Vector']);nt.links.new(source.outputs['Color'],emit.inputs['Color']);nt.links.new(emit.outputs['Emission'],outnode.inputs['Surface']);nt.nodes.active=dest
 bpy.ops.object.bake(type='EMIT')
 bake.filepath_raw=str(out/(key+'.png'));bake.file_format='PNG';bake.save()
 # UV is no longer a constraint: weld duplicate original seam vertices and
 # smooth normals before collapsing into near/lite topology.
 src.data.materials.clear();src.data.uv_layers.remove(src.data.uv_layers[orig_uv])
 bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=.0015);bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
 src.select_set(False)
 for name,target in [('near',1750),('lite',520)]:
  o=src.copy();o.data=src.data.copy();bpy.context.scene.collection.objects.link(o)
  bpy.context.view_layer.objects.active=o;o.select_set(True)
  d=o.modifiers.new('continuous compact face','DECIMATE');d.ratio=min(1,target/len(o.data.polygons))
  bpy.ops.object.modifier_apply(modifier=d.name)
  axial(o,bb)
  for poly in o.data.polygons:poly.use_smooth=True
  o.data.materials.append(bpy.data.materials.get('atlas') or bpy.data.materials.new('atlas'))
  o.name=key+'-'+name
  print(o.name,len(o.data.polygons),flush=True);o.select_set(False)
 bpy.data.objects.remove(src,do_unlink=True)
bpy.ops.export_scene.gltf(filepath=str(root/'heads-r98.glb'),export_format='GLB',export_materials='EXPORT',export_texcoords=True,export_normals=True,export_image_format='NONE')
