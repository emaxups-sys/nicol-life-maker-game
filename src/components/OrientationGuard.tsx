import { useEffect, useState } from 'react';
import { Maximize2 } from 'lucide-react';

/**
 * Blocks vertical portrait mobile viewports and guides the player to rotate
 * into landscape orientation, with optional fullscreen + orientation lock API.
 */
export function OrientationGuard() {
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  useEffect(() => {
    const check = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setIsPortraitMobile(h > w && w < 768);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (!isPortraitMobile) return null;

  const handleRequestLandscape = async () => {
    try {
      const root = document.documentElement;
      if (root.requestFullscreen && !document.fullscreenElement) {
        await root.requestFullscreen();
      }
      const orientationApi = screen.orientation as unknown as {
        lock?: (mode: string) => Promise<void>;
      };
      if (orientationApi && typeof orientationApi.lock === 'function') {
        await orientationApi.lock('landscape');
        setStatusNote('Orientación horizontal activada.');
      } else {
        setStatusNote('Girá el teléfono físicamente en horizontal para jugar.');
      }
    } catch {
      setStatusNote('Tu navegador requiere girar el dispositivo manualmente en horizontal.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Girá el dispositivo para jugar"
      className="fixed inset-0 z-[100] bg-[#100D1C] text-[#F4EFE6] flex items-center justify-center p-6"
    >
      <div className="nine-slice-ornate max-w-sm w-full p-5 text-center space-y-4">
        <div className="flex justify-center py-2">
          <svg
            width="84"
            height="84"
            viewBox="0 0 84 84"
            className="phone-rotate-anim text-[#D9A959]"
            aria-hidden="true"
          >
            <rect
              x="24"
              y="10"
              width="36"
              height="64"
              rx="6"
              fill="#221C38"
              stroke="currentColor"
              strokeWidth="2.6"
            />
            <rect x="29" y="18" width="26" height="44" rx="2" fill="#141024" />
            <circle cx="42" cy="68" r="2.2" fill="currentColor" />
            <path
              d="M68 30 A24 24 0 0 1 68 54"
              fill="none"
              stroke="#F0CF8E"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <polygon points="68,58 63,51 72,51" fill="#F0CF8E" />
          </svg>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs uppercase tracking-[0.22em] text-[#D9A959] font-semibold">
            NICOL LIFE MAKER
          </p>
          <h1 className="font-display text-2xl font-bold text-[#FBF7F0]">
            Girá el dispositivo para jugar
          </h1>
          <p className="text-sm text-[#CFC7DE] leading-relaxed">
            La experiencia apaisada conserva el escenario de Nicol, el HUD y las ventanas gráficas
            en una pantalla fija sin desplazamiento vertical.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRequestLandscape}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#D9A959] text-[#14111F] text-sm font-semibold hover:bg-[#E7BC72] transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" aria-hidden="true" />
          <span>Activar modo horizontal</span>
        </button>

        {statusNote && (
          <p className="text-xs text-[#F0CF8E] bg-[#241E3A] border border-[#D9A959]/30 rounded-lg px-3 py-2">
            {statusNote}
          </p>
        )}
      </div>
    </div>
  );
}
