import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GENERATED_IMAGES } from '../data/businessData';
import {
  createCandleGlowTexture,
  createContactShadowTexture,
  createHistoricBrickTextures,
  createSteamParticleTexture,
  createTimberTexture,
  createTravertineBumpTexture,
} from './proceduralTextures';

export interface CameraKeyframe {
  progress: number;
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
  fov: number;
}

export interface SpaSceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  keyframes: CameraKeyframe[];
  update: (elapsedTime: number, scrollProgress: number, pointerX: number, pointerY: number, dt: number, isReducedMotion: boolean) => void;
  setChamberMood: (chamberId: string) => void;
  dispose: () => void;
}

// Pre-allocated scratch vectors (zero GC in render loop)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.8, -6);

export const SCENE_KEYFRAMES: CameraKeyframe[] = [
  // Scene 1: Cinematic Entrance — grand nave view of the candlelit vaulted 1883 bathhouse
  {
    progress: 0.0,
    position: new THREE.Vector3(0.0, 2.35, 7.6),
    lookAt: new THREE.Vector3(0.0, 1.55, -4.5),
    fov: 46,
  },
  // Scene 2: Enter the Wellness Space — glide forward down the cast-iron colonnade toward the skylit Tepidarium
  {
    progress: 0.25,
    position: new THREE.Vector3(-1.1, 1.95, 2.6),
    lookAt: new THREE.Vector3(0.35, 1.85, -8.5),
    fov: 44,
  },
  // Scene 3: Treatment Discovery — sweep laterally toward the private red wine alcove & linen massage sanctuary
  {
    progress: 0.5,
    position: new THREE.Vector3(2.65, 1.85, -1.6),
    lookAt: new THREE.Vector3(-3.8, 1.15, -5.4),
    fov: 43,
  },
  // Scene 4: Sensory Experience — intimate low water-level glide across candlelit ripples, steam & flowing linen
  {
    progress: 0.75,
    position: new THREE.Vector3(-0.25, 0.88, 0.6),
    lookAt: new THREE.Vector3(0.15, 0.72, -8.5),
    fov: 41,
  },
  // Scene 5: Final Conversion — elevated architectural pull-back revealing the full serene sanctuary
  {
    progress: 1.0,
    position: new THREE.Vector3(0.0, 3.25, 6.8),
    lookAt: new THREE.Vector3(0.0, 1.3, -5.0),
    fov: 48,
  },
];

/**
 * Builds an ornate multi-part 1883 cast-iron architectural column (7 distinct parts, bottom-center pivot).
 */
function buildCastIronColumn(
  ironMat: THREE.MeshStandardMaterial,
  bronzeAccentMat: THREE.MeshStandardMaterial,
  stoneMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  // 1. Stone pedestal plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.42, 0.72), stoneMat);
  plinth.position.y = 0.21;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  // 2. Iron base plate
  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), ironMat);
  basePlate.position.y = 0.48;
  group.add(basePlate);

  // 3. Lower torus molding
  const lowerTorus = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.055, 10, 20), bronzeAccentMat);
  lowerTorus.rotation.x = Math.PI / 2;
  lowerTorus.position.y = 0.58;
  group.add(lowerTorus);

  // 4. Primary tapered cast-iron shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.195, 4.4, 16), ironMat);
  shaft.position.y = 2.8;
  shaft.castShadow = true;
  shaft.receiveShadow = true;
  group.add(shaft);

  // 5. Necking collar ring
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.038, 8, 20), bronzeAccentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 4.92;
  group.add(collar);

  // 6. Flared capital bell
  const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.17, 0.34, 16), ironMat);
  capital.position.y = 5.14;
  group.add(capital);

  // 7. Top abacus slab supporting timber beams
  const abacus = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.68), ironMat);
  abacus.position.y = 5.38;
  group.add(abacus);

  return group;
}

/**
 * Builds a carved monolithic red wine soaking tub + bronze water spout + warm stone steps (6 parts).
 */
function buildWineRitualAlcove(
  darkStoneMat: THREE.MeshStandardMaterial,
  bronzeMat: THREE.MeshStandardMaterial,
  travertineMat: THREE.MeshStandardMaterial,
  contactMat: THREE.MeshBasicMaterial
): THREE.Group {
  const group = new THREE.Group();

  // Grounding contact shadow
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 24), contactMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.018;
  group.add(shadowDisc);

  // Travertine stepped dais
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.46, 0.16, 28), travertineMat);
  dais.position.y = 0.08;
  dais.receiveShadow = true;
  group.add(dais);

  // Sculpted monolithic carved basin via LatheGeometry
  const points = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.74, 0.02),
    new THREE.Vector2(0.95, 0.34),
    new THREE.Vector2(1.02, 0.72),
    new THREE.Vector2(0.92, 0.78),
    new THREE.Vector2(0.84, 0.72),
    new THREE.Vector2(0.74, 0.2),
    new THREE.Vector2(0.0, 0.16),
  ];
  const tubGeo = new THREE.LatheGeometry(points, 32);
  const tub = new THREE.Mesh(tubGeo, darkStoneMat);
  tub.position.y = 0.16;
  tub.scale.set(1.18, 1.0, 0.88);
  tub.castShadow = true;
  tub.receiveShadow = true;
  group.add(tub);

  // Rich burgundy wine bath liquid surface
  const wineMat = new THREE.MeshPhysicalMaterial({
    color: 0x4a0e19,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const wineSurface = new THREE.Mesh(new THREE.CircleGeometry(0.86, 28), wineMat);
  wineSurface.rotation.x = -Math.PI / 2;
  wineSurface.scale.set(1.15, 0.85, 1.0);
  wineSurface.position.y = 0.8;
  group.add(wineSurface);

  // Curved bronze freestanding spout via TubeGeometry
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.12, 0.16, 0),
    new THREE.Vector3(-1.12, 1.05, 0),
    new THREE.Vector3(-0.96, 1.24, 0),
    new THREE.Vector3(-0.68, 1.18, 0),
  ]);
  const spout = new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 18, 0.032, 10, false), bronzeMat);
  group.add(spout);

  // Brass valve wheel
  const valve = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 16), bronzeMat);
  valve.position.set(-1.12, 0.82, 0.08);
  group.add(valve);

  return group;
}

/**
 * Builds a minimalist timber-and-linen massage treatment plinth + ceramic vessels (7 parts).
 */
function buildMassageSuitePlinth(
  timberMat: THREE.MeshStandardMaterial,
  linenMat: THREE.MeshStandardMaterial,
  bronzeMat: THREE.MeshStandardMaterial,
  contactMat: THREE.MeshBasicMaterial
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.3), contactMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  group.add(shadow);

  // Timber base plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.48, 0.82), timberMat);
  base.position.y = 0.24;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Cushion mattress
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.96), linenMat);
  mattress.position.y = 0.57;
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  group.add(mattress);

  // Draped linen overhang
  const drape = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 1.0), linenMat);
  drape.position.set(0.28, 0.45, 0);
  group.add(drape);

  // Cylindrical neck bolster
  const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.68, 16), linenMat);
  bolster.rotation.x = Math.PI / 2;
  bolster.position.set(-0.78, 0.72, 0);
  group.add(bolster);

  // Side travertine console with botanical oil vessels
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.62, 0.85), timberMat);
  consoleBase.position.set(0, 0.31, -1.08);
  group.add(consoleBase);

  const amberGlassMat = new THREE.MeshStandardMaterial({
    color: 0x6b3e1a,
    roughness: 0.18,
    metalness: 0.25,
  });
  const bottle1 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.18, 12), amberGlassMat);
  bottle1.position.set(-0.05, 0.71, -1.16);
  group.add(bottle1);

  const bottle2 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 12), bronzeMat);
  bottle2.position.set(0.08, 0.69, -1.04);
  group.add(bottle2);

  return group;
}

/**
 * Builds an extruded Roman brick arch wall segment framing a recessed candlelit niche.
 */
function buildRecessedArchWall(
  brickMat: THREE.MeshStandardMaterial,
  stoneMat: THREE.MeshStandardMaterial,
  width: number,
  height: number
): THREE.Group {
  const group = new THREE.Group();

  const outerShape = new THREE.Shape();
  outerShape.moveTo(-width / 2, 0);
  outerShape.lineTo(width / 2, 0);
  outerShape.lineTo(width / 2, height);
  outerShape.lineTo(-width / 2, height);
  outerShape.closePath();

  const archRadius = width * 0.32;
  const springY = height * 0.46;
  const hole = new THREE.Path();
  hole.moveTo(-archRadius, 0.65);
  hole.lineTo(-archRadius, springY);
  hole.absarc(0, springY, archRadius, Math.PI, 0, true);
  hole.lineTo(archRadius, 0.65);
  hole.closePath();
  outerShape.holes.push(hole);

  const extrudeGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.65,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 18,
  });
  const frontWall = new THREE.Mesh(extrudeGeo, brickMat);
  frontWall.position.z = -0.32;
  frontWall.receiveShadow = true;
  group.add(frontWall);

  // Back wall closing the alcove niche
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.18), brickMat);
  backWall.position.set(0, height / 2, -0.45);
  backWall.receiveShadow = true;
  group.add(backWall);

  // Honed travertine candle ledge inside the arch
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(archRadius * 2.15, 0.12, 0.56), stoneMat);
  ledge.position.set(0, 0.66, -0.08);
  group.add(ledge);

  return group;
}

export function createSpaScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  isMobile: boolean
): SpaSceneHandle {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x1f1914);
  scene.fog = new THREE.FogExp2(0x1f1914, 0.022);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 0.1, 80);
  camera.position.copy(SCENE_KEYFRAMES[0].position);
  camera.lookAt(SCENE_KEYFRAMES[0].lookAt);
  _currentLook.copy(SCENE_KEYFRAMES[0].lookAt);

  // Mandatory Studio Environment Reflection (RoomEnvironment on every device)
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.75;
  pmremGenerator.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const { map: brickMap, bumpMap: brickBump } = createHistoricBrickTextures(maxAniso);
  brickMap.repeat.set(3, 2);
  brickBump.repeat.set(3, 2);

  const travertineBump = createTravertineBumpTexture(maxAniso);
  travertineBump.repeat.set(4, 6);

  const timberMap = createTimberTexture(maxAniso);
  timberMap.repeat.set(2, 1);

  const contactTex = createContactShadowTexture();
  const steamTex = createSteamParticleTexture();
  const candleGlowTex = createCandleGlowTexture();

  // Load generated honed travertine tile albedo (local hosted asset, zero 404)
  const textureLoader = new THREE.TextureLoader();
  const travertineAlbedo = textureLoader.load(GENERATED_IMAGES.travertineTex);
  travertineAlbedo.colorSpace = THREE.SRGBColorSpace;
  travertineAlbedo.wrapS = travertineAlbedo.wrapT = THREE.RepeatWrapping;
  travertineAlbedo.repeat.set(4, 6);
  travertineAlbedo.anisotropy = maxAniso;

  // PBR Materials (moody candlelit 1883 masonry & honed travertine; calibrated roughness contrast >= 0.25)
  const travertineMat = new THREE.MeshStandardMaterial({
    color: 0xcabca8,
    map: travertineAlbedo,
    bumpMap: travertineBump,
    bumpScale: 0.025,
    roughness: 0.58,
    metalness: 0.04,
  });

  const brickMat = new THREE.MeshStandardMaterial({
    color: 0x9c7b66,
    map: brickMap,
    bumpMap: brickBump,
    bumpScale: 0.048,
    roughness: 0.9,
    metalness: 0.02,
  });

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x2c2926,
    roughness: 0.42,
    metalness: 0.84,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0xb08a5a,
    roughness: 0.25,
    metalness: 0.9,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: 0xa68c72,
    map: timberMap,
    roughness: 0.78,
    metalness: 0.05,
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x262422,
    bumpMap: travertineBump,
    bumpScale: 0.02,
    roughness: 0.48,
    metalness: 0.08,
  });

  const linenMat = new THREE.MeshStandardMaterial({
    color: 0xe9e1d2,
    roughness: 0.92,
    metalness: 0.0,
  });

  const contactMat = new THREE.MeshBasicMaterial({
    map: contactTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  // === 1. FLOOR & STEPPED THERMAL POOL ARCHITECTURE ===
  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 28), travertineMat);
  floorDeck.position.set(0, -0.2, -1);
  floorDeck.receiveShadow = true;
  scene.add(floorDeck);

  // Sunken dark stone thermal basin (offset on Y to prevent Z-fighting)
  const basinFloor = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.14, 15.2), darkStoneMat);
  basinFloor.position.set(0, -0.45, -2.5);
  scene.add(basinFloor);

  // Honed travertine pool coping ledges (left, right, front, back)
  const leftCoping = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 15.8), travertineMat);
  leftCoping.position.set(-3.05, 0.14, -2.5);
  leftCoping.receiveShadow = true;
  leftCoping.castShadow = true;
  scene.add(leftCoping);

  const rightCoping = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, 15.8), travertineMat);
  rightCoping.position.set(3.05, 0.14, -2.5);
  rightCoping.receiveShadow = true;
  rightCoping.castShadow = true;
  scene.add(rightCoping);

  const frontCoping = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.28, 0.68), travertineMat);
  frontCoping.position.set(0, 0.14, 5.25);
  frontCoping.receiveShadow = true;
  scene.add(frontCoping);

  const backCoping = new THREE.Mesh(new THREE.BoxGeometry(6.75, 0.28, 0.68), travertineMat);
  backCoping.position.set(0, 0.14, -10.25);
  backCoping.receiveShadow = true;
  scene.add(backCoping);

  // Submerged travertine entry steps at near end of pool
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.46), travertineMat);
    step.position.set(0, 0.03 - i * 0.13, 4.65 - i * 0.42);
    scene.add(step);
  }

  // === 2. CUSTOM GLSL THERMAL WATER SURFACE WITH RIPPLES & CANDLELIGHT REFLECTIONS ===
  const waterUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color(0x13221d) },
    uShallowColor: { value: new THREE.Color(0x2f4d41) },
    uGlowColor: { value: new THREE.Color(0xffbc6b) },
    uIntensity: { value: 1.35 },
  };

  const waterMat = new THREE.ShaderMaterial({
    uniforms: waterUniforms,
    transparent: true,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float r1 = sin(pos.x * 2.4 + uTime * 1.15) * 0.018;
        float r2 = cos(pos.y * 1.9 - uTime * 0.92) * 0.016;
        float distCenter = length(pos.xy * vec2(0.7, 0.45));
        float ring = sin(distCenter * 7.5 - uTime * 1.8) * 0.014 * exp(-distCenter * 0.25);
        float h = r1 + r2 + ring;
        pos.z += h;
        vWave = h;
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uGlowColor;
      uniform float uIntensity;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vWave;

      void main() {
        // Compute perturbed normal for specular candlelight shimmer
        float nx = cos(vWorldPos.x * 2.4 + uTime * 1.15) * 0.22 + sin((vWorldPos.x + vWorldPos.z) * 3.1 - uTime * 1.3) * 0.12;
        float nz = -sin(vWorldPos.z * 1.9 - uTime * 0.92) * 0.22 + cos((vWorldPos.x - vWorldPos.z) * 2.7 + uTime * 1.1) * 0.12;
        vec3 N = normalize(vec3(nx, 1.0, nz));
        vec3 V = normalize(cameraPosition - vWorldPos);

        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

        // Edge candlelight reflection bands along left/right stone ledges & back niche
        float edgeGlow = smoothstep(0.32, 0.0, vUv.x) + smoothstep(0.68, 1.0, vUv.x) + smoothstep(0.78, 1.0, vUv.y) * 0.8;
        float rippleSpec = pow(max(dot(reflect(-normalize(vec3(0.2, 0.9, -0.35)), N), V), 0.0), 28.0);
        float shimmer = 0.5 + 0.5 * sin(vWorldPos.z * 3.6 + uTime * 2.1 + vWorldPos.x * 2.0);

        vec3 base = mix(uDeepColor, uShallowColor, fresnel * 0.78 + clamp(vWave * 14.0 + 0.45, 0.0, 1.0) * 0.34);
        vec3 candleReflect = uGlowColor * (edgeGlow * (0.42 + 0.32 * shimmer) + rippleSpec * 0.95) * uIntensity;

        // Soft skylight reflection patch near the far Tepidarium end
        float skyPatch = smoothstep(0.45, 0.92, vUv.y) * smoothstep(0.48, 0.10, abs(vUv.x - 0.5));
        vec3 skyTint = vec3(0.68, 0.66, 0.60) * skyPatch * (0.34 + 0.28 * fresnel);

        vec3 finalColor = base + candleReflect + skyTint;
        gl_FragColor = vec4(finalColor, 0.95);
      }
    `,
  });

  const waterSegs = isMobile ? 28 : 52;
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.55, 15.0, waterSegs, waterSegs), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, 0.09, -2.5);
  scene.add(waterMesh);

  // === 3. 1883 HISTORIC BRICK ARCH WALLS, COLONNADE & SKYLIT VAULT ===
  const backArch = buildRecessedArchWall(brickMat, travertineMat, 9.2, 6.2);
  backArch.position.set(0, 0, -12.6);
  scene.add(backArch);

  // Flanking masonry wing walls sealing the back corners completely
  const backWingLeft = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.2, 0.7), brickMat);
  backWingLeft.position.set(-6.2, 3.1, -12.7);
  backWingLeft.receiveShadow = true;
  scene.add(backWingLeft);

  const backWingRight = new THREE.Mesh(new THREE.BoxGeometry(3.6, 6.2, 0.7), brickMat);
  backWingRight.position.set(6.2, 3.1, -12.7);
  backWingRight.receiveShadow = true;
  scene.add(backWingRight);

  // Left and Right historic brick perimeter walls with recessed arched bays
  for (let i = 0; i < 3; i++) {
    const zPos = 4.2 - i * 7.4;
    const leftArch = buildRecessedArchWall(brickMat, travertineMat, 7.2, 6.2);
    leftArch.rotation.y = Math.PI / 2;
    leftArch.position.set(-7.6, 0, zPos);
    scene.add(leftArch);

    const rightArch = buildRecessedArchWall(brickMat, travertineMat, 7.2, 6.2);
    rightArch.rotation.y = -Math.PI / 2;
    rightArch.position.set(7.6, 0, zPos);
    scene.add(rightArch);
  }

  // Cast-iron colonnade flanking the thermal bath
  const columnZPositions = [4.4, -0.6, -5.6, -10.2];
  for (const zPos of columnZPositions) {
    const leftCol = buildCastIronColumn(ironMat, bronzeMat, travertineMat);
    leftCol.position.set(-3.7, 0, zPos);
    scene.add(leftCol);

    const rightCol = buildCastIronColumn(ironMat, bronzeMat, travertineMat);
    rightCol.position.set(3.7, 0, zPos);
    scene.add(rightCol);

    // Overhead heavy timber crossbeam linking each pair of cast-iron columns
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.42, 0.44), timberMat);
    beam.position.set(0, 5.66, zPos);
    scene.add(beam);
  }

  // Longitudinal timber rafters & industrial Tepidarium skylight bay
  for (const xPos of [-3.7, 3.7]) {
    const longBeam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 24.5), timberMat);
    longBeam.position.set(xPos, 5.62, -2.5);
    scene.add(longBeam);
  }

  // Vaulted ceiling dark brick canopy (open central skylight bay above Tepidarium)
  const ceilingLeft = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 25), brickMat);
  ceilingLeft.position.set(-5.2, 6.05, -2.5);
  scene.add(ceilingLeft);

  const ceilingRight = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 25), brickMat);
  ceilingRight.position.set(5.2, 6.05, -2.5);
  scene.add(ceilingRight);

  // Softly glowing industrial skylight glass frame over the far Tepidarium zone
  const skylightGlowMat = new THREE.MeshBasicMaterial({
    color: 0xf4ece0,
    transparent: true,
    opacity: 0.78,
  });
  const skylightPane = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 9.0), skylightGlowMat);
  skylightPane.rotation.x = Math.PI / 2;
  skylightPane.position.set(0, 6.02, -5.5);
  scene.add(skylightPane);

  // Subtle volumetric daylight shaft descending from the Tepidarium skylight
  const lightShaftMat = new THREE.MeshBasicMaterial({
    color: 0xf5e5cb,
    transparent: true,
    opacity: 0.028,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lightShaft = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.1, 5.8, 16, 1, true), lightShaftMat);
  lightShaft.position.set(0, 3.05, -5.5);
  scene.add(lightShaft);

  // Iron skylight mullions
  for (let i = -2; i <= 2; i++) {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 9.0), ironMat);
    mullion.position.set(i * 1.35, 5.95, -5.5);
    scene.add(mullion);
  }

  // === 4. TREATMENT DISCOVERY ALCOVES (WINE RITUAL TUB & MASSAGE SANCTUARY) ===
  const wineAlcove = buildWineRitualAlcove(darkStoneMat, bronzeMat, travertineMat, contactMat);
  wineAlcove.position.set(-5.4, 0, -5.6);
  scene.add(wineAlcove);

  const massageSuite = buildMassageSuitePlinth(timberMat, linenMat, bronzeMat, contactMat);
  massageSuite.position.set(5.55, 0, -3.4);
  massageSuite.rotation.y = -Math.PI / 2;
  scene.add(massageSuite);

  // === 5. SOFT FLOWING SHEER LINEN CURTAIN (VERTEX WAVE SHADER) ===
  const fabricUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xe5dac7) },
  };
  const fabricMat = new THREE.ShaderMaterial({
    uniforms: fabricUniforms,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vFold;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float weight = 1.0 - uv.y; // Pinned at top rail, flows freely toward floor
        float sway = sin(pos.x * 2.8 + uTime * 1.1) * 0.14 * weight
                   + cos(pos.y * 1.4 - uTime * 0.85) * 0.08 * weight;
        pos.z += sway;
        vFold = sway;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vFold;

      void main() {
        float shade = 0.84 + vFold * 1.2 + (1.0 - vUv.y) * 0.08;
        float alpha = 0.34 * smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
        gl_FragColor = vec4(uColor * shade, alpha);
      }
    `,
  });

  const curtainLeft = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.9, 14, 18), fabricMat);
  curtainLeft.position.set(-3.7, 2.85, -3.1);
  curtainLeft.rotation.y = Math.PI / 2;
  scene.add(curtainLeft);

  const curtainRight = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.9, 14, 18), fabricMat);
  curtainRight.position.set(3.7, 2.85, -3.1);
  curtainRight.rotation.y = -Math.PI / 2;
  scene.add(curtainRight);

  // === 6. INSTANCED BEESWAX PILLAR CANDLES + FLICKERING FLAMES ===
  const candlePositions: Array<[number, number, number, number]> = [];
  // Pool coping edges (left & right)
  for (let i = 0; i < 12; i++) {
    const z = 4.5 - i * 1.28;
    candlePositions.push([-3.05, 0.28, z, 0.22 + (i % 3) * 0.09]);
    candlePositions.push([3.05, 0.28, z, 0.26 + ((i + 1) % 3) * 0.08]);
  }
  // Back arched niche ledge
  for (let i = -3; i <= 3; i++) {
    candlePositions.push([i * 0.56, 0.72, -12.48, 0.24 + (Math.abs(i) % 2) * 0.1]);
  }
  // Wine ritual alcove cluster
  candlePositions.push(
    [-4.35, 0.16, -4.75, 0.28],
    [-4.55, 0.16, -4.45, 0.19],
    [-6.25, 0.16, -4.95, 0.24],
    [-6.4, 0.16, -6.2, 0.31]
  );

  const candleBodyGeo = new THREE.CylinderGeometry(0.055, 0.06, 1.0, 10);
  const candleBodyMat = new THREE.MeshStandardMaterial({
    color: 0xebd8b8,
    roughness: 0.5,
    metalness: 0.0,
    emissive: 0x6b3e12,
    emissiveIntensity: 0.55,
  });
  const candleInstanced = new THREE.InstancedMesh(candleBodyGeo, candleBodyMat, candlePositions.length);

  const flameGeo = new THREE.ConeGeometry(0.032, 0.11, 8);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd78a });
  const flameInstanced = new THREE.InstancedMesh(flameGeo, flameMat, candlePositions.length);

  // Soft Gaussian radial glow sprites (replaces hard spheres for authentic candlelight aura)
  const glowPositions = new Float32Array(candlePositions.length * 3);

  const dummy = new THREE.Object3D();
  candlePositions.forEach(([x, y, z, h], idx) => {
    dummy.position.set(x, y + h * 0.5, z);
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    candleInstanced.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(x, y + h + 0.055, z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flameInstanced.setMatrixAt(idx, dummy.matrix);

    glowPositions[idx * 3] = x;
    glowPositions[idx * 3 + 1] = y + h + 0.07;
    glowPositions[idx * 3 + 2] = z;
  });
  candleInstanced.computeBoundingSphere();
  flameInstanced.computeBoundingSphere();
  scene.add(candleInstanced);
  scene.add(flameInstanced);

  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPositions, 3));
  const glowMat = new THREE.PointsMaterial({
    map: candleGlowTex,
    size: 0.65,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const candleGlowPoints = new THREE.Points(glowGeo, glowMat);
  scene.add(candleGlowPoints);

  // === 7. RISING ATMOSPHERIC THERMAL STEAM PARTICLES ===
  const steamCount = isMobile ? 42 : 75;
  const steamPositions = new Float32Array(steamCount * 3);
  const steamPhases = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) {
    steamPositions[i * 3] = (Math.random() - 0.5) * 5.2;
    steamPositions[i * 3 + 1] = 0.25 + Math.random() * 2.8;
    steamPositions[i * 3 + 2] = 4.2 - Math.random() * 13.5;
    steamPhases[i] = Math.random() * Math.PI * 2;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));
  const steamMat = new THREE.PointsMaterial({
    map: steamTex,
    size: isMobile ? 1.9 : 2.3,
    transparent: true,
    opacity: 0.26,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  scene.add(steamPoints);

  // === 8. WARM / COOL BALANCED ARCHITECTURAL LIGHTING RIG (Three.js physical units) ===
  const hemiLight = new THREE.HemisphereLight(0xe2d3bd, 0x3d2e22, 0.88);
  scene.add(hemiLight);

  // Key skylight directional light (sole shadow caster, tight frustum)
  const keyLight = new THREE.DirectionalLight(0xffe8c8, 1.55);
  keyLight.position.set(2.2, 9.2, -2.5);
  keyLight.target.position.set(0, 0, -4.5);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -9;
    keyLight.shadow.camera.right = 9;
    keyLight.shadow.camera.top = 12;
    keyLight.shadow.camera.bottom = -12;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);
  scene.add(keyLight.target);

  // Gentle sculpting front-fill directional light
  const fillLight = new THREE.DirectionalLight(0xd9be96, 0.52);
  fillLight.position.set(-4.5, 4.5, 9.5);
  fillLight.target.position.set(0, 1.2, -3.5);
  scene.add(fillLight);
  scene.add(fillLight.target);

  // Capped 5 warm amber candlelight PointLights (calibrated candela, unshadowed for high FPS)
  const candleLights: THREE.PointLight[] = [
    new THREE.PointLight(0xffa952, 22, 16, 1.5),
    new THREE.PointLight(0xffa952, 22, 16, 1.5),
    new THREE.PointLight(0xff9e44, 28, 18, 1.45),
    new THREE.PointLight(0xffb15c, 22, 15, 1.5),
    new THREE.PointLight(0xffa64d, 20, 15, 1.5),
  ];
  candleLights[0].position.set(-2.9, 1.25, 2.2);
  candleLights[1].position.set(2.9, 1.25, -2.6);
  candleLights[2].position.set(0.0, 1.85, -10.8);
  candleLights[3].position.set(-5.0, 1.5, -5.2); // Wine alcove glow
  candleLights[4].position.set(4.9, 1.65, -3.2); // Massage sanctuary glow
  candleLights.forEach((l) => scene.add(l));

  // Pre-warm shaders on hardware GPU (skip on software WebGL)
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let targetWaterTint = new THREE.Color(0x1f3028);
  let targetGlowTint = new THREE.Color(0xd8a25e);

  function setChamberMood(chamberId: string) {
    switch (chamberId) {
      case 'caldarium':
        targetWaterTint = new THREE.Color(0x3a241b);
        targetGlowTint = new THREE.Color(0xe69f54);
        break;
      case 'frigidarium':
        targetWaterTint = new THREE.Color(0x182e36);
        targetGlowTint = new THREE.Color(0x9cb9bf);
        break;
      case 'flotarium':
        targetWaterTint = new THREE.Color(0x1b2b26);
        targetGlowTint = new THREE.Color(0xc9a56e);
        break;
      case 'vaporium':
        targetWaterTint = new THREE.Color(0x2d3430);
        targetGlowTint = new THREE.Color(0xd9c29c);
        break;
      default:
        targetWaterTint = new THREE.Color(0x1f3028);
        targetGlowTint = new THREE.Color(0xd8a25e);
        break;
    }
  }

  function sampleKeyframes(progress: number) {
    const clamped = THREE.MathUtils.clamp(progress, 0, 1);
    let idx = 0;
    for (let i = 0; i < SCENE_KEYFRAMES.length - 1; i++) {
      if (clamped >= SCENE_KEYFRAMES[i].progress) {
        idx = i;
      }
    }
    const a = SCENE_KEYFRAMES[idx];
    const b = SCENE_KEYFRAMES[Math.min(idx + 1, SCENE_KEYFRAMES.length - 1)];
    const span = Math.max(0.0001, b.progress - a.progress);
    const localT = THREE.MathUtils.smoothstep((clamped - a.progress) / span, 0, 1);

    _targetPos.lerpVectors(a.position, b.position, localT);
    _targetLook.lerpVectors(a.lookAt, b.lookAt, localT);
    const targetFov = THREE.MathUtils.lerp(a.fov, b.fov, localT);
    return targetFov;
  }

  function update(
    elapsedTime: number,
    scrollProgress: number,
    pointerX: number,
    pointerY: number,
    dt: number,
    isReducedMotion: boolean
  ) {
    const safeDt = Math.min(dt, 0.1);
    const motionScale = isReducedMotion ? 0.08 : 1.0;

    // Update shaders
    waterUniforms.uTime.value = elapsedTime * motionScale;
    waterUniforms.uShallowColor.value.lerp(targetWaterTint, Math.min(1, safeDt * 2.5));
    waterUniforms.uGlowColor.value.lerp(targetGlowTint, Math.min(1, safeDt * 2.5));
    fabricUniforms.uTime.value = elapsedTime * motionScale;

    // Gentle organic candlelight flicker
    for (let i = 0; i < candleLights.length; i++) {
      const baseIntensity = i === 2 ? 28 : i === 4 ? 20 : 22;
      const flicker =
        isReducedMotion
          ? 0
          : Math.sin(elapsedTime * (3.2 + i * 0.7) + i * 1.9) * 1.6 +
            Math.cos(elapsedTime * (5.1 + i * 0.5)) * 0.8;
      candleLights[i].intensity = baseIntensity + flicker;
    }

    // Rising atmospheric thermal steam drift
    if (!isReducedMotion) {
      const posAttr = steamGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        arr[i * 3 + 1] += safeDt * 0.22;
        arr[i * 3] += Math.sin(elapsedTime * 0.5 + steamPhases[i]) * safeDt * 0.08;
        if (arr[i * 3 + 1] > 3.6) {
          arr[i * 3 + 1] = 0.22;
          arr[i * 3] = (Math.sin(i * 12.9898 + elapsedTime) * 0.5) * 4.8;
        }
      }
      posAttr.needsUpdate = true;
    }

    // Scrubbed camera target + subtle atmospheric breathing & pointer parallax
    const targetFov = sampleKeyframes(scrollProgress);
    const driftX = isReducedMotion ? 0 : Math.sin(elapsedTime * 0.35) * 0.12 + pointerX * 0.28;
    const driftY = isReducedMotion ? 0 : Math.cos(elapsedTime * 0.28) * 0.06 + pointerY * 0.14;
    _targetPos.x += driftX;
    _targetPos.y += driftY;

    const dampFactor = isReducedMotion ? 1.0 : 1 - Math.exp(-6.5 * safeDt);
    camera.position.lerp(_targetPos, dampFactor);
    _currentLook.lerp(_targetLook, dampFactor);
    camera.lookAt(_currentLook);

    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, dampFactor);
      camera.updateProjectionMatrix();
    }
  }

  function dispose() {
    scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
    envTexture.dispose();
    brickMap.dispose();
    brickBump.dispose();
    travertineBump.dispose();
    travertineAlbedo.dispose();
    timberMap.dispose();
    contactTex.dispose();
    steamTex.dispose();
    candleGlowTex.dispose();
  }

  return {
    scene,
    camera,
    keyframes: SCENE_KEYFRAMES,
    update,
    setChamberMood,
    dispose,
  };
}
