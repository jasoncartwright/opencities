# Islamabad lessons

- **Faisal Mosque (`r12715128`):** OpenStreetMap's multipolygon relation already contains 25 detailed building parts (eight-sided tent hall and four 90 m minarets), while the relation's own `height` tag is `8` (the podium). Keeping `buildings/r12715128.json` without `sections` preserves OSM's 25-part geometry while correcting the `height` fact to 90 m.
- **Estimated heights:** Only 10 of 9,779 mapped buildings had recorded heights and 66 had floors, so most buildings are estimated. Saudi Pak Tower (`w23520214`) was estimated at 25.5 m and is 72 m.
- **No city border relation:** OpenStreetMap has no administrative boundary relation for Islamabad linked to `node/316440978`, so roaming transitions halfway into overlapping neighbors if neighboring maps are added later.
- **Terrain relief:** The Margalla Hills rise roughly 400 m above the plains at the north edge of the 4 km reach.
