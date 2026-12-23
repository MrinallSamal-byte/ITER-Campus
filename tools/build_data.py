#!/usr/bin/env python3
"""Build data.js from OpenStreetMap data plus the buildings OpenStreetMap does not have yet.

Usage (from the repository root):
    python3 tools/build_data.py                  # download from the Overpass API
    python3 tools/build_data.py --input osm.json # reuse a saved Overpass response

Only the Python standard library is needed.

Coordinates in data.js are metres east (x) and north (y) of ORIGIN.
"""
import argparse
import json
import math
import urllib.parse
import urllib.request

ORIGIN_LAT, ORIGIN_LON = 20.2484, 85.8005
KX = 111320 * math.cos(math.radians(20.249))  # metres per degree of longitude
KY = 111320                                   # metres per degree of latitude
GATE = [-49, 213]

OVERPASS_URL = "https://overpass-api.de/api/interpreter"
QUERY = ("[out:json][timeout:90];"
         "(way(20.2440,85.7960,20.2540,85.8060);"
         "node(20.2440,85.7960,20.2540,85.8060)[name];);"
         "out body geom;")


def to_metres(point):
    return [round((point["lon"] - ORIGIN_LON) * KX, 1),
            round((point["lat"] - ORIGIN_LAT) * KY, 1)]


# ---------------------------------------------------------------------------
# Things that are not in OpenStreetMap, placed by eye. They are approximate.
# Each helper converts positions measured on a map view (in screen pixels,
# at 0.2911 m per pixel) into metres. To correct a building, you can also
# replace its call with a plain list of [x, y] metre coordinates.
# Better still: add the building to OpenStreetMap from a survey, then delete
# it here.
# ---------------------------------------------------------------------------
def view(centre_x, centre_y):
    return lambda pts: [[round(centre_x + (px - 632) * .2911, 1),
                         round(centre_y - (py - 434.5) * .2911, 1)] for px, py in pts]


north, middle, south = view(10.4, 55.7), view(31.3, -111.3), view(52.2, -244.9)

EXTRA_BUILDINGS = [
    # name, floors, outline, kind
    ("E-Block", 6, middle([(712, 135), (792, 106), (884, 178), (850, 262), (790, 300), (760, 276), (776, 240), (702, 206)]), ""),
    ("E-Block (east wing)", 6, middle([(925, 186), (1078, 240), (1030, 345), (880, 285)]), ""),
    ("E-Block annexe", 4, middle([(820, 292), (905, 322), (876, 392), (800, 362)]), ""),
    ("Workshop", 2, middle([(298, 192), (350, 180), (442, 348), (392, 364)]), "shed"),
    ("Hostel block", 6, middle([(520, 432), (602, 388), (640, 452), (612, 470), (718, 628), (644, 668)]), "hostel"),
    ("Girls Hostel", 6, middle([(782, 545), (1030, 535), (1036, 640), (948, 642), (946, 604), (784, 608)]), "hostel"),
    ("Girls Hostel (LH 3)", 6, middle([(706, 712), (1000, 704), (1002, 798), (862, 802), (862, 834), (706, 830)]), "hostel"),
    ("Boys Hostel 6", 6, south([(1032, 190), (1120, 185), (1130, 420), (1040, 425)]), "hostel"),
    ("Boys Hostel 5", 5, south([(975, 455), (1235, 448), (1240, 552), (978, 560)]), "hostel"),
    ("Boys Hostel 10", 5, south([(995, 592), (1145, 588), (1148, 730), (998, 735)]), "hostel"),
    ("Boys Hostel 12", 6, south([(832, 392), (885, 390), (890, 575), (968, 575), (972, 730), (838, 734)]), "hostel"),
]

# Areas with dense tree cover.
GREEN = [
    north([(190, 120), (420, 190), (500, 330), (590, 460), (520, 530), (430, 560), (440, 650), (320, 800), (215, 690), (250, 480), (200, 300)]),
    middle([(130, 70), (255, 120), (330, 300), (430, 450), (545, 650), (650, 870), (520, 870), (410, 700), (300, 390), (190, 200)]),
    south([(470, 370), (770, 385), (790, 560), (600, 600), (490, 520)]),
]
TURF = [
    middle([(452, 330), (552, 292), (592, 372), (492, 412)]),
    south([(1062, 718), (1158, 745), (1115, 862), (1020, 835)]),
]
TANKS = middle([(750, 505), (1165, 590)])
BUSES = middle([(1150, 262), (1143, 280), (1137, 298), (1131, 316), (1125, 334), (1119, 352), (1113, 370)])


def inside(point, polygon):
    x, y = point
    result = False
    for i, a in enumerate(polygon):
        b = polygon[i - 1]
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]:
            result = not result
    return result


def centre(polygon):
    return (sum(p[0] for p in polygon) / len(polygon), sum(p[1] for p in polygon) / len(polygon))


def download():
    request = urllib.request.Request(
        OVERPASS_URL,
        data=urllib.parse.urlencode({"data": QUERY}).encode(),
        headers={"User-Agent": "campus-3d-model/1.0"},
    )
    with urllib.request.urlopen(request, timeout=150) as response:
        return json.load(response)


def build(osm):
    buildings, roads, areas, drains, campus = [], [], [], [], None
    for element in osm["elements"]:
        if element["type"] != "way":
            continue
        tags = element.get("tags", {})
        points = [to_metres(q) for q in element["geometry"]]
        if "building" in tags:
            buildings.append({"n": tags.get("name", ""),
                              "l": int(float(tags.get("building:levels", 0) or 0)),
                              "p": points[:-1], "src": "osm"})
        elif "highway" in tags:
            roads.append({"h": tags["highway"], "p": points})
        elif tags.get("amenity") == "university" and "Technical" in tags.get("name", ""):
            campus = points[:-1]
        elif "waterway" in tags:
            drains.append(points)
        elif tags.get("leisure") in ("pitch", "garden") or tags.get("amenity") == "motorcycle_parking":
            areas.append({"n": tags.get("name", ""),
                          "k": tags.get("sport") or tags.get("leisure") or "parking",
                          "p": points[:-1]})
    if campus is None:
        raise SystemExit("The university boundary was not found in the map data.")

    for name, floors, outline, kind in EXTRA_BUILDINGS:
        buildings.append({"n": name, "l": floors, "p": outline, "src": "eye", "k": kind})

    # The model shows the campus only: keep named buildings inside the boundary.
    buildings = [b for b in buildings
                 if b["src"] == "eye" or (b["n"] and inside(centre(b["p"]), campus))]

    return {"campus": campus, "buildings": buildings, "roads": roads, "areas": areas,
            "drains": drains, "green": GREEN, "turf": TURF, "tanks": TANKS,
            "buses": BUSES, "gate": GATE}


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--input", help="saved Overpass JSON response (skips the download)")
    parser.add_argument("--output", default="data.js")
    args = parser.parse_args()

    if args.input:
        with open(args.input, encoding="utf-8") as f:
            osm = json.load(f)
    else:
        osm = download()

    data = build(osm)
    with open(args.output, "w", encoding="utf-8") as f:
        f.write("// Map data (c) OpenStreetMap contributors, ODbL 1.0. See DATA_LICENSE.md.\n")
        f.write("window.SITE=" + json.dumps(data, separators=(",", ":")) + ";\n")
    print(f"Wrote {args.output}: {len(data['buildings'])} buildings, {len(data['roads'])} roads")


if __name__ == "__main__":
    main()
