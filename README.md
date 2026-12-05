# Aadarsh Sharma — portfolio

A scroll-driven personal site in the visual language of [codeofsagar.in](https://codeofsagar.in/):
a real-time 3D narrative that moves from daylight → golden hour → night, with the
editorial type system laid over it.

**Stack:** Vite · React 19 · TypeScript · React Three Fiber · drei · Framer Motion · Lenis

---

## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:5173
npm run build    # → dist/ (static, deployable anywhere)
npm run preview  # serve the production build
```

No API keys, no accounts, no image downloads. Every visual is generated at runtime.

---

## Where things live

| Path | What it is |
| --- | --- |
| `src/content/site.ts` | **All of your copy.** Name, role, links, hero lines, services, projects, about, process, contact. Edit this file and the whole site follows. |
| `src/three/timeline.ts` | The scroll timeline: camera keyframes, character path, pose changes. |
| `src/three/Character.tsx` | The character — the uploaded rigged skeleton, posed bone by bone. |
| `src/three/StoneHand.tsx` | The giant hand — the uploaded rigged hands model. |
| `src/three/Workstation.tsx` | The workstation, rebuilt from the PC texture maps. |
| `src/three/rig.ts` | Bone-role resolution and model fitting for the uploaded rigs. |
| `src/three/Sky.tsx` | Sky dome shader, stars, aurora curtains. |
| `src/three/Ground.tsx` | Paper floor, mossy field, grass. |
| `src/three/textures.ts` | Procedural canvas textures (stone, moss, paper, monitor UI). |
| `src/components/story/` | The three scroll acts: hero, statement, work. |
| `src/components/editorial/` | About, work grid, process, contact, footer. |
| `src/styles/base.css` | Design tokens: palette, type scale, spacing. |
| `src/styles/layout.css` | Layout for the chrome, the acts and the editorial sections. |

---

## The 3D assets

The models in the scene come from the files in `3dmodels/`:

| Source | Used as | Licence |
| --- | --- | --- |
| `Human Skeleton Rigged/human-skeleton.blend` | the character | CC BY 3.0 — © Shachar (credited in the footer) |
| `Hands Rigged/Hands + armature.blend` | the giant hand | CC0 |
| `pc/texutre/*.jpg` | the workstation materials | from the PC asset |

### Rebuilding `public/models`

`.blend` files are converted to web-ready `.glb` with Blender's glTF exporter.
A portable copy of Blender is not checked in — drop one into `tools/`, or
point the script at an existing install:

```powershell
# once you have Blender 5.3 (portable in tools\, or installed system-wide)
powershell -ExecutionPolicy Bypass -File scripts/convert-all.ps1

# or point it at a specific binary
powershell -ExecutionPolicy Bypass -File scripts/convert-all.ps1 `
    -Blender "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
```

That writes:

```
public/models/skeleton.glb     the rigged skeleton
public/models/hand-left.glb    the left hand
public/models/hand-right.glb   the right hand
public/models/*.json           the bone / action inventory of each export
```

Use `scripts/inspect-glb.py` to read an export without a browser:

```bash
python scripts/inspect-glb.py public/models/skeleton.glb --bones
```

### How the models are used

- **The skeleton** is normalised to a life-size human standing on the ground,
  and the five poses from the scroll timeline (seated → walking → typing →
  standing → grounded) are applied to its bones in `src/three/rig.ts`. The
  rig is Rigify-based, so the posing drives the *control* bones (`ORG-…`);
  the deform bones the mesh is weighted to hang off them.
- **The hands** are scaled to the size of the old stone hand and dropped into
  the same place in the scene. Each hand is exported separately so the two
  props can be placed independently.
- **The workstation** uses the uploaded maps: the Rapoo keyboard atlas on the
  keyboard, the Cooler Master panel on the tower, the neon wallpaper on the
  monitor and the DXSEAT leather on the chair. Run
  `scripts/optimize-textures.ps1` to regenerate `public/textures/`.

Every model has a fallback: if an export is missing, the scene quietly uses
the procedural stand-in instead of breaking.


---

## How the site is put together

The page is one continuous 3D world with the type layered on top.

**The story (800vh of scroll, three acts)**

| Act | Scroll | What happens |
| --- | --- | --- |
| Hero | 0 → 0.40 | Daylight sky. The character sits on a giant stone hand with a laptop. The camera pushes in, then the character walks to a floating desk and starts typing. |
| Statement | 0.40 → 0.70 | The sky turns to paper. The character stands still in the middle of the frame while "Creative Developer." crosses over them. |
| Work | 0.70 → 1.00 | Night falls. Moss, stars, aurora. A laptop glows on the ground; the project list sits over it. |

**Below that**, ordinary editorial sections: about, selected work, process, contact, footer.

**One scroll record.** `src/state/scroll.ts` holds the scroll position; the 3D director
and the DOM type layers both read it. That is why the type and the camera never drift
apart — they are driven by the same number.

**The DAY / SUNSET / NIGHT switch** in the hero does not fake anything: it scrolls the
page to the moment in the timeline where the sky is at that hour, and you watch the
world change.

---

## Things worth knowing

- **Almost no image assets.** The sky, aurora, stone, moss and paper are
  shaders and canvas-painted textures. The only files on disk are the
  optimised PC texture maps in `public/textures/` and the converted models in
  `public/models/`. The project cover art is SVG (`WorkGrid.tsx`), so it stays
  crisp at any size.
- **The ambience is synthesised.** The sound toggle plays a Web Audio drone built from
  detuned oscillators and filtered noise — no audio files.
- **Fonts are self-hosted** via `@fontsource` (Space Grotesk + Space Mono), so nothing
  loads from a third party.
- **`prefers-reduced-motion`** is respected: smooth scroll is disabled and animations
  collapse.
- **Performance:** `dpr` is capped at 1.8, the grass is one instanced mesh, and the
  scene pauses nothing — but the whole page is a single WebGL canvas behind the DOM.

---

## Making it yours

1. Open `src/content/site.ts` and put your name, email, links and projects in.
2. Change `site.wordmark` if `CodeofAadarsh` is not the brand you want.
3. Swap the palette in `src/styles/base.css` (`--ink`, `--paper`, `--accent`).
4. Replace the three projects in `src/content/site.ts` — each one picks a cover
   palette (`ember`, `graphite`, `glass`) that you can extend in `WorkGrid.tsx`.
5. Edit the copy in `hero`, `statement`, `about`, `process` and `contact` in the same
   file.

`site.links` currently points at placeholder homepages — swap in your own profiles.
