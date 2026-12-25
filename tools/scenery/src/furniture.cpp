#include "furniture.h"

namespace {
const Vec kGreySteel{0.23f, 0.24f, 0.25f};

Material laminate(Vec colour) {
  Material m = paint::plain(colour, 0.38f);
  m.shade = [colour](const Vertex& at, Surface& s) {
    float worn = fbm(at.p.x * 4, at.p.y * 4, 4, 33);
    s.albedo = colour * (0.90f + 0.12f * worn + 0.06f * hash2(int(at.p.x * 700), int(at.p.y * 700), 8));
    s.roughness = 0.30f + 0.25f * worn;
  };
  return m;
}

void addLeg(Mesh& mesh, float x, float y, float from, float to, float half, int material) {
  addBlock(mesh, {x - half, y - half, from}, {x + half, y + half, to}, 0.003f, material);
}
}  // namespace

MeshPtr makeTable(float width, float depth, const Material& top) {
  enum { kTop, kEdge, kSteel, kFoot };
  Mesh mesh;
  mesh.materials = {top, paint::plain({0.05f, 0.045f, 0.04f}, 0.5f), paint::plain(kGreySteel, 0.38f), paint::plain(0.03f, 0.7f)};
  float x = width / 2, y = depth / 2;
  addBlock(mesh, {-x, -y, 0.724f}, {x, y, 0.7485f}, 0.003f, kEdge);
  addBlock(mesh, {-x + 0.003f, -y + 0.003f, 0.74f}, {x - 0.003f, y - 0.003f, 0.750f}, 0.0015f, kTop);
  float lx = x - 0.06f, ly = y - 0.05f;
  for (float sx : {-1.f, 1.f}) {
    for (float sy : {-1.f, 1.f}) {
      addLeg(mesh, sx * lx, sy * ly, 0.012f, 0.724f, 0.0155f, kSteel);
      addLeg(mesh, sx * lx, sy * ly, 0, 0.02f, 0.018f, kFoot);
    }
    addBlock(mesh, {sx * lx - 0.0125f, -ly, 0.10f}, {sx * lx + 0.0125f, ly, 0.125f}, 0.002f, kSteel);
    addBlock(mesh, {sx * lx - 0.0125f, -ly, 0.685f}, {sx * lx + 0.0125f, ly, 0.723f}, 0.002f, kSteel);
    addBlock(mesh, {-lx, sx * ly - 0.0125f, 0.685f}, {lx, sx * ly + 0.0125f, 0.723f}, 0.002f, kSteel);
  }
  addBlock(mesh, {-lx, -0.0125f, 0.10f}, {lx, 0.0125f, 0.125f}, 0.002f, kSteel);
  return finish(std::move(mesh));
}

MeshPtr makeLabBench(float width) {
  Mesh mesh;
  mesh.materials = {laminate({0.47f, 0.46f, 0.43f}), paint::plain({0.33f, 0.30f, 0.26f}, 0.5f)};
  float x = width / 2;
  addBlock(mesh, {-x, -0.32f, 0.715f}, {x, 0.32f, 0.75f}, 0.004f, 0);
  int bays = std::max(1, int(std::lround(width / 1.1f)));
  for (int i = 0; i <= bays; i++) {
    float at = mix(-x + 0.012f, x - 0.012f, float(i) / bays);
    addBlock(mesh, {at - 0.011f, -0.29f, 0}, {at + 0.011f, 0.30f, 0.715f}, 0.002f, 1);
  }
  addBlock(mesh, {-x + 0.02f, 0.24f, 0.30f}, {x - 0.02f, 0.258f, 0.715f}, 0.002f, 1);
  return finish(std::move(mesh));
}

MeshPtr makeStool() {
  Mesh mesh;
  mesh.materials = {paint::veneer("teak_veneer", 0.6f, {0.62f, 0.55f, 0.48f}, 0.45f), paint::plain(kGreySteel, 0.4f)};
  addTurned(mesh, {}, {{0, 0.475f}, {0.140f, 0.475f}, {0.150f, 0.480f}, {0.152f, 0.490f}, {0.148f, 0.499f}, {0.138f, 0.503f}, {0, 0.503f}}, 0, 48);
  std::vector<Vec> ring;
  for (int i = 0; i <= 40; i++) { ring.push_back({0.158f * std::cos(i * kPi / 20), 0.158f * std::sin(i * kPi / 20), 0.17f}); }
  addTube(mesh, ring, 0.007f, 1, 8);
  for (int i = 0; i < 4; i++) {
    float a = (i + 0.5f) * kPi / 2;
    addTube(mesh, {{0.105f * std::cos(a), 0.105f * std::sin(a), 0.475f}, {0.185f * std::cos(a), 0.185f * std::sin(a), 0}}, 0.0105f, 1, 10);
  }
  return finish(std::move(mesh));
}

MeshPtr makeDeskBench() {
  Mesh mesh;
  mesh.materials = {paint::veneer("oak_veneer_01", 0.8f, {0.72f, 0.66f, 0.60f}, 0.42f), paint::plain(kGreySteel, 0.4f)};
  addBlock(mesh, {-0.60f, 0.10f, 0.735f}, {0.60f, 0.48f, 0.760f}, 0.004f, 0);
  addBlock(mesh, {-0.57f, 0.14f, 0.56f}, {0.57f, 0.46f, 0.574f}, 0.003f, 0);
  addBlock(mesh, {-0.60f, -0.40f, 0.430f}, {0.60f, -0.12f, 0.455f}, 0.004f, 0);
  addBlock(mesh, {-0.60f, -0.455f, 0.66f}, {0.60f, -0.435f, 0.80f}, 0.004f, 0);
  for (float x : {-0.52f, 0.52f}) {
    for (float y : {0.16f, 0.42f}) { addLeg(mesh, x, y, 0, 0.735f, 0.014f, 1); }
    addLeg(mesh, x, -0.16f, 0, 0.43f, 0.014f, 1);
    addLeg(mesh, x, -0.42f, 0, 0.79f, 0.014f, 1);
    addBlock(mesh, {x - 0.013f, -0.42f, 0.08f}, {x + 0.013f, 0.42f, 0.105f}, 0.002f, 1);
    addBlock(mesh, {x - 0.013f, -0.42f, 0.405f}, {x + 0.013f, -0.14f, 0.43f}, 0.002f, 1);
  }
  return finish(std::move(mesh));
}

MeshPtr makeWaitingBench(float width) {
  Mesh mesh;
  mesh.materials = {paint::veneer("teak_veneer", 0.7f, {0.78f, 0.68f, 0.58f}, 0.4f), paint::plain(0.035f, 0.42f)};
  float x = width / 2;
  for (int i = 0; i < 4; i++) { addBlock(mesh, {-x, -0.42f + i * 0.098f, 0.425f}, {x, -0.42f + i * 0.098f + 0.086f, 0.450f}, 0.005f, 0); }
  for (int i = 0; i < 3; i++) { addBlock(mesh, {-x, -0.035f + i * 0.006f, 0.53f + i * 0.105f}, {x, -0.012f + i * 0.006f, 0.62f + i * 0.105f}, 0.005f, 0); }
  for (float s : {-1.f, 1.f}) {
    float at = s * (x - 0.16f);
    addTube(mesh, bend({{at, -0.40f, 0}, {at, -0.385f, 0.22f}, {at, -0.37f, 0.40f}, {at, -0.30f, 0.418f}, {at, -0.10f, 0.418f}}), 0.013f, 1, 10);
    addTube(mesh, bend({{at, -0.05f, 0}, {at, -0.045f, 0.40f}, {at, -0.028f, 0.60f}, {at, -0.010f, 0.82f}}), 0.013f, 1, 10);
  }
  return finish(std::move(mesh));
}

MeshPtr makeComputer(int seed) {
  enum { kBlack, kScreen, kKeys, kGrey };
  Mesh mesh;
  Material keys = paint::plain({0.05f, 0.05f, 0.052f}, 0.55f);
  keys.shade = [](const Vertex& at, Surface& s) {
    float x = at.p.x / 0.019f, y = at.p.y / 0.019f;
    if (std::min(std::abs(x - std::round(x)), std::abs(y - std::round(y))) < 0.1f) { s.albedo = 0.012f; }
  };
  Material screen = paint::plain({0.018f, 0.020f, 0.024f}, 0.16f);
  mesh.materials = {paint::plain({0.035f, 0.035f, 0.038f}, 0.45f), screen, keys, paint::plain({0.30f, 0.29f, 0.27f}, 0.5f)};
  addBlock(mesh, {-0.205f, 0.045f, 0.105f}, {0.205f, 0.085f, 0.435f}, 0.006f, kBlack);
  addBlock(mesh, {-0.13f, 0.08f, 0.17f}, {0.13f, 0.12f, 0.37f}, 0.012f, kBlack);
  addBlock(mesh, {-0.188f, 0.0435f, 0.128f}, {0.188f, 0.048f, 0.418f}, 0.001f, kScreen);
  addBlock(mesh, {-0.025f, 0.08f, 0.01f}, {0.025f, 0.10f, 0.25f}, 0.004f, kBlack);
  addTurned(mesh, {0, 0.07f, 0}, {{0.115f, 0}, {0.115f, 0.008f}, {0.05f, 0.016f}, {0, 0.018f}}, kBlack);
  float shift = (hash2(seed, 1, 4) - 0.5f) * 0.08f;
  addBlock(mesh, {-0.22f + shift, -0.235f, 0.003f}, {0.22f + shift, -0.10f, 0.022f}, 0.004f, kKeys);
  addEllipsoid(mesh, {0.29f + shift, -0.17f, 0.012f}, {0.030f, 0.052f, 0.017f}, kBlack, 0.8f, 16);
  // The machine itself stands on the floor under the bench.
  addBlock(mesh, {0.24f, -0.20f, -0.745f}, {0.42f, 0.21f, -0.335f}, 0.005f, seed % 2 ? kGrey : kBlack);
  return finish(std::move(mesh));
}

MeshPtr makeAlmirah() {
  Mesh mesh;
  Material body = paint::plain({0.35f, 0.37f, 0.36f}, 0.42f);
  body.shade = [](const Vertex& at, Surface& s) {
    s.albedo *= 0.88f + 0.2f * fbm(at.p.x * 3 + at.p.y * 3, at.p.z * 2, 4, 51);
    if (at.p.z < 0.12f) { s.albedo *= 0.6f; }
  };
  mesh.materials = {body, paint::metal(0.62f, 0.3f), paint::plain(0.03f, 0.6f)};
  addBlock(mesh, {-0.455f, -0.47f, 0.05f}, {0.455f, 0, 1.95f}, 0.007f, 0);
  addBlock(mesh, {-0.43f, -0.45f, 0}, {0.43f, -0.02f, 0.06f}, 0.002f, 2);
  for (float s : {-1.f, 1.f}) {
    addBlock(mesh, {std::min(s * 0.003f, s * 0.44f), -0.484f, 0.09f}, {std::max(s * 0.003f, s * 0.44f), -0.466f, 1.92f}, 0.005f, 0);
    addTube(mesh, {{s * 0.05f, -0.500f, 0.98f}, {s * 0.05f, -0.500f, 1.12f}}, 0.008f, 1, 10);
  }
  return finish(std::move(mesh));
}

MeshPtr makeLectern() {
  Mesh mesh;
  mesh.materials = {paint::veneer("teak_veneer", 0.8f, {0.72f, 0.62f, 0.54f}, 0.35f)};
  addBlock(mesh, {-0.30f, -0.22f, 0.06f}, {0.30f, 0.20f, 1.02f}, 0.006f, 0);
  addBlock(mesh, {-0.34f, -0.26f, 0}, {0.34f, 0.24f, 0.07f}, 0.006f, 0);
  addSheet(mesh, 1, 1, 0, [](float u, float v) { return Vec{mix(-0.34f, 0.34f, u), mix(-0.27f, 0.25f, v), mix(1.16f, 1.03f, v)}; });
  addSheet(mesh, 1, 1, 0, [](float u, float v) { return Vec{mix(-0.34f, 0.34f, u), -0.27f, mix(1.0f, 1.16f, v)}; });
  return finish(std::move(mesh));
}

MeshPtr makeBin() {
  Mesh mesh;
  mesh.materials = {paint::plain({0.16f, 0.17f, 0.18f}, 0.45f)};
  addTurned(mesh, {}, {{0, 0.004f}, {0.105f, 0}, {0.140f, 0.295f}, {0.148f, 0.297f}, {0.148f, 0.304f}, {0.134f, 0.302f}, {0.101f, 0.010f}, {0, 0.010f}}, 0, 40);
  return finish(std::move(mesh));
}

MeshPtr makeBackpack(Vec colour) {
  Mesh mesh;
  Material cloth = paint::plain(colour, 0.9f);
  cloth.shade = [](const Vertex& at, Surface& s) { s.albedo *= 0.7f + 0.6f * fbm(at.p.x * 14 + at.p.y * 9, at.p.z * 14, 3, 19); };
  mesh.materials = {cloth, paint::plain(0.025f, 0.7f)};
  addEllipsoid(mesh, {0, 0, 0.215f}, {0.150f, 0.090f, 0.215f}, 0, 0.55f, 28);
  addEllipsoid(mesh, {0, -0.085f, 0.140f}, {0.115f, 0.045f, 0.115f}, 0, 0.55f, 20);
  addTube(mesh, bend({{-0.035f, 0.03f, 0.415f}, {-0.025f, 0.03f, 0.46f}, {0.025f, 0.03f, 0.46f}, {0.035f, 0.03f, 0.415f}}), 0.007f, 1, 8);
  addTube(mesh, bend({{-0.10f, -0.092f, 0.30f}, {-0.05f, -0.099f, 0.345f}, {0.05f, -0.099f, 0.345f}, {0.10f, -0.092f, 0.30f}}), 0.004f, 1, 6);
  for (float s : {-1.f, 1.f}) { addTube(mesh, bend({{s * 0.06f, 0.08f, 0.39f}, {s * 0.085f, 0.13f, 0.30f}, {s * 0.12f, 0.12f, 0.14f}, {s * 0.11f, 0.08f, 0.05f}}), 0.012f, 1, 8); }
  return finish(std::move(mesh));
}
