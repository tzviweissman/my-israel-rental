# Saved products

One file per business, `<business-slug>.json`. Each item is the one master look of a product: the owner's own
photo and the traits a generated copy must keep. `scripts/hf.py` reads it when a gen script passes
`product="<business>/<item>"`: the photo goes in as Image 1 and the traits go into the prompt, so the product
looks the same in the film, the ads and the close-ups (memory "one look per product", page rules 3h.12).

Higgsfield's own "Elements" would do this inside Higgsfield, but its API cannot make one and only Kling 3.0 takes
them (docs.higgsfield.ai, read 24 Nov 2026). So the master lives here, in the repo, for every model.

```json
{
  "business": "Display name",
  "items": {
    "<item-slug>": {
      "name": "what the prompt calls it, e.g. Hot Poppers in their kraft paper bowl",
      "photo": "repo path to the owner's own photo (a close crop of this one item)",
      "view": "how the owner's photo is taken: from above, from the side, three-quarter, cut-out",
      "traits": "shape, size, colour, coating or texture, count, words on it; and what must never appear round it",
      "source": "where the photo came from and which mistake each trait guards against"
    }
  }
}
```

`view` matters whenever the picture asks for another angle than the photo's: without it an overhead photo
asked for "at step height" came back standing on its edge like a flat print (Boxed Israel, 30 Nov 2026). The
paid-request script adds a line keeping it on its base, and notes any item that has none.

**Another angle: make the angle first, then style it** (7 Dec 2026). An edit model keeps the camera of the photo
it is given. Asked to restyle an overhead photo as a three-quarter shot on a plinth, it kept the overhead view and
stood the box on its side (Boxed Israel, 1.28 credits redone). So when a picture needs another angle than the
owner's photo, make one picture first that changes only the angle, nothing else. Check it against the photo, save
it as its own item `<item>-angled` with its own `view`, and style every later picture from that item
(`boxed-israel.json` → `classic-angled` is the worked example). `hf.py` prints a note when a prompt asks an
overhead item for another angle. How premium product photos are set up (angle, light, set):
`docs/inspo/pinterest-product-photo-2026-12-07/README.md`.

Add an item the first time a product is generated, and add a trait every time a generation gets that product
wrong (`python scripts/hf.py verdict <file> redo "why"` records the mistake; the fix goes here).
Check one with `python scripts/hf.py product <business>/<item>`.
