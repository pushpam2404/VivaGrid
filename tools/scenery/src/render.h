#pragma once
#include <string>
#include "scene.h"

struct Sun { float elevation, bearing; };  // degrees; bearing counts from +x towards +y

/** A long lens looking down at the model, in metres. The see-through ground is z = 0. */
struct View {
  Vec eye, target;
  float fov;             // degrees across the whole frame
  int width, height;     // of the whole frame, in pixels
  int samples = 64;
  Sun sun;
  /** The part of the frame to render, 0..1, for close checks at full resolution. */
  float left = 0, top = 0, right = 1, bottom = 1;
  /** Light bounced off the unseen ground onto the sides of things. */
  Vec ground = {0.62f, 0.64f, 0.70f};
  /**
   * For one thing on its own, with its own shadow: the scene without it. Everything not marked
   * `sprite` turns see-through and only collects the shadow the marked things add.
   */
  const Scene* without = nullptr;
};

/** One render keeps the light of the sun, the sky and lamps apart, so times of day are relights of the same picture. */
struct Film {
  int w, h;
  int left, top, frameWidth, frameHeight;  // where this part sits in the whole frame
  Image sun, sky, lamp;
  Image albedo, normal;                 // what the eye meets first, to guide the denoiser
  std::vector<float> cover;             // how much of the pixel the subject fills
  std::vector<float> sunSeen, skySeen;  // how much of each still reaches the see-through surface, 1 = no shadow
  std::vector<float> sunBase, skyBase;  // the same before the subject was there
};

struct Sky {
  explicit Sky(const std::string& path);
  Vec radiance(Vec direction) const;
 private:
  ImagePtr map;
  float scale;
};
Vec sunDirection(Sun sun);

Film render(const Scene& scene, const Sky& sky, const View& view);
/** Takes the grain out, so a few hundred samples are enough. */
void denoise(Film& film);
