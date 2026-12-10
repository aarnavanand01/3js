# Aarnav Anand — portfolio

Space-themed portfolio built with Next.js 15, TypeScript, React Three Fiber, Drei, GSAP ScrollTrigger, Lenis, and Tailwind CSS.

## Run locally

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set the Resend variables in `.env.local` before using the contact form. `RESEND_FROM_EMAIL` must be a sender address on a domain verified with Resend. Add the public direct email through `NEXT_PUBLIC_CONTACT_EMAIL`.

## Structure

- `app/` — App Router page, metadata image, sitemap, robots, and contact API route.
- `components/three/` — Lazy-loaded Three.js canvas, starfield, astronaut, planetary objects, and scroll camera.
- `components/sections/` — Hero, about, projects, skills, experience, and contact sections.
- `data/` — Typed project and skill content.
- `public/models/astronaut-quaternius.glb` — Included, optimized astronaut model.
- `public/draco/` — Local Draco decoder files required by the astronaut model.
- `public/resume.pdf` — Add Aarnav's resume to enable the download link.

The scene includes **Astronaut by Quaternius** from [Poly Pizza](https://poly.pizza/m/3hC2i0CTuO) (CC0 / public domain), optimized with Draco at `public/models/astronaut-quaternius.glb` (about 454 KB). The footer links to the original model. If the GLB cannot load, the scene falls back to a procedural 3D astronaut. Planet and moon materials use locally stored color, height, normal, roughness, cloud, and ring maps, with responsive procedural detail maps.

### Planet texture sources

The scene currently loads these compressed JPG/WebP/PNG assets from `public/textures/`:

| Scene layer | File | Source |
| --- | --- | --- |
| Moon color | `lroc_color_2k.jpg` | [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) |
| Moon height/bump | `ldem_3_8bit.jpg` | [NASA CGI Moon Kit](https://svs.gsfc.nasa.gov/4720/) |
| Banded planet color | `2k_jupiter.jpg` | [Solar System Scope textures](https://www.solarsystemscope.com/textures/) |
| Blue planet color | `2k_earth_daymap.jpg` | [Solar System Scope textures](https://www.solarsystemscope.com/textures/) |
| Blue planet normal | `earth-normal.webp` | Converted from Solar System Scope's `2k_earth_normal_map.tif` |
| Blue planet roughness | `earth-roughness.webp` | Inverted and converted from `2k_earth_specular_map.tif` |
| Cloud layer | `2k_earth_clouds.jpg` | [Solar System Scope textures](https://www.solarsystemscope.com/textures/) |
| Ring system | `2k_saturn_ring_alpha.png` | [Solar System Scope textures](https://www.solarsystemscope.com/textures/) |

These are already placed at the paths above. To replace or refresh them, download the named files from the linked source pages and keep the filenames in `public/textures/` unchanged. The Moon's normal/roughness detail and the other procedural planets' normal/bump/roughness maps are generated at 256px on small screens and 512px on desktop to control GPU memory.

NASA's [Blue Marble visible Earth imagery](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/) is another free option: download `land_ocean_ice_2048.jpg` and place it in `public/textures/` if you want to use that image instead of the Solar System Scope Earth day map. Review each source's attribution and reuse terms when redistributing the textures.

To replace the model, put its uncompressed GLB at `public/models/astronaut-source.glb`, then run glTF Transform and copy the decoder files shipped with Three.js:

```bash
npx --yes --package=@gltf-transform/cli gltf-transform optimize public/models/astronaut-source.glb public/models/astronaut-quaternius.glb --compress draco --texture-compress webp --texture-size 1024
```

In PowerShell, copy the local Draco decoders:

```powershell
New-Item -ItemType Directory -Force public/draco
Copy-Item node_modules/three/examples/jsm/libs/draco/* public/draco/
```

The scene loads `/models/astronaut-quaternius.glb` and its decoder from `/draco/`; keep those paths in sync if you change the filenames or decoder location.

## Contact delivery

Copy `.env.example` to `.env.local` and set `RESEND_API_KEY`, `CONTACT_EMAIL`, and `RESEND_FROM_EMAIL`. `NEXT_PUBLIC_CONTACT_EMAIL` is used only for the visible `mailto:` link.
