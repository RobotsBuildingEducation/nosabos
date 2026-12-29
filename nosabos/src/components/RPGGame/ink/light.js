import * as THREE from "three";
import { createArtMaterial, createArtTexture } from "../lessonTextures";
import { board } from "./studio";

// Coordinates stay in tiles, so a moving figure crosses the same bands of
// shade as the floor under it. The original premultiplied alpha is preserved.
const vertex = `
  varying vec2 street;
  uniform vec2 mapScale;
`;
const fragment = `
  varying vec2 street;
  uniform float wind;
  uniform vec3 sunTone;
  uniform vec3 skyTone;
  uniform float outdoors;
  uniform float evening;
  uniform vec2 rimStep;
  uniform vec2 sceneSize;
`;
const lighting = `
  float x = street.x;
  float y = street.y;
  float edge = min(x,sceneSize.x-x);
  float phase = x - .55*y + wind;
  float gate = sin(1.12*phase) + .55*sin(2.04*phase+1.5);
  // Leaves ripple the shade outdoors; walls cast a straight edge.
  float wave = (sin(.92*y+wind)*.36 + sin(5.2*y+.7*x)*.095)*outdoors;
  float shade = (.38+.32*wave) * smoothstep(.12,.24,gate+.12*wave);
  shade *= mix(.34,1.,outdoors)*(1.-.61*evening);
  shade += .57*(1.-smoothstep(1.84,1.92,edge+wave));
  shade += .42*(1.-smoothstep(1.5,1.58,y+.61*wave));
  float light = 1.-clamp(shade,0.,1.);
  vec3 tone=mix(skyTone,sunTone,light);
  vec3 color=gl_FragColor.rgb*tone;
  float luminous = dot(color,vec3(.3,.59,.11));
  float band=step(.93,gate)*.036+step(1.33,gate)*.024;
  color += vec3(1.,.64,.20)*band*luminous*(1.-evening);
  // A rim is the portion of the silhouette exposed towards the key light.
  #ifdef INK_FIGURE
    float edgeAlpha=texture2D(map,vMapUv+rimStep).a;
    float facing=1.-smoothstep(.05,.66,edgeAlpha);
    vec3 rim=mix(vec3(1.,.73,.35),vec3(1.,.39,.60),evening);
    color=mix(color,rim*gl_FragColor.a,(.13+light*.31)*facing);
  #endif
  #ifdef INK_FLOOR
    float source=fract(x*.5)-.5;
    float pool=1.-smoothstep(.05,1.,length(vec2(source,(y-1.30)*.72)));
    color+=vec3(.30,.105,.04)*pool*evening*outdoors*gl_FragColor.a;
  #endif
  gl_FragColor.rgb=min(color,vec3(gl_FragColor.a));
`;

export function stageLight(style, width, height, tile) {
  const night = style.night,
    noon = style.time === "noon";
  const uniforms = {
    mapScale: { value: new THREE.Vector2(1 / tile, height) },
    sceneSize: { value: new THREE.Vector2(width, height) },
    wind: { value: 0 },
    outdoors: { value: Number(style.outside) },
    evening: { value: Number(night) },
    sunTone: {
      value: night
        ? [1.01, 0.94, 1.04]
        : noon
          ? [1.03, 1.03, 1]
          : [1.08, 1.015, 0.94],
    },
    skyTone: {
      value: night
        ? [0.69, 0.68, 0.96]
        : noon
          ? [0.74, 0.89, 0.99]
          : [0.8, 0.79, 0.99],
    },
  };
  function light(mesh, mode = "prop") {
    const material = mesh.material;
    if (!material.map) return;
    const geo = mesh.geometry.parameters;
    const rimStep = {
      value: new THREE.Vector2(
        (-tile * 0.023) / geo.width,
        (tile * 0.032) / geo.height,
      ),
    };
    material.customProgramCacheKey = () => "ink/" + mode;
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms, { rimStep });
      shader.vertexShader =
        vertex +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        street=(modelMatrix*vec4(position,1.)).xy*mapScale.x;
        street.y=mapScale.y-street.y;
      `,
        );
      shader.fragmentShader =
        fragment +
        shader.fragmentShader.replace(
          "#include <colorspace_fragment>",
          `
        #include <colorspace_fragment>
        #define INK_${mode.toUpperCase()}
        ${lighting}
      `,
        );
    };
  }
  return {
    light,
    update: (t) => {
      if (!style.outside) return;
      uniforms.wind.value =
        0.18 * Math.sin(t * 0.7) + 0.12 * Math.sin(t * 0.33);
    },
  };
}

// A single batched draw for falling petals. Each has a tumbling axis, drift
// speed and phase. Reduced motion leaves only the petals on the ground.
export function petals(style, width, height, tile, random) {
  const b = board(32, 32, 0, style, 1);
  b.fill(
    "M2 22Q3 4 24 4L22 10L30 8Q27 25 2 22",
    style.night ? "#ff9cbd" : "#ffc7b9",
  );
  b.fill("M2 22Q3 4 24 4L22 10Z", "#fff3d3");
  const count = Math.min(68, Math.ceil(width * height * 0.18));
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1),
    createArtMaterial(createArtTexture(b.ctx.canvas)),
    count,
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3000;
  const stems = Array.from({ length: count }, () => ({
    x: random() * width,
    y: random() * (height + 4),
    speed: 0.25 + random() * 0.51,
    size: 0.085 + random() ** 3 * 0.2,
    phase: random() * 6.28,
  }));
  const pose = new THREE.Object3D();
  function update(time) {
    for (const [i, p] of stems.entries()) {
      const t = time * p.speed;
      const angle = t * 2.5 + p.phase;
      const x = ((p.x + t * 0.68) % (width + 2)) - 1 + Math.sin(angle) * 0.46;
      const y = ((p.y + t) % (height + 5)) - 4 + Math.sin(angle * 0.8) * 0.24;
      pose.position.set(x * tile, (height - y) * tile, 5);
      pose.rotation.z = angle * 0.82 + Math.sin(angle);
      pose.scale.set(
        p.size * tile,
        p.size * tile * (0.16 + 0.84 * Math.abs(Math.cos(angle))),
        1,
      );
      pose.updateMatrix();
      mesh.setMatrixAt(i, pose.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}
