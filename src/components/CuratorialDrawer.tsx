import { X, ArrowUpRight } from 'lucide-react';
import {
  EXHIBITION_MOVEMENTS,
  type ExhibitionMovement,
} from '../engine/somaticPhysics';

interface CuratorialDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onInspectMovement: (movement: ExhibitionMovement) => void;
}

const ANATOMICAL_PLATES: Array<{
  movement: ExhibitionMovement;
  plate: string;
  title: string;
  mediumNote: string;
  caption: string;
}> = [
  {
    movement: 'stillness',
    plate: 'Plate I',
    title: 'Niflheim Void Mist',
    mediumNote: 'Volumetric Beer-Lambert strata · Fresnel obsidian membrane',
    caption:
      'In stillness, raymarched depth strata settle into slow, heavy obsidian vapor with Schlick Fresnel rim highlights along the quiet equilibrium membrane.',
  },
  {
    movement: 'equilibrium',
    plate: 'Plate II',
    title: 'Yggdrasil Capillaries',
    mediumNote: 'Anisotropic Worley dendrites · Synaptic breath waves',
    caption:
      'Along the Ginnungagap fault line, reaction-diffusion memory nurtures curl-aligned cellular dendrites that carry travelling bioluminescent waves.',
  },
  {
    movement: 'agitation',
    plate: 'Plate III',
    title: 'Muspelheim Ash',
    mediumNote: 'Curl-advected vorticity · Planckian ember sparks',
    caption:
      'Rapid movement injects curl vorticity and thousands of Lagrangian particles into the simulation buffer, igniting blackbody dust inside pyroclastic folds.',
  },
  {
    movement: 'berserkergang',
    plate: 'Plate IV',
    title: 'The Exposed Nerve',
    mediumNote: 'Refractive lensing · Blackbody plasma & HDR bloom',
    caption:
      'Sustained adrenaline bends the optical field before tearing open a molten blackbody core, leaving cooling thermal scars and spectral chromatic stress.',
  },
];

export function CuratorialDrawer({
  isOpen,
  onClose,
  onInspectMovement,
}: CuratorialDrawerProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="curatorial-title"
      className="fixed inset-0 z-40 flex justify-end bg-black/65 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="relative h-full w-full max-w-2xl overflow-y-auto bg-[#F6F3EC] text-[#1C1917] shadow-2xl">
        {/* Sticky archival folio header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-300 bg-[#F6F3EC]/95 px-6 py-4 backdrop-blur-xs sm:px-10">
          <span className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-600">
            Exhibition Monograph · Pavilion IV
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close curatorial monograph"
            className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border border-stone-300 px-3.5 py-1.5 font-telemetry text-xs uppercase tracking-[0.14em] text-stone-800 transition-colors hover:bg-stone-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
          >
            <span>Close</span>
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-8 sm:px-10 sm:py-12">
          {/* Editorial Title Block */}
          <header>
            <p className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-500">
              Accession 2026.11.04 · Contemporary Somatic Media
            </p>
            <h2
              id="curatorial-title"
              className="font-display mt-3 text-3xl font-bold tracking-[0.1em] text-stone-900 sm:text-4xl text-balance"
            >
              ÚLFR: Somatic Fluidity
            </h2>
            <p className="font-editorial mt-2 text-lg italic text-stone-700">
              On nervous-system equilibrium, volcanic entropy, and the arterial tear
            </p>
          </header>

          <hr className="my-8 border-stone-300" />

          {/* Accession Metadata Grid */}
          <section aria-label="Accession metadata">
            <h3 className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-500">
              Accession Record
            </h3>
            <dl className="mt-4 divide-y divide-stone-300 border-y border-stone-300 text-sm">
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="font-telemetry text-xs uppercase tracking-[0.14em] text-stone-500">
                  Accession Number
                </dt>
                <dd className="font-telemetry text-stone-900 sm:col-span-2">
                  ACC. 2026.11.04
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="font-telemetry text-xs uppercase tracking-[0.14em] text-stone-500">
                  Medium &amp; Engine
                </dt>
                <dd className="font-editorial text-stone-800 sm:col-span-2">
                  5-pass WebGL pipeline: ping-pong curl advection, volumetric
                  Beer-Lambert raymarching, anisotropic Worley dendrites, GPU
                  particle field, HDR bloom, and ACES filmic grading
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="font-telemetry text-xs uppercase tracking-[0.14em] text-stone-500">
                  Spatial Format
                </dt>
                <dd className="font-editorial text-stone-800 sm:col-span-2">
                  Variable architectural darkroom projection (16:9 to full-wall)
                </dd>
              </div>
              <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-3 sm:gap-4">
                <dt className="font-telemetry text-xs uppercase tracking-[0.14em] text-stone-500">
                  Somatic Coupling
                </dt>
                <dd className="font-editorial text-stone-800 sm:col-span-2">
                  Pointer velocity, hold pressure, keyboard axis, and optional
                  local optical-motion camera sensor
                </dd>
              </div>
            </dl>
          </section>

          {/* Curatorial Essay with Drop Cap & Pull Quote */}
          <article className="mt-10 max-w-prose">
            <h3 className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-500">
              Curatorial Essay
            </h3>

            <p className="font-editorial mt-5 text-base leading-[1.8] text-stone-800 first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-display first-letter:text-5xl first-letter:font-bold first-letter:leading-none first-letter:text-stone-900">
              Within Old Norse cosmology, creation emerges across Ginnungagap—the
              charged threshold where Niflheim’s frost meets Muspelheim’s ember.
              ÚLFR translates this mythic geography into an autonomic mirror: an
              algorithmic surface whose viscosity, breath rate, and luminous fault
              lines register the visitor’s own nervous composure.
            </p>

            <p className="font-editorial mt-5 text-base leading-[1.8] text-stone-800">
              Rather than treating the screen as a passive window, the installation
              behaves as a weighted membrane. Sudden gestures inject turbulence into
              the domain-warped fields, scattering the delicate blue capillaries of
              Yggdrasil until only pyroclastic smoke and ember crevasses remain.
              Conversely, sustained stillness restores coherence and lets the
              breath-coupled filaments surface once more.
            </p>

            <blockquote className="my-8 border-y border-stone-300 py-6 text-center font-editorial text-xl italic leading-relaxed text-stone-900 sm:text-2xl">
              “Stillness does not halt the fluid; it lets the fault line grow
              transparent enough to see what holds it together.”
            </blockquote>

            <p className="font-editorial text-base leading-[1.8] text-stone-800">
              At the extreme limit of tension—evoked by holding pressure or opening
              to the camera sensor—the work enters Berserkergang. Heat refraction
              bends the coordinate plane before tearing the boundary open along its
              axis, exposing an arterial core that subsides only slowly after
              release.
            </p>
          </article>

          <hr className="my-10 border-stone-300" />

          {/* Anatomical Plates with Direct Canvas Inspection */}
          <section aria-label="Anatomical plates">
            <div className="flex items-baseline justify-between">
              <h3 className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-500">
                Anatomical Plates
              </h3>
              <span className="font-telemetry text-xs text-stone-500">
                4 Somatic States
              </span>
            </div>

            <div className="mt-5 divide-y divide-stone-300 border-t border-stone-300">
              {ANATOMICAL_PLATES.map((plate) => (
                <div
                  key={plate.plate}
                  className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start"
                >
                  <div className="max-w-md">
                    <p className="font-telemetry text-[11px] uppercase tracking-[0.16em] text-stone-500">
                      {plate.plate} · {plate.mediumNote}
                    </p>
                    <h4 className="font-display mt-1.5 text-lg font-bold tracking-[0.06em] text-stone-900">
                      {plate.title}
                    </h4>
                    <p className="font-editorial mt-2 text-sm leading-relaxed text-stone-700">
                      {plate.caption}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectMovement(plate.movement)}
                    className="inline-flex min-h-10 items-center gap-1.5 self-start whitespace-nowrap shrink-0 cursor-pointer border border-stone-800 px-4 py-2 font-telemetry text-xs uppercase tracking-[0.14em] text-stone-900 transition-colors hover:bg-stone-900 hover:text-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
                  >
                    <span>Inspect in Canvas</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <hr className="my-10 border-stone-300" />

          {/* Visitor Interaction Guide */}
          <section aria-label="Gallery visitor guide" className="pb-4">
            <h3 className="font-telemetry text-xs uppercase tracking-[0.18em] text-stone-500">
              Visitor Interaction Guide
            </h3>
            <ul className="mt-4 space-y-3 font-editorial text-sm leading-relaxed text-stone-700">
              {EXHIBITION_MOVEMENTS.map((item) => (
                <li key={item.id}>
                  <strong className="font-semibold text-stone-900">
                    {item.numeral}. {item.title}:
                  </strong>{' '}
                  {item.description}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </aside>
    </div>
  );
}
