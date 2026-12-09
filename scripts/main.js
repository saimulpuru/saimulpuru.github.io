const { projects, homeNarration } = window.PORTFOLIO_DATA;

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const projectContainer = document.querySelector("#projectStops");
const projectTemplate = document.querySelector("#projectTemplate");

function renderProjects() {
  const fragment = document.createDocumentFragment();

  projects.forEach((project) => {
    const node = projectTemplate.content.cloneNode(true);
    const section = node.querySelector(".project-stop");
    const card = node.querySelector(".project-card");
    const image = node.querySelector("img");
    const facade = node.querySelector(".video-facade");
    const tags = node.querySelector(".project-tags");
    const actions = node.querySelector(".project-actions");

    section.id = project.slug;
    section.dataset.title = project.shortTitle;
    section.dataset.label = `${project.number} / ${project.year}`;
    section.dataset.text = project.headline;
    section.dataset.narration = `${project.title}, ${project.year}. ${project.headline} ${project.description}`;
    const era = Number(project.year) >= 2025 ? "future" : Number(project.year) >= 2020 ? "transition" : "archive";
    section.dataset.era = era;
    card.dataset.era = era;

    card.setAttribute("aria-labelledby", `${project.slug}-title`);
    image.src = project.image;
    image.alt = project.imageAlt;
    facade.dataset.youtubeId = project.youtubeId;
    facade.setAttribute("aria-label", `Play video for ${project.title}`);
    node.querySelector(".project-number").textContent = `Project ${project.number} / ${project.year}`;
    const heading = node.querySelector("h2");
    heading.id = `${project.slug}-title`;
    heading.textContent = project.headline;
    node.querySelector(".project-description").textContent = project.description;

    project.tags.forEach((tag) => {
      const item = document.createElement("li");
      item.textContent = tag;
      tags.append(item);
    });

    project.links.forEach((link) => {
      const anchor = document.createElement("a");
      anchor.className = "action-link";
      anchor.href = link.url;
      anchor.target = "_blank";
      anchor.rel = "noreferrer";
      anchor.textContent = `${link.label} ↗`;
      actions.append(anchor);
    });

    fragment.append(node);
  });

  projectContainer.append(fragment);
}

renderProjects();

document.querySelectorAll(".video-facade").forEach((facade) => {
  facade.addEventListener("click", () => {
    const iframe = document.createElement("iframe");
    const title = facade.closest(".project-stop").dataset.title;
    iframe.src = `https://www.youtube-nocookie.com/embed/${facade.dataset.youtubeId}?autoplay=1&rel=0`;
    iframe.title = `${title} project video`;
    iframe.loading = "lazy";
    iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    facade.replaceWith(iframe);
  }, { once: true });
});

const sections = [...document.querySelectorAll(".stop")];
const chapter = document.querySelector("#chapter");
const chapterIndex = document.querySelector("#chapterIndex");
const chapterTitle = document.querySelector("#chapterTitle");
const chapterText = document.querySelector("#chapterText");
const progressBar = document.querySelector("#progressBar");
const narrationButton = document.querySelector("#narrationButton");
const narrationLabel = document.querySelector("#narrationLabel");
const distanceValue = document.querySelector("#distanceValue");
const projectsValue = document.querySelector("#projectsValue");

let targetProgress = 0;
let smoothProgress = 0;
let activeChapter = -1;
let navigationIndex = 0;
let narrationEnabled = false;
let narrationTimer = 0;
let distanceMeters = readSessionNumber("sai-scroll-distance");
const reachedProjects = new Set(readSessionArray("sai-projects-reached"));

function readSessionNumber(key) {
  try { return Number(sessionStorage.getItem(key)) || 0; } catch { return 0; }
}

function readSessionArray(key) {
  try { return JSON.parse(sessionStorage.getItem(key) || "[]"); } catch { return []; }
}

function writeSession(key, value) {
  try { sessionStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value)); } catch { /* local storage is optional */ }
}

function updateMetrics() {
  distanceValue.textContent = `${distanceMeters.toFixed(2)} m`;
  projectsValue.textContent = `${reachedProjects.size} / ${projects.length}`;
}

function addTravelPixels(pixels) {
  if (!Number.isFinite(pixels) || pixels <= 0) return;
  distanceMeters += pixels / 3779.527559;
  writeSession("sai-scroll-distance", String(distanceMeters));
  updateMetrics();
}

updateMetrics();

function scrollProgress() {
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  return maxScroll > 0 ? THREE.MathUtils.clamp(scrollY / maxScroll, 0, 1) : 0;
}

function mixChannel(from, to, amount) {
  return Math.round(from + (to - from) * amount);
}

function mixTriplet(from, to, amount) {
  return from.map((channel, index) => mixChannel(channel, to[index], amount)).join(" ");
}

function updateJourneyTheme(progress) {
  // Keep the homepage and recent-project half unmistakably cosmic. The pale
  // molecular world begins only after the midpoint of the journey.
  const micro = THREE.MathUtils.smoothstep(progress, 0.42, 0.97);
  const lightWorld = micro >= 0.48;
  const root = document.documentElement;
  root.style.setProperty("--world-progress", micro.toFixed(3));
  root.style.setProperty("--journey-bg", mixTriplet([5, 6, 13], [243, 241, 232], micro));
  // Do not interpolate foreground and background through the same middle grey:
  // that made the Red Thread stop disappear. Switch to the contrast-safe ink
  // palette at the midpoint while the environment itself continues smoothly.
  root.style.setProperty("--journey-ink", lightWorld ? "27 31 29" : "246 247 241");
  root.style.setProperty("--journey-panel", lightWorld ? "250 249 243" : "9 12 22");
  root.style.setProperty("--journey-line", lightWorld ? "43 54 51" : "220 226 236");
  root.style.setProperty("--journey-accent", mixTriplet([127, 158, 190], [49, 103, 104], micro));
  root.dataset.world = lightWorld ? "micro" : "macro";
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  if (themeMeta) themeMeta.content = lightWorld ? "#f3f1e8" : "#05060d";
}

function contactNarration() {
  return `You have reached the contact page. During this visit, you travelled approximately ${distanceMeters.toFixed(2)} metres by scrolling and reached ${reachedProjects.size} of ${projects.length} project spaces. This local preview does not store your I P address or location. You can download Sai's curriculum vitae, visit LinkedIn, browse the older work archive, or fly back home.`;
}

function narrationFor(index) {
  if (index === 0) return homeNarration;
  if (index === sections.length - 1) return contactNarration();
  return sections[index].dataset.narration || `${sections[index].dataset.title}. ${sections[index].dataset.text}`;
}

function preferredVoice() {
  const voices = speechSynthesis.getVoices();
  const english = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const preferredNames = [
    "Samantha", "Microsoft Aria Online", "Microsoft Zira", "Google UK English Female",
    "Karen", "Moira", "Tessa", "Veena", "Raveena", "Female"
  ];

  for (const name of preferredNames) {
    const match = english.find((voice) => voice.name.toLowerCase().includes(name.toLowerCase()));
    if (match) return match;
  }
  return english.find((voice) => /en-(gb|in|us)/i.test(voice.lang)) || english[0] || voices[0];
}

function speakCurrentSection() {
  if (!narrationEnabled || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(narrationFor(activeChapter < 0 ? 0 : activeChapter));
  const voice = preferredVoice();
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang || "en-GB";
  utterance.rate = 0.96;
  utterance.pitch = 1.03;
  speechSynthesis.speak(utterance);
}

function queueNarration() {
  clearTimeout(narrationTimer);
  if (narrationEnabled) narrationTimer = setTimeout(speakCurrentSection, reducedMotion ? 80 : 520);
}

if (!("speechSynthesis" in window)) {
  narrationButton.disabled = true;
  narrationButton.title = "Narration is not supported by this browser";
  narrationLabel.textContent = "Narration unavailable";
} else {
  speechSynthesis.getVoices();
  narrationButton.addEventListener("click", () => {
    narrationEnabled = !narrationEnabled;
    narrationButton.setAttribute("aria-pressed", String(narrationEnabled));
    narrationLabel.textContent = narrationEnabled ? "Narration on" : "Narration off";
    if (narrationEnabled) speakCurrentSection();
    else speechSynthesis.cancel();
  });
}

window.PORTFOLIO_NARRATION = {
  disable: () => {
    narrationEnabled = false;
    narrationButton.setAttribute("aria-pressed", "false");
    narrationLabel.textContent = "Narration off";
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  },
  isEnabled: () => narrationEnabled
};

function updateChapter(progress) {
  const next = THREE.MathUtils.clamp(Math.round(progress * (sections.length - 1)), 0, sections.length - 1);
  navigationIndex = next;
  chapter.classList.toggle("is-home", next === 0);
  if (next === activeChapter) return;

  activeChapter = next;
  document.documentElement.dataset.era = sections[next].dataset.era || "transition";
  if (next > 0 && next <= projects.length) {
    reachedProjects.add(next);
    writeSession("sai-projects-reached", [...reachedProjects]);
    updateMetrics();
  }

  const section = sections[next];
  chapter.classList.add("swap");
  setTimeout(() => {
    chapterIndex.textContent = section.dataset.label;
    chapterTitle.textContent = section.dataset.title;
    chapterText.textContent = section.dataset.text;
    chapter.classList.remove("swap");
  }, 140);
  queueNarration();
}

function syncScroll() {
  targetProgress = scrollProgress();
  if (progressBar) progressBar.style.transform = `scaleX(${targetProgress})`;
  updateJourneyTheme(targetProgress);
  updateChapter(targetProgress);
}

addEventListener("scroll", syncScroll, { passive: true });

function flyTo(index) {
  const safeIndex = THREE.MathUtils.clamp(index, 0, sections.length - 1);
  navigationIndex = safeIndex;
  sections[safeIndex].scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
}

function flyHome() {
  const root = document.documentElement;
  root.classList.add("flying-home");
  navigationIndex = 0;
  scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" });

  const restoreSnap = () => root.classList.remove("flying-home");
  if ("onscrollend" in window) addEventListener("scrollend", restoreSnap, { once: true });
  else setTimeout(restoreSnap, reducedMotion ? 80 : 2600);
}

document.querySelector("#globalHomeButton").addEventListener("click", flyHome);
document.querySelector("#contactHomeButton").addEventListener("click", flyHome);
document.querySelector("#globalContactButton").addEventListener("click", () => flyTo(sections.length - 1));

const modeStatus = document.querySelector("#modeStatus");
const modeMessages = {
  camera: "Review the gesture guide, then enable your front camera.",
  voice: "Review the voice guide, then enable your microphone.",
  lab: "EEG, IMU and connected sensor inputs are coming soon."
};

document.querySelectorAll(".mode-option").forEach((button) => {
  button.addEventListener("click", () => {
    const mode = button.dataset.mode;
    document.querySelectorAll(".mode-option").forEach((option) => {
      const selected = option.dataset.mode === mode;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-pressed", String(selected));
    });
    dispatchEvent(new CustomEvent("portfolio:mode-selected", { detail: { mode } }));
    if (mode === "scroll") {
      flyTo(1);
      return;
    }
    modeStatus.textContent = modeMessages[mode];
  });
});

window.PORTFOLIO_NAV = {
  next: () => flyTo(navigationIndex + 1),
  previous: () => flyTo(navigationIndex - 1),
  home: flyHome,
  currentIndex: () => navigationIndex,
  totalStops: sections.length
};

function normalizeWheel(event) {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * 16;
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * innerHeight;
  return event.deltaY;
}

function canScrollInside(target, direction) {
  const scrollable = target instanceof Element ? target.closest(".project-card, .contact-card") : null;
  if (!scrollable || scrollable.scrollHeight <= scrollable.clientHeight + 1) return false;
  if (direction > 0) return scrollable.scrollTop + scrollable.clientHeight < scrollable.scrollHeight - 1;
  return scrollable.scrollTop > 1;
}

let wheelTotal = 0;
let wheelLocked = false;
let wheelResetTimer = 0;

addEventListener("wheel", (event) => {
  const delta = normalizeWheel(event);
  addTravelPixels(Math.abs(delta));
  if (canScrollInside(event.target, delta)) return;

  event.preventDefault();
  clearTimeout(wheelResetTimer);
  wheelResetTimer = setTimeout(() => { wheelTotal = 0; }, 180);
  if (wheelLocked) return;
  wheelTotal += delta;
  if (Math.abs(wheelTotal) < 34) return;

  const direction = Math.sign(wheelTotal);
  wheelTotal = 0;
  wheelLocked = true;
  flyTo(navigationIndex + direction);
  setTimeout(() => { wheelLocked = false; }, reducedMotion ? 180 : 1300);
}, { passive: false });

let touchY = null;
addEventListener("touchstart", (event) => { touchY = event.touches[0]?.clientY ?? null; }, { passive: true });
addEventListener("touchmove", (event) => {
  const nextY = event.touches[0]?.clientY;
  if (touchY === null || nextY === undefined) return;
  addTravelPixels(Math.abs(nextY - touchY));
  touchY = nextY;
}, { passive: true });
addEventListener("touchend", () => { touchY = null; }, { passive: true });

addEventListener("keydown", (event) => {
  if (document.querySelector('[aria-modal="true"]:not([hidden])')) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  const tag = document.activeElement?.tagName;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(tag)) return;
  if (["ArrowDown", "PageDown"].includes(event.key)) {
    event.preventDefault();
    flyTo(navigationIndex + 1);
  } else if (["ArrowUp", "PageUp"].includes(event.key)) {
    event.preventDefault();
    flyTo(navigationIndex - 1);
  } else if (event.key === "Home") {
    event.preventDefault();
    flyHome();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && "speechSynthesis" in window) speechSynthesis.cancel();
});

// Three-dimensional journey -------------------------------------------------

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050510);
scene.fog = new THREE.FogExp2(0x050510, 0.026);
const macroBackground = new THREE.Color(0x05060d);
const microBackground = new THREE.Color(0xf3f1e8);

const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 220);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.45 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.prepend(renderer.domElement);

const hemisphereLight = new THREE.HemisphereLight(0x9b8cff, 0x120b25, 1.6);
scene.add(hemisphereLight);
const keyLight = new THREE.PointLight(0xd9ccff, 42, 36, 2);
scene.add(keyLight);

function makeRoutePoints(count) {
  const xPattern = [0, -3.4, 4.5, -4.8, 3.6, -5.2, 2.8, 0];
  const yPattern = [0.5, 1, 2, -0.8, 2.8, 0.6, -1.5, 0];
  return Array.from({ length: count }, (_, index) => {
    const x = xPattern[index] ?? Math.sin(index * 1.73) * 4.8;
    const y = yPattern[index] ?? Math.cos(index * 1.21) * 2.2;
    return new THREE.Vector3(x, y, 14 - index * 12.25);
  });
}

const routePoints = makeRoutePoints(sections.length);
const route = new THREE.CatmullRomCurve3(routePoints, false, "catmullrom", 0.46);

const routeMaterial = new THREE.MeshBasicMaterial({ color: 0x7f9eba, transparent: true, opacity: 0.22 });
scene.add(new THREE.Mesh(
  new THREE.TubeGeometry(route, Math.max(220, sections.length * 30), 0.018, 5, false),
  routeMaterial
));

const portalGroup = new THREE.Group();
const portalT = Math.min(0.065, 0.45 / sections.length);
const portalPosition = route.getPointAt(portalT);
const portalDirection = route.getTangentAt(portalT).normalize();
portalGroup.position.copy(portalPosition);
portalGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), portalDirection);
scene.add(portalGroup);

const portalUniforms = {
  uTime: { value: 0 },
  uColorA: { value: new THREE.Color(0x7c5cff) },
  uColorB: { value: new THREE.Color(0x54ddff) }
};

const vortex = new THREE.Mesh(
  new THREE.CircleGeometry(3.55, 96),
  new THREE.ShaderMaterial({
    uniforms: portalUniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 p = (vUv - 0.5) * 2.0;
        float radius = length(p);
        float angle = atan(p.y, p.x);
        float fade = 1.0 - smoothstep(0.68, 1.0, radius);
        float hollow = smoothstep(0.05, 0.28, radius);
        float spiral = 0.5 + 0.5 * sin(angle * 7.0 - radius * 20.0 + uTime * 1.7);
        float wisp = 0.5 + 0.5 * sin(angle * 3.0 + radius * 31.0 - uTime * 1.15);
        float rim = smoothstep(0.6, 0.8, radius) * (1.0 - smoothstep(0.82, 1.0, radius));
        float energy = (spiral * 0.42 + wisp * 0.2) * fade * hollow;
        vec3 color = mix(uColorA, uColorB, 0.5 + 0.5 * sin(angle * 2.0 + radius * 5.0 + uTime * 0.55));
        float alpha = clamp(energy * 0.68 + rim * 0.5, 0.0, 0.74);
        gl_FragColor = vec4(color * (energy + rim * 0.72), alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  })
);
vortex.position.z = 0.03;
portalGroup.add(vortex);

const portalRings = [];
for (let index = 0; index < 6; index += 1) {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.15 + index * 0.17, 0.022 + (index % 3) * 0.012, 8, 128),
    new THREE.MeshBasicMaterial({
      color: index % 2 ? 0x63dcff : 0x9a78ff,
      transparent: true,
      opacity: 0.34 + index * 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  ring.position.z = (index - 2.5) * 0.12;
  portalRings.push(ring);
  portalGroup.add(ring);
}

const dustGeometry = new THREE.BufferGeometry();
const dustPositions = new Float32Array(240 * 3);
for (let index = 0; index < 240; index += 1) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 2.6 + Math.random() * 2.25;
  dustPositions[index * 3] = Math.cos(angle) * radius;
  dustPositions[index * 3 + 1] = Math.sin(angle) * radius;
  dustPositions[index * 3 + 2] = (Math.random() - 0.5) * 1.5;
}
dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
const portalDust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
  color: 0xbcaaff,
  size: 0.055,
  transparent: true,
  opacity: 0.78,
  blending: THREE.AdditiveBlending,
  depthWrite: false
}));
portalGroup.add(portalDust);

const palette = [0x769bb5, 0x70aab0, 0x7f9ea6, 0x91a78e, 0xb09876, 0x9b735f, 0x587d7d];
const stationData = [...projects, { shortTitle: "Contact", year: "End" }];

function roundedRectanglePoints(width, height, radius, segments = 6) {
  const points = [];
  const corners = [
    [width / 2 - radius, height / 2 - radius, 0],
    [-width / 2 + radius, height / 2 - radius, Math.PI / 2],
    [-width / 2 + radius, -height / 2 + radius, Math.PI],
    [width / 2 - radius, -height / 2 + radius, Math.PI * 1.5]
  ];
  corners.forEach(([cx, cy, start]) => {
    for (let step = 0; step <= segments; step += 1) {
      const angle = start + (step / segments) * (Math.PI / 2);
      points.push(new THREE.Vector3(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, 0));
    }
  });
  return points;
}

function makeOutline(width, height, radius, color, opacity, z) {
  const geometry = new THREE.BufferGeometry().setFromPoints(roundedRectanglePoints(width, height, radius));
  const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
  const line = new THREE.LineLoop(geometry, material);
  line.position.z = z;
  return line;
}

function buildStation(index) {
  const stopIndex = index + 1;
  const t = stopIndex / (sections.length - 1);
  const cameraStop = route.getPointAt(t);
  const tangent = route.getTangentAt(Math.min(t + 0.002, 1)).normalize();
  const anchor = cameraStop.clone().add(tangent.clone().multiplyScalar(7.35));
  const color = new THREE.Color(palette[index % palette.length]);
  const group = new THREE.Group();
  group.position.copy(anchor);

  // The old circular gate and separate title plane are intentionally replaced
  // by one architectural frame. The live HTML project card occupies its centre,
  // so media, text and the 3D portal read as a single object.
  const outerOutline = makeOutline(8.55, 4.75, 0.28, color, 0.58, 0);
  const innerOutline = makeOutline(8.12, 4.34, 0.18, color, 0.25, -0.08);
  group.add(outerOutline, innerOutline);

  const portalSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(8.12, 4.34),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.035, side: THREE.DoubleSide, depthWrite: false })
  );
  portalSurface.position.z = -0.12;
  group.add(portalSurface);

  const frameMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.72 });
  const blocks = [];
  const blockPositions = [
    [-4.25, 2.34], [-2.85, 2.34], [2.85, 2.34], [4.25, 2.34],
    [-4.25, -2.34], [-2.85, -2.34], [2.85, -2.34], [4.25, -2.34]
  ];
  blockPositions.forEach(([x, y], blockIndex) => {
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), frameMaterial);
    block.position.set(x, y, blockIndex % 2 ? 0.08 : -0.03);
    block.scale.setScalar(blockIndex % 3 === 0 ? 1.45 : 0.82);
    blocks.push(block);
    group.add(block);
  });

  const light = new THREE.PointLight(color, 24, 20, 2);
  light.position.set(0, 1.8, 2.2);
  group.add(light);
  group.userData = {
    outlines: [outerOutline, innerOutline],
    blocks,
    surface: portalSurface,
    phase: index * 0.7,
    basePosition: anchor.clone()
  };

  scene.add(group);
  group.lookAt(cameraStop);
  return group;
}

const stations = stationData.map((_, index) => buildStation(index));

const starsGeometry = new THREE.BufferGeometry();
const starPositions = new Float32Array(1400 * 3);
for (let index = 0; index < 1400; index += 1) {
  starPositions[index * 3] = (Math.random() - 0.5) * 58;
  starPositions[index * 3 + 1] = (Math.random() - 0.5) * 34;
  starPositions[index * 3 + 2] = 22 - Math.random() * Math.max(112, sections.length * 15);
}
starsGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const stars = new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xd7e5ef, size: 0.075, transparent: true, opacity: 0.9, sizeAttenuation: true, depthWrite: false }));
scene.add(stars);

const brightStarGeometry = new THREE.BufferGeometry();
const brightStarPositions = new Float32Array(180 * 3);
for (let index = 0; index < 180; index += 1) {
  brightStarPositions[index * 3] = (Math.random() - 0.5) * 52;
  brightStarPositions[index * 3 + 1] = (Math.random() - 0.5) * 30;
  brightStarPositions[index * 3 + 2] = 18 - Math.random() * Math.max(106, sections.length * 14);
}
brightStarGeometry.setAttribute("position", new THREE.BufferAttribute(brightStarPositions, 3));
const brightStars = new THREE.Points(brightStarGeometry, new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.16,
  transparent: true,
  opacity: 0.86,
  blending: THREE.AdditiveBlending,
  depthWrite: false
}));
scene.add(brightStars);

const celestialGroup = new THREE.Group();
const celestialMaterials = [];

function celestialMaterial(parameters) {
  const material = new THREE.MeshStandardMaterial({ transparent: true, ...parameters });
  material.userData.baseOpacity = parameters.opacity ?? 1;
  celestialMaterials.push(material);
  return material;
}

function addPlanet({ t, offset, radius, color, wireColor, ring = false, moon = false }) {
  const world = new THREE.Group();
  world.position.copy(route.getPointAt(t)).add(new THREE.Vector3(...offset));

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 14),
    celestialMaterial({ color, roughness: 0.86, metalness: 0.02, opacity: 0.93 })
  );
  world.add(planet);

  const latitudeGrid = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.008, 18, 10),
    celestialMaterial({ color: wireColor, wireframe: true, opacity: 0.13, depthWrite: false })
  );
  world.add(latitudeGrid);

  let planetRing = null;
  if (ring) {
    planetRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.55, Math.max(0.022, radius * 0.028), 8, 112),
      celestialMaterial({ color: wireColor, emissive: wireColor, emissiveIntensity: 0.18, opacity: 0.48, roughness: 0.7 })
    );
    planetRing.rotation.x = 1.12;
    planetRing.rotation.z = 0.3;
    world.add(planetRing);
  }

  let satellite = null;
  if (moon) {
    satellite = new THREE.Group();
    const moonMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(radius * 0.18, 2),
      celestialMaterial({ color: 0xb9b7ad, roughness: 1, opacity: 0.86 })
    );
    moonMesh.position.x = radius * 2;
    satellite.add(moonMesh);
    world.add(satellite);
  }

  world.userData = {
    planet,
    latitudeGrid,
    planetRing,
    satellite,
    phase: t * 11,
    spin: 0.025 + t * 0.018,
    baseY: world.position.y
  };
  celestialGroup.add(world);
}

addPlanet({ t: 0.13, offset: [-6.8, 3.7, -1.2], radius: 1.75, color: 0x233e57, wireColor: 0x83a9bd, moon: true });
addPlanet({ t: 0.29, offset: [7.2, -2.7, -1.5], radius: 2.35, color: 0x4a3b46, wireColor: 0xc39aaa, ring: true });
addPlanet({ t: 0.45, offset: [-7.4, 2.8, -0.8], radius: 1.35, color: 0x304d48, wireColor: 0x8eb5a9, moon: true });
scene.add(celestialGroup);

// Molecular forms occupy the older half of the route. They fade in as the
// cosmic star field disappears, turning scale itself into part of the timeline.
const moleculeGroup = new THREE.Group();
const atomGeometry = new THREE.IcosahedronGeometry(0.12, 1);
const atomMaterials = [0x315f63, 0x9b654f, 0x77704f].map((color) => new THREE.MeshStandardMaterial({
  color,
  roughness: 0.78,
  metalness: 0.02,
  transparent: true,
  opacity: 0
}));
const bondMaterial = new THREE.LineBasicMaterial({ color: 0x415653, transparent: true, opacity: 0 });

function seededRandom(seed) {
  const value = Math.sin(seed * 9283.117) * 43758.5453;
  return value - Math.floor(value);
}

for (let moleculeIndex = 0; moleculeIndex < 34; moleculeIndex += 1) {
  const molecule = new THREE.Group();
  const center = new THREE.Vector3(
    (seededRandom(moleculeIndex + 1) - 0.5) * 27,
    (seededRandom(moleculeIndex + 41) - 0.5) * 18,
    -20 - seededRandom(moleculeIndex + 83) * Math.max(82, sections.length * 12)
  );
  molecule.position.copy(center);
  molecule.rotation.set(
    seededRandom(moleculeIndex + 121) * Math.PI,
    seededRandom(moleculeIndex + 151) * Math.PI,
    seededRandom(moleculeIndex + 181) * Math.PI
  );

  const centreAtom = new THREE.Mesh(atomGeometry, atomMaterials[moleculeIndex % atomMaterials.length]);
  centreAtom.scale.setScalar(1.12 + seededRandom(moleculeIndex + 211) * 0.8);
  molecule.add(centreAtom);

  const bondPoints = [];
  const satellites = 3 + (moleculeIndex % 3);
  for (let atomIndex = 0; atomIndex < satellites; atomIndex += 1) {
    const angle = (atomIndex / satellites) * Math.PI * 2 + seededRandom(moleculeIndex * 7 + atomIndex) * 0.6;
    const offset = new THREE.Vector3(
      Math.cos(angle),
      Math.sin(angle),
      (seededRandom(moleculeIndex * 11 + atomIndex + 1) - 0.5) * 1.2
    ).normalize().multiplyScalar(0.48 + seededRandom(moleculeIndex * 13 + atomIndex + 2) * 0.34);
    const atom = new THREE.Mesh(atomGeometry, atomMaterials[(moleculeIndex + atomIndex + 1) % atomMaterials.length]);
    atom.position.copy(offset);
    atom.scale.setScalar(0.72 + seededRandom(moleculeIndex * 17 + atomIndex + 3) * 0.5);
    molecule.add(atom);
    bondPoints.push(new THREE.Vector3(), offset);
  }
  molecule.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(bondPoints), bondMaterial));
  molecule.userData.spin = 0.035 + seededRandom(moleculeIndex + 241) * 0.055;
  moleculeGroup.add(molecule);
}
scene.add(moleculeGroup);

const clock = new THREE.Clock();
const up = new THREE.Vector3(0, 1, 0);
const lookTarget = new THREE.Vector3();
const cameraPosition = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);
  const time = clock.getElapsedTime();
  // 0.028 is roughly half the earlier interpolation speed, producing a slower
  // fly-through while each scroll gesture remains locked to one project stop.
  smoothProgress += (targetProgress - smoothProgress) * (reducedMotion ? 1 : 0.028);
  const microProgress = THREE.MathUtils.smoothstep(smoothProgress, 0.42, 0.97);

  scene.background.copy(macroBackground).lerp(microBackground, microProgress);
  scene.fog.color.copy(scene.background);
  scene.fog.density = THREE.MathUtils.lerp(0.026, 0.017, microProgress);
  renderer.toneMappingExposure = THREE.MathUtils.lerp(1.15, 0.92, microProgress);
  const macroVisibility = 1 - microProgress;
  stars.material.opacity = 0.9 * macroVisibility;
  brightStars.material.opacity = (0.72 + Math.sin(time * 0.72) * 0.12) * macroVisibility;
  celestialMaterials.forEach((material) => {
    material.opacity = material.userData.baseOpacity * macroVisibility;
  });
  routeMaterial.opacity = THREE.MathUtils.lerp(0.22, 0.12, microProgress);
  routeMaterial.color.copy(new THREE.Color(0x7f9eba)).lerp(new THREE.Color(0x496f70), microProgress);
  atomMaterials.forEach((material) => { material.opacity = microProgress * 0.82; });
  bondMaterial.opacity = microProgress * 0.42;
  hemisphereLight.color.copy(new THREE.Color(0x9b8cff)).lerp(new THREE.Color(0xd8ded3), microProgress);
  hemisphereLight.groundColor.copy(new THREE.Color(0x120b25)).lerp(new THREE.Color(0xb7b2a4), microProgress);

  route.getPointAt(smoothProgress, cameraPosition);
  camera.position.copy(cameraPosition);
  camera.position.y += Math.sin(time * 0.7) * (reducedMotion ? 0 : 0.025);
  const lookAhead = smoothProgress + 0.018;
  if (lookAhead <= 1) route.getPointAt(lookAhead, lookTarget);
  else lookTarget.copy(route.getPointAt(1)).add(route.getTangentAt(1).multiplyScalar(1.2));
  camera.up.lerp(up, 0.08);
  camera.lookAt(lookTarget);
  keyLight.position.copy(camera.position).add(new THREE.Vector3(0, 2, 2));

  const portalTime = reducedMotion ? 0 : time;
  portalUniforms.uTime.value = portalTime;
  vortex.rotation.z = portalTime * 0.035;
  portalRings.forEach((ring, index) => {
    ring.rotation.z = portalTime * (index % 2 ? -0.09 : 0.07) + index * 0.42;
    ring.material.opacity = 0.33 + index * 0.05 + Math.sin(portalTime * 1.25 + index) * 0.08;
  });
  portalDust.rotation.z = portalTime * -0.055;
  portalGroup.scale.setScalar(1 + Math.sin(portalTime * 0.9) * 0.012);
  stars.rotation.y = time * 0.0018;
  stars.rotation.x = Math.sin(time * 0.06) * 0.003;
  stars.position.x = Math.sin(time * 0.08) * 0.12;
  brightStars.rotation.y = time * -0.003;
  brightStars.position.y = Math.sin(time * 0.11) * 0.09;
  celestialGroup.children.forEach((world, index) => {
    world.userData.planet.rotation.y = time * world.userData.spin;
    world.userData.latitudeGrid.rotation.y = time * world.userData.spin * 0.72;
    if (world.userData.planetRing) world.userData.planetRing.rotation.z = 0.3 + Math.sin(time * 0.12 + index) * 0.045;
    if (world.userData.satellite) world.userData.satellite.rotation.y = time * (0.08 + index * 0.015);
    world.position.y = world.userData.baseY + Math.sin(time * 0.13 + world.userData.phase) * (reducedMotion ? 0 : 0.09);
  });
  moleculeGroup.children.forEach((molecule, index) => {
    const drift = reducedMotion ? 0 : molecule.userData.spin;
    molecule.rotation.y += drift * 0.006;
    molecule.rotation.x += drift * 0.0025;
    molecule.position.y += Math.sin(time * 0.28 + index) * (reducedMotion ? 0 : 0.00045);
  });

  stations.forEach((station, stationIndex) => {
    station.position.copy(station.userData.basePosition);
    station.position.y += Math.sin(time * 0.16 + station.userData.phase) * (reducedMotion ? 0 : 0.045);
    station.position.x += Math.cos(time * 0.11 + station.userData.phase) * (reducedMotion ? 0 : 0.022);
    station.scale.setScalar(1 + Math.sin(time * 0.2 + station.userData.phase) * (reducedMotion ? 0 : 0.0035));
    station.userData.blocks.forEach((block, blockIndex) => {
      block.rotation.x = time * 0.35 + blockIndex;
      block.rotation.y = time * 0.25 + stationIndex;
    });
    station.userData.outlines[0].material.opacity = 0.5 + Math.sin(time * 0.85 + station.userData.phase) * 0.08;
    station.userData.outlines[1].material.opacity = 0.2 + Math.sin(time * 0.64 + station.userData.phase) * 0.05;
    station.userData.surface.material.opacity = 0.025 + Math.sin(time * 0.5 + station.userData.phase) * 0.008;
  });

  renderer.render(scene, camera);
}

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.45 : 1.75));
  renderer.setSize(innerWidth, innerHeight);
  syncScroll();
});

syncScroll();
animate();
