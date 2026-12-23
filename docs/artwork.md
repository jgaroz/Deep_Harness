# Artwork

Everything you see is drawn in code: SVG for characters, pictures and icons, a canvas for the ocean. There are no image
files in the game. To see all the drawings on one sheet, run `npm run look -- gallery` or open
[tools/gallery.html](../tools/gallery.html).

## The look

The world is made of cut paper. Keep to these rules, and new drawings will belong to it:

- **Flat shapes with one darker shade.** Give every object a base color and a second, darker shape on the side away from
  the light. No gradients, no blur, no texture.
- **Light comes from the upper left.** Glass and metal get one short white stroke there.
- **Big, simple outlines.** A picture has to be recognized at 60 px. If it needs a label, simplify it.
- **Ink, not black.** The darkest color is `#07313b`. The lightest is `#fffaf0`, not white.
- **One thing per picture,** in the middle, with the water of its zone behind it.
- **A joke is welcome** when it helps to remember the idea: the judge is a crab in a wig, and the thing that wants to
  trick Pip is an anglerfish whose lamp is a letter.

| Color           | Used for                                              |
| --------------- | ----------------------------------------------------- |
| Ink `#07313b`   | Outlines, text, dark glass                            |
| Foam `#fffaf0`  | Panels, light parts, highlights                       |
| Coral `#ff5a3c` | Pip's suit, main buttons, anything alive and important |
| Sun `#ffd166`   | Brass, lamps, frames, what is selected                |
| Teal `#0b6a72`  | Water, calm controls                                  |
| Mint `#8ff5dc`  | The core, what went well                              |

The same colors are variables at the top of `css/game.css`. Every zone adds its own water, from turquoise at the surface
to dark red at the bottom.

## The cast

| Who             | Function in `js/cast.js`   | What they stand for                                                    |
| --------------- | -------------------------- | ---------------------------------------------------------------------- |
| Pip             | `pip(mood, core, gear)`    | The agent. The light in the helmet is the model; the suit is the harness |
| Captain Walrus  | `captain(mood)`            | The human who approves, and who gets tired of being asked              |
| Judge Crab      | `crab(mood)`               | A model that grades other models                                       |
| The scouts      | `scout(0 to 3)`            | Subagents                                                              |
| The anglerfish  | `PROP.angler()` in scenes  | Hostile text that looks like an instruction                            |
| Pearl and urchin | `PROP.pearl`, `PROP.urchin` | A right answer and a mistake                                          |

Pip's moods are `idle`, `happy`, `think`, `alarm`, `star`, `dizzy` and `sleep`. `gear` goes from 0 to 5, one more piece
of harness for every finished zone: tool belt, air tank, lamp, drones, crown.

## Where to draw

### An icon

Add it to the list in `js/icons.js`: a name and its lines, on a square of 24 x 24. The helpers are `p` for a path, `o` for
a circle, `box` for a rectangle and `dot` for a filled point. Look first: more than eighty are there already.

An icon on a colored tile is a `badge`. Its color is computed from the name of the icon and from nothing else, so it can
never hint at the right answer.

### The porthole of a dive

Add it to `S` in `js/scenes.js` under the `id` of the dive, on a square of 200 x 200 that is shown as a circle: keep
everything important within 90 of the center. Start with `base(zone)`, which paints the water and the sea bed, and build
on it with the helpers at the top of the file:

| Helper                          | Draws                                             |
| ------------------------------- | ------------------------------------------------- |
| `f(path, color, opacity)`       | A filled shape                                    |
| `l(path, color, width)`         | A line with round ends                            |
| `o(x, y, r, color)`             | A circle                                          |
| `oo(x, y, r, color, width)`     | A ring                                            |
| `e(x, y, a, b, color)`          | An ellipse                                        |
| `r(x, y, w, h, radius, color)`  | A rectangle                                       |
| `t('rotate(20) ...', ...shapes)` | The same shapes, moved, turned or scaled         |
| `nest(svg, x, y, w, h)`         | A whole drawing, such as Pip, inside this one     |
| `bub([x, y, r], ...)`           | Bubbles                                           |

### The picture of a port

Add it to `BIN` in `js/scenes.js`, on a square of 72 x 72, light on a dark ground.

### The ocean

`js/ocean.js` draws the sky, the ship, the water, the walls, the places of every zone and the animals. Animals are placed
with `life(zone, down, across, speed, parallax, size, draw)`, with positions from 0 to 1 inside the zone. They are drawn
around the point 0,0 and look to the right.

## Rules the tests check

- Every drawing is well formed: quoted attributes, every tag closed, no missing value.
- No drawing has an `id`, because the same one can be on the page twice.
- No drawing loads anything from outside.
- A drawing either has a name for screen readers or is hidden from them.
- Every dive has its own picture.

## Look before you finish

1. Take the picture before and after: `npm run look -- <screen> --size desktop,laptop,phone,small`.
2. Look at it at its real size. A porthole is 118 px wide on the map, and smaller in the logbook.
3. Check it on the water of its own zone. What stands out at the surface can vanish in the trench.
4. If something moves, look at it once with reduced motion as well: it has to make sense without moving.
