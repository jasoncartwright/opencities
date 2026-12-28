# What the Causeway Coast taught us

## Build it again

`npm run new` first, then these scripts in `site/scripts/art/`, in this order, each with `places/gb/causeway-coast`:

```sh
npm run new -- "Causeway Coast AONB, Northern Ireland" --name "Causeway Coast" --at "55.225,-6.535" --reach 15000 --near "55.2407,-6.5115" --mid "55.2085,-6.6500" --extract .cache/coast.osm.pbf --approved "https://github.com/william-wei-zhu/opencities/issues/639"
for s in causeway-ground causeway-shore the-organ giants-causeway dunluce-castle carrick-a-rede dark-hedges bushmills-distillery; do node site/scripts/art/$s.mjs places/gb/causeway-coast; done
```

- The map of the area came from [Slice OSM](https://slice.openstreetmap.us), with the box 55.06, -6.82 to 55.38, -6.24.
- `causeway-ground.mjs` always comes first. It gives the cliffs their finer ground, which `npm run new` throws away, and the other scripts stand their shapes on it.
- `dark-hedges.mjs` also plants its crowns in `trees.bin`, which `npm run new` makes again.
- A rebuild credits the coast's scan twice in `sources` in `place.json`, once for the ground and once for the models. Leave out the second one.
- Photos are kept from one build to the next. Delete `far.webp` to get them again after a change in `builder/ground.mjs`.

## Heights

- **The sea is the map's zero.** The shore is flat for hundreds of meters, so an error of a few decimeters moves the water's edge by many meters.
- Three open sources, all under the Open Government Licence: the coast's scan of 2021 (about 40 points in each square meter, and 200 m inland), the towns' scan of 2010, and the national survey's height every 10 m for the farms between them.
- The scan of 2021 comes from the same service as Belfast's, so `builder/belfast.mjs` reads both.

- **Finer ground costs a freeze.** The site cuts all of it in one go, so 3,400 fine squares stopped it for 0.2 s. With 2,400 squares of 4 m, that is 0.1 s, and the cliffs look the same.
- **The plane saw people.** The scan holds everyone who stood on the paths that day, as pale cones. So `coast-ground.mjs` takes only points that the scan calls ground or paving, and closes the gap under each person from its neighbors.
- **Where the scan met only water,** `causeway-ground.mjs` lays the ground flat under a model. Otherwise the map's own coarse heights stand up through it, as a green spike did beside Carrick-a-Rede.

## Walking

- **People start on the map's own ground, not on a model.** When a model stands more than 0.6 m above it there, they are pushed out of its whole outline, 80 m up the cliff. So the ground rises to just under the model at the spot named `START` in `causeway-patches.mjs`. Move `walk` in `place.json` with it.
- **The site draws the ground in flat triangles,** and the builder reads it more smoothly. The two differ by up to 0.8 m. Whatever has to lie right on it needs `groundOf` from `engine/hills.ts`. Don't draw a road of your own on it: even 10 cm above the ground, it hides people's shoes. The Dark Hedges use the map's own road.
- **A model's edge and the lowered ground under it must not overlap,** or a ditch opens between them, as at Dunluce's bridge. The ground stays true for the first meter and a half, and the model dives into it there.

## Shapes at the water's edge

- **The map's sea is painted, not deep.** Whatever part of a model lies under it shows through, as stairs and slivers. So `painted.mjs` cuts every shape at the height of the sea.
- **Two models that meet need the same rounding.** A model's spot is saved to about 10 cm, which opened a gap between the parts of the Causeway. `giants-causeway.mjs` counts from the saved spot instead.
- The shore under the columns has to lie lower than their feet, not at the scan's own height. Otherwise it stands up between them as pale triangles.
- A photo taken from above is a smear on a cliff. `coast-ground.mjs` draws bare basalt with upright columns there instead, and keeps the photo's color.
- **Columns:** the scan gives each stone its own height, and the photo its color. Their six sides and where one ends are made up, because neither shows the joints. The tallest and the wet ones by the sea come out right by themselves.

## Ruins

- Tracing a ruin's outline from the scan gave slanted, melted walls. Drawing each wall as a line, and reading only the height of its broken top from the scan, gave a castle. `ruins.mjs` does that.

## Trees with a shape of their own

- For the Dark Hedges the script draws only trunks and branches. The leaves are the map's own trees at the same spots, so they get real leaves up close and cost nothing extra from afar. The map also draws a plain trunk under each crown, so ours goes around it, and stands exactly on the half meters that `trees.bin` counts in. `project` already rounds to those, so use `offset` from `around` for anything finer, or a second trunk shows beside ours. How wide and how crooked that plain trunk is depends on the tree's place in the list, so ours take the places where it is slim.

## Estimated

- The sides of the cliffs, the Causeway's joints, the net and ropes of the bridge, and the backs of the distillery's buildings.
- Every tree of the Dark Hedges: no open survey shows them. Only the road and the length of the rows are real.
- The windows of Dunluce Castle, after photos.
- The scan of 2010 is older than some of Bushmills' newer warehouses, so their heights are typical ones.

## Left out

- Ballycastle and Mussenden Temple don't fit: the map is as wide as one can be, 30 km.
