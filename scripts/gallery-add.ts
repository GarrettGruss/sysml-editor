import { galleryAdd } from "./gallery-lib";

// Usage: npx tsx scripts/gallery-add.ts <version> <case> <runDir> <reportPath>
// Copies a curated acceptance run into docs/gallery/<version>/<case>/. Refuses a document without SVG images
// or with image links that do not resolve.
const [version, caseName, runDir, reportPath] = process.argv.slice(2);
if (!version || !caseName || !runDir || !reportPath) {
  console.error("usage: gallery-add.ts <version> <case> <runDir> <reportPath>");
  process.exit(2);
}
galleryAdd(version, caseName, runDir, reportPath).then(
  (out) => console.log(`gallery: wrote ${out}`),
  (e: Error) => {
    console.error(`gallery-add: ${e.message}`);
    process.exit(1);
  },
);
