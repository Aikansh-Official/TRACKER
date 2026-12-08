import {
  ACESFilmicToneMapping, DirectionalLight, Group, HemisphereLight, MathUtils,
  Mesh, MeshPhysicalMaterial, OrthographicCamera, PMREMGenerator,
  Scene, SphereGeometry, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { foldedShell } from './foldedShell.js';

const restingX = 0.48;
const restingY = -0.45;
const restingZ = 0.47;
const folds = [
  { low: -1.37, high: -0.59, phase: 0.28, lift: 1.12, bulge: 0.16 },
  { low: -0.40, high: 0.25, phase: 0.82, lift: 2.58, bulge: 0.31 },
  { low: 0.42, high: 1.08, phase: 0.35, lift: 4.26, bulge: 0.25 },
];

export function mountSculpture(root) {
  const viewport = root.querySelector('.sculpture-viewport');
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return undefined;

  const renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setClearColor(0x000000, 0);
  const scene = new Scene();
  const camera = new OrthographicCamera(-1.82, 1.82, 1.82, -1.82, 0.1, 22);
  camera.position.set(0, 0.10, 7);
  camera.lookAt(0, 0, 0);

  const room = new RoomEnvironment();
  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, 0.065);
  scene.environment = environment.texture;
  room.dispose();
  pmrem.dispose();

  scene.add(new HemisphereLight('#f3f2ff', '#5d3d65', 0.58));
  const key = new DirectionalLight('#fff5ff', 2.48);
  key.position.set(-4, 5, 1.5);
  const edge = new DirectionalLight('#d9e6ff', 1.36);
  edge.position.set(4, 0.9, -3);
  const bounce = new DirectionalLight('#f476a6', 0.70);
  bounce.position.set(2, -4, -1);
  scene.add(key, edge, bounce);

  const object = new Group();
  object.rotation.set(restingX, restingY, restingZ);
  scene.add(object);
  const shell = new MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.23, metalness: 0.10, clearcoat: 0.94,
    clearcoatRoughness: 0.17, envMapIntensity: 0.56,
  });
  const core = new MeshPhysicalMaterial({
    color: '#e74191', roughness: 0.31, metalness: 0.12,
    clearcoat: 0.8, envMapIntensity: 0.72,
  });
  const heart = new Mesh(new SphereGeometry(1.18, 64, 48), core);
  heart.scale.set(1.01, 0.98, 0.98);
  object.add(heart);
  for (const fold of folds) object.add(new Mesh(foldedShell(fold), shell));

  let pointer = null;
  let frame = 0;
  let release = 0;
  let startX = 0;
  let startY = 0;
  let dragX = 0;
  let dragY = 0;
  let pressed = 0;
  let ready = false;
  let lost = false;

  function draw() {
    if (lost) return;
    renderer.render(scene, camera);
    if (!ready) {
      ready = true;
      root.dataset.ready = 'true';
    }
  }

  function resize() {
    const size = viewport.clientWidth;
    if (!size || lost) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, size < 550 ? 1.6 : 1.35));
    renderer.setSize(size, size, false);
    draw();
  }

  function animate(now) {
    frame = 0;
    if (lost) return;
    const elapsed = release ? (now - release) / 1000 : 0;
    const holding = pointer !== null;
    const spring = holding ? 0 : Math.sin(elapsed * 24) * Math.exp(-5.6 * elapsed);
    const lean = holding ? 1 : Math.max(0, 1 - elapsed * 3) ** 2;
    const targetX = restingX + dragY * lean + spring * 0.065;
    const targetY = restingY + dragX * lean - spring * 0.045;
    const targetPress = holding ? 1 : -spring * 0.62;
    object.rotation.x = MathUtils.lerp(object.rotation.x, targetX, 0.31);
    object.rotation.y = MathUtils.lerp(object.rotation.y, targetY, 0.31);
    object.rotation.z = restingZ + spring * 0.04;
    object.position.y = spring * 0.115;
    pressed = MathUtils.lerp(pressed, targetPress, 0.29);
    object.scale.set(1 + pressed * 0.048, 1 - pressed * 0.082, 1 + pressed * 0.038);

    if (!holding && elapsed >= 0.91) {
      object.rotation.set(restingX, restingY, restingZ);
      object.position.y = 0;
      object.scale.setScalar(1);
    } else if (!holding || Math.abs(pressed - targetPress) > 0.001
      || Math.abs(object.rotation.x - targetX) + Math.abs(object.rotation.y - targetY) > 0.001) {
      frame = requestAnimationFrame(animate);
    }
    draw();
  }

  function wake() {
    if (!frame && !lost) frame = requestAnimationFrame(animate);
  }

  function onPress(event) {
    if (lost || !event.isPrimary || event.button !== 0 || pointer !== null) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    dragX = dragY = 0;
    canvas.setPointerCapture(pointer);
    root.dataset.pressed = 'true';
    wake();
  }

  function onDrag(event) {
    if (event.pointerId !== pointer) return;
    const scale = Math.max(viewport.clientWidth, 250);
    dragX = MathUtils.clamp((event.clientX - startX) * 2.5 / scale, -0.76, 0.76);
    dragY = MathUtils.clamp((event.clientY - startY) * 2.0 / scale, -0.58, 0.58);
    wake();
  }

  function onRelease(event) {
    if (event.pointerId !== pointer) return;
    pointer = null;
    release = performance.now();
    delete root.dataset.pressed;
    wake();
  }

  function onContextLost(event) {
    event.preventDefault();
    lost = true;
    pointer = null;
    pressed = 0;
    object.rotation.set(restingX, restingY, restingZ);
    object.position.y = 0;
    object.scale.setScalar(1);
    delete root.dataset.pressed;
    delete root.dataset.ready;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function onContextRestored() {
    lost = false;
    ready = false;
    resize();
  }

  const observer = new ResizeObserver(resize);
  const events = {
    pointerdown: onPress, pointermove: onDrag, pointerup: onRelease, pointercancel: onRelease,
    lostpointercapture: onRelease, webglcontextlost: onContextLost, webglcontextrestored: onContextRestored,
  };
  for (const [name, listener] of Object.entries(events)) canvas.addEventListener(name, listener);
  viewport.append(canvas);
  observer.observe(viewport);
  resize();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    for (const [name, listener] of Object.entries(events)) canvas.removeEventListener(name, listener);
    canvas.remove();
    delete root.dataset.ready;
    delete root.dataset.pressed;
    object.children.forEach(mesh => mesh.geometry.dispose());
    core.dispose();
    shell.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };
}
