#include "furniture.h"

/** Lines of print: dark strokes broken into words, for a page given in 0..1 both ways. */
static float print(float u, float v, float lines, int seed) {
  int row = int(v * lines);
  float along = u * 26, inside = v * lines - row;
  bool last = hash2(row, 3, seed) > 0.82f && u > 0.3f + 0.4f * hash2(row, 5, seed);
  return u > 0.12f && u < 0.90f && v > 0.08f && v < 0.92f && !last && inside > 0.3f && inside < 0.68f && noise2(along, row * 7.f, seed) > 0.3f ? 1.f : 0.f;
}

MeshPtr makeReport(Vec cover, Vec ink) {
  enum { kPages, kCover, kCoil };
  constexpr float w = 0.105f, h = 0.1485f, thick = 0.021f;
  Mesh mesh;
  Material pages = paint::plain({0.80f, 0.785f, 0.74f}, 0.8f), front = paint::plain(cover, 0.42f);
  pages.shade = [](const Vertex& at, Surface& s) { s.albedo *= 0.86f + 0.2f * noise2(at.p.z * 2600, at.p.x * 3 + at.p.y * 3, 4); };
  front.base.coat = 0.35f;
  front.shade = [=](const Vertex& at, Surface& s) {
    bool title = std::abs(at.u - 0.54f) < 0.26f && std::abs(at.v - 0.70f) < 0.012f;
    bool second = std::abs(at.u - 0.54f) < 0.17f && std::abs(at.v - 0.645f) < 0.010f;
    bool foot = std::abs(at.u - 0.54f) < 0.12f && std::abs(at.v - 0.22f) < 0.007f;
    if (title || second || foot) { s.albedo = ink; }
  };
  mesh.materials = {pages, front, paint::plain(0.02f, 0.35f)};
  addBlock(mesh, {-w + 0.003f, -h + 0.002f, 0.0012f}, {w - 0.002f, h - 0.002f, thick - 0.001f}, 0.0006f, kPages);
  addBlock(mesh, {-w, -h, 0}, {w, h, 0.0012f}, 0.0004f, kCover);
  // The front cover never lies quite flat: it springs up a little towards the free corner.
  for (float lift : {0.f, 0.0009f}) {
    addSheet(mesh, 24, 24, kCover, [&](float u, float v) { return Vec{mix(-w, w, u), mix(-h, h, v), thick + lift + 0.010f * std::pow(u, 5.f) * (0.35f + 0.65f * v)}; });
  }
  std::vector<Vec> coil;
  constexpr int kTurns = 34, kSteps = 14;
  for (int i = 0; i <= kTurns * kSteps; i++) {
    float a = i * 2 * kPi / kSteps, y = mix(-h + 0.007f, h - 0.007f, float(i) / (kTurns * kSteps));
    coil.push_back({-w + 0.003f + 0.0125f * std::cos(a), y, 0.0135f + 0.0125f * std::sin(a)});
  }
  addTube(mesh, coil, 0.0012f, kCoil, 6);
  return finish(std::move(mesh));
}

MeshPtr makeSheets(int seed, int count) {
  Mesh mesh;
  Material m = paint::plain({0.80f, 0.80f, 0.79f}, 0.75f);
  m.shade = [seed](const Vertex& at, Surface& s) { s.albedo = mix(s.albedo, {0.12f, 0.12f, 0.15f}, 0.8f * print(at.u, 1 - at.v, 34, seed)); };
  mesh.materials = {m};
  for (int i = 0; i < count; i++) {
    float turn = (hash2(i, 1, seed) - 0.5f) * (i ? 0.5f : 0.1f), dx = (hash2(i, 2, seed) - 0.5f) * 0.05f, dy = (hash2(i, 3, seed) - 0.5f) * 0.05f;
    float corner = 0.004f + 0.016f * hash2(i, 4, seed);
    addSheet(mesh, 14, 18, 0, [&](float u, float v) {
      float x = (u - 0.5f) * 0.21f, y = (v - 0.5f) * 0.297f;
      float z = 0.0008f + i * 0.0012f + corner * std::pow(saturate(u * 0.6f + v * 0.6f - 0.2f), 6.f) + 0.0015f * noise2(u * 3, v * 3, seed + i);
      return Vec{x * std::cos(turn) - y * std::sin(turn) + dx, x * std::sin(turn) + y * std::cos(turn) + dy, z};
    });
  }
  return finish(std::move(mesh));
}

MeshPtr makePen(Vec colour) {
  Mesh mesh;
  mesh.materials = {paint::plain({0.75f, 0.75f, 0.74f}, 0.3f), paint::plain(colour, 0.3f)};
  addTube(mesh, {{-0.070f, 0, 0.005f}, {-0.066f, 0, 0.005f}, {-0.055f, 0, 0.005f}, {0.02f, 0, 0.005f}}, {0.0008f, 0.002f, 0.0042f, 0.0042f}, 0, 12);
  addTube(mesh, {{0.018f, 0, 0.0055f}, {0.075f, 0, 0.0055f}}, 0.0052f, 1, 12);
  addBlock(mesh, {0.03f, -0.0012f, 0.010f}, {0.073f, 0.0012f, 0.0125f}, 0.0005f, 1);
  return finish(std::move(mesh));
}

MeshPtr makeTumbler() {
  Mesh mesh;
  Material water = paint::plain({0.10f, 0.11f, 0.11f}, 0.04f);
  water.base.coat = 1;
  mesh.materials = {paint::metal({0.72f, 0.70f, 0.67f}, 0.24f), water};
  addTurned(mesh, {}, {{0, 0.001f}, {0.026f, 0}, {0.028f, 0.003f}, {0.036f, 0.098f}, {0.0375f, 0.100f}, {0.036f, 0.1015f}, {0.0345f, 0.099f}, {0.031f, 0.04f}}, 0, 40);
  addTurned(mesh, {}, {{0, 0.082f}, {0.0338f, 0.082f}}, 1, 40);
  return finish(std::move(mesh));
}

MeshPtr makeTea() {
  Mesh mesh;
  Material tea = paint::plain({0.36f, 0.17f, 0.07f}, 0.15f);
  tea.base.coat = 1;
  mesh.materials = {tea, paint::glass({0.93f, 0.95f, 0.94f})};
  addTurned(mesh, {}, {{0, 0.006f}, {0.0205f, 0.006f}, {0.025f, 0.058f}, {0, 0.058f}}, 0, 24);
  addTurned(mesh, {}, {{0, 0}, {0.022f, 0}, {0.0265f, 0.075f}, {0.0275f, 0.082f}}, 1, 24);
  return finish(std::move(mesh));
}

MeshPtr makeLaptop() {
  enum { kShell, kKeys, kScreen };
  Mesh mesh;
  Material keys = paint::plain({0.035f, 0.035f, 0.04f}, 0.5f), screen = paint::plain({0.012f, 0.013f, 0.018f}, 0.10f);
  keys.shade = [](const Vertex& at, Surface& s) {
    float x = at.p.x / 0.019f, y = at.p.y / 0.019f;
    if (std::min(std::abs(x - std::round(x)), std::abs(y - std::round(y))) < 0.09f) { s.albedo = 0.010f; }
  };
  screen.base.glow = {0.10f, 0.115f, 0.14f};
  mesh.materials = {paint::metal({0.42f, 0.42f, 0.43f}, 0.42f), keys, screen};
  addBlock(mesh, {-0.165f, -0.115f, 0.002f}, {0.165f, 0.115f, 0.017f}, 0.004f, kShell);
  addBlock(mesh, {-0.145f, -0.020f, 0.016f}, {0.145f, 0.090f, 0.0182f}, 0.0005f, kKeys);
  // The lid leans back from the hinge along +y.
  uint32_t first = uint32_t(mesh.verts.size());
  addBlock(mesh, {-0.165f, -0.006f, 0}, {0.165f, 0, 0.215f}, 0.003f, kShell);
  addBlock(mesh, {-0.158f, -0.0072f, 0.012f}, {0.158f, -0.005f, 0.208f}, 0.0005f, kScreen);
  float lean = 0.36f, c = std::cos(lean), s = std::sin(lean);
  for (uint32_t i = first; i < mesh.verts.size(); i++) {
    Vertex& v = mesh.verts[i];
    v.p = {v.p.x, v.p.y * c + v.p.z * s + 0.114f, v.p.z * c - v.p.y * s + 0.012f};
    v.n = {v.n.x, v.n.y * c + v.n.z * s, v.n.z * c - v.n.y * s};
  }
  return finish(std::move(mesh));
}
