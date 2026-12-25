#include "department.h"
#include "furniture.h"

namespace {
constexpr float kFloor = 0.20f, kHeight = 2.6f, kOuter = 0.23f, kInner = 0.13f;
constexpr float kLength = 22.8f, kDepth = 5.4f, kCorridor = 2.25f;
constexpr float kRooms[5] = {0, 7.4f, 12.8f, 18.2f, kLength};
constexpr float kTurnRound = kPi;

struct Window { float middle, width, sill, height; };
const Window kBack[] = {{1.5f, 1.7f, 0.9f, 1.2f}, {3.7f, 1.7f, 0.9f, 1.2f}, {5.9f, 1.7f, 0.9f, 1.2f}, {8.9f, 1.6f, 0.95f, 1.15f}, {11.3f, 1.6f, 0.95f, 1.15f},
                        {14.3f, 1.6f, 0.95f, 1.15f}, {16.7f, 1.6f, 0.95f, 1.15f}, {20.4f, 2.0f, 0.9f, 1.2f}};
const Window kFront[] = {{1.1f, 1.1f, 1.35f, 0.75f}, {10.9f, 1.8f, 1.2f, 0.9f}, {16.3f, 1.8f, 1.2f, 0.9f}, {21.4f, 1.4f, 1.2f, 0.9f}};
/** `hinge` is the jamb it hangs on; it opens into the room. */
struct Door { float from, width, open; bool hingeRight; };
const Door kDoors[] = {{5.35f, 0.80f, 1.72f, false}, {6.15f, 0.80f, 1.25f, true}, {8.0f, 0.95f, 1.45f, false}, {13.3f, 0.95f, 1.92f, false}, {18.75f, 0.95f, 1.08f, false}};
constexpr float kDoorHead = 2.1f;

/** Puts things down relative to a spot on the floor that may itself be turned. */
struct Spot {
  Scene& scene;
  Vec at;
  float turn = 0;
  Instance& put(const MeshPtr& mesh, float x, float y, float z = 0, float turned = 0, float tilt = 0) const {
    float c = std::cos(turn), s = std::sin(turn);
    scene.add(place(mesh, at + Vec{x * c - y * s, x * s + y * c, z}, turn + turned, 1, tilt));
    return scene.instances.back();
  }
};

/** Everything that appears more than once is modelled once. */
struct Stock {
  MeshPtr examinerChair = loadScan("SchoolChair_01", [](const Vertex&, Surface& s) {
    bool plastic = s.albedo.z > s.albedo.x * 1.35f;
    if (plastic) { s.albedo = Vec{0.125f, 0.115f, 0.105f} * (0.55f + luminance(s.albedo) * 9); s.metal = false; }
  });
  MeshPtr plasticChair = loadScan("plastic_monobloc_chair_01");
  MeshPtr paleTable = makeTable(1.5f, 0.75f, paint::veneer("oak_veneer_01", 1.1f, {0.56f, 0.62f, 0.70f}, 0.36f));
  MeshPtr brownTable = makeTable(1.6f, 0.80f, paint::veneer("teak_veneer", 1.1f, {0.80f, 0.70f, 0.60f}, 0.34f));
  MeshPtr blue = makeReport(paint::hex(0x2E38AC), {0.60f, 0.62f, 0.70f}), yellow = makeReport({0.70f, 0.69f, 0.022f}, paint::hex(0x181F5C));  // sunlight and film lift this to #F2F24B
  MeshPtr bluePen = makePen(paint::hex(0x2E38AC)), blackPen = makePen(0.02f), tumbler = makeTumbler(), tea = makeTea(), laptop = makeLaptop();
  MeshPtr stool = makeStool(), deskBench = makeDeskBench(), tube = makeTubeLight(), almirah = makeAlmirah(), bin = makeBin(), switches = makeSwitches();
};

void addShell(Scene& scene) {
  enum { kPaint, kTerrazzo, kPlinth, kRail, kJamb };
  Mesh mesh;
  Vec lo{-0.06f, -kCorridor - 0.02f, 0}, hi{kLength + 0.06f, kDepth + 0.06f, 0};
  mesh.materials = {paint::plaster(lo, hi, {0.76f, 0.735f, 0.67f}, {0.36f, 0.385f, 0.35f}), paint::terrazzo(), paint::plain({0.42f, 0.41f, 0.385f}, 0.85f),
                    paint::plain({0.13f, 0.14f, 0.15f}, 0.38f), paint::plain({0.24f, 0.25f, 0.25f}, 0.45f)};
  float left = -kOuter / 2, right = kLength + kOuter / 2, back = kDepth, front = -kCorridor;
  addBlock(mesh, {left - kOuter / 2 - 0.03f, front - 0.14f, -0.035f}, {right + kOuter / 2 + 0.03f, back + kOuter / 2 + 0.03f, 0}, 0.012f, kTerrazzo);
  addBlock(mesh, {left - kOuter / 2, front - 0.11f, -kFloor}, {right + kOuter / 2, back + kOuter / 2, -0.03f}, 0.004f, kPlinth);
  addBlock(mesh, {9.45f, front - 0.46f, -kFloor}, {11.75f, front - 0.10f, -kFloor / 2}, 0.012f, kTerrazzo);

  std::vector<Opening> windows, fronts;
  for (const Window& w : kBack) { windows.push_back({w.middle - w.width / 2, w.middle + w.width / 2, w.sill, w.sill + w.height}); }
  for (const Window& w : kFront) { fronts.push_back({w.middle - w.width / 2, w.middle + w.width / 2, w.sill, w.sill + w.height}); }
  for (const Door& d : kDoors) { fronts.push_back({d.from, d.from + d.width, 0, kDoorHead}); }
  addWall(mesh, true, left - kOuter / 2, right + kOuter / 2, back, kOuter, kHeight, windows, kPaint);
  addWall(mesh, true, left, right, 0, 0.18f, kHeight, fronts, kPaint);
  addWall(mesh, false, -0.05f, back, left, kOuter, kHeight, {{2.0f, 3.7f, 0.9f, 2.1f}}, kPaint);
  addWall(mesh, false, -0.05f, back, right, kOuter, kHeight, {}, kPaint);
  for (int i = 1; i < 4; i++) { addWall(mesh, false, 0, back, kRooms[i], kInner, kHeight, {}, kPaint); }

  for (float x : kRooms) { addBlock(mesh, {x - 0.13f, front - 0.06f, 0}, {x + 0.13f, front + 0.20f, kHeight}, 0.012f, kPaint); }
  for (auto [from, to] : {std::pair{0.f, 9.4f}, std::pair{11.8f, kLength}}) {
    addBlock(mesh, {from, front, 0}, {to, front + 0.12f, 0.38f}, 0.010f, kPaint);
    addBlock(mesh, {from, front - 0.02f, 0.38f}, {to, front + 0.14f, 0.415f}, 0.008f, kTerrazzo);
    for (float z : {0.68f, 0.96f}) { addTube(mesh, {{from, front + 0.06f, z}, {to, front + 0.06f, z}}, z > 0.9f ? 0.021f : 0.013f, kRail, 12); }
    int posts = int((to - from) / 1.35f);
    for (int i = 0; i <= posts; i++) {
      float x = mix(from + 0.03f, to - 0.03f, float(i) / posts);
      addTube(mesh, {{x, front + 0.06f, 0.41f}, {x, front + 0.06f, 0.95f}}, 0.015f, kRail, 10);
    }
  }
  for (const Door& d : kDoors) {
    bool first = &d == &kDoors[0], second = &d == &kDoors[1];
    if (!second) { addBlock(mesh, {d.from, -0.095f, 0}, {d.from + 0.035f, 0.095f, kDoorHead}, 0.003f, kJamb); }
    if (!first) { addBlock(mesh, {d.from + d.width - 0.035f, -0.095f, 0}, {d.from + d.width, 0.095f, kDoorHead}, 0.003f, kJamb); }
    addBlock(mesh, {d.from, -0.095f, kDoorHead - 0.035f}, {d.from + d.width, 0.095f, kDoorHead}, 0.003f, kJamb);
  }
  Spot ground{scene, {0, 0, kFloor}};
  ground.put(finish(std::move(mesh)), 0, 0);
  for (const Window& w : kBack) { ground.put(makeWindow(w.width, w.height), w.middle, kDepth, w.sill); }
  for (const Window& w : kFront) { ground.put(makeWindow(w.width, w.height), w.middle, 0, w.sill); }
  ground.put(makeWindow(1.7f, 1.2f), left, 2.85f, 0.9f, kPi / 2);
  for (const Door& d : kDoors) {
    MeshPtr leaf = makeDoor(d.width - 0.04f, kDoorHead - 0.04f);
    if (d.hingeRight) { ground.put(leaf, d.from + d.width - 0.03f, 0.06f, 0, kPi - d.open); }
    else { ground.put(leaf, d.from + 0.03f, 0.06f, 0, d.open); }
  }
}

void addTube(Scene& scene, const Stock& stock, float x, float y, float turn) {
  constexpr float z = 2.34f;
  Spot{scene, {x, y, kFloor + z}, turn}.put(stock.tube, 0, 0);
  Vec along{std::cos(turn), std::sin(turn), 0}, out{std::sin(turn), -std::cos(turn), 0}, middle = Vec{x, y, kFloor + z} + out * 0.062f;
  scene.lamps.push_back({middle - along * (kTubeLength / 2), middle + along * (kTubeLength / 2), Vec{2.1f, 1.85f, 1.5f}});
}

struct Viva {
  MeshPtr table;
  bool examinerMissing = false, laptop = false;
  int seed = 0;
  bool free = false;            // nobody is booked here yet
  bool moves = false;           // its report is the one the page moves, so it is only drawn as a sprite
  MeshPtr sprite = nullptr;
};

/** One table: two examiners on the +y side, the student opposite. */
void addViva(const Spot& spot, const Stock& stock, const Viva& viva) {
  auto off = [&](int i, float amount) { return (hash2(i, viva.seed, 17) - 0.5f) * 2 * amount; };
  constexpr float top = 0.750f;
  spot.put(viva.table, 0, 0);
  spot.put(stock.plasticChair, off(1, 0.06f), -0.70f + off(2, 0.05f), 0, kTurnRound + off(3, 0.22f));

  for (int side = 0; side < 2; side++) {
    float x = side ? 0.38f : -0.38f;
    if (side == 1 && viva.examinerMissing) {
      spot.put(stock.examinerChair, 1.28f, 0.80f, 0, 2.35f);
      continue;
    }
    spot.put(stock.examinerChair, x + off(4 + side, 0.04f), 0.56f + off(6 + side, 0.05f), 0, off(8 + side, 0.16f));
    if (viva.free) { continue; }
    spot.put(makeSheets(viva.seed * 10 + side, 2 + side), x - 0.03f, 0.16f + off(10 + side, 0.02f), top, off(12 + side, 0.2f));
    spot.put(side ? stock.blackPen : stock.bluePen, x + 0.10f, 0.13f, top + 0.004f, 0.9f + off(14 + side, 0.6f));
    spot.put(side ? stock.tea : stock.tumbler, x + (side ? 0.23f : -0.24f), 0.24f + off(16 + side, 0.04f), top);
  }
  if (viva.laptop) { spot.put(stock.laptop, -0.50f, -0.17f, top, kTurnRound + 0.25f); }
  if (viva.sprite) { spot.put(viva.sprite, 0.13f, -0.04f, top, -0.16f).sprite = true; }
  else if (!viva.moves) { spot.put(stock.blue, 0.04f + off(20, 0.05f), -0.16f, top, kTurnRound + off(21, 0.3f)); }
}

void addSeminarHall(Scene& scene, const Stock& stock) {
  Spot room{scene, {kRooms[0], 0, kFloor}};
  addViva({scene, {5.0f, 2.95f, kFloor}, 0.05f}, stock, {stock.brownTable, false, true, 3});
  for (int row = 0; row < 3; row++) {
    for (int seat = 0; seat < 3; seat++) {
      if (row == 0 && seat == 2) { continue; }
      float jitter = hash2(row, seat, 5) - 0.5f;
      room.put(stock.plasticChair, 0.75f + row * 0.92f + jitter * 0.08f, 2.05f + seat * 0.78f + jitter * 0.06f, 0, kPi / 2 + jitter * 0.24f);
    }
  }
  room.put(makeLectern(), 6.55f, 4.45f, 0, -0.5f);
  room.put(makeWhiteboard(2.4f, 1.2f, 4), kRooms[1] - kInner / 2, 2.55f, 0.92f, -kPi / 2);
  room.put(stock.bin, 0.35f, 4.95f);
  room.put(stock.switches, 6.97f, 0.09f, 0, kPi);
  addTube(scene, stock, 2.6f, kDepth - kOuter / 2, 0);
  addTube(scene, stock, 4.8f, kDepth - kOuter / 2, 0);
  addTube(scene, stock, kRooms[1] - kInner / 2, 2.6f, -kPi / 2);
}

void addLab(Scene& scene, const Stock& stock, int room, int computers, float benchFrom, float benchWidth) {
  Spot spot{scene, {kRooms[room], 0, kFloor}};
  float benchY = kDepth - kOuter / 2 - 0.34f, wall = kRooms[room + 1] - kRooms[room] - kInner / 2;
  spot.put(makeLabBench(benchWidth), benchFrom + benchWidth / 2, benchY);
  for (int i = 0; i < computers; i++) {
    float x = benchFrom + (i + 0.45f) * benchWidth / computers, jitter = hash2(i, room, 61) - 0.5f;
    spot.put(makeComputer(room * 10 + i), x, benchY, 0.75f, jitter * 0.35f);
    if (hash2(i, room, 62) > 0.2f) { spot.put(stock.stool, x + jitter * 0.3f, benchY - 0.52f - 0.12f * hash2(i, room, 63)); }
  }
  spot.put(makeCables(room), benchFrom + benchWidth + 0.02f, kDepth - kOuter / 2 - 0.03f);
  spot.put(makeNoticeBoard(1.1f, 0.8f, 30 + room), wall, 3.55f, 1.1f, -kPi / 2);
  spot.put(stock.almirah, wall, 0.95f + room * 0.05f, 0, -kPi / 2);
  addTube(scene, stock, kRooms[room] + 2.7f, kDepth - kOuter / 2, 0);
  addTube(scene, stock, kRooms[room] + wall, 2.6f, -kPi / 2);
}

void addRoom301(Scene& scene, const Stock& stock, bool report, float hour) {
  Spot room{scene, {kRooms[3], 0, kFloor}};
  addViva({scene, {kRooms[3] + 1.75f, 2.95f, kFloor}, 0.07f}, stock, {stock.brownTable, false, false, 8, true, true, report ? stock.yellow : nullptr});
  for (int i = 0; i < 3; i++) { room.put(stock.deskBench, 3.72f + (hash2(i, 1, 71) - 0.5f) * 0.1f, 1.75f + i * 1.12f, 0, (hash2(i, 2, 71) - 0.5f) * 0.10f); }
  room.put(stock.bin, 0.40f, 4.98f);
  room.put(makeClock(hour), 3.75f, kDepth - kOuter / 2, 1.95f);
  room.put(makeWhiteboard(1.5f, 1.0f, 8), kLength - kRooms[3], 4.10f, 1.0f, -kPi / 2);
  room.put(makeBackpack({0.07f, 0.085f, 0.075f}), 2.72f, 2.30f, 0, 0.5f, 0.12f);
  addTube(scene, stock, kRooms[3] + 0.68f, kDepth - kOuter / 2, 0);
  addTube(scene, stock, kLength, 2.6f, -kPi / 2);
}

void addCorridor(Scene& scene, const Stock& stock) {
  float wall = -0.09f;
  Spot spot{scene, {0, wall, kFloor}};
  spot.put(makeNoticeBoard(2.3f, 1.0f, 5), 3.35f, 0, 1.0f);
  spot.put(makeNoticeBoard(0.78f, 0.8f, 9), 14.98f, 0, 1.15f);
  spot.put(makeWaitingBench(1.7f), 3.3f, -0.05f, 0, 0.02f);
  spot.put(makeWaitingBench(1.7f), 16.35f, -0.05f, 0, -0.03f);
  spot.put(makeExtinguisher(), 7.45f, 0, 0.62f);
  spot.put(makeExtinguisher(), 18.25f, 0, 0.62f);
  spot.put(loadScan("potted_plant_02"), 12.55f, -0.45f, 0, 0.8f);
  MeshPtr tall = loadScan("potted_plant_01");
  spot.put(tall, 0.42f, -0.50f, 0, 2.1f);
  spot.put(tall, kLength - 0.45f, -0.55f, 0, 0.4f);
  spot.put(stock.plasticChair, 10.35f, -0.45f, 0, 0.12f);
  spot.put(stock.plasticChair, 11.15f, -0.52f, 0, -0.20f);
  MeshPtr sign = makeSign();
  for (float x : {6.15f, 8.475f, 13.775f, 19.225f}) { spot.put(sign, x, 0, 2.24f); }
  for (float x : {5.0f, 9.25f, 14.40f, 19.95f}) { spot.put(stock.switches, x, 0); }
  spot.put(makeBackpack({0.075f, 0.080f, 0.095f}), 4.42f, -0.25f, 0, 0.3f, 0.12f);
  spot.put(makeBackpack({0.16f, 0.13f, 0.10f}), 16.0f, -0.28f, 0.45f, -0.4f, 0.05f);
  addTube(scene, stock, 10.9f, wall, 0);
  addTube(scene, stock, 16.3f, wall, 0);
  addTube(scene, stock, 21.4f, wall, 0);
  addTube(scene, stock, 3.35f, wall, 0);
}
}  // namespace

Scene makeDepartment(Shot shot, float hour) {
  static const Stock stock;
  Scene scene;
  addShell(scene);
  addSeminarHall(scene, stock);
  addLab(scene, stock, 1, 4, 0.12f, 4.9f);
  addViva({scene, {kRooms[1] + 2.45f, 2.75f, kFloor}, -0.06f}, stock, {stock.paleTable, false, false, 5});
  addLab(scene, stock, 2, 3, 0.12f, 3.7f);
  bool examinerLeft = shot == Shot::kAfter || shot == Shot::kReportIn301;
  addViva({scene, {kRooms[2] + 2.35f, 2.70f, kFloor}, 0.03f}, stock, {stock.paleTable, examinerLeft, false, 6, false, true, shot == Shot::kReportInLab ? stock.blue : nullptr});
  addRoom301(scene, stock, shot == Shot::kReportIn301, hour);
  addCorridor(scene, stock);
  scene.build();
  return scene;
}

View wholeView(int width, int samples, Sun sun) {
  Vec target{11.55f, 1.35f, 0.55f};
  float pitch = 52 * kPi / 180, yaw = 9 * kPi / 180, far = 52;
  View view;
  view.target = target;
  view.eye = target + Vec{-std::sin(yaw) * std::cos(pitch), -std::cos(yaw) * std::cos(pitch), std::sin(pitch)} * far;
  view.fov = 27.5f;
  view.width = width;
  view.height = width * 9 / 16;
  view.samples = samples;
  view.sun = sun;
  return view;
}
