import * as THREE from 'three';
import { VRButton } from 'three/addons/webxr/VRButton.js';

// ------------------------------------------------------------------
// Basic setup
// ------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 60, 400);

const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.xr.enabled = true;
document.body.appendChild(renderer.domElement);

document.getElementById('vrButtonContainer').appendChild(VRButton.createButton(renderer));

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ------------------------------------------------------------------
// Lighting
// ------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x4a7043, 1.0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff2cc, 1.2);
sunLight.position.set(100, 150, 50);
scene.add(sunLight);

// ------------------------------------------------------------------
// Ground (rolling terrain-ish plane)
// ------------------------------------------------------------------
const groundGeo = new THREE.PlaneGeometry(2000, 2000, 100, 100);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const y = Math.sin(x * 0.01) * 6 + Math.cos(z * 0.015) * 6;
  posAttr.setY(i, y - 40);
}
groundGeo.computeVertexNormals();
const groundMat = new THREE.MeshStandardMaterial({ color: 0x4a7043, flatShading: true });
const ground = new THREE.Mesh(groundGeo, groundMat);
scene.add(ground);

// ------------------------------------------------------------------
// Clouds (simple low-poly puffs)
// ------------------------------------------------------------------
function makeCloud() {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, opacity: 0.9, transparent: true });
  const puffCount = 3 + Math.floor(Math.random() * 3);
  for (let i = 0; i < puffCount; i++) {
    const geo = new THREE.IcosahedronGeometry(4 + Math.random() * 3, 0);
    const puff = new THREE.Mesh(geo, mat);
    puff.position.set((Math.random() - 0.5) * 12, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 8);
    group.add(puff);
  }
  return group;
}

for (let i = 0; i < 40; i++) {
  const cloud = makeCloud();
  cloud.position.set((Math.random() - 0.5) * 600, 30 + Math.random() * 80, (Math.random() - 0.5) * 600 - 100);
  scene.add(cloud);
}

// ------------------------------------------------------------------
// Plane (player craft) - procedural low-poly model
// ------------------------------------------------------------------
function createPlane() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, flatShading: true });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0x2d2d44, flatShading: true });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 8), bodyMat);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  const wingGeo = new THREE.BoxGeometry(3.2, 0.08, 0.7);
  const wing = new THREE.Mesh(wingGeo, accentMat);
  wing.position.z = 0.1;
  group.add(wing);

  const tailWingGeo = new THREE.BoxGeometry(1.2, 0.08, 0.4);
  const tailWing = new THREE.Mesh(tailWingGeo, accentMat);
  tailWing.position.set(0, 0, 1.15);
  group.add(tailWing);

  const finGeo = new THREE.BoxGeometry(0.08, 0.6, 0.5);
  const fin = new THREE.Mesh(finGeo, accentMat);
  fin.position.set(0, 0.3, 1.15);
  group.add(fin);

  group.scale.set(0.6, 0.6, 0.6);
  return group;
}

const plane = createPlane();
scene.add(plane);

// Rig holds the camera, follows the plane (third-person for desktop, first-person feel in VR)
const rig = new THREE.Group();
rig.add(camera);
scene.add(rig);

// ------------------------------------------------------------------
// Flight path & rings
// ------------------------------------------------------------------
const RING_COUNT = 30;
const rings = [];
const ringGroup = new THREE.Group();
scene.add(ringGroup);

function pathPoint(t) {
  // A winding path through the sky
  const x = Math.sin(t * 0.15) * 40;
  const y = 15 + Math.sin(t * 0.08) * 12;
  const z = -t * 22;
  return new THREE.Vector3(x, y, z);
}

const ringMat = new THREE.MeshStandardMaterial({
  color: 0xffd93d,
  emissive: 0xff9d00,
  emissiveIntensity: 0.5,
  flatShading: true
});

for (let i = 1; i <= RING_COUNT; i++) {
  const torusGeo = new THREE.TorusGeometry(6, 0.5, 8, 20);
  const torus = new THREE.Mesh(torusGeo, ringMat.clone());
  const p = pathPoint(i);
  torus.position.copy(p);
  const next = pathPoint(i + 1);
  torus.lookAt(next);
  ringGroup.add(torus);
  rings.push({ mesh: torus, passed: false });
}

// ------------------------------------------------------------------
// Game state
// ------------------------------------------------------------------
let started = false;
let score = 0;
let speed = 0.5;
const BASE_SPEED = 0.5;
const BOOST_SPEED = 1.1;

const planeState = {
  position: new THREE.Vector3(0, 15, 10),
  velocityDir: new THREE.Vector3(0, 0, -1),
  pitch: 0,
  roll: 0,
};

const keys = {};
window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

document.getElementById('startBtn').addEventListener('click', () => {
  document.getElementById('startScreen').style.display = 'none';
  document.getElementById('hud').classList.add('visible');
  started = true;
});

const scoreEl = document.getElementById('score');
const speedEl = document.getElementById('speed');

function updateHUD() {
  scoreEl.textContent = `Score: ${score}`;
  speedEl.textContent = `Speed: ${Math.round(speed * 100)}`;
}

// ------------------------------------------------------------------
// VR controller boost (right trigger)
// ------------------------------------------------------------------
function checkVRBoost() {
  const session = renderer.xr.getSession();
  if (!session) return false;
  for (const source of session.inputSources) {
    if (source.handedness === 'right' && source.gamepad) {
      const trigger = source.gamepad.buttons[0];
      if (trigger && trigger.pressed) return true;
    }
  }
  return false;
}

// ------------------------------------------------------------------
// Animation loop
// ------------------------------------------------------------------
const clock = new THREE.Clock();

function animate() {
  const delta = Math.min(clock.getDelta(), 0.1);

  if (started) {
    // Steering input
    let pitchInput = 0;
    let rollInput = 0;
    if (keys['KeyW']) pitchInput -= 1;
    if (keys['KeyS']) pitchInput += 1;
    if (keys['KeyA']) rollInput += 1;
    if (keys['KeyD']) rollInput -= 1;

    const boosting = keys['ShiftLeft'] || keys['ShiftRight'] || checkVRBoost();
    speed = THREE.MathUtils.lerp(speed, boosting ? BOOST_SPEED : BASE_SPEED, delta * 2);

    planeState.pitch = THREE.MathUtils.lerp(planeState.pitch, pitchInput * 0.5, delta * 3);
    planeState.roll = THREE.MathUtils.lerp(planeState.roll, rollInput * 0.7, delta * 3);

    // Build orientation quaternion from pitch/roll applied to forward-facing plane
    const euler = new THREE.Euler(planeState.pitch, 0, planeState.roll, 'XYZ');
    const quat = new THREE.Quaternion().setFromEuler(euler);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(quat);
    planeState.velocityDir.lerp(forward, delta * 2).normalize();

    planeState.position.addScaledVector(planeState.velocityDir, speed * delta * 30);

    // Keep the plane within reasonable altitude bounds
    planeState.position.y = THREE.MathUtils.clamp(planeState.position.y, 4, 90);

    plane.position.copy(planeState.position);
    plane.quaternion.copy(quat);
    plane.rotateX(Math.PI); // orient cone nose forward

    // Camera rig follows slightly behind & above the plane, looking ahead
    const camOffset = new THREE.Vector3(0, 1.6, 5).applyQuaternion(quat);
    rig.position.copy(planeState.position).add(camOffset);
    const lookTarget = planeState.position.clone().addScaledVector(planeState.velocityDir, 20);
    rig.lookAt(lookTarget);

    // Ring collision / scoring
    for (const ring of rings) {
      if (ring.passed) continue;
      const dist = ring.mesh.position.distanceTo(planeState.position);
      if (dist < 6) {
        ring.passed = true;
        score += 10;
        ring.mesh.material.emissiveIntensity = 2;
        ring.mesh.material.color.set(0x6bff8a);
      }
    }

    // Gentle ring pulse animation
    for (const ring of rings) {
      if (!ring.passed) {
        ring.mesh.rotation.z += delta * 0.3;
      }
    }

    updateHUD();
  }

  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);
