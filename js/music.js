(() => {
  "use strict";

  const songs = Array.isArray(window.FLOWERS_PLAYLIST)
    ? window.FLOWERS_PLAYLIST : [];
  const audio = document.getElementById("background-music");
  const button = document.getElementById("music-toggle");
  const previous = document.getElementById("music-prev");
  const next = document.getElementById("music-next");
  const label = document.getElementById("music-label");
  const status = document.getElementById("music-status");
  const playIcon = button.querySelector(".music-play");
  const pauseIcon = button.querySelector(".music-pause");
  let track = 0;
  let loaded = false;
  let requested = false;
  let attempt = 0;
  let message = "";

  function render() {
    const action = requested ? "Pause" : "Play";
    label.textContent = action;
    button.setAttribute("aria-label", action + " music");
    button.title = action + " music";
    // SVG elements do not reflect the HTML hidden property. Set the attribute.
    playIcon.toggleAttribute("hidden", requested);
    pauseIcon.toggleAttribute("hidden", !requested);
    button.disabled = songs.length === 0;
    previous.disabled = next.disabled = songs.length < 2;
    status.textContent = message || (songs.length ? "" : "No music added");
  }

  function load() {
    audio.src = songs[track];
    loaded = true;
  }

  function stopWithMessage(text) {
    requested = false;
    attempt += 1;
    audio.pause();
    message = text;
    render();
  }

  function play() {
    const thisAttempt = ++attempt;
    audio.play().catch((error) => {
      if (thisAttempt !== attempt || !requested) return;
      stopWithMessage(error.name === "NotAllowedError"
        ? "Tap Play to start"
        : "Music unavailable");
    });
  }

  function skip(direction) {
    if (!songs.length) return;
    attempt += 1;
    message = "";
    track = (track + direction + songs.length) % songs.length;
    load();
    render();
    if (requested) play();
  }

  button.addEventListener("click", () => {
    if (!songs.length) return;
    message = "";
    if (requested) {
      requested = false;
      attempt += 1;
      audio.pause();
      render();
      return;
    }

    requested = true;
    if (!loaded || audio.error) load();
    render();
    play();
  });

  previous.addEventListener("click", () => skip(-1));
  next.addEventListener("click", () => skip(1));

  // Keep the icon in sync when media is paused or resumed outside our buttons.
  audio.addEventListener("playing", () => {
    if (audio.paused) return;
    requested = true;
    message = "";
    render();
  });
  audio.addEventListener("pause", () => {
    if (!audio.paused || audio.ended || !requested) return;
    requested = false;
    attempt += 1;
    render();
  });

  audio.addEventListener("ended", () => {
    if (requested) skip(1);
  });

  audio.addEventListener("error", () => {
    if (requested) stopWithMessage("Music unavailable");
  });

  render();
})();
