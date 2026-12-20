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

const motion = document.querySelector(".motion");
const scene = document.querySelector(".scene");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let paused = reduced.matches;
let visible = false;

function updateMotion() {
  scene.classList.toggle("playing", !paused && visible && !document.hidden);
  motion.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
  motion.querySelector("path").setAttribute("d", paused ? "M6 4l8 5-8 5z" : "M6 4v10m6-10v10");
  motion.hidden = false;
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
