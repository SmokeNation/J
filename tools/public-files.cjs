"use strict";

const fs = require("node:fs");
const path = require("node:path");

// Publish only intentionally named songs, in numerical order.
const assets = path.resolve(__dirname, "..", "assets");
const musicFiles = fs.lstatSync(assets, { throwIfNoEntry: false })?.isDirectory()
  ? fs.readdirSync(assets)
      .filter((name) => /^song[1-9][0-9]*\.mp3$/i.test(name))
      .sort((a, b) => Number(a.slice(4, -4)) - Number(b.slice(4, -4)))
      .map((name) => "assets/" + name)
  : [];

// Only these files enter the public site. Keep development tools outside this list.
// Add your images, fonts, styles, or scripts here. Use paths from the project root.
// Remove an entry when you remove that file. Keep the notices for fonts you use.
module.exports = Object.freeze([
  "index.html",
  "notes.js",
  "styles.css",
  "js/app.js",
  "js/theme.js",
  "js/music.js",
  "js/playlist.js",
  ...musicFiles,
  "js/gardens.js",
  "js/garden.js",
  "js/canvas-renderer.js",
  "assets/Walkway-SemiBold.ttf",
  "assets/SpecialElite-Regular.ttf",
  "assets/flower.svg",
  "assets/LICENSE-SpecialElite.txt",
  "assets/LICENSE-Walkway.txt",
  "LICENSE",
  "THIRD_PARTY_NOTICES.md",
]);
