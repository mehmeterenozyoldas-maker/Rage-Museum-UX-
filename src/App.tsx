import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  LocalCameraSomaticSensor,
  type CameraSensorStatus,
} from './engine/cameraSensor';
import type { ExhibitionMovement } from './engine/somaticPhysics';
import { SomaticAudioEngine } from './engine/webAudioEngine';
import { CuratorialDrawer } from './components/CuratorialDrawer';
import { ExhibitionHud } from './components/ExhibitionHud';
import { GalleryThreshold } from './components/GalleryThreshold';
import {
  SomaticCanvas,
  type SomaticTelemetrySnapshot,
} from './components/SomaticCanvas';

function readInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

export default function App() {
  const [hasEntered, setHasEntered] = useState<boolean>(readInitialAutostart);
  const [movement, setMovement] = useState<ExhibitionMovement>('live');
  const [isCuratorialOpen, setIsCuratorialOpen] = useState<boolean>(false);
  const [isPureView, setIsPureView] = useState<boolean>(false);
  const [isManualSeverActive, setIsManualSeverActive] = useState<boolean>(false);
  const [isAudioEnabled, setIsAudioEnabled] = useState<boolean>(false);
  const [cameraStatus, setCameraStatus] = useState<CameraSensorStatus>('idle');

  const [telemetry, setTelemetry] = useState<SomaticTelemetrySnapshot>({
    entropy: 0.04,
    intensity: 0,
    rotation: 0,
    breathPhase: 0,
    isBerserker: false,
    realm: 'Niflheim Stillness',
  });

  const audioEngine = useMemo(() => new SomaticAudioEngine(), []);
  const cameraSensor = useMemo(() => new LocalCameraSomaticSensor(), []);
  const telemetryThrottleRef = useRef<number>(0);

  useEffect(() => {
    document.body.dataset.state = hasEntered
      ? isPureView
        ? 'pure'
        : 'exhibition'
      : 'threshold';
  }, [hasEntered, isPureView]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        if (hasEntered && !isCuratorialOpen) {
          setIsPureView((prev) => !prev);
        }
      } else if (e.key === 'Escape' && isCuratorialOpen) {
        setIsCuratorialOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasEntered, isCuratorialOpen]);

  useEffect(() => {
    return () => {
      audioEngine.dispose();
      cameraSensor.stop();
    };
  }, [audioEngine, cameraSensor]);

  const handleTelemetryUpdate = useCallback((snapshot: SomaticTelemetrySnapshot) => {
    const now = performance.now();
    if (now - telemetryThrottleRef.current < 90) return;
    telemetryThrottleRef.current = now;
    setTelemetry(snapshot);
  }, []);

  const handleToggleAudio = useCallback(async () => {
    const next = await audioEngine.toggle();
    setIsAudioEnabled(next);
  }, [audioEngine]);

  const handleToggleCamera = useCallback(async () => {
    if (cameraStatus === 'active') {
      cameraSensor.stop();
      setCameraStatus('idle');
      return;
    }
    setCameraStatus('requesting');
    const result = await cameraSensor.start();
    setCameraStatus(result);
    if (result === 'active') {
      setMovement('live');
    }
  }, [cameraSensor, cameraStatus]);

  const handleInspectMovement = useCallback((nextMovement: ExhibitionMovement) => {
    setHasEntered(true);
    setMovement(nextMovement);
    setIsCuratorialOpen(false);
    setIsPureView(false);
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#050507]">
      <div
        className={`fixed inset-0 h-full w-full ${
          telemetry.isBerserker ? 'berserker-tremor' : ''
        }`}
      >
        <SomaticCanvas
          movement={movement}
          isManualSeverActive={isManualSeverActive}
          isCameraActive={cameraStatus === 'active'}
          cameraSensor={cameraSensor}
          audioEngine={audioEngine}
          onTelemetryUpdate={handleTelemetryUpdate}
        />
      </div>

      {!hasEntered && (
        <GalleryThreshold
          onEnterExhibition={() => setHasEntered(true)}
          onOpenCuratorial={() => setIsCuratorialOpen(true)}
        />
      )}

      {hasEntered && (
        <ExhibitionHud
          movement={movement}
          onSelectMovement={setMovement}
          telemetry={telemetry}
          isAudioEnabled={isAudioEnabled}
          onToggleAudio={handleToggleAudio}
          cameraStatus={cameraStatus}
          onToggleCamera={handleToggleCamera}
          isPureView={isPureView}
          onTogglePureView={() => setIsPureView((prev) => !prev)}
          onOpenCuratorial={() => setIsCuratorialOpen(true)}
          onSeverStart={() => setIsManualSeverActive(true)}
          onSeverEnd={() => setIsManualSeverActive(false)}
          isManualSeverActive={isManualSeverActive}
        />
      )}

      <CuratorialDrawer
        isOpen={isCuratorialOpen}
        onClose={() => setIsCuratorialOpen(false)}
        onInspectMovement={handleInspectMovement}
      />
    </main>
  );
}
