---
name: draw-artwork
description: Draws or changes the pictures and styles of Deep Harness - portholes, characters, icons, ports, props, the ocean, colors and layout. Use it for changes to js/icons.js, js/cast.js, js/scenes.js, js/ocean.js or css/game.css, and when something looks wrong.
---

# Draw or restyle

1. Read [docs/artwork.md](../../../docs/artwork.md): the look, the palette, the drawing helpers and where each kind of
   picture lives.
2. Take a picture of the screen as it is now, so that you can compare: `npm run look -- <screen> --size desktop,phone`.
3. Run `npm run look -- gallery` and look for something to reuse before you draw anything new.
4. Make the change and take the same pictures again. Open them: check overlaps, cut texts, contrast, and whether the
   drawing still reads at its real size.
5. Run `npm test` (every drawing must be well formed) and `npm run test:browser` (nothing may leave the window or cover a
   button).
6. If a picture of the README changed, run `npm run look -- --readme`.
