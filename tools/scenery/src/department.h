#pragma once
#include "render.h"

/** Lab 5 with both examiners, or after one has left. The report the page moves is in neither: it is a shot of its own. */
enum class Shot { kBefore, kAfter, kReportInLab, kReportIn301 };

/** Four exam rooms along a corridor, without a roof. The corridor runs along x on the -y side. */
Scene makeDepartment(Shot shot, float hour);
View wholeView(int width, int samples, Sun sun);
