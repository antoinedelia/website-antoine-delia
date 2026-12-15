// The sky behind the page: one flight above the clouds, from dawn to the next
// dawn. Sections with a data-phase attribute set the time of day.
import * as THREE from './vendor/three.min.js';

// Colours are used exactly as written: no conversion anywhere
THREE.ColorManagement.enabled = false;

/* One blue sky, from morning to night. Sun: x, y in screen halves from the
   centre, r in screen half-heights. camera: height above the clouds, pitch in radians. */
const PHASES = [
    { top: '#93c1e6', mid: '#c4def2', low: '#eaf3fa', lit: '#ffffff', shade: '#a3bad3', rim: '#ffffff', sun: '#ffffff', glow: .55, at: [.5, .1, .6], stars: 0, height: 0, pitch: 0, },        // morning
    { top: '#86b8e2', mid: '#bcd9f0', low: '#e8f2fa', lit: '#ffffff', shade: '#9fb7d1', rim: '#ffffff', sun: '#fffdf3', glow: .5, at: [.96, 1, .34], stars: 0, height: 2.6, pitch: .1, },      // day
    { top: '#060a24', mid: '#0d1640', low: '#1d2b66', lit: '#3a4c92', shade: '#0f1743', rim: '#8ea6ea', sun: '#dfe6f5', glow: .3, at: [.82, .72, .1], tall: [.78, .84, .08], stars: 1, height: .6, pitch: .03 }, // night
];
const COLOURS = ['top', 'mid', 'low', 'lit', 'shade', 'rim', 'sun'];
for (const phase of PHASES) for (const key of COLOURS) phase[key] = new THREE.Color(phase[key]);

const FOV = 40;
const HALF = Math.tan((FOV / 2) * Math.PI / 180); // half the view height, one unit away
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

const NOISE = /* glsl */`
    float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
    }`;

// Same clouds at every visit
let seed = 7;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function makeSky(shared) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
        uniforms: shared, depthTest: false, depthWrite: false,
        vertexShader: 'varying float y; void main() { y = uv.y; gl_Position = vec4(position.xy, 1., 1.); }',
        fragmentShader: `uniform vec3 top, mid, low; varying float y;
            void main() {
                vec3 c = mix(low, mid, smoothstep(.36, .62, y));
                gl_FragColor = vec4(mix(c, top, smoothstep(.58, 1., y)), 1.);
            }`,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = -10;
    return mesh;
}

// Clouds are soft sprites, many per cloud, drawn from the farthest to the nearest
// so that they blend into each other like real cumulus.
function makeClouds(shared, spread, count) {
    const quad = new THREE.PlaneGeometry(2, 2);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.index = quad.index;
    geometry.setAttribute('position', quad.attributes.position);
    const list = []; // [x, y, z, puff x, puff y, puff z, radius, seed]
    for (let i = 0; i < count; i++) {
        const tower = i % 9 === 0;
        const side = random() < .5 ? -1 : 1;
        const x = tower ? side * lerp(spread * .5, spread, random()) : lerp(-spread, spread, random());
        const y = tower ? -2.8 : lerp(-5.4, -4.2, random());
        const z = (i + random()) / count * 68;
        const size = tower ? lerp(1.8, 2.7, random()) : lerp(1, 1.8, random());
        const n = tower ? 22 : 15;
        for (let k = 0; k < n; k++) {
            const a = random() * 6.283, r = Math.sqrt(random());
            const radius = size * lerp(.6, 1.1, random()) * (1.2 - .5 * r);
            // A flat, wide base and a rounded top
            const lift = (tower ? random() * size * 1.7 * (1 - r) : random() * size * .5 * (1 - r)) + radius * .3;
            list.push([x, y, z, Math.cos(a) * r * size * 2.4, lift, Math.sin(a) * r * size * 1.3, radius, random()]);
        }
    }
    const total = list.length;
    const centre = new THREE.InstancedBufferAttribute(new Float32Array(total * 3), 3);
    const puff = new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4);
    const seed = new THREE.InstancedBufferAttribute(new Float32Array(total), 1);
    for (const attribute of [centre, puff, seed]) attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('centre', centre);
    geometry.setAttribute('puff', puff);
    geometry.setAttribute('seed', seed);
    geometry.instanceCount = total;

    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
        uniforms: shared, transparent: true, depthWrite: false,
        vertexShader: `
            attribute vec3 centre; attribute vec4 puff; attribute float seed;
            uniform float travel, duck;
            varying vec2 v; varying float far, near, height, s;
            void main() {
                // Clouds drift towards the camera, then start again far away
                float z = 4. + mod(centre.z - travel, 68.);
                vec3 p = puff.xyz + vec3(centre.xy, -z);
                p.y -= duck * smoothstep(15., 8., z); // keeps the portrait clear
                vec4 view = viewMatrix * vec4(p, 1.);
                view.xy += position.xy * puff.w; // always faces the camera
                v = position.xy;
                s = seed;
                far = -view.z;
                near = smoothstep(72., 62., z) * smoothstep(2.5, 6., far);
                height = clamp((puff.y + position.y * puff.w * .8) / 2.6, -1., 1.); // height within the cloud
                gl_Position = projectionMatrix * view;
            }`,
        fragmentShader: `${NOISE}
            uniform vec3 lit, shade, rim, low, light;
            varying vec2 v; varying float far, near, height, s;
            float fbm(vec3 p) { return noise(p) * .55 + noise(p * 2.1) * .3 + noise(p * 4.3) * .15; }
            void main() {
                float r = length(v);
                float edge = fbm(vec3(v * 1.7, s * 13.));
                float a = 1. - smoothstep(.6, .98, r + (edge - .5) * .5);
                a *= near;
                if (a < .01) discard;
                // A soft ball: light from the sun side, shade underneath
                vec3 n = normalize(vec3(v * 1.15, sqrt(max(0., 1. - r * r)) + .1));
                float d = dot(n, light) * .5 + .5;
                vec3 c = mix(shade, lit, smoothstep(.3, .85, d) * (.4 + .6 * smoothstep(-.8, .7, height)));
                c = mix(c, rim, smoothstep(.7, 1., r) * smoothstep(.55, 1., d) * .6);
                c *= .96 + .08 * fbm(vec3(v * 3.5, s * 7.));
                gl_FragColor = vec4(mix(c, low, smoothstep(16., 64., far)), a);
            }`,
    }));
    mesh.frustumCulled = false;

    // Re-order the sprites from far to near: they move, so this runs every frame
    const order = list.map((_, i) => i), depth = new Float32Array(total);
    mesh.sort = (travel) => {
        for (let i = 0; i < total; i++) {
            const q = list[i];
            depth[i] = 4 + (((q[2] - travel) % 68) + 68) % 68 - q[5];
        }
        order.sort((x, y) => depth[y] - depth[x]);
        order.forEach((i, k) => {
            const q = list[i];
            centre.setXYZ(k, q[0], q[1], q[2]);
            puff.setXYZW(k, q[3], q[4], q[5], q[6]);
            seed.setX(k, q[7]);
        });
        centre.needsUpdate = puff.needsUpdate = seed.needsUpdate = true;
    };
    return mesh;
}

function makeSun(shared) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.ShaderMaterial({
        uniforms: shared, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: `uniform vec3 sun; uniform float glow; varying vec2 p;
            void main() {
                float r = length(p), e = fwidth(r);
                float a = max(1. - smoothstep(1. - e, 1. + e, r), pow(clamp(2. - r, 0., 1.), 2.4) * glow);
                gl_FragColor = vec4(sun, a);
            }`,
    }));
    mesh.renderOrder = -5;
    return mesh;
}

function makeStars(shared) {
    const points = [];
    for (let i = 0; i < 500; i++) points.push((random() - .5) * 170, lerp(-8, 46, random()), -84 - random() * 6);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points), 3));
    const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({
        uniforms: shared, transparent: true, depthWrite: false,
        vertexShader: `uniform float stars, time, ratio; varying float a;
            void main() {
                float k = fract(position.x * 12.7);
                a = stars * (.45 + .55 * sin(time * (.6 + k) + k * 40.));
                gl_PointSize = (1.2 + 2.2 * k * k) * ratio;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
        fragmentShader: 'varying float a; void main() { gl_FragColor = vec4(1., .97, .9, a * smoothstep(.5, .2, length(gl_PointCoord - .5))); }',
    }));
    stars.renderOrder = -6;
    return stars;
}

function makePortrait(image) {
    return new Promise((resolve, reject) => new THREE.TextureLoader().load(image.currentSrc || image.src, (map) => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
            uniforms: { map: { value: map }, alpha: { value: 1 } }, transparent: true,
            vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `uniform sampler2D map; uniform float alpha; varying vec2 v;
                void main() {
                    vec4 c = texture2D(map, v);
                    // The bottom melts into the clouds instead of ending in a straight line
                    float a = c.a * alpha * smoothstep(.02, .3, v.y + (.5 - abs(v.x - .5)) * .12);
                    if (a < .35) discard; // writes depth, so clouds behind it stay hidden
                    gl_FragColor = vec4(c.rgb, a);
                }`,
        }));
        mesh.renderOrder = -1;
        resolve(mesh);
    }, undefined, reject));
}

export async function start(canvas, calm) {
    const image = document.querySelector('.portrait');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    const portrait = await makePortrait(image);

    const small = Math.min(innerWidth, innerHeight) < 700;
    let ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);

    const uniforms = {
        time: { value: 0 }, travel: { value: 0 }, light: { value: new THREE.Vector3(0, 1, 0) },
        duck: { value: 0 }, glow: { value: 0 }, stars: { value: 0 }, ratio: { value: ratio },
    };
    for (const key of COLOURS) uniforms[key] = { value: new THREE.Color() };

    const scene = new THREE.Scene();
    const clouds = makeClouds(uniforms, small ? 20 : 32, small ? 70 : 110);
    const camera = new THREE.PerspectiveCamera(FOV, 1, .5, 140);
    scene.add(camera, makeSky(uniforms), clouds);
    const sky = new THREE.HemisphereLight('#ffffff', '#b3c8dc', 2.1);
    const sunlight = new THREE.DirectionalLight('#ffffff', 1.6);
    sunlight.position.set(3, 6, 4);
    const sun = makeSun(uniforms);
    // These follow the camera: their place on screen is what matters
    camera.add(sun, makeStars(uniforms), portrait, sky, sunlight);

    /* ---------- Layout: read once, then only the scroll position matters ---------- */

    let width = 0, height = 0, stops = [], face, bands = [], resized = false, dirty = true;
    function measure() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w !== width || h !== height) {
            width = w; height = h;
            resized = true;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        const place = (el) => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, bottom: r.bottom + scrollY, left: r.left, width: r.width, height: r.height }; };
        bands = [...document.querySelectorAll('.band')].map(place);
        stops = [...document.querySelectorAll('[data-phase]')].map((el) => {
            const { top, bottom } = place(el), phase = Number(el.dataset.phase);
            const from = top - height * .2, to = bottom - height * .85;
            return from < to ? [from, to, phase] : [(from + to) / 2, (from + to) / 2, phase];
        });
        const r = place(image);
        face = { x: (r.left + r.width / 2) / width * 2 - 1, y: 1 - (r.top + r.height / 2) / height * 2, size: r.height / height * 2 };
        dirty = true;
    }

    // Time of day at a scroll position: the data-phase of the section on screen,
    // blended between sections
    function phaseAt(y) {
        for (let i = 0; i < stops.length; i++) {
            const [from, to, phase] = stops[i];
            if (y <= to) {
                if (i === 0 || y >= from) return phase;
                return lerp(stops[i - 1][2], phase, ease(stops[i - 1][1], from, y));
            }
        }
        return stops.at(-1)[2];
    }

    /* ---------- Drawing ---------- */

    const D = 10; // distance of the portrait
    let scroll = scrollY, pointer = [0, 0], drift = [0, 0], clock = 0;

    function draw(dt) {
        if (resized) { // resizing clears the canvas: only do it right before drawing
            resized = false;
            uniforms.ratio.value = ratio;
            renderer.setPixelRatio(ratio);
            renderer.setSize(width, height, false);
        }
        const smooth = calm.matches ? 1 : 1 - Math.exp(-dt * 7);
        scroll = lerp(scroll, scrollY, smooth);
        if (!calm.matches) clock += dt;
        drift[0] = lerp(drift[0], pointer[0], smooth * .4);
        drift[1] = lerp(drift[1], pointer[1], smooth * .4);

        const phase = phaseAt(scroll), i = Math.min(Math.floor(phase), PHASES.length - 2), t = phase - i;
        const a = PHASES[i], b = PHASES[i + 1];
        for (const key of COLOURS) uniforms[key].value.lerpColors(a[key], b[key], t);
        for (const key of ['glow', 'stars']) uniforms[key].value = lerp(a[key], b[key], t);
        uniforms.time.value = clock;
        uniforms.travel.value = clock * .55 + scroll / height * 5;

        // On tall screens the portrait is low: so is the horizon, to keep the sun in view
        const tall = camera.aspect < 1, leave = scroll / height, top = 1 - ease(0, .8, leave);
        camera.position.set(drift[0] * .35, lerp(a.height, b.height, t) - drift[1] * .2, 0);
        camera.rotation.set(lerp(a.pitch, b.pitch, t) + (tall ? .12 * top : 0), 0, 0);
        uniforms.duck.value = (tall ? 1.5 : .25) * top;

        // Sun, then moon. In the morning it sits behind the portrait like a halo.
        const at = (p) => p === PHASES[0] ? [face.x, face.y + face.size * (tall ? .2 : .06), face.size * (tall ? .46 : .4)] : tall && p.tall || p.at;
        const from = at(a), to = at(b), far = 88 * HALF;
        const s = [0, 1, 2].map((k) => lerp(from[k], to[k], t));
        const dip = Math.sin(t * Math.PI) * .5; // sets below the clouds instead of sliding across
        sun.position.set(s[0] * far * camera.aspect - drift[0] * .9, (s[1] - dip) * far, -88);
        sun.scale.setScalar(s[2] * far);
        uniforms.light.value.set(s[0] * .8, .75, .55).normalize();
        sky.color.copy(uniforms.lit.value);
        sky.groundColor.copy(uniforms.shade.value);

        // The portrait sinks into the clouds as the page scrolls
        const unit = HALF * D;
        portrait.material.uniforms.alpha.value = 1 - ease(.12, .5, leave);
        portrait.visible = leave < .5;
        portrait.position.set(face.x * unit * camera.aspect, (face.y - leave * .7) * unit, -D);
        portrait.scale.set(face.size * unit * image.width / image.height, face.size * unit, 1);

        clouds.sort(uniforms.travel.value);
        renderer.render(scene, camera);
    }

    /* ---------- Loop: stops when an opaque band covers the sky ---------- */

    let before = 0, slow = 0, frames = 0;
    function loop(now) {
        requestAnimationFrame(loop);
        const dt = Math.min(.05, (now - before) / 1000);
        const hidden = bands.some(({ top, bottom }) => top <= scrollY && bottom >= scrollY + innerHeight);
        const raw = now - before;
        before = now;
        if (hidden) { scroll = scrollY; frames = slow = 0; return; }
        if (calm.matches && !dirty) return;
        dirty = false;
        draw(dt);
        // Lower the resolution on devices that cannot keep up
        frames++;
        if (raw > 26) slow++;
        if (frames === 90) {
            if (slow > 45 && ratio > .8) {
                ratio = Math.max(.75, ratio * .7);
                resized = dirty = true;
            }
            frames = slow = 0;
        }
    }

    measure();
    new ResizeObserver(measure).observe(document.body);
    addEventListener('resize', measure);
    addEventListener('layout', measure);
    addEventListener('scroll', () => { dirty = true; }, { passive: true });
    if (matchMedia('(hover: hover)').matches) {
        addEventListener('pointermove', (e) => { pointer = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; }, { passive: true });
    }
    canvas.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('gl'));
    canvas.addEventListener('webglcontextrestored', () => { dirty = true; document.documentElement.classList.add('gl'); });

    draw(0);
    document.documentElement.classList.add('gl');
    requestAnimationFrame((now) => { before = now; loop(now); });
}
