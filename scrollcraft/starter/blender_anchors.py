"""Where a live piece of the page sits on a rendered film (3 Dec 2026, Rendrly's eye: the pupil is live on the page,
following the mouse, over a film rendered with the eye's centre left empty; its spot was first measured by hand from a
frame, and any change to the film would have moved the eye with the page still pointing at the old spot).

In a Blender film script, after the camera is set up:

    sys.path.insert(0, r'<repo>/scrollcraft/starter'); from blender_anchors import write_anchors
    write_anchors('film-page/anchors.json', {'eye': (eye_centre_xyz, hole_radius)})

It writes {"eye": {"x": 0.6321, "y": 0.5189, "r": 0.0685}, "_frame": [1280, 720]}: x across and y down as fractions
of the frame, r as a fraction of the frame's height. The page reads that file and places the piece with object-fit:
cover (left = offsetX + x * shownWidth), so the film and the live piece cannot drift apart. Re-run it with every render.
"""
import json

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector


def write_anchors(path, points, scene=None):
    """points: {name: (world_xyz, world_radius)}; the camera must not move while the anchored piece is on screen."""
    sc = scene or bpy.context.scene
    cam = sc.camera
    up = cam.matrix_world.to_quaternion() @ Vector((0, 1, 0))
    out = {}
    for name, (p, rad) in points.items():
        c = world_to_camera_view(sc, cam, Vector(p))
        e = world_to_camera_view(sc, cam, Vector(p) + up * rad)
        out[name] = {'x': round(c.x, 4), 'y': round(1 - c.y, 4), 'r': round(abs(e.y - c.y), 4)}
    out['_frame'] = [sc.render.resolution_x, sc.render.resolution_y]
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(out, f, indent=1)
    print('anchors', path, out, flush=True)
    return out
