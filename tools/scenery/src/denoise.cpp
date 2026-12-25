#include <OpenImageDenoise/oidn.hpp>
#include <cstdio>
#include "render.h"

namespace {
class Denoiser {
 public:
  explicit Denoiser(Film& film) : film(film) { device.commit(); }

  void light(Image& image) {
    run(image, [&](oidn::FilterRef& filter, size_t bytes) {
      filter.setImage("albedo", share(film.albedo, bytes), oidn::Format::Float3, film.w, film.h);
      filter.setImage("normal", share(film.normal, bytes), oidn::Format::Float3, film.w, film.h);
      filter.set("hdr", true);
      filter.set("cleanAux", true);
    });
  }

  /** Two at a time, as two colours of one image. */
  void masks(std::vector<float>& one, std::vector<float>& two) {
    Image image(film.w, film.h);
    for (size_t i = 0; i < one.size(); i++) { image.px[i] = {one[i], two[i], 0}; }
    run(image, [](oidn::FilterRef&, size_t) {});
    for (size_t i = 0; i < one.size(); i++) { one[i] = image.px[i].x; two[i] = image.px[i].y; }
  }

 private:
  Film& film;
  oidn::DeviceRef device = oidn::newDevice(oidn::DeviceType::CPU);

  oidn::BufferRef share(Image& image, size_t bytes) { return device.newBuffer(image.px.data(), bytes); }

  template <class Setup>
  void run(Image& image, Setup setup) {
    static_assert(sizeof(Vec) == 3 * sizeof(float));
    size_t bytes = image.px.size() * sizeof(Vec);
    oidn::BufferRef pixels = share(image, bytes);
    oidn::FilterRef filter = device.newFilter("RT");
    filter.setImage("color", pixels, oidn::Format::Float3, film.w, film.h);
    filter.setImage("output", pixels, oidn::Format::Float3, film.w, film.h);
    setup(filter, bytes);
    filter.commit();
    filter.execute();
    const char* problem;
    if (device.getError(problem) != oidn::Error::None) { std::fprintf(stderr, "denoiser: %s\n", problem); std::exit(1); }
  }
};
}  // namespace

void denoise(Film& film) {
  Denoiser denoiser(film);
  for (Image* image : {&film.sun, &film.sky, &film.lamp}) { denoiser.light(*image); }
  denoiser.masks(film.sunSeen, film.skySeen);
  denoiser.masks(film.sunBase, film.skyBase);
}
