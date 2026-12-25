#pragma once
#include <string>
#include "scene.h"
#include "shapes.h"

namespace paint {
/** A screen colour such as 0x2E38AC, in linear light. */
Vec hex(uint32_t rgb);
Material plain(Vec albedo, float roughness = 0.6f);
Material metal(Vec albedo, float roughness);
Material glass(Vec tint);
/** A scanned veneer; its grain repeats every `metres` and it is multiplied by `tone`. */
Material veneer(const std::string& name, float metres, Vec tone, float roughness);
Material terrazzo();
/** Painted plaster with a dado band inside and weathered cream outside `lo`..`hi`. */
Material plaster(Vec lo, Vec hi, Vec above, Vec dado);
}  // namespace paint

/** Which edges of a block are rounded, by how much. Sides with 0 stay sharp and join flush. */
struct Edges {
  Vec lo, hi;
  Edges(float all) : lo(all), hi(all) {}
  Edges(Vec low, Vec high) : lo(low), hi(high) {}
};
/** A box with rounded edges. UVs are metres, u along the longer side. */
void addBlock(Mesh& mesh, Vec lo, Vec hi, Edges edge, int material);
/** Spins an outline of (radius, height) about a vertical axle. */
void addTurned(Mesh& mesh, Vec foot, const std::vector<Point>& outline, int material, int sides = 32);

struct Opening { float from, to, sill, head; };
/** A wall `thick` through, standing on z = 0, from one end to the other along x or y. */
void addWall(Mesh& mesh, bool alongX, float from, float to, float middle, float thick, float height, const std::vector<Opening>& openings, int material);

MeshPtr finish(Mesh mesh);
/** A scanned model from assets/, at its real size, standing on its origin. `repaint` runs after its textures. */
MeshPtr loadScan(const std::string& name, const Shader& repaint = nullptr, Vec leafTone = 1);
