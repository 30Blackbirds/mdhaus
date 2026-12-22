// Writes the sample file names used by the unit tests. The seed is fixed, so the output is stable.
// Needs a checkout of https://github.com/30Blackbirds/rockfaker (not on npm):
//   ROCKFAKER=../rockfaker pnpm fixtures
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const SEED = 42;
const OUTPUT = "src/commands/fixtures/files.da.seed-42.json";

const source = resolve(process.env.ROCKFAKER ?? "../rockfaker", "src/index.ts");
const { createRockstarFaker } = await import(pathToFileURL(source).href);
const faker = createRockstarFaker({ locale: "da", seed: SEED });

function slug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

const files = Array.from({ length: 4 }, () => {
  const folder = slug(faker.band.album());
  return faker.band.setlist(6).map((song: string) => `${folder}/${slug(song)}.md`);
}).flat();

writeFileSync(OUTPUT, `${JSON.stringify([...new Set(files)], null, 2)}\n`);
