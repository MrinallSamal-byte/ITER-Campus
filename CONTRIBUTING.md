# Contributing

Thanks for helping make the campus better.

## Good first contributions

- Correct a building: its shape, floor count, colour or name.
- Replace an approximate outline with a surveyed one (best done in OpenStreetMap).
- Match an interior to the real one.
- Improve performance on phones and older laptops.

## Setting up

```bash
git clone https://github.com/MrinallSamal-byte/ITER-Campus.git
cd ITER-Campus
python3 -m http.server 8000
```

Edit `index.html` and reload the page. There is no build step.
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for where things live.

## Before opening a pull request

1. Run `node tests/check.mjs`.
2. Run `node tests/smoke.mjs` if you changed movement, buildings or controls.
3. Try your change in a real browser, with a mouse and, if you can, on a phone.
4. Keep each pull request to one change, and say what you tested.

## Rules for content

- Only add photos, textures, models or sounds that you made yourself or that have an open licence
  which allows redistribution. Say where they came from.
- Do not trace or copy imagery from Google Maps or other services whose terms forbid it.
- Do not add personal data, real people's faces or names, or private details about the campus
  such as security arrangements.

By contributing you agree that your code is released under the MIT licence.
