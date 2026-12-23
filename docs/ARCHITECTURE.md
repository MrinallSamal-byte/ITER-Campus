# Architecture

The app is one HTML file plus one data file, with no build step. `index.html` holds the styles,
the controls and a single ES module. The module is divided by `/* ===== */` comments.

## Coordinates

Map data is in metres: `x` east, `y` north, from an origin inside the campus. In the 3D scene,
`x` stays `x`, height is `y`, and map north is `-z`. `V(x, y, height)` converts.
`frame(cx, cy, angle)` gives a local coordinate system for a building or object.

## Drawing

- `box()`, `cyl()` and `beam()` collect parts that are later drawn as instanced meshes, which
  keeps the number of draw calls low. Building walls and roofs are merged into two meshes.
- The ground is painted onto a canvas from the map data when the page loads.
- Trees are a few shapes repeated thousands of times, with a wind shader.
- People are one jointed figure (`Crowd`) with per-person colours, size and pose.
- Ambient occlusion is switched off automatically on slow graphics chips.

## Buildings

`collegeBuilding()` draws the outside of each block and leaves a doorway. `makeDoor()` works out
where the entrance is and whether a staircase fits. `buildInterior()` creates floors, rooms,
stairs and furniture the first time you come near a building.

## Physics

Everything solid is a circle or a thick line segment with a bottom and top height, stored in a
grid. The walker is pushed out of anything it overlaps, can step up `STEP` metres, and stands on
whatever `groundAt()` returns (road, kerb, stair or floor slab). Momentum and gravity are in
`walkStep()`, the football in `ballStep()`, and everything else that moves in `lifeStep()`.

## Debug hook

`window.__campus` exposes the player, places, doors, the ball and a `step(seconds)` function so
tests can drive the simulation without waiting for screen frames.
