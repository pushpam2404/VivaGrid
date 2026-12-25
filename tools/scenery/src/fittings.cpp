#include "furniture.h"

MeshPtr makeExtinguisher() {
  enum { kRed, kBlack, kBrass, kLabel };
  Mesh mesh;
  Material red = paint::plain({0.50f, 0.022f, 0.016f}, 0.3f);
  red.base.coat = 0.7f;
  mesh.materials = {red, paint::plain(0.02f, 0.5f), paint::metal({0.6f, 0.52f, 0.36f}, 0.35f), paint::plain({0.7f, 0.69f, 0.66f}, 0.5f)};
  Vec foot{0, -0.10f, 0};
  addTurned(mesh, foot, {{0, 0}, {0.074f, 0}, {0.080f, 0.012f}, {0.080f, 0.39f}, {0.074f, 0.425f}, {0.052f, 0.455f}, {0.024f, 0.470f}, {0.022f, 0.485f}, {0, 0.485f}}, kRed, 40);
  addTurned(mesh, foot, {{0.0805f, 0.17f}, {0.0808f, 0.18f}, {0.0808f, 0.31f}, {0.0805f, 0.32f}}, kLabel, 40);
  addTurned(mesh, foot, {{0.020f, 0.48f}, {0.020f, 0.53f}, {0, 0.53f}}, kBrass, 20);
  addBlock(mesh, foot + Vec{-0.012f, -0.11f, 0.535f}, foot + Vec{0.012f, 0.03f, 0.547f}, 0.003f, kBlack);
  addBlock(mesh, foot + Vec{-0.012f, -0.10f, 0.505f}, foot + Vec{0.012f, 0.02f, 0.515f}, 0.003f, kBlack);
  addTube(mesh, bend({foot + Vec{0.018f, 0, 0.51f}, foot + Vec{0.085f, 0, 0.50f}, foot + Vec{0.112f, -0.01f, 0.40f}, foot + Vec{0.098f, -0.02f, 0.16f}}), 0.009f, kBlack, 10);
  addBlock(mesh, {-0.03f, -0.03f, 0.28f}, {0.03f, 0, 0.36f}, 0.002f, kBlack);
  return finish(std::move(mesh));
}

MeshPtr makeWhiteboard(float width, float height, int seed) {
  Mesh mesh;
  Material face = paint::plain({0.80f, 0.81f, 0.81f}, 0.18f);
  face.shade = [=](const Vertex& at, Surface& s) {
    // Yesterday's marker, wiped but not washed.
    float ghost = fbm(at.p.x * 3, at.p.z * 7, 4, seed), stroke = std::abs(noise2(at.p.x * 9, at.p.z * 16, seed + 1) - 0.5f);
    bool written = at.p.x < width * 0.12f && at.p.x > -width * 0.40f && at.p.z > height * 0.35f;
    s.albedo *= 0.90f + 0.12f * ghost;
    if (written && stroke < 0.022f && noise2(at.p.x * 2.2f, at.p.z * 9, seed + 2) > 0.5f) { s.albedo = mix(s.albedo, {0.10f, 0.12f, 0.22f}, 0.5f); }
  };
  mesh.materials = {face, paint::metal(0.6f, 0.35f), paint::plain({0.04f, 0.05f, 0.09f}, 0.6f)};
  float x = width / 2;
  addBlock(mesh, {-x, -0.016f, 0}, {x, 0, height}, 0.002f, 0);
  for (float z : {0.f, height}) { addBlock(mesh, {-x - 0.012f, -0.026f, z - 0.012f}, {x + 0.012f, 0, z + 0.012f}, 0.003f, 1); }
  for (float s : {-x, x}) { addBlock(mesh, {s - 0.012f, -0.026f, 0}, {s + 0.012f, 0, height}, 0.003f, 1); }
  addBlock(mesh, {-0.35f, -0.085f, -0.022f}, {0.35f, 0, -0.012f}, 0.002f, 1);
  addBlock(mesh, {0.10f, -0.075f, -0.012f}, {0.23f, -0.025f, 0.022f}, 0.005f, 2);
  return finish(std::move(mesh));
}

MeshPtr makeNoticeBoard(float width, float height, int seed) {
  enum { kFelt, kFrame, kPaper, kTinted, kPin };
  Mesh mesh;
  Material felt = paint::plain({0.23f, 0.24f, 0.22f}, 0.95f), sheet = paint::plain({0.78f, 0.78f, 0.76f}, 0.8f);
  felt.shade = [](const Vertex& at, Surface& s) { s.albedo *= 0.85f + 0.3f * hash2(int(at.p.x * 420), int(at.p.z * 420), 2); };
  auto printed = [](const Vertex& at, Surface& s) {
    float v = 1 - at.v, row = v * 22;
    bool heading = v > 0.07f && v < 0.12f && std::abs(at.u - 0.5f) < 0.28f;
    bool text = v > 0.18f && v < 0.88f && row - std::floor(row) < 0.36f && at.u > 0.12f && at.u < 0.62f + 0.28f * hash2(int(row), int(at.p.x * 3), 6);
    if (heading || text) { s.albedo *= 0.30f; }
  };
  sheet.shade = printed;
  Material tinted = paint::plain({0.62f, 0.67f, 0.74f}, 0.8f);
  tinted.shade = printed;
  mesh.materials = {felt, paint::veneer("teak_veneer", 0.6f, {0.75f, 0.65f, 0.55f}, 0.4f), sheet, tinted, paint::plain({0.45f, 0.05f, 0.04f}, 0.3f)};
  float x = width / 2;
  addBlock(mesh, {-x, -0.014f, 0}, {x, 0, height}, 0.002f, kFelt);
  for (float z : {0.f, height}) { addBlock(mesh, {-x - 0.03f, -0.032f, z - 0.025f}, {x + 0.03f, 0, z + 0.025f}, 0.005f, kFrame); }
  for (float s : {-x, x}) { addBlock(mesh, {s - 0.025f, -0.031f, 0}, {s + 0.025f, 0, height}, 0.005f, kFrame); }
  int across = int((width - 0.1f) / 0.27f);
  for (int i = 0; i < across; i++) {
    for (int j = 0; j < 2; j++) {
      if (hash2(i, j, seed) < 0.16f) { continue; }
      bool wide = hash2(i, j, seed + 1) > 0.75f;
      float w = wide ? 0.25f : 0.21f, h = wide ? 0.18f : 0.297f, tilt = (hash2(i, j, seed + 2) - 0.5f) * 0.12f;
      float cx = -x + 0.05f + (i + 0.5f) * (width - 0.1f) / across + (hash2(i, j, seed + 3) - 0.5f) * 0.03f, top = height * (j ? 0.49f : 0.96f) - 0.05f * hash2(i, j, seed + 4);
      float curl = 0.006f + 0.030f * hash2(i, j, seed + 5);
      addSheet(mesh, 8, 10, hash2(i, j, seed + 6) > 0.8f ? kTinted : kPaper, [&](float u, float v) {
        float a = (u - 0.5f) * w, b = (v - 1) * h, off = 0.0165f + curl * std::pow(1 - v, 2.f) * (0.3f + 0.7f * u);
        return Vec{cx + a * std::cos(tilt) - b * std::sin(tilt), -off, top + b * std::cos(tilt) + a * std::sin(tilt)};
      });
      addEllipsoid(mesh, {cx, -0.022f, top - 0.012f}, 0.006f, kPin, 1, 8);
    }
  }
  return finish(std::move(mesh));
}

MeshPtr makeSwitches() {
  Mesh mesh;
  mesh.materials = {paint::plain({0.72f, 0.71f, 0.67f}, 0.4f), paint::plain({0.30f, 0.29f, 0.27f}, 0.4f)};
  addBlock(mesh, {-0.11f, -0.035f, 1.28f}, {0.11f, 0, 1.42f}, 0.004f, 0);
  for (int i = 0; i < 5; i++) { addBlock(mesh, {-0.095f + i * 0.036f, -0.041f, 1.33f}, {-0.072f + i * 0.036f, -0.034f, 1.38f}, 0.002f, 1); }
  addBlock(mesh, {-0.012f, -0.014f, 1.42f}, {0.012f, 0, 2.58f}, 0.002f, 0);
  return finish(std::move(mesh));
}

MeshPtr makeTubeLight() {
  Mesh mesh;
  Material tube = paint::plain(0.85f, 0.3f);
  tube.base.glow = {7.0f, 6.2f, 5.0f};
  mesh.materials = {paint::plain({0.70f, 0.70f, 0.68f}, 0.45f), tube, paint::plain(0.35f, 0.5f)};
  float x = kTubeLength / 2;
  addTube(mesh, {{-x, -0.062f, 0}, {x, -0.062f, 0}}, 0.013f, 1, 14);
  addBlock(mesh, {-x - 0.02f, -0.036f, -0.022f}, {x + 0.02f, 0, 0.022f}, 0.004f, 0);
  for (float s : {-1.f, 1.f}) { addBlock(mesh, {s * (x + 0.012f) - 0.011f, -0.078f, -0.019f}, {s * (x + 0.012f) + 0.011f, -0.03f, 0.019f}, 0.004f, 2); }
  return finish(std::move(mesh));
}

MeshPtr makeDoor(float width, float height) {
  Mesh mesh;
  mesh.materials = {paint::veneer("teak_veneer", 0.9f, {0.86f, 0.74f, 0.62f}, 0.36f), paint::metal(0.6f, 0.32f)};
  addBlock(mesh, {0.004f, -0.0175f, 0.008f}, {width - 0.004f, 0.0175f, height - 0.005f}, 0.003f, 0);
  for (float s : {-1.f, 1.f}) {
    float a = s * 0.0175f, b = s * 0.0195f;
    addBlock(mesh, {width - 0.085f, std::min(a, b), 0.92f}, {width - 0.045f, std::max(a, b), 1.14f}, 0.0005f, 1);
    addTube(mesh, bend({{width - 0.065f, s * 0.018f, 1.05f}, {width - 0.065f, s * 0.050f, 1.05f}, {width - 0.080f, s * 0.056f, 1.05f}, {width - 0.180f, s * 0.054f, 1.05f}}), 0.008f, 1, 10);
    addBlock(mesh, {0.06f, std::min(a, b), 0.02f}, {width - 0.06f, std::max(a, b), 0.20f}, 0.0005f, 1);
  }
  for (float z : {0.25f, 1.05f, 1.85f}) { addTube(mesh, {{0, 0.018f, z - 0.05f}, {0, 0.018f, z + 0.05f}}, 0.007f, 1, 8); }
  return finish(std::move(mesh));
}

MeshPtr makeWindow(float width, float height) {
  enum { kFrame, kGlass, kGrille, kSill };
  Mesh mesh;
  Material stone = paint::plain({0.27f, 0.265f, 0.25f}, 0.4f);
  mesh.materials = {paint::plain({0.60f, 0.59f, 0.55f}, 0.4f), paint::glass({0.86f, 0.90f, 0.88f}), paint::plain({0.10f, 0.105f, 0.11f}, 0.5f), stone};
  float x = width / 2;
  auto frame = [&](float x0, float x1, float z0, float z1, float y0, float y1, float bar) {
    addBlock(mesh, {x0, y0, z0}, {x1, y1, z0 + bar}, 0.003f, kFrame);
    addBlock(mesh, {x0, y0, z1 - bar}, {x1, y1, z1}, 0.003f, kFrame);
    addBlock(mesh, {x0, y0, z0}, {x0 + bar, y1, z1}, 0.003f, kFrame);
    addBlock(mesh, {x1 - bar, y0, z0}, {x1, y1, z1}, 0.003f, kFrame);
  };
  frame(-x, x, 0, height, -0.035f, 0.035f, 0.035f);
  // One pane is slid half open behind the other.
  frame(-x + 0.03f, 0.03f, 0.03f, height - 0.03f, 0.004f, 0.028f, 0.038f);
  frame(-x * 0.62f, x * 0.38f, 0.03f, height - 0.03f, -0.028f, -0.004f, 0.038f);
  for (Vec a : {Vec{-x + 0.06f, 0.016f, 0}, Vec{-x * 0.62f + 0.03f, -0.016f, 0}}) {
    addSheet(mesh, 1, 1, kGlass, [&](float u, float v) { return Vec{a.x + u * (x - 0.06f), a.y, mix(0.06f, height - 0.06f, v)}; });
  }
  for (float z = 0.11f; z < height - 0.04f; z += 0.125f) { addTube(mesh, {{-x, 0.075f, z}, {x, 0.075f, z}}, 0.0065f, kGrille, 8); }
  int uprights = int(width / 0.45f);
  for (int i = 0; i <= uprights; i++) {
    float at = mix(-x + 0.02f, x - 0.02f, float(i) / uprights);
    addBlock(mesh, {at - 0.010f, 0.071f, 0}, {at + 0.010f, 0.079f, height}, 0.001f, kGrille);
  }
  addBlock(mesh, {-x - 0.05f, -0.155f, -0.028f}, {x + 0.05f, 0.145f, 0.004f}, 0.004f, kSill);
  return finish(std::move(mesh));
}

MeshPtr makeClock(float hour) {
  Mesh mesh;
  Material face = paint::plain({0.80f, 0.80f, 0.78f}, 0.3f);
  float small = hour * kPi / 6, big = hour * 2 * kPi;
  Point smallHand{0.062f * std::sin(small), 0.062f * std::cos(small)}, bigHand{0.097f * std::sin(big), 0.097f * std::cos(big)};
  face.shade = [=](const Vertex& at, Surface& s) {
    float r = std::hypot(at.p.x, at.p.z), a = std::atan2(at.p.z, at.p.x) * 6 / kPi;
    bool tick = r > 0.105f && r < 0.125f && std::abs(a - std::round(a)) < 0.09f;
    bool hands = segmentDistance(at.p.x, at.p.z, {0, 0}, smallHand) < 0.005f || segmentDistance(at.p.x, at.p.z, {0, 0}, bigHand) < 0.0035f;
    if (tick || hands) { s.albedo = 0.03f; }
  };
  mesh.materials = {face, paint::plain({0.05f, 0.05f, 0.055f}, 0.4f)};
  auto disc = [&](std::vector<Point> outline, int material) {
    int last = int(outline.size()) - 1;
    addSheet(mesh, 48, last, material, [&](float u, float v) {
      Point p = outline[std::lround(v * last)];
      return Vec{p.x * std::cos(u * 2 * kPi), -p.y, p.x * std::sin(u * 2 * kPi)};
    });
  };
  disc({{0.137f, 0.026f}, {0, 0.026f}}, 0);
  disc({{0.150f, 0}, {0.150f, 0.030f}, {0.145f, 0.036f}, {0.138f, 0.036f}, {0.136f, 0.026f}}, 1);
  return finish(std::move(mesh));
}

MeshPtr makeSign() {
  Mesh mesh;
  Material plate = paint::plain(paint::hex(0x181F5C), 0.35f);
  plate.shade = [](const Vertex& at, Surface& s) {
    if (std::abs(at.p.z) < 0.020f && std::abs(at.p.x) < 0.15f && noise2(at.p.x * 60, 1, 3) > 0.35f) { s.albedo = 0.65f; }
  };
  mesh.materials = {plate};
  addBlock(mesh, {-0.24f, -0.018f, -0.06f}, {0.24f, 0, 0.06f}, 0.003f, 0);
  return finish(std::move(mesh));
}

MeshPtr makeCables(int seed) {
  Mesh mesh;
  mesh.materials = {paint::plain(0.03f, 0.6f), paint::plain({0.35f, 0.37f, 0.40f}, 0.6f)};
  for (int i = 0; i < 3; i++) {
    float a = 0.10f * hash2(i, 1, seed), b = 0.35f * (hash2(i, 2, seed) - 0.5f);
    addTube(mesh, bend({{a, 0, 0.755f}, {a + 0.02f, -0.02f, 0.50f}, {a + b * 0.5f, -0.05f, 0.08f}, {b, -0.16f - 0.1f * i, 0.006f}, {b + 0.35f, -0.12f, 0.006f}}), 0.0042f, i == 2, 6);
  }
  return finish(std::move(mesh));
}
