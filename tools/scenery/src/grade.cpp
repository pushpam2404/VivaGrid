#include "grade.h"

const TimeOfDay kMorning{{0.92f, 0.84f, 0.72f}, {0.53f, 0.475f, 0.415f}, 0.03f, 1.0f};
const TimeOfDay kAfternoon{{1.02f, 0.72f, 0.43f}, {0.40f, 0.37f, 0.36f}, {0.25f, 0.19f, 0.12f}, 1.0f};
const TimeOfDay kEvening{{0.85f, 0.37f, 0.13f}, {0.085f, 0.092f, 0.125f}, {1.05f, 0.80f, 0.52f}, 1.0f};

Vec develop(Vec light, float exposure) {
  auto curve = [&](float x) {
    x = std::max(0.f, x * exposure);
    // Lifts the middle and rolls off softly near white, as a camera's own curve does.
    float y = 2.2f * x / (1 + 1.28f * x);
    y = std::min(y, 1.f);
    return y <= 0.0031308f ? 12.92f * y : 1.055f * std::pow(y, 1 / 2.4f) - 0.055f;
  };
  return {curve(light.x), curve(light.y), curve(light.z)};
}

namespace {
uint8_t byte(float v) { return uint8_t(std::lround(saturate(v) * 255)); }

/** How dark a shadow's black must be on screen to scale linear light by `left`. */
float shadowAlpha(float left) { return 1 - std::pow(std::clamp(left, 0.f, 1.f), 1 / 2.2f); }

float shadowAt(const Film& f, const TimeOfDay& t, size_t i) {
  float sun = luminance(t.sun) * 0.7f, sky = luminance(t.sky);
  float before = sun * f.sunBase[i] + sky * f.skyBase[i], left = sun * f.sunSeen[i] + sky * f.skySeen[i];
  float x = float(f.left + i % f.w), y = float(f.top + i / f.w);
  float edge = std::min({x, f.frameWidth - x, y, f.frameHeight - y}) / f.frameWidth;
  return before <= 0 ? 0 : shadowAlpha(left / before) * smoothstep(0, 0.05f, edge);
}
}  // namespace

Picture subject(const Film& f, const TimeOfDay& t, bool cast) {
  Picture out(f.w, f.h);
  for (size_t i = 0; i < f.cover.size(); i++) {
    Vec c = develop(f.sun.px[i] * t.sun + f.sky.px[i] * t.sky + f.lamp.px[i] * t.lamp, t.exposure);
    float cover = f.cover[i], alpha = cover + (cast ? (1 - cover) * shadowAt(f, t, i) : 0);
    if (alpha < 0.002f) { continue; }
    float k = cover / alpha;
    uint8_t* p = &out.px[i * 4];
    p[0] = byte(c.x * k); p[1] = byte(c.y * k); p[2] = byte(c.z * k); p[3] = byte(alpha);
  }
  return out;
}

Picture shadow(const Film& f, const TimeOfDay& t) {
  Picture out(f.w, f.h);
  for (size_t i = 0; i < f.cover.size(); i++) { out.px[i * 4 + 3] = byte(shadowAt(f, t, i)); }
  return out;
}
