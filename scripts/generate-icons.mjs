import fs from "node:fs/promises";
import sharp from "sharp";
const source = await fs.readFile("public/icons/icon.svg");
await Promise.all(
  [
    [192, "icon-192.png"],
    [512, "icon-512.png"],
    [512, "maskable-512.png"],
    [180, "apple-touch-icon.png"],
  ].map(([size, name]) =>
    sharp(source).resize(size, size).png().toFile(`public/icons/${name}`),
  ),
);
