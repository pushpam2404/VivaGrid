#include "render.h"
#include <atomic>
#include <cstdio>
#include <thread>

namespace {
constexpr int kThreads = 8;
constexpr int kBounces = 7;
constexpr float kSunRadius = 0.0065f;  // a touch wider than the real sun: haze softens shadow edges
constexpr float kFireflyLimit = 6;

struct Light { Vec sun, sky, lamp, albedo, normal; };

Vec reflect(Vec d, Vec n) { return d - n * (2 * dot(d, n)); }
float schlick(float f0, float c) { return f0 + (1 - f0) * std::pow(1 - saturate(c), 5.f); }

/** Microfacet highlight (GGX) of a directional light, times the cosine. */
float highlight(Vec n, Vec v, Vec l, float roughness) {
  float a = std::max(roughness * roughness, 0.0025f), a2 = a * a;
  Vec h = normalize(v + l);
  float nh = saturate(dot(n, h)), nl = saturate(dot(n, l)), nv = std::max(dot(n, v), 1e-3f);
  float d = a2 / (kPi * std::pow(nh * nh * (a2 - 1) + 1, 2.f));
  float g = 0.5f / (nl * std::sqrt(nv * nv * (1 - a2) + a2) + nv * std::sqrt(nl * nl * (1 - a2) + a2) + 1e-6f);
  return d * g * nl;
}

Vec facet(Vec n, float roughness, Rng& rng) {
  float a = roughness * roughness, u = rng(), phi = 2 * kPi * rng();
  float c = std::sqrt((1 - u) / (1 + (a * a - 1) * u)), s = std::sqrt(std::max(0.f, 1 - c * c));
  return Frame(n).toWorld({s * std::cos(phi), s * std::sin(phi), c});
}

class Tracer {
 public:
  Tracer(const Scene& scene, const Sky& sky, const View& view) : scene(scene), sky(sky), view(view), sunDir(sunDirection(view.sun)) {}

  /** What is left of light coming from `d` after glass, or nothing if something solid is in the way. */
  Vec clear(const Scene& scene, Vec p, Vec d, float far = 1e30f) const {
    Vec left = 1, start = p;
    for (int i = 0; i < 6; i++) {
      Hit hit;
      Ray ray{p + d * 1e-3f, d};
      hit.t = far - length(p - start);
      if (!scene.intersect(ray, hit)) { return left; }
      Surface s;
      Vec g;
      p = scene.surfaceAt(ray, hit, s, g);
      if (!s.glass) { return 0; }
      left *= s.tint * (1 - schlick(s.specular, -dot(s.normal, d)));
    }
    return 0;
  }

  Vec towardsSun(Rng& rng) const {
    float r = kSunRadius * std::sqrt(rng()), phi = 2 * kPi * rng();
    return normalize(Frame(sunDir).toWorld({r * std::cos(phi), r * std::sin(phi), 1}));
  }

  /** Follows one path; returns false when it falls straight through to the see-through ground. */
  bool trace(Ray ray, Rng& rng, Light& out, Vec& groundPoint, Vec& groundNormal) const {
    Vec carry = 1;
    bool subject = false, mirror = true;
    groundNormal = {0, 0, 1};
    for (int bounce = 0; bounce < kBounces; bounce++) {
      Hit hit;
      bool found = scene.intersect(ray, hit);
      if (ray.d.z < 0) {
        float t = -ray.o.z / ray.d.z;
        if (t > 0 && t < hit.t) {
          Vec p = ray.o + ray.d * t;
          if (!subject) { groundPoint = p; return false; }
          Surface tar;
          tar.albedo = view.ground;
          tar.normal = {0, 0, 1};
          if (!scatter(p, tar, {0, 0, 1}, ray, carry, out, rng, bounce, mirror)) { return true; }
          continue;
        }
      }
      if (!found) {
        add(out.sky, carry * sky.radiance(ray.d), bounce);
        return true;
      }
      Surface s;
      Vec geometric;
      Vec p = scene.surfaceAt(ray, hit, s, geometric);
      if (!subject && view.without && !scene.instances[hit.instance].sprite) {
        groundPoint = p;
        groundNormal = geometric;
        return false;
      }
      if (!subject && !s.glass) { out.albedo += s.albedo; out.normal += s.normal; }
      Vec before = ray.d;
      if (!scatter(p, s, geometric, ray, carry, out, rng, bounce, mirror)) { return true; }
      // Straight through a pane, the page behind the picture still shows.
      subject |= !s.glass || dot(ray.d, before) < 0.9999f;
    }
    return true;
  }

  /** Adds one look at how much sun and sky reach `p`, now and before the subject was there. */
  void groundShadow(Vec p, Vec n, Rng& rng, float (&seen)[4]) const {
    Vec s = towardsSun(rng), d = cosineSample(n, rng);
    bool facing = dot(n, s) > 0;
    seen[0] += facing ? luminance(clear(scene, p, s)) : 0;
    seen[1] += luminance(clear(scene, p, d));
    seen[2] += !view.without ? 1 : facing ? luminance(clear(*view.without, p, s)) : 0;
    seen[3] += !view.without ? 1 : luminance(clear(*view.without, p, d));
  }

 private:
  const Scene& scene;
  const Sky& sky;
  const View& view;
  Vec sunDir;

  static void add(Vec& to, Vec light, int bounce) {
    float peak = maxComponent(light);
    to += bounce && peak > kFireflyLimit ? light * (kFireflyLimit / peak) : light;
  }

  /** Light from direction `l` sent on towards the viewer, times the cosine. */
  static Vec reflected(const Surface& s, Vec geometric, Vec v, Vec l, float gloss, float coat) {
    float nl = dot(s.normal, l);
    if (nl <= 0 || dot(geometric, l) <= 0) { return s.leaf > 0 ? s.albedo * (s.leaf * std::abs(nl) / kPi) : Vec(0.f); }
    Vec h = normalize(v + l), direct = 0;
    if (!s.metal && !s.glass) { direct += s.albedo * ((1 - s.leaf) * (1 - gloss) * nl / kPi); }
    Vec f = s.metal ? s.albedo + (Vec(1) - s.albedo) * std::pow(1 - saturate(dot(h, v)), 5.f) : Vec(schlick(s.specular, dot(h, v)));
    direct += f * highlight(s.normal, v, l, std::max(s.roughness, s.glass ? 0.07f : 0.1f));
    if (s.coat > 0) { direct = direct * (1 - coat) + Vec(s.coat * schlick(0.04f, dot(h, v)) * highlight(s.normal, v, l, 0.07f)); }
    return direct;
  }

  /** Picks one lamp by how strongly it could light `p`, and a point along it. */
  Vec lampLight(Vec p, const Surface& s, Vec geometric, Vec v, float gloss, float coat, Rng& rng) const {
    float share[32], total = 0;
    int n = std::min(int(scene.lamps.size()), 32);
    for (int i = 0; i < n; i++) {
      Vec d = (scene.lamps[i].from + scene.lamps[i].to) * 0.5f - p;
      total += share[i] = 1 / (dot(d, d) + 0.1f);
    }
    int pick = 0;
    for (float r = rng() * total; pick < n - 1 && (r -= share[pick]) > 0;) { pick++; }
    const Lamp& lamp = scene.lamps[pick];
    Vec d = mix(lamp.from, lamp.to, rng()) - p;
    float far = length(d);
    d = d / far;
    Vec direct = reflected(s, geometric, v, d, gloss, coat);
    if (maxComponent(direct) < 1e-5f) { return 0; }
    float along = dot(d, normalize(lamp.to - lamp.from)), across = std::sqrt(std::max(0.f, 1 - along * along));
    return direct * lamp.power * (kPi * across / std::max(far * far, 0.01f) * total / share[pick]) * clear(scene, p, d, far - 0.03f);
  }

  /** Adds direct sunlight, then picks where the path goes next. False ends it. */
  bool scatter(Vec p, const Surface& s, Vec geometric, Ray& ray, Vec& carry, Light& out, Rng& rng, int bounce, bool& mirror) const {
    if (mirror && maxComponent(s.glow) > 0) { add(out.lamp, carry * s.glow, bounce); }
    Vec v = -ray.d;
    float nv = std::max(dot(s.normal, v), 0.02f);
    float coat = s.coat > 0 ? s.coat * schlick(0.04f, nv) : 0;
    float gloss = s.metal ? 1.f : schlick(s.specular, nv) * (1 - 0.6f * s.roughness);

    Vec l = towardsSun(rng);
    Vec direct = reflected(s, geometric, v, l, gloss, coat);
    if (maxComponent(direct) > 1e-5f) { add(out.sun, carry * direct * kPi * clear(scene, p, l), bounce); }
    if (!scene.lamps.empty() && !s.metal && !s.glass) { add(out.lamp, carry * lampLight(p, s, geometric, v, gloss, coat, rng), bounce); }
    mirror = true;

    if (bounce > 2) {
      float keep = std::min(0.95f, maxComponent(carry));
      if (rng() > keep) { return false; }
      carry *= 1 / keep;
    }
    auto go = [&](Vec d) { ray = {p + d * 1e-3f, d}; return true; };
    if (coat > 0 && rng() < coat) {
      Vec d = reflect(ray.d, facet(s.normal, 0.03f, rng));
      return dot(d, geometric) > 0 && go(d);
    }
    if (s.metal || rng() < gloss) {
      mirror = s.metal || s.roughness < 0.1f;  // duller highlights of the lamps are already in lampLight
      Vec d = reflect(ray.d, facet(s.normal, s.roughness, rng));
      if (dot(d, geometric) <= 0) { return false; }
      if (s.metal) { carry *= s.albedo; }
      return go(d);
    }
    if (s.glass) { carry *= s.tint; return go(ray.d); }
    mirror = false;
    carry *= s.albedo;
    bool through = s.leaf > 0 && rng() < s.leaf;
    Vec side = through ? -s.normal : s.normal;
    Vec d = cosineSample(side, rng);
    if ((dot(d, geometric) > 0) == through) { return false; }
    return go(d);
  }
};
}  // namespace

Sky::Sky(const std::string& path) : map(loadImage(path, false)) {
  // The scan holds the sun itself; it is lit separately, so cap it here, then level the brightness.
  auto capped = std::make_shared<Image>(*map);
  double sum = 0, weight = 0;
  for (int y = 0; y < capped->h / 2; y++) {
    float up = std::cos((y + 0.5f) / capped->h * kPi), solid = std::sin((y + 0.5f) / capped->h * kPi);
    for (int x = 0; x < capped->w; x++) {
      Vec& c = capped->at(x, y);
      float peak = maxComponent(c);
      if (peak > 2.5f) { c = c * (2.5f / peak); }
      sum += luminance(c) * up * solid;
      weight += up * solid;
    }
  }
  map = capped;
  scale = float(weight / sum);
}

Vec sunDirection(Sun sun) {
  float elevation = sun.elevation * kPi / 180, bearing = sun.bearing * kPi / 180;
  return {std::cos(elevation) * std::cos(bearing), std::cos(elevation) * std::sin(bearing), std::sin(elevation)};
}

Vec Sky::radiance(Vec d) const {
  float up = std::asin(std::clamp(d.z, -1.f, 1.f)) / kPi;  // -0.5 .. 0.5
  Vec land{0.17f, 0.18f, 0.13f};
  // Trees and buildings hide the horizon; glossy paint picks up that dark band.
  float horizon = smoothstep(0.02f, 0.07f, up);
  if (horizon <= 0) { return land; }
  float u = std::atan2(d.y, d.x) / (2 * kPi) + 0.5f;
  return mix(land, map->sample(u, 0.5f - up) * scale, horizon);
}

Film render(const Scene& scene, const Sky& sky, const View& view) {
  int x0 = int(view.left * view.width), y0 = int(view.top * view.height);
  int w = int(view.right * view.width) - x0, h = int(view.bottom * view.height) - y0;
  size_t n = size_t(w) * h;
  std::vector<float> none(n), full(n, 1);
  Film film{w, h, x0, y0, view.width, view.height, {w, h}, {w, h}, {w, h}, {w, h}, {w, h}, none, full, full, full, full};
  Tracer tracer(scene, sky, view);
  Vec ahead = normalize(view.target - view.eye), side = normalize(cross(ahead, {0, 0, 1})), up = cross(side, ahead);
  float step = 2 * std::tan(view.fov * kPi / 360) / view.width;
  std::atomic<int> next = 0;
  auto work = [&] {
    for (int y; (y = next++) < h;) {
      for (int x = 0; x < w; x++) {
        Rng rng(uint32_t(y + y0) * 100003u + uint32_t(x + x0));
        Light sum;
        float cover = 0, seen[4] = {};
        for (int s = 0; s < view.samples; s++) {
          // A slightly wide pixel, as a lens gives: razor-sharp edges look computed.
          float px = x + x0 + 0.5f + (rng() + rng() - 1) * 0.95f - view.width * 0.5f;
          float py = y + y0 + 0.5f + (rng() + rng() - 1) * 0.95f - view.height * 0.5f;
          Ray ray{view.eye, normalize(ahead + side * (px * step) - up * (py * step))};
          Vec ground, normal;
          if (tracer.trace(ray, rng, sum, ground, normal)) { cover++; continue; }
          tracer.groundShadow(ground, normal, rng, seen);
        }
        size_t i = size_t(y) * w + x;
        float open = view.samples - cover;
        // Light is averaged over the covered part only, which is what straight alpha needs.
        if (cover > 0) { film.sun.px[i] = sum.sun / cover; film.sky.px[i] = sum.sky / cover; film.lamp.px[i] = sum.lamp / cover; film.albedo.px[i] = sum.albedo / cover; film.normal.px[i] = sum.normal / cover; }
        if (open > 0) { film.sunSeen[i] = seen[0] / open; film.skySeen[i] = seen[1] / open; film.sunBase[i] = seen[2] / open; film.skyBase[i] = seen[3] / open; }
        film.cover[i] = cover / view.samples;
      }
    }
  };
  std::vector<std::thread> threads;
  for (int i = 0; i < kThreads; i++) { threads.emplace_back(work); }
  for (std::thread& t : threads) { t.join(); }
  return film;
}
