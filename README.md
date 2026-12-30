# Rust Rush

A free tower defense game for the browser. Build gadgets beside the belt, wire them together, and stop the runaway wind-up machines. Players can share bases, publish maps they draw, and compare scores.

Rust Rush is an original game: its name, characters, art, yards and sounds were made for it.

## Layout

- `site/` is the whole website: plain HTML, CSS and JavaScript with no build step
- `site/js/data.js` holds every gadget, machine, wave and yard, so balance changes happen there
- `site/js/engine.js` is the simulation; it runs without a browser
- `site/config.js` has the public Supabase address and publishable key. That key can only call the checked `rr_` functions
- `test/` has a local server, a balance bot and a check of the live database

## Run it locally

    node test/server.mjs

Then open http://localhost:4173. Shared items stay in memory there and never touch the live site.

## Publish

The `gh-pages` branch holds the contents of `site/`:

    git subtree push --prefix site origin gh-pages
