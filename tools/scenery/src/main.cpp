#include <cstdio>
#include <cstdlib>
#include <map>
#include <string>
#include "department.h"
#include "grade.h"

// Run `scenery <shot> <time> <width> <samples> [left top right bottom]`. The width is of the whole frame, in pixels; the four numbers (0..1) cut out a part of it.
namespace {
struct Hour { Sun sun; TimeOfDay light; float clock; };
const std::map<std::string, Hour> kHours = {
    {"morning", {{47, 139}, kMorning, 9.08f}}, {"afternoon", {{31, 147}, kAfternoon, 16.6f}}, {"evening", {{21, 152}, kEvening, 18.2f}}};
const std::map<std::string, Shot> kShots = {
    {"before", Shot::kBefore}, {"after", Shot::kAfter}, {"blue", Shot::kReportInLab}, {"yellow", Shot::kReportIn301}};
}  // namespace

int main(int argc, char** argv) {
  auto shot = argc > 4 ? kShots.find(argv[1]) : kShots.end();
  auto hour = argc > 4 ? kHours.find(argv[2]) : kHours.end();
  if (shot == kShots.end() || hour == kHours.end()) {
    std::fprintf(stderr, "scenery before|after|blue|yellow morning|afternoon|evening width samples [left top right bottom]\n");
    return 1;
  }
  View view = wholeView(std::atoi(argv[3]), std::atoi(argv[4]), hour->second.sun);
  if (argc > 8) {
    view.left = std::strtof(argv[5], nullptr); view.top = std::strtof(argv[6], nullptr);
    view.right = std::strtof(argv[7], nullptr); view.bottom = std::strtof(argv[8], nullptr);
  }
  bool sprite = shot->second == Shot::kReportInLab || shot->second == Shot::kReportIn301;
  Scene scene = makeDepartment(shot->second, hour->second.clock);
  Scene without;
  if (sprite) {
    without = makeDepartment(shot->second == Shot::kReportInLab ? Shot::kBefore : Shot::kAfter, hour->second.clock);
    view.without = &without;
  }
  Film film = render(scene, Sky("assets/sky.hdr"), view);
  denoise(film);
  std::string name = "out/" + shot->first + "-" + hour->first;
  subject(film, hour->second.light, !sprite).save(name + ".png");
  if (sprite) { shadow(film, hour->second.light).save(name + "-shadow.png"); }
}
