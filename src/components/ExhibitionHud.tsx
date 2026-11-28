import { BookOpen, Camera, EyeOff, Eye, Flame, Volume2, VolumeX } from 'lucide-react';
import {
  EXHIBITION_MOVEMENTS,
  type ExhibitionMovement,
} from '../engine/somaticPhysics';
import type { CameraSensorStatus } from '../engine/cameraSensor';
import type { SomaticTelemetrySnapshot } from './SomaticCanvas';

interface ExhibitionHudProps {
  movement: ExhibitionMovement;
  onSelectMovement: (movement: ExhibitionMovement) => void;
  telemetry: SomaticTelemetrySnapshot;
  isAudioEnabled: boolean;
  onToggleAudio: () => void;
  cameraStatus: CameraSensorStatus;
  onToggleCamera: () => void;
  isPureView: boolean;
  onTogglePureView: () => void;
  onOpenCuratorial: () => void;
  onSeverStart: () => void;
  onSeverEnd: () => void;
  isManualSeverActive: boolean;
}

export function ExhibitionHud({
  movement,
  onSelectMovement,
  telemetry,
  isAudioEnabled,
  onToggleAudio,
  cameraStatus,
  onToggleCamera,
  isPureView,
  onTogglePureView,
  onOpenCuratorial,
  onSeverStart,
  onSeverEnd,
  isManualSeverActive,
}: ExhibitionHudProps) {
  if (isPureView) {
    return (
      <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-end p-5 sm:p-8">
        <button
          type="button"
          onClick={onTogglePureView}
          aria-label="Restore gallery controls"
          className="pointer-events-auto inline-flex min-h-10 items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border border-white/20 bg-black/75 px-4 py-2 font-telemetry text-xs uppercase tracking-[0.16em] text-stone-200 backdrop-blur-md transition-colors duration-200 hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Show Controls</span>
        </button>
      </div>
    );
  }

  const entropyPct = Math.round(telemetry.entropy * 100);
  const adrenalinePct = Math.round(telemetry.intensity * 100);
  const axisDeg = Math.round((telemetry.rotation * 180) / Math.PI);

  const cameraLabel =
    cameraStatus === 'active'
      ? 'Camera On'
      : cameraStatus === 'requesting'
        ? 'Linking...'
        : cameraStatus === 'denied'
          ? 'Camera Blocked'
          : 'Camera Sensor';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between transition-opacity duration-300 ${
        telemetry.isBerserker ? 'opacity-90' : 'opacity-100'
      }`}
    >
      {/* Top Bar: 3-zone museum contract */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-white/10 bg-gradient-to-b from-black/80 via-black/55 to-transparent px-4 py-3 backdrop-blur-sm sm:gap-8 sm:px-8 sm:py-4">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectMovement('live')}
          className="font-display cursor-pointer text-lg font-bold tracking-[0.22em] text-stone-100 whitespace-nowrap shrink-0 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 sm:text-xl"
        >
          ÚLFR
        </button>

        {/* Zone 2: Single-line exhibition movement links (single DOM instance across viewports) */}
        <nav
          aria-label="Exhibition movements"
          className="order-3 flex w-full items-center gap-5 overflow-x-auto pt-1 pb-0.5 lg:order-2 lg:w-auto lg:gap-6 lg:overflow-visible lg:py-0"
        >
          {EXHIBITION_MOVEMENTS.map((item) => {
            const active = movement === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectMovement(item.id)}
                aria-pressed={active}
                className={`cursor-pointer border-b pb-1 font-telemetry text-[11px] uppercase tracking-[0.14em] whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-300 sm:text-xs ${
                  active
                    ? 'border-sky-300 text-white'
                    : 'border-transparent text-stone-400 hover:border-white/30 hover:text-stone-100'
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary action */}
        <div className="order-2 flex items-center shrink-0 lg:order-3">
          <button
            type="button"
            onClick={onOpenCuratorial}
            className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer border border-white/25 bg-black/50 px-3.5 py-2 font-telemetry text-[11px] uppercase tracking-[0.16em] text-stone-100 transition-colors duration-200 hover:border-white/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:px-4 sm:text-xs"
          >
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Curatorial Note</span>
          </button>
        </div>
      </header>

      {/* Bottom Gallery Instrument & Control Strip */}
      <footer className="pointer-events-auto mt-auto flex flex-col gap-3 border-t border-white/10 bg-gradient-to-t from-black/85 via-black/65 to-transparent px-4 py-3 backdrop-blur-sm sm:flex-row sm:items-end sm:justify-between sm:gap-4 sm:px-8 sm:py-5">
        {/* Real Somatic State Readout */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1.5 sm:justify-start">
          <div>
            <span className="font-telemetry hidden text-[11px] uppercase tracking-[0.16em] text-stone-400 sm:block">
              Active Realm
            </span>
            <span
              data-testid="active-realm"
              className={`font-editorial text-sm italic sm:text-base ${
                telemetry.isBerserker ? 'text-red-300' : 'text-stone-100'
              }`}
            >
              {telemetry.realm}
            </span>
          </div>

          <div className="flex items-center gap-4 font-telemetry text-[11px] tabular-nums text-stone-300 sm:gap-5 sm:border-l sm:border-white/15 sm:pl-5 sm:text-xs">
            <div>
              <span className="text-stone-500">ENTROPY </span>
              <span data-testid="metric-entropy" className="text-stone-100">
                {String(entropyPct).padStart(2, '0')}%
              </span>
            </div>
            <div>
              <span className="text-stone-500">ADRENALINE </span>
              <span
                data-testid="metric-adrenaline"
                className={telemetry.isBerserker ? 'text-red-400 font-bold' : 'text-stone-100'}
              >
                {String(adrenalinePct).padStart(2, '0')}%
              </span>
            </div>
            <div className="hidden sm:block">
              <span className="text-stone-500">AXIS </span>
              <span className="text-stone-100">{axisDeg}°</span>
            </div>
          </div>
        </div>

        {/* Gallery Tactile Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5 sm:overflow-visible sm:pb-0">
          <button
            type="button"
            onPointerDown={onSeverStart}
            onPointerUp={onSeverEnd}
            onPointerLeave={onSeverEnd}
            onPointerCancel={onSeverEnd}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSeverStart();
              }
            }}
            onKeyUp={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSeverEnd();
              }
            }}
            aria-pressed={isManualSeverActive}
            className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border px-3 py-2 font-telemetry text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 sm:gap-2 sm:px-4 sm:text-xs ${
              isManualSeverActive || telemetry.isBerserker
                ? 'border-red-500/80 bg-red-950/70 text-red-100'
                : 'border-red-500/40 bg-black/55 text-red-200 hover:border-red-400 hover:bg-red-950/40'
            }`}
          >
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hold to Sever</span>
          </button>

          <button
            type="button"
            onClick={onToggleAudio}
            aria-pressed={isAudioEnabled}
            className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border px-3 py-2 font-telemetry text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:gap-2 sm:px-3.5 sm:text-xs ${
              isAudioEnabled
                ? 'border-sky-300/60 bg-sky-950/50 text-sky-100'
                : 'border-white/20 bg-black/55 text-stone-300 hover:border-white/40 hover:text-white'
            }`}
          >
            {isAudioEnabled ? (
              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{isAudioEnabled ? 'Audio On' : 'Audio'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCamera}
            aria-pressed={cameraStatus === 'active'}
            className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border px-3 py-2 font-telemetry text-[11px] uppercase tracking-[0.14em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:gap-2 sm:px-3.5 sm:text-xs ${
              cameraStatus === 'active'
                ? 'border-sky-300/60 bg-sky-950/50 text-sky-100'
                : 'border-white/20 bg-black/55 text-stone-300 hover:border-white/40 hover:text-white'
            }`}
          >
            <Camera className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{cameraLabel}</span>
          </button>

          <button
            type="button"
            onClick={onTogglePureView}
            aria-label="Hide gallery controls for pure projection view"
            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border border-white/20 bg-black/55 px-3 py-2 font-telemetry text-[11px] uppercase tracking-[0.14em] text-stone-300 transition-colors duration-150 hover:border-white/40 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 sm:gap-2 sm:px-3.5 sm:text-xs"
          >
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Pure View</span>
          </button>
        </div>
      </footer>
    </div>
  );
}
