// Babylon.js 3D viewer (Nike By You uses Babylon.js for its "Gemini" 3D builder).
// Renders the procedurally built guard with a clear-coat PBR material on a light studio backdrop,
// only re-rendering when something changes.
// Deep imports keep the bundle to the parts of Babylon this viewer uses (tree shaking).
import { Engine } from "@babylonjs/core/Engines/engine";
import { Scene } from "@babylonjs/core/scene";
import { ArcRotateCamera } from "@babylonjs/core/Cameras/arcRotateCamera";
import { Vector3 } from "@babylonjs/core/Maths/math.vector";
import { Color3, Color4 } from "@babylonjs/core/Maths/math.color";
import { DirectionalLight } from "@babylonjs/core/Lights/directionalLight";
import { HemisphericLight } from "@babylonjs/core/Lights/hemisphericLight";
import { Mesh } from "@babylonjs/core/Meshes/mesh";
import { CreateGround } from "@babylonjs/core/Meshes/Builders/groundBuilder";
import { VertexData } from "@babylonjs/core/Meshes/mesh.vertexData";
import { TransformNode } from "@babylonjs/core/Meshes/transformNode";
import { PBRMaterial } from "@babylonjs/core/Materials/PBR/pbrMaterial";
import { StandardMaterial } from "@babylonjs/core/Materials/standardMaterial";
import { ImageProcessingConfiguration } from "@babylonjs/core/Materials/imageProcessingConfiguration";
import { DynamicTexture } from "@babylonjs/core/Materials/Textures/dynamicTexture";
import { RawCubeTexture } from "@babylonjs/core/Materials/Textures/rawCubeTexture";
import { Texture } from "@babylonjs/core/Materials/Textures/texture";
import { Constants } from "@babylonjs/core/Engines/constants";
import { CreateScreenshotUsingRenderTargetAsync } from "@babylonjs/core/Misc/screenshotTools";
// Side-effect modules the pieces above rely on.
import "@babylonjs/core/Engines/Extensions/engine.rawTexture";
import "@babylonjs/core/Engines/Extensions/engine.dynamicTexture";
import "@babylonjs/core/Engines/Extensions/engine.renderTarget";
import "@babylonjs/core/Engines/Extensions/engine.renderTargetCube";
import "@babylonjs/core/Materials/Textures/Filtering/hdrFiltering";

export const VIEWS = {
  intro: [9.5, 3.4, 6.5],
  front: [0, 2.2, 11],
  side: [11.5, 2.4, 5.2],
  top: [0, 10.5, 3.2],
  name: [0, 1.5, 8.6],
  three: [7.6, 3.1, 8.4],
};
const TARGET = new Vector3(0, 0.8, 0);

/** A soft studio environment generated in code (no external HDR download). */
function studioEnvironment(scene, size = 64) {
  const dirs = [
    (u, v) => [1, -v, -u], // +X
    (u, v) => [-1, -v, u], // -X
    (u, v) => [u, 1, v], // +Y
    (u, v) => [u, -1, -v], // -Y
    (u, v) => [u, -v, 1], // +Z
    (u, v) => [-u, -v, -1], // -Z
  ];
  const norm = (d) => {
    const l = Math.hypot(d[0], d[1], d[2]);
    return [d[0] / l, d[1] / l, d[2] / l];
  };
  const panel = (d, c, w, k) => {
    const dot = d[0] * c[0] + d[1] * c[1] + d[2] * c[2];
    return Math.max(0, (dot - (1 - w)) / w) ** 2 * k;
  };
  const key = norm([0.45, 0.75, 0.55]);
  const fill = norm([-0.7, 0.35, 0.4]);
  const rim = norm([-0.3, 0.45, -0.85]);
  const faces = dirs.map((f) => {
    const data = new Float32Array(size * size * 4);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = ((x + 0.5) / size) * 2 - 1, v = ((y + 0.5) / size) * 2 - 1;
        const d = norm(f(u, v));
        // light grey studio: brighter above, darker floor
        let g = 0.62 + 0.22 * d[1];
        if (d[1] < -0.05) g = 0.42 + 0.1 * (1 + d[1]);
        g += panel(d, [0, 1, 0], 0.18, 2.2);
        g += panel(d, key, 0.1, 5.5);
        g += panel(d, fill, 0.12, 1.6);
        g += panel(d, rim, 0.08, 3.2);
        const i = (y * size + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = g;
        data[i + 3] = 1;
      }
    return data;
  });
  const tex = new RawCubeTexture(scene, faces, size, Constants.TEXTUREFORMAT_RGBA, Constants.TEXTURETYPE_FLOAT, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  return tex;
}

function shadowTexture(scene) {
  const t = new DynamicTexture("shadow", { width: 256, height: 256 }, scene, true);
  const ctx = t.getContext();
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(0,0,0,0.42)");
  g.addColorStop(0.55, "rgba(0,0,0,0.14)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  t.update();
  t.hasAlpha = true;
  return t;
}

export function createViewer(canvas, { reducedMotion = false } = {}) {
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, premultipliedAlpha: false, alpha: true }, true);
  const scene = new Scene(engine);
  scene.useRightHandedSystem = true; // same coordinates and winding as the original three.js build
  scene.clearColor = new Color4(0, 0, 0, 0); // the CSS studio gradient shows through
  scene.skipPointerMovePicking = true;

  const ip = scene.imageProcessingConfiguration;
  ip.toneMappingEnabled = true;
  ip.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = 1.05;

  const env = studioEnvironment(scene);
  scene.environmentTexture = env;
  scene.environmentIntensity = 1;

  const key = new DirectionalLight("key", new Vector3(-3, -6, -6).normalize(), scene);
  key.intensity = 1.6;
  const back = new DirectionalLight("back", new Vector3(6, -3, 5).normalize(), scene);
  back.intensity = 0.9;
  const hemi = new HemisphericLight("hemi", new Vector3(0, 1, 0), scene);
  hemi.intensity = 0.15;
  hemi.groundColor = new Color3(0.6, 0.6, 0.6);

  const camera = new ArcRotateCamera("cam", 0, 1, 12, TARGET.clone(), scene);
  camera.fov = (30 * Math.PI) / 180;
  camera.minZ = 0.1;
  camera.maxZ = 100;
  camera.lowerRadiusLimit = 7;
  camera.upperRadiusLimit = 34;
  camera.lowerBetaLimit = 0.15;
  camera.upperBetaLimit = Math.PI * 0.62;
  camera.panningSensibility = 0;
  camera.wheelDeltaPercentage = 0.01;
  camera.pinchDeltaPercentage = 0.004;
  camera.angularSensibilityX = camera.angularSensibilityY = 900;
  camera.inertia = 0.88;
  camera.setPosition(new Vector3(...VIEWS.intro));
  camera.attachControl(canvas, true);

  const group = new TransformNode("guardGroup", scene);
  const ground = CreateGround("shadow", { width: 8, height: 7 }, scene);
  const gmat = new StandardMaterial("shadowMat", scene);
  gmat.diffuseTexture = shadowTexture(scene);
  gmat.useAlphaFromDiffuseTexture = true;
  gmat.disableLighting = true;
  gmat.emissiveColor = new Color3(0, 0, 0);
  gmat.diffuseColor = new Color3(0, 0, 0);
  gmat.specularColor = new Color3(0, 0, 0);
  ground.material = gmat;
  ground.position.y = 0.001;
  ground.isPickable = false;

  const baseMat = new PBRMaterial("guardMat", scene);
  baseMat.metallic = 0;
  baseMat.roughness = 0.22;
  baseMat.backFaceCulling = false;
  baseMat.twoSidedLighting = true;
  baseMat.clearCoat.isEnabled = true;
  baseMat.clearCoat.intensity = 1;
  baseMat.clearCoat.roughness = 0.08;
  baseMat.realTimeFiltering = true;
  baseMat.realTimeFilteringQuality = Constants.TEXTURE_FILTERING_QUALITY_MEDIUM;

  const artMat = new PBRMaterial("artMat", scene);
  artMat.metallic = 0;
  artMat.roughness = 0.25;
  artMat.clearCoat.isEnabled = true;
  artMat.clearCoat.intensity = 1;
  artMat.clearCoat.roughness = 0.08;
  artMat.useAlphaFromAlbedoTexture = true;
  artMat.transparencyMode = PBRMaterial.PBRMATERIAL_ALPHATESTANDBLEND;
  artMat.alphaCutOff = 0.03;
  artMat.zOffset = -2;
  artMat.backFaceCulling = false;
  artMat.realTimeFiltering = true;
  artMat.realTimeFilteringQuality = Constants.TEXTURE_FILTERING_QUALITY_MEDIUM;

  // Neon green looks washed out under tone mapping, so (like the original) it skips it.
  const flatIP = new ImageProcessingConfiguration();
  flatIP.toneMappingEnabled = false;
  flatIP.exposure = 1;

  let baseMesh = null, artMesh = null, baseTex = null, artTex = null;
  let dirty = true, tween = null;
  const invalidate = () => {
    dirty = true;
  };

  const makeMesh = (name, d, mat) => {
    const m = new Mesh(name, scene);
    const vd = new VertexData();
    vd.positions = d.positions;
    vd.indices = d.indices;
    vd.normals = d.normals;
    vd.uvs = d.uvs;
    vd.applyToMesh(m);
    m.material = mat;
    m.parent = group;
    m.isPickable = false;
    return m;
  };

  /** Swap in a new guard mesh; `baseCanvas`/`artCanvas` are the painted artwork canvases. */
  function setGuard(guard, baseCanvas, artCanvas) {
    baseMesh?.dispose();
    artMesh?.dispose();
    baseTex?.dispose();
    artTex?.dispose();
    baseMesh = makeMesh("guard", guard.base, baseMat);
    artMesh = makeMesh("guardArt", guard.decal, artMat);
    artMesh.renderingGroupId = 0;
    artMesh.alphaIndex = 2;
    baseMesh.refreshBoundingInfo();
    const bb = baseMesh.getBoundingInfo().boundingBox;
    const c = bb.centerWorld;
    group.position.set(-c.x, -bb.minimumWorld.y, -c.z);

    baseTex = new DynamicTexture("baseArt", baseCanvas, { scene, generateMipMaps: true, samplingMode: Texture.TRILINEAR_SAMPLINGMODE });
    artTex = new DynamicTexture("artwork", artCanvas, { scene, generateMipMaps: true, samplingMode: Texture.TRILINEAR_SAMPLINGMODE });
    for (const t of [baseTex, artTex]) {
      t.anisotropicFilteringLevel = 8;
      t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE;
    }
    baseTex.hasAlpha = true;
    artTex.hasAlpha = true;
    baseMat.albedoTexture = baseTex;
    artMat.albedoTexture = artTex;
    applyGlow();
    invalidate();
  }

  /** Push the latest canvas pixels to the GPU. */
  function refreshArt() {
    baseTex?.update(true);
    artTex?.update(true);
    invalidate();
  }

  let neonOn = false;
  const applyGlow = () => {
    // Fluorescent plastic: let the painted colour glow a little so neon stays bright, not olive.
    baseMat.emissiveTexture = neonOn ? baseTex : null;
    baseMat.emissiveColor = neonOn ? new Color3(0.26, 0.26, 0.26) : new Color3(0, 0, 0);
  };

  function setLook({ transparent, neon }) {
    neonOn = neon;
    applyGlow();
    baseMat.roughness = transparent ? 0.1 : 0.22;
    baseMat.clearCoat.intensity = neon ? 0.6 : 1;
    baseMat.useAlphaFromAlbedoTexture = transparent;
    baseMat.transparencyMode = transparent ? PBRMaterial.PBRMATERIAL_ALPHABLEND : PBRMaterial.PBRMATERIAL_OPAQUE;
    baseMat.needDepthPrePass = transparent;
    baseMat.environmentIntensity = neon ? 0.35 : 1;
    baseMat.imageProcessingConfiguration = neon ? flatIP : scene.imageProcessingConfiguration;
    invalidate();
  }

  const aspect = () => engine.getRenderWidth() / Math.max(1, engine.getRenderHeight());
  // Distance multiplier for a viewport shape. Landscape: Nike-like breathing room; portrait: fit the width.
  const frameScale = (a) => (a >= 1 ? 1.22 * Math.max(1, 1.38 / a) : 1.35 / a);

  function goView(name, dur = 900) {
    engine.resize(); // make sure the aspect ratio reflects the canvas's current on-screen size
    tween = { from: camera.position.clone(), view: name, t0: performance.now(), dur: reducedMotion ? 1 : dur };
    invalidate();
  }

  const stopTween = () => {
    tween = null;
  };
  canvas.addEventListener("pointerdown", stopTween);
  canvas.addEventListener("wheel", stopTween, { passive: true });
  scene.onPointerObservable.add(invalidate);

  const moving = () =>
    Math.abs(camera.inertialAlphaOffset) > 1e-5 ||
    Math.abs(camera.inertialBetaOffset) > 1e-5 ||
    Math.abs(camera.inertialRadiusOffset) > 1e-5;

  engine.runRenderLoop(() => {
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur);
      const e = 1 - Math.pow(1 - k, 4);
      // target recomputed every frame, so a late layout change (phones) still frames the guard correctly
      const to = new Vector3(...VIEWS[tween.view]).scale(frameScale(aspect()));
      camera.setPosition(Vector3.Lerp(tween.from, to, e));
      dirty = true;
      if (k >= 1) tween = null;
    }
    if (!scene.isReady()) {
      // keep rendering while shaders/textures compile, then draw one more finished frame
      scene.render();
      dirty = true;
      return;
    }
    if (dirty || moving()) {
      scene.render();
      dirty = false;
    }
  });

  const ro = new ResizeObserver(() => {
    engine.resize();
    invalidate();
  });
  ro.observe(canvas);

  /** Renders the current view to an image (used for the order summary and downloads). */
  async function snapshot(width, height, background = "#f5f5f5") {
    // Re-frame for the snapshot's own shape (a phone's portrait framing would make the guard tiny).
    const saved = camera.radius;
    camera.radius = Math.min(camera.upperRadiusLimit, saved * (frameScale(width / height) / frameScale(aspect())));
    let data;
    try {
      data = await CreateScreenshotUsingRenderTargetAsync(engine, camera, { width, height }, "image/png", 4, true);
    } finally {
      camera.radius = saved;
      invalidate();
    }
    const img = await new Promise((res) => {
      const i = new Image();
      i.onload = () => res(i);
      i.src = data;
    });
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, height);
    g.addColorStop(0, "#f5f5f5");
    g.addColorStop(1, "#e5e5e5");
    ctx.fillStyle = background === "#f5f5f5" ? g : background;
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return c;
  }

  function dispose() {
    ro.disconnect();
    canvas.removeEventListener("pointerdown", stopTween);
    canvas.removeEventListener("wheel", stopTween);
    engine.stopRenderLoop();
    scene.dispose();
    engine.dispose();
  }

  return { setGuard, refreshArt, setLook, goView, snapshot, invalidate, dispose, engine, scene };
}
