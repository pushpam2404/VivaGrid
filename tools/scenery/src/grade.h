#pragma once
#include "render.h"

/** How much of each light there is, and its colour. The one place that decides what time it is. */
struct TimeOfDay {
  Vec sun, sky, lamp;
  float exposure;
};
extern const TimeOfDay kMorning, kAfternoon, kEvening;

/** Light to 8-bit colour through one film curve, so every picture matches. */
Vec develop(Vec light, float exposure);

/** The subject alone, straight alpha. `cast` lays its shadow under it. */
Picture subject(const Film& film, const TimeOfDay& time, bool cast);
/** Only the shadow, black with alpha, faded out before the frame ends so a page can carry its background on. */
Picture shadow(const Film& film, const TimeOfDay& time);
