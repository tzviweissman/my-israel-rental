# Brief: her three tray photos extended to the screen's shape (rules 3c.12, 8.7)

Why: the home page opens on a full-screen picture (3h.1), and her photos are 3:4 portraits. They are never cropped or
zoomed: each is padded (scrollcraft/starter/extend_photo.py) and only the padded part is filled by the API, then her own
pixels are pasted back over it unchanged (SIFT aligned, feathered seam).

| photo | what it is (from a close look) | wide 16:9 | tall 9:16 |
|---|---|---|---|
| p03 | two braided challahs (sesame, everything) on parchment on a dark tray, a grey counter and fridge door at the left edge | photo at the right; the left is more grey counter and parchment, plain | photo at the top; below, more dark tray and parchment |
| p10 | twelve powdered sugar doughnuts on parchment in a foil tray | photo at the right; the left is plain parchment and counter | photo at the top; below, plain parchment |
| p24 | a cookie cake piped "Happy Birthday Uri & Dovid" in an open white box on a dark table | photo at the right; the left is more of the dark table | photo at the top; below, more of the dark table |

Kept: everything inside her photo. Changed: only the padded area, which must be plain background (no extra challah,
doughnuts, cookies, boxes, hands, text). Words sit on that plain part. No idealising words in the prompt.

Model: Higgsfield API `marketing-studio/image/sunburst` (GPT Image 2.6), 2k, the padded canvas as the one image. Price
read with get_cost on 16 Nov 2026: 0.25 credits each, six pictures.

Check after: each result beside the canvas, piece by piece (added copies, 9 Nov rule); extend_photo.py paste refuses a
result that moved or resized her photo; brightness.py on each.
