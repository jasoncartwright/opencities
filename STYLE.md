# How OpenCities looks

Every city should feel like part of the same map. These are the shared standards. You can improve them for everyone by changing the engine.

- **Realistic, not cartoonish.** Warm afternoon daylight, real shadows and natural colors.
- **True proportions.** Never stretch a building to make it stand out.
- **Local materials.** Each place has a style in `packages/opencities/src/engine/styles.ts` with its typical wall, roof, ground and street colors. Brick towns should look like brick towns.
- **Calm colors.** Use the color of the material in soft daylight. Save strong colors for buildings that really have them.
- **Shapes before details.** Get the height, setbacks and roof right first. The viewer adds windows.
- **Roofs people can read.** A pitched roof has rows of tiles, or seams when it is pale metal, with a ridge, a gutter and eaves that reach past the wall. The viewer draws them on every pitched roof, and they fade with distance. Floors stop at the gutter, and a gable has its own small windows.
- **Enough, not more.** Most buildings need 1 to 10 sections. Famous ones may need 40.
- **No ads or logos** on buildings. Names belong in the facts. The one exception is a place where the signs themselves are the landmark, such as the Las Vegas Strip: its real names may be drawn there in ordinary fonts, never with a logo.
- **Fast.** A city should open on a phone and move smoothly.
