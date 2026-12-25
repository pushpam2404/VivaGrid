#include "kit.h"

void addBlock(Mesh& mesh, Vec lo, Vec hi, Edges edge, int material) {
  auto cut = [](float a, float b, float ra, float rb) { return std::vector<float>{a, a + ra * 0.3f, a + ra, b - rb, b - rb * 0.3f, b}; };
  std::vector<float> at[3] = {cut(lo.x, hi.x, edge.lo.x, edge.hi.x), cut(lo.y, hi.y, edge.lo.y, edge.hi.y), cut(lo.z, hi.z, edge.lo.z, edge.hi.z)};
  Vec innerLo = lo + edge.lo, innerHi = hi - edge.hi, size = hi - lo;
  for (int axis = 0; axis < 3; axis++) {
    for (bool high : {false, true}) {
      int a = (axis + 1) % 3, b = (axis + 2) % 3;
      float r = high ? edge.hi[axis] : edge.lo[axis];
      uint32_t base = uint32_t(mesh.verts.size());
      for (int j = 0; j < 6; j++) {
        for (int i = 0; i < 6; i++) {
          float c[3], n[3] = {};
          c[axis] = high ? hi[axis] : lo[axis];
          c[a] = at[a][i];
          c[b] = at[b][j];
          n[axis] = high ? 1.f : -1.f;
          Vec p{c[0], c[1], c[2]}, normal{n[0], n[1], n[2]};
          if (r > 0) {
            Vec q = max(innerLo, min(innerHi, p));
            normal = normalize(p - q);
            p = q + normal * r;
          }
          bool swap = size[a] < size[b];
          mesh.verts.push_back({p, normal, swap ? c[b] : c[a], swap ? c[a] : c[b]});
        }
      }
      for (int j = 0; j < 5; j++) {
        for (int i = 0; i < 5; i++) {
          uint32_t k = base + j * 6 + i;
          mesh.tri(k, k + 1, k + 7, material);
          mesh.tri(k, k + 7, k + 6, material);
        }
      }
    }
  }
}

void addTurned(Mesh& mesh, Vec foot, const std::vector<Point>& outline, int material, int sides) {
  int last = int(outline.size()) - 1;
  addSheet(mesh, sides, last, material, [&](float u, float v) {
    Point p = outline[std::lround(v * last)];
    float a = u * 2 * kPi;
    return foot + Vec{p.x * std::cos(a), p.x * std::sin(a), p.y};
  });
}

void addWall(Mesh& mesh, bool alongX, float from, float to, float middle, float thick, float height, const std::vector<Opening>& openings, int material) {
  std::vector<float> xs{from, to}, zs{0, height};
  for (const Opening& o : openings) {
    xs.insert(xs.end(), {o.from, o.to});
    zs.insert(zs.end(), {o.sill, o.head});
  }
  for (auto* v : {&xs, &zs}) {
    std::sort(v->begin(), v->end());
    v->erase(std::unique(v->begin(), v->end()), v->end());
  }
  int nx = int(xs.size()) - 1, nz = int(zs.size()) - 1;
  auto open = [&](int i, int j) {
    if (i < 0 || i >= nx || j < 0) { return false; }  // ends run into other walls, the foot into the floor
    if (j >= nz) { return true; }
    float x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    return std::any_of(openings.begin(), openings.end(), [&](const Opening& o) { return x > o.from && x < o.to && z > o.sill && z < o.head; });
  };
  constexpr float kRound = 0.009f;
  for (int i = 0; i < nx; i++) {
    for (int j = 0; j < nz; j++) {
      if (open(i, j)) { continue; }
      float l = open(i - 1, j) ? kRound : 0, r = open(i + 1, j) ? kRound : 0, d = open(i, j - 1) ? kRound : 0, u = open(i, j + 1) ? kRound : 0;
      float y0 = middle - thick / 2, y1 = middle + thick / 2;
      if (alongX) {
        addBlock(mesh, {xs[i], y0, zs[j]}, {xs[i + 1], y1, zs[j + 1]}, {{l, kRound, d}, {r, kRound, u}}, material);
      } else {
        addBlock(mesh, {y0, xs[i], zs[j]}, {y1, xs[i + 1], zs[j + 1]}, {{kRound, l, d}, {kRound, r, u}}, material);
      }
    }
  }
}

MeshPtr finish(Mesh mesh) {
  mesh.smoothNormals();
  mesh.build();
  return std::make_shared<Mesh>(std::move(mesh));
}
