#include "kit.h"

namespace paint {
Vec hex(uint32_t rgb) {
  auto linear = [](uint32_t v) { return std::pow((v & 255) / 255.f, 2.2f); };
  return {linear(rgb >> 16), linear(rgb >> 8), linear(rgb)};
}

Material plain(Vec albedo, float roughness) {
  Material m;
  m.base.albedo = albedo;
  m.base.roughness = roughness;
  return m;
}

Material metal(Vec albedo, float roughness) {
  Material m = plain(albedo, roughness);
  m.base.metal = true;
  return m;
}

Material glass(Vec tint) {
  Material m = plain(0.f, 0.05f);
  m.base.glass = true;
  m.base.tint = tint;
  return m;
}

Material veneer(const std::string& name, float metres, Vec tone, float roughness) {
  Material m = plain(1, roughness);
  ImagePtr map = loadImage("assets/" + name + "/diff.jpg");
  m.shade = [=](const Vertex& at, Surface& s) {
    s.albedo = map->sample(at.v / metres, at.u / metres) * tone;
    s.roughness = roughness + 0.18f * (fbm(at.p.x * 7, at.p.y * 7, 3, 5) - 0.5f);
  };
  return m;
}

/** Marble chips in pale cement, cast between thin strips and polished by years of feet. */
Material terrazzo() {
  Material m = plain(0.5f, 0.3f);
  m.shade = [](const Vertex& at, Surface& s) {
    float x = at.p.x, y = at.p.y;
    Vec cement{0.60f, 0.58f, 0.54f};
    int px = int(std::floor(x / 1.2f)), py = int(std::floor(y / 1.2f));
    s.albedo = cement * (0.95f + 0.10f * hash2(px, py, 3));
    for (int layer = 0; layer < 2; layer++) {
      float size = layer ? 0.014f : 0.034f, best = 1e9f;
      int cx = int(std::floor(x / size)), cy = int(std::floor(y / size)), bx = 0, by = 0;
      for (int j = cy - 1; j <= cy + 1; j++) {
        for (int i = cx - 1; i <= cx + 1; i++) {
          float dx = x / size - i - hash2(i, j, 11 + layer), dy = y / size - j - hash2(i, j, 23 + layer);
          float turn = hash2(i, j, 31) * 6.28f, along = dx * std::cos(turn) + dy * std::sin(turn), across = dy * std::cos(turn) - dx * std::sin(turn);
          float d = std::abs(along) + std::abs(across) * (1.2f + hash2(i, j, 41)) - 0.28f - 0.3f * hash2(i, j, 47);
          if (d < best) { best = d; bx = i; by = j; }
        }
      }
      if (best > 0) { continue; }
      float pick = hash2(bx, by, 59 + layer);
      s.albedo = pick < 0.50f ? Vec{0.73f, 0.71f, 0.67f} : pick < 0.74f ? Vec{0.44f, 0.42f, 0.385f} : pick < 0.91f ? Vec{0.52f, 0.41f, 0.32f} : Vec{0.20f, 0.195f, 0.19f};
    }
    float ex = std::abs(x / 1.2f - std::round(x / 1.2f)) * 1.2f, ey = std::abs(y / 1.2f - std::round(y / 1.2f)) * 1.2f;
    if (std::min(ex, ey) < 0.004f) { s.albedo = {0.16f, 0.15f, 0.13f}; }
    float worn = fbm(x * 0.9f, y * 0.9f, 4, 77), dirt = fbm(x * 5, y * 5, 3, 91);
    s.albedo *= 0.80f + 0.26f * worn + 0.10f * dirt;
    s.roughness = 0.20f + 0.32f * (1 - worn) + 0.10f * dirt;
  };
  return m;
}

Material plaster(Vec lo, Vec hi, Vec above, Vec dado) {
  Material m = plain(above, 0.62f);
  m.shade = [=](const Vertex& at, Surface& s) {
    Vec p = at.p;
    float along = p.x + p.y, blot = fbm(along * 1.3f, p.z * 1.7f, 4, 7), roller = fbm(along * 22, p.z * 5, 2, 9);
    bool cut = at.n.z > 0.75f && p.z > 2.4f;
    bool outside = p.x < lo.x || p.x > hi.x || p.y < lo.y || p.y > hi.y;
    if (cut) {
      s.albedo = Vec{0.74f, 0.71f, 0.65f} * (0.74f + 0.40f * fbm(p.x * 5, p.y * 5, 4, 15));
      s.roughness = 0.85f;
      return;
    }
    if (outside) {
      float streak = fbm(along * 6, p.z * 0.6f, 3, 21);
      s.albedo = Vec{0.66f, 0.625f, 0.55f} * (0.82f + 0.20f * blot + 0.14f * streak);
      s.albedo *= mix(0.72f, 1.f, smoothstep(-0.1f, 0.55f, p.z + 0.35f * blot));
      s.roughness = 0.85f;
      return;
    }
    bool band = p.z < 1.2f;
    s.albedo = (band ? dado : above) * (0.88f + 0.17f * blot + 0.05f * roller);
    // Chair backs rub the painted band, and years of rain get in at the top of the wall.
    float rub = smoothstep(0.54f, 0.68f, fbm(along * 5, p.z * 55, 3, 31)) * smoothstep(0.45f, 0.6f, p.z) * (1 - smoothstep(0.85f, 1.0f, p.z));
    float damp = smoothstep(0.50f, 0.72f, fbm(along * 4, p.z * 0.7f, 4, 41)) * smoothstep(1.6f, 2.55f, p.z);
    s.albedo *= 1 - 0.30f * rub;
    s.albedo = s.albedo * mix(Vec(1), Vec{0.82f, 0.77f, 0.66f}, damp);
    s.roughness = band ? 0.34f + 0.12f * blot : 0.66f;
    if (p.z > 1.2f && p.z < 1.216f) { s.albedo = dado * 0.45f; }
    if (p.z < 0.10f) { s.albedo = Vec{0.17f, 0.155f, 0.14f} * (0.8f + 0.4f * roller); s.roughness = 0.35f; }
    s.albedo *= mix(0.86f, 1.f, smoothstep(0.08f, 0.5f, p.z + 0.4f * (fbm(along * 9, p.z * 9, 3, 13) - 0.5f)));
  };
  return m;
}
}  // namespace paint
