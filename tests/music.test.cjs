"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function player(songs = ["assets/song1.mp3", "assets/song2.mp3"]) {
  const elements = new Map();
  function element(id) {
    if (!elements.has(id)) {
      const node = new EventTarget();
      node.setAttribute = (key, value) => { node[key] = value; };
      node.toggleAttribute = (key, force) => { node[key] = force; };
      elements.set(id, node);
    }
    return elements.get(id);
  }

  const button = element("music-toggle");
  button.querySelector = element;
  const audio = element("background-music");
  const calls = [];
  audio.play = () => { audio.paused = false; calls.push(audio.src); return Promise.resolve(); };
  audio.pause = () => { audio.paused = true; calls.push("pause"); };
  const script = fs.readFileSync(path.join(__dirname, "../js/music.js"), "utf8");
  vm.runInNewContext(script, { window: { FLOWERS_PLAYLIST: songs }, document: { getElementById: element } });
  return { audio, button, calls, playIcon: element(".music-play"), pauseIcon: element(".music-pause"), previous: element("music-prev"), next: element("music-next"), label: element("music-label"), status: element("music-status") };
}

const click = (button) => button.dispatchEvent(new Event("click"));
const ended = (audio) => audio.dispatchEvent(new Event("ended"));

test("plays both songs in order, loops, and pauses/resumes the current song", () => {
  const { audio, button, calls, label } = player();
  assert.equal(label.textContent, "Play");
  assert.deepEqual(calls, []);
  click(button);
  assert.equal(label.textContent, "Pause");
  ended(audio);
  click(button);
  assert.equal(label.textContent, "Play");
  ended(audio); // Do not advance when paused.
  click(button);
  ended(audio);
  assert.deepEqual(calls, [
    "assets/song1.mp3",
    "assets/song2.mp3",
    "pause",
    "assets/song2.mp3",
    "assets/song1.mp3",
  ]);
});

test("a missing or invalid music file restores the play button", () => {
  const { audio, button, label, status } = player();
  click(button);
  audio.dispatchEvent(new Event("error"));
  assert.equal(label.textContent, "Play");
  assert.equal(status.textContent, "Cannot play song1.mp3");
});

test("a denied playback attempt restores the play button", async () => {
  const { audio, button, label, status } = player();
  audio.play = () => Promise.reject({ name: "NotAllowedError" });
  click(button);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(label.textContent, "Play");
  assert.equal(status.textContent, "Tap Play to start");
});


test("skips forward and backward across more than two songs, preserving pause", () => {
  const { audio, button, previous, next, calls, status } = player([
    "assets/song1.mp3", "assets/song2.mp3", "assets/song10.mp3",
  ]);
  click(previous);
  assert.equal(audio.src, "assets/song10.mp3");
  assert.equal(status.textContent, "");
  assert.deepEqual(calls, []);
  click(button);
  click(next);
  ended(audio);
  ended(audio);
  assert.deepEqual(calls, [
    "assets/song10.mp3", "assets/song1.mp3", "assets/song2.mp3", "assets/song10.mp3",
  ]);
  click(button);
  click(previous);
  assert.equal(audio.src, "assets/song2.mp3");
  assert.equal(calls.at(-1), "pause");
});

test("empty and single-track playlists have appropriate controls", () => {
  const empty = player([]);
  assert.equal(empty.button.disabled, true);
  assert.equal(empty.previous.disabled, true);
  assert.equal(empty.next.disabled, true);
  click(empty.button);
  assert.deepEqual(empty.calls, []);
  const one = player(["assets/song1.mp3"]);
  assert.equal(one.button.disabled, false);
  assert.equal(one.next.disabled, true);
  click(one.button);
  ended(one.audio);
  assert.deepEqual(one.calls, ["assets/song1.mp3", "assets/song1.mp3"]);
});


test("the visible SVG icon follows play, pause, and media events", () => {
  const { audio, button, playIcon, pauseIcon, status } = player();
  assert.equal(playIcon.hidden, false);
  assert.equal(pauseIcon.hidden, true);
  click(button);
  assert.equal(playIcon.hidden, true);
  assert.equal(pauseIcon.hidden, false);
  assert.equal(status.textContent, "");
  audio.dispatchEvent(new Event("playing"));
  audio.paused = true;
  audio.dispatchEvent(new Event("pause"));
  assert.equal(playIcon.hidden, false);
  assert.equal(pauseIcon.hidden, true);
  audio.paused = false;
  audio.dispatchEvent(new Event("playing"));
  assert.equal(playIcon.hidden, true);
  assert.equal(pauseIcon.hidden, false);
  click(button);
  assert.equal(playIcon.hidden, false);
  assert.equal(pauseIcon.hidden, true);
});


test("four songs play continuously in exact order, including queued pause during handoff", () => {
  const { audio, button, calls, label } = player(Array.from({length: 4}, (_, i) => "assets/song" + (i+1) + ".mp3"));
  click(button);
  audio.dispatchEvent(new Event("playing"));
  for (let i = 0; i < 4; i++) {
    ended(audio);
    audio.paused = true;
    audio.dispatchEvent(new Event("pause"));
    assert.equal(label.textContent, "Pause");
    audio.paused = false;
    audio.dispatchEvent(new Event("playing"));
  }
  assert.deepEqual(calls, [
    "assets/song1.mp3", "assets/song2.mp3", "assets/song3.mp3",
    "assets/song4.mp3", "assets/song1.mp3",
  ]);
});
