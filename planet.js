
import * as THREE from
"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";


// ========================================
// 1. INITIALIZE THE SCENE
// ========================================

const container = document.getElementById("planet-stage");
const canvas = document.getElementById("planet-canvas");

if (!container || !canvas) {
    throw new Error("Planet visualization container not found.");
}

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    40,
    1,
    0.1,
    100
);

camera.position.set(0, 0, 5.7);


const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
    antialias: true
});

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;


// ========================================
// 2. CREATE PROCEDURAL PLANET TEXTURE
// ========================================

function createPlanetTexture() {

    const width = 1024;
    const height = 512;

    const textureCanvas = document.createElement("canvas");

    textureCanvas.width = width;
    textureCanvas.height = height;

    const ctx = textureCanvas.getContext("2d");


    // Base planetary surface

    const gradient = ctx.createLinearGradient(
        0, 0, width, height
    );

    gradient.addColorStop(0, "#171a36");
    gradient.addColorStop(0.5, "#30345a");
    gradient.addColorStop(1, "#111528");

    ctx.fillStyle = gradient;

    ctx.fillRect(0, 0, width, height);


    // Generate irregular planetary terrain

    for (let i = 0; i < 45; i++) {

        const x = Math.random() * width;
        const y = Math.random() * height;

        const radiusX = 15 + Math.random() * 75;
        const radiusY = 10 + Math.random() * 35;

        ctx.beginPath();

        ctx.moveTo(x + radiusX, y);

        for (let j = 0; j <= 20; j++) {

            const angle = (j / 20) * Math.PI * 2;

            const variation =
                0.65 + Math.random() * 0.7;

            const px =
                x + Math.cos(angle) * radiusX * variation;

            const py =
                y + Math.sin(angle) * radiusY * variation;

            if (j === 0) {
                ctx.moveTo(px, py);
            } else {
                ctx.lineTo(px, py);
            }

        }

        ctx.closePath();

        ctx.fillStyle = [
            "rgba(95, 92, 145, 0.65)",
            "rgba(125, 104, 164, 0.45)",
            "rgba(53, 74, 112, 0.7)",
            "rgba(151, 124, 174, 0.3)"
        ][Math.floor(Math.random() * 4)];

        ctx.fill();

    }


    // Surface details

    for (let i = 0; i < 1800; i++) {

        const x = Math.random() * width;
        const y = Math.random() * height;

        const radius = Math.random() * 1.5;

        ctx.beginPath();

        ctx.arc(x, y, radius, 0, Math.PI * 2);

        ctx.fillStyle =
            "rgba(210, 205, 255, 0.15)";

        ctx.fill();

    }


    const texture = new THREE.CanvasTexture(
        textureCanvas
    );

    texture.colorSpace = THREE.SRGBColorSpace;

    texture.anisotropy =
        renderer.capabilities.getMaxAnisotropy();

    return texture;

}


// ========================================
// 3. CREATE PLANET
// ========================================

const planetGroup = new THREE.Group();

scene.add(planetGroup);

const planetGeometry = new THREE.SphereGeometry(
    1.25,
    128,
    128
);

const planetTexture = createPlanetTexture();

const planetMaterial = new THREE.MeshStandardMaterial({

    map: planetTexture,

    roughness: 0.95,

    metalness: 0.05

});

const planet = new THREE.Mesh(
    planetGeometry,
    planetMaterial
);

planetGroup.add(planet);


// ========================================
// 4. PLANET ATMOSPHERE
// ========================================

const atmosphereGeometry =
    new THREE.SphereGeometry(1.34, 96, 96);

const atmosphereMaterial = new THREE.ShaderMaterial({

    transparent: true,

    side: THREE.BackSide,

    blending: THREE.AdditiveBlending,

    depthWrite: false,

    vertexShader: `

        varying vec3 vNormal;
        varying vec3 vViewPosition;

        void main() {

            vec4 mvPosition =
                modelViewMatrix * vec4(position, 1.0);

            vNormal = normalize(
                normalMatrix * normal
            );

            vViewPosition = -mvPosition.xyz;

            gl_Position =
                projectionMatrix * mvPosition;

        }

    `,

    fragmentShader: `

        varying vec3 vNormal;
        varying vec3 vViewPosition;

        void main() {

            float intensity = pow(
                0.72 - max(
                    dot(
                        normalize(vNormal),
                        normalize(vViewPosition)
                    ),
                    0.0
                ),
                3.0
            );

            vec3 atmosphereColor = vec3(
                0.32,
                0.42,
                1.0
            );

            gl_FragColor = vec4(
                atmosphereColor,
                intensity * 0.9
            );

        }

    `

});

const atmosphere = new THREE.Mesh(
    atmosphereGeometry,
    atmosphereMaterial
);

planetGroup.add(atmosphere);


// ========================================
// 5. LIGHTING
// ========================================

const ambientLight = new THREE.AmbientLight(
    0x8b91cc,
    1.2
);

scene.add(ambientLight);


const mainLight = new THREE.DirectionalLight(
    0xffffff,
    3
);

mainLight.position.set(-3, 4, 5);

scene.add(mainLight);


const blueLight = new THREE.PointLight(
    0x557cff,
    18,
    10
);

blueLight.position.set(3, -2, 3);

scene.add(blueLight);


// ========================================
// 6. ORBITAL RINGS
// ========================================

function createOrbit(radius, tube, color, opacity) {

    const geometry = new THREE.TorusGeometry(
        radius,
        tube,
        8,
        180
    );

    const material = new THREE.MeshBasicMaterial({

        color: color,

        transparent: true,

        opacity: opacity

    });

    return new THREE.Mesh(
        geometry,
        material
    );

}


const orbitOne = createOrbit(
    1.85,
    0.009,
    0x9b7bff,
    0.65
);

orbitOne.rotation.x = 1.2;
orbitOne.rotation.z = -0.25;

planetGroup.add(orbitOne);


const orbitTwo = createOrbit(
    2.1,
    0.004,
    0x55a9ff,
    0.4
);

orbitTwo.rotation.x = 0.9;
orbitTwo.rotation.y = 0.5;

planetGroup.add(orbitTwo);


// ========================================
// 7. SATELLITE
// ========================================

const satelliteGroup = new THREE.Group();

scene.add(satelliteGroup);

const satelliteGeometry =
    new THREE.SphereGeometry(0.045, 16, 16);

const satelliteMaterial =
    new THREE.MeshBasicMaterial({
        color: 0x9edcff
    });

const satellite = new THREE.Mesh(
    satelliteGeometry,
    satelliteMaterial
);

satelliteGroup.add(satellite);


// Satellite orbit position

const satelliteOrbitRadius = 1.95;


// ========================================
// 8. STARFIELD
// ========================================

const starCount = 1400;

const starPositions = [];

for (let i = 0; i < starCount; i++) {

    const radius = 3 + Math.random() * 7;

    const theta = Math.random() * Math.PI * 2;

    const phi = Math.acos(
        2 * Math.random() - 1
    );

    const x =
        radius * Math.sin(phi) * Math.cos(theta);

    const y =
        radius * Math.sin(phi) * Math.sin(theta);

    const z =
        radius * Math.cos(phi);

    starPositions.push(x, y, z);

}


const starGeometry = new THREE.BufferGeometry();

starGeometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
        starPositions,
        3
    )
);


const starMaterial = new THREE.PointsMaterial({

    color: 0xc5c5ff,

    size: 0.018,

    transparent: true,

    opacity: 0.8,

    sizeAttenuation: true

});


const stars = new THREE.Points(
    starGeometry,
    starMaterial
);

scene.add(stars);


// ========================================
// 9. RESPONSIVE RENDERING
// ========================================

function resizeScene() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;

    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);

}

const resizeObserver = new ResizeObserver(resizeScene);

resizeObserver.observe(container);

resizeScene();


// ========================================
// 10. MOUSE INTERACTION
// ========================================

let targetRotationX = 0;
let targetRotationY = 0;

let isDragging = false;

let previousX = 0;
let previousY = 0;

const prefersReducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
).matches;


container.addEventListener("pointermove", (event) => {

    const rect = container.getBoundingClientRect();

    const x = (
        (event.clientX - rect.left) / rect.width
    ) * 2 - 1;

    const y = (
        (event.clientY - rect.top) / rect.height
    ) * 2 - 1;


    if (isDragging) {

        const dx = event.clientX - previousX;
        const dy = event.clientY - previousY;

        targetRotationY += dx * 0.008;
        targetRotationX += dy * 0.008;

    } else {

        targetRotationY = x * 0.45;
        targetRotationX = y * 0.3;

    }


    previousX = event.clientX;
    previousY = event.clientY;

});


container.addEventListener("pointerdown", (event) => {

    isDragging = true;

    previousX = event.clientX;
    previousY = event.clientY;

});


window.addEventListener("pointerup", () => {

    isDragging = false;

});


container.addEventListener("pointerleave", () => {

    if (!isDragging) {

        targetRotationX = 0;
        targetRotationY = 0;

    }

});


// ========================================
// 11. ANIMATION LOOP
// ========================================

const clock = new THREE.Clock();

let satelliteAngle = 0;

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(
        clock.getDelta(),
        0.05
    );


    // Planet rotation

    if (!prefersReducedMotion && !isDragging) {

        planet.rotation.y += delta * 0.12;

    }


    // Smooth mouse interaction

    planetGroup.rotation.x +=
        (targetRotationX - planetGroup.rotation.x) * 0.045;

    planetGroup.rotation.y +=
        (targetRotationY - planetGroup.rotation.y) * 0.045;


    // Satellite movement

    if (!prefersReducedMotion) {

        satelliteAngle += delta * 0.45;

    }

    satellite.position.set(

        Math.cos(satelliteAngle) * satelliteOrbitRadius,

        Math.sin(satelliteAngle) * 0.65,

        Math.sin(satelliteAngle) * satelliteOrbitRadius

    );


    // Slowly move the starfield

    if (!prefersReducedMotion) {

        stars.rotation.y += delta * 0.008;

    }


    renderer.render(scene, camera);

}

animate();


// ========================================
// 12. CLEANUP
// ========================================

window.addEventListener("pagehide", () => {

    resizeObserver.disconnect();

    renderer.dispose();

    planetGeometry.dispose();

    planetMaterial.dispose();

    planetTexture.dispose();

    atmosphereGeometry.dispose();

    atmosphereMaterial.dispose();

    starGeometry.dispose();

    starMaterial.dispose();

});

