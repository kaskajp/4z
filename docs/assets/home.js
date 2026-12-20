const controls = document.querySelector(".controls");
const gallery = document.querySelector(".gallery");
const projects = [...gallery.children];

controls.hidden = false;
controls.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  for (const option of button.parentElement.children) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  if (button.dataset.view) {
    gallery.classList.toggle("list", button.dataset.view === "list");
    return;
  }
  const category = button.dataset.filter;
  for (const project of projects) {
    project.hidden = category !== "" && category !== project.dataset.category;
  }
  const count = projects.filter(project => !project.hidden).length;
  controls.querySelector("[role=status]").textContent = count + (count === 1 ? " project" : " projects");
});

function lakeAnimation(canvas) {
  const { width, height } = canvas;
  const context = canvas.getContext("2d");
  if (!context) return;
  const frame = context.createImageData(width, height);

  const moonX = 297;
  const windowsX = 437;
  const treeLineX = 394;

  // Index one cycle of each wave instead of evaluating four sines per pixel.
  const cycle = 1024;
  const sine = Float32Array.from({ length: cycle }, (_, i) => Math.sin(i * 2 * Math.PI / cycle));
  const mask = cycle - 1;
  const rows = Array.from({ length: height }, (_, y) => {
    const depth = y / height;
    return {
      distance: 45 * Math.log1p(depth * 4),
      spread: 10 + depth * 32,
      fade: Math.min(1, y / 6, (height - y) / 12)
    };
  });

  function render(time) {
    for (let y = 0; y < height; y++) {
      const { distance, spread, fade } = rows[y];
      const swell = distance * 112 - time * 220;
      const wind = distance * 223 - time * 340;
      const cross = distance * 339 + time * 398;
      const chop = distance * 407 - time * 548;
      for (let x = 0; x < width; x++) {
        const slope = sine[(swell + x * 7) & mask] * .52
          + sine[(wind - x * 13) & mask] * .31
          + sine[(cross + x * 23) & mask] * .22
          + sine[(chop + x * 4) & mask] * .16;

        const warm = x > treeLineX;
        const center = warm ? windowsX : moonX;
        const offset = (x - center) / spread;
        const light = 1 / (1 + offset * offset);
        const intensity = Math.min(1, Math.max(0, (light + slope - .6) * 2));
        const edge = warm ? Math.min(1, (x - treeLineX) / 28, (y - 6) / 9, (54 - y) / 9)
          : Math.min(1, x / 100, (treeLineX - x) / 54);
        const i = (y * width + x) * 4;
        frame.data[i] = warm ? 255 * intensity : 6 + 210 * intensity * intensity;
        frame.data[i + 1] = warm ? 42 + 156 * intensity : 52 + 203 * intensity;
        frame.data[i + 2] = warm ? 36 + 45 * intensity : 48 + 165 * intensity;
        frame.data[i + 3] = 215 * fade * edge * (warm ? .71 * light : light * .85 + .25 * Math.abs(slope));
      }
    }
    context.putImageData(frame, 0, 0);
  }

  const frameInterval = 1000 / 30;
  let elapsed = 0;
  let previous;
  let request;
  function tick(now) {
    request = requestAnimationFrame(tick);
    previous ??= now;
    const delta = now - previous;
    if (delta < frameInterval) return;
    const advance = delta - delta % frameInterval;
    previous += advance;
    elapsed += advance / 1000;
    render(elapsed);
  }

  return function setPlaying(playing) {
    cancelAnimationFrame(request);
    previous = undefined;
    if (playing) request = requestAnimationFrame(tick);
  };
}

const motion = document.querySelector(".motion");
const scene = document.querySelector(".scene");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let playLake;
let paused = reduced.matches;
let visible = false;

function updateMotion() {
  const playing = !paused && visible && !document.hidden;
  scene.classList.toggle("playing", playing);
  motion.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
  motion.querySelector("path").setAttribute("d", paused ? "M6 4l8 5-8 5z" : "M6 4v10m6-10v10");
  motion.hidden = false;
  if (playing) playLake ??= lakeAnimation(scene.querySelector(".ripples"));
  playLake?.(playing);
}

motion.addEventListener("click", () => {
  paused = !paused;
  updateMotion();
});
reduced.addEventListener("change", () => {
  paused = reduced.matches;
  updateMotion();
});
document.addEventListener("visibilitychange", updateMotion);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  updateMotion();
}).observe(scene);
