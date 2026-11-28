interface GalleryThresholdProps {
  onEnterExhibition: () => void;
  onOpenCuratorial: () => void;
}

export function GalleryThreshold({
  onEnterExhibition,
  onOpenCuratorial,
}: GalleryThresholdProps) {
  return (
    <section
      aria-label="Exhibition Introduction"
      className="fixed inset-0 z-20 flex items-center justify-center bg-gradient-to-t from-black/80 via-black/45 to-black/65 p-6 sm:p-10"
    >
      <div className="w-full max-w-3xl border border-white/15 bg-[#08090D]/80 p-8 sm:p-12 backdrop-blur-md">
        <p className="font-telemetry text-xs uppercase tracking-[0.22em] text-stone-300">
          Pavilion IV · Accession 2026.11.04 · Interactive Installation
        </p>

        <h1 className="font-display mt-5 text-4xl font-bold tracking-[0.18em] text-stone-50 sm:text-6xl text-balance">
          ÚLFR
        </h1>
        <p className="font-editorial mt-2 text-lg italic text-sky-200/85 sm:text-xl">
          Somatic Fluidity
        </p>

        <div className="my-7 h-px w-full bg-white/15" />

        <p className="font-editorial max-w-2xl text-base leading-relaxed text-stone-200 sm:text-lg">
          A living boundary between obsidian mist and pyroclastic ash, calibrated to
          human stillness and agitation. Remain quiet to cultivate luminous Yggdrasil
          capillaries along the fault line, or hold to sever the nerve and trigger
          the Berserkergang rupture.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onEnterExhibition}
            className="whitespace-nowrap shrink-0 cursor-pointer bg-stone-100 px-7 py-3 font-telemetry text-xs font-bold uppercase tracking-[0.18em] text-stone-950 transition-colors duration-200 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            Enter Exhibition
          </button>

          <button
            type="button"
            onClick={onOpenCuratorial}
            className="whitespace-nowrap shrink-0 cursor-pointer border border-white/25 bg-transparent px-6 py-3 font-telemetry text-xs uppercase tracking-[0.16em] text-stone-200 transition-colors duration-200 hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
          >
            Read Curatorial Note
          </button>
        </div>

        <dl className="mt-10 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-telemetry text-[11px] uppercase tracking-[0.18em] text-stone-400">
              Stillness
            </dt>
            <dd className="font-editorial mt-1 text-sm text-stone-200">
              Void mist &amp; blue capillaries
            </dd>
          </div>
          <div>
            <dt className="font-telemetry text-[11px] uppercase tracking-[0.18em] text-stone-400">
              Agitation
            </dt>
            <dd className="font-editorial mt-1 text-sm text-stone-200">
              Volcanic ash &amp; embers
            </dd>
          </div>
          <div>
            <dt className="font-telemetry text-[11px] uppercase tracking-[0.18em] text-stone-400">
              Tilt Axis
            </dt>
            <dd className="font-editorial mt-1 text-sm text-stone-200">
              Drag or arrow keys
            </dd>
          </div>
          <div>
            <dt className="font-telemetry text-[11px] uppercase tracking-[0.18em] text-stone-400">
              Sever Nerve
            </dt>
            <dd className="font-editorial mt-1 text-sm text-red-300">
              Press &amp; hold or Space
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
