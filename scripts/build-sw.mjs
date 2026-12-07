import fs from "node:fs/promises";
import path from "node:path";
const version = (await fs.readFile(".next/BUILD_ID", "utf8")).trim();
async function walk(dir) {
  return (
    await Promise.all(
      (await fs.readdir(dir, { withFileTypes: true })).map((entry) =>
        entry.isDirectory()
          ? walk(path.join(dir, entry.name))
          : path.join(dir, entry.name),
      ),
    )
  ).flat();
}
const assets = (await walk(".next/static"))
  .filter((p) => !/\.map$/.test(p))
  .map((p) => p.replace(".next/", "/_next/").split(path.sep).join("/"));
const pages = [
  "/",
  "/workout",
  "/workout/active",
  "/routines",
  "/exercises",
  "/history",
  "/progress",
  "/mobility",
  "/recovery",
  "/pelvic-floor",
  "/calendar",
  "/profile",
  "/settings",
  "/offline",
];
const icons = [
  "/icons/icon.svg",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/icons/apple-touch-icon.png",
  "/manifest.webmanifest",
  "/posters/exercise-placeholder.svg",
];
let source = await fs.readFile("src/lib/storage/sw-template.js", "utf8");
source = source
  .replace("__BUILD_VERSION__", JSON.stringify(version))
  .replace("__PRECACHE__", JSON.stringify([...pages, ...icons, ...assets]));
await fs.writeFile("public/sw.js", source);
console.log(
  `Service worker ${version}: ${pages.length} pages and ${assets.length + icons.length} assets.`,
);
