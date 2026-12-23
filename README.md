# ITER Campus in 3D

An explorable 3D model of the **Institute of Technical Education and Research (ITER), SOA University**, Jagamara, Bhubaneswar, that runs in a web browser. Look at the whole campus from above, or walk it as a student, go inside the buildings and climb the stairs.

> **Unofficial.** This is a community project. It is not made, endorsed or checked by ITER or Siksha 'O' Anusandhan.

![The whole campus from above](docs/screenshots/overview.jpg)

| Main gate | Exploring on foot |
|---|---|
| ![The main gate](docs/screenshots/main-gate.jpg) | ![A student walking near the gate](docs/screenshots/explore.jpg) |

![Inside a classroom](docs/screenshots/inside.jpg)

## Features

- **The campus:** main gate, academic blocks, administrative block, central library, auditorium, cafeteria, sports complex, workshop, hostels, lawns, sports grounds and the college bus bay.
- **Explore on foot:** walk, run and jump with momentum and gravity; third or first person.
- **Go inside:** 25 buildings with doors, stairs to every floor, and furnished classrooms, labs, library stacks, offices, hostel rooms and halls.
- **A lively campus:** students walking and sitting, scooters and a bus that brake for you, a boom barrier that lifts, birds, fountains and swaying trees.
- **Football:** dribble, kick and score on the turf.
- **Controls:** jump to any place, automatic tour, time of day from morning to night, labels and optional sound.
- **Works on phones** with on-screen movement buttons.

## Run it

There is no build step and nothing to install.

```bash
git clone https://github.com/MrinallSamal-byte/ITER-Campus.git
cd ITER-Campus
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Opening `index.html` directly from disk usually works too.

You need a browser with WebGL 2 and an internet connection (the 3D libraries load from a CDN). A computer with a dedicated or recent integrated GPU gives the smoothest result.

## Controls

| Action | Keyboard and mouse | Touch |
|---|---|---|
| Turn the overview | Drag | Drag |
| Move the overview | Right-drag | Two-finger drag |
| Zoom | Scroll | Pinch |
| Start exploring | **Explore on foot** button | same |
| Steer | Move the mouse (click the view if needed) | Drag |
| Walk | `W` `A` `S` `D` or arrow keys | ▲ ▼ ◀ ▶ buttons |
| Run | Hold `Shift` | **Run** button |
| Jump | `Space` | **Jump** button |
| Kick the ball | `F` | **Kick** button |
| Go inside a building | Walk through the door, or press `E` near it | **Go inside** button |
| Places menu | `M` | **Places** button |
| Free the cursor | `Esc` | |
| Stop exploring | **Exit explore** button | same |

## How accurate is it?

| Part | Source |
|---|---|
| Outlines, names and floor counts of the mapped blocks; roads; campus boundary | OpenStreetMap |
| E Block, workshop, several hostels, lawns and tree cover | Placed by eye, approximate |
| Gate, facades and colours | Styled from public photos |
| **All interiors**: rooms, stairs, furniture | Invented to a typical college plan |
| Windows, rooftops, boundary wall, vehicles, people | Illustrative |

Corrections are very welcome, especially real photos of the buildings (that you took yourself) and fixes to the map in [OpenStreetMap](https://www.openstreetmap.org/).

## Project layout

```
index.html           the whole app: styles, controls and 3D scene
data.js              map data used by the app (generated)
tools/build_data.py  regenerates data.js from OpenStreetMap
tests/check.mjs      fast syntax and data checks
tests/smoke.mjs      drives the campus in headless Chrome
docs/                architecture notes and screenshots
```

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code is organised.

## Development

```bash
node tests/check.mjs
```

```bash
node tests/smoke.mjs
```

The smoke test needs Node 22 or newer and Chrome or Chromium. It checks that every building can be entered and its stairs climbed, that random walking never passes through walls, and that a goal can be scored. Add `--screenshots` to refresh the pictures above.

To rebuild the map data:

```bash
python3 tools/build_data.py
```

## Contributing

Issues and pull requests are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Licence and credits

- **Code:** [MIT](LICENSE).
- **Map data** (`data.js`): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), under the [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [DATA_LICENSE.md](DATA_LICENSE.md).
- **Libraries**, loaded from jsDelivr: [three.js](https://threejs.org/) (MIT), [N8AO](https://github.com/N8python/n8ao) (ISC), [postprocessing](https://github.com/pmndrs/postprocessing) (Zlib).
- **Font:** IBM Plex Sans (SIL Open Font License), from Google Fonts.

Names, logos and buildings of ITER and SOA University belong to their owners.
