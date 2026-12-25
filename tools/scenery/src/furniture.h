#pragma once
#include "kit.h"

// Metres. Free-standing things sit on z = 0 with their front towards -y. Wall things have their back on y = 0.
MeshPtr makeTable(float width, float depth, const Material& top);
MeshPtr makeLabBench(float width);
MeshPtr makeStool();
/** Classroom desk and bench on one steel frame; whoever sits there looks towards +y. */
MeshPtr makeDeskBench();
MeshPtr makeWaitingBench(float width);
MeshPtr makeComputer(int seed);
MeshPtr makeAlmirah();
MeshPtr makeLectern();
MeshPtr makeBin();
MeshPtr makeBackpack(Vec colour);
MeshPtr makeExtinguisher();
MeshPtr makeWhiteboard(float width, float height, int seed);
MeshPtr makeNoticeBoard(float width, float height, int seed);
MeshPtr makeSwitches();
MeshPtr makeClock(float hour);
/** Room sign sticking out over a door. */
MeshPtr makeSign();
/** Mains and network cable hanging down behind a bench. */
MeshPtr makeCables(int seed);
constexpr float kTubeLength = 1.18f;
MeshPtr makeTubeLight();
/** Hinged on the origin, reaching +x. */
MeshPtr makeDoor(float width, float height);
/** Fills an opening in a wall along x: sliding panes, a steel grille on the outer (+y) side, a stone sill. */
MeshPtr makeWindow(float width, float height);

// Lying on a table top at z = 0.
MeshPtr makeReport(Vec cover, Vec print);
MeshPtr makeSheets(int seed, int count);
MeshPtr makePen(Vec colour);
MeshPtr makeTumbler();
MeshPtr makeTea();
MeshPtr makeLaptop();
