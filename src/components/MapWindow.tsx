import { Compass, GraduationCap, Home, Lock, Sparkles, Store } from 'lucide-react';
import { ADVENTURE_REGIONS, MAP_CITY_PINS } from '../data/adventure';
import { audioService } from '../services/audioService';
import type { GameSave } from '../types/game';

interface MapWindowProps {
  save: GameSave;
  onGoHome: () => void;
  onOpenAcademy: () => void;
  onOpenShops: () => void;
  onOpenFestival: () => void;
  onSelectRegion: (regionId: string) => void;
}

export function MapWindow({
  save,
  onGoHome,
  onOpenAcademy,
  onOpenShops,
  onOpenFestival,
  onSelectRegion,
}: MapWindowProps) {
  return (
    <div className="space-y-3">
      {/* Interactive Illustrated Map of Valverde del Alba */}
      <div className="relative w-full aspect-[16/9] max-h-[54dvh] rounded-xl overflow-hidden border-2 border-[#D9A959]/50 bg-[#141024] mx-auto">
        <img
          src="/assets/maps/map_valverde_alba.jpg"
          alt="Mapa ilustrado de Valverde del Alba y sus cuatro regiones"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D0A18]/50 via-transparent to-[#0D0A18]/30 pointer-events-none" />

        {/* City District Pins */}
        {MAP_CITY_PINS.map((pin) => {
          const Icon =
            pin.actionType === 'academy'
              ? GraduationCap
              : pin.actionType === 'shops'
                ? Store
                : pin.actionType === 'festival'
                  ? Sparkles
                  : Home;
          return (
            <button
              key={pin.id}
              type="button"
              onClick={() => {
                audioService.playSfx('confirm');
                if (pin.actionType === 'academy') onOpenAcademy();
                else if (pin.actionType === 'shops') onOpenShops();
                else if (pin.actionType === 'festival') onOpenFestival();
                else onGoHome();
              }}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[#1A142E]/95 border border-[#F0CF8E] text-[#FBF7F0] hover:bg-[#D9A959] hover:text-[#14111F] transition-colors shadow-lg shadow-black/70 cursor-pointer flex items-center gap-1.5 whitespace-nowrap z-10"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] font-bold">{pin.label}</span>
            </button>
          );
        })}

        {/* Four Adventure Regions */}
        {ADVENTURE_REGIONS.map((reg) => {
          const locked = save.age < reg.minAge;
          const cleared = save.completedExpeditions.includes(reg.id);
          return (
            <button
              key={reg.id}
              type="button"
              onClick={() => {
                audioService.playSfx(locked ? 'alert' : 'confirm');
                if (!locked) onSelectRegion(reg.id);
              }}
              disabled={locked}
              style={{ left: `${reg.mapX}%`, top: `${reg.mapY}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg border shadow-lg shadow-black/80 transition-colors flex items-center gap-1.5 whitespace-nowrap z-20 ${
                locked
                  ? 'bg-[#1D182E]/92 border-[#6B6287] text-[#BDB5D1] cursor-not-allowed'
                  : cleared
                    ? 'bg-[#1E3B31]/95 border-[#6BD4A2] text-[#E6FFF2] hover:bg-[#2A5445] cursor-pointer'
                    : 'bg-[#291C3E]/95 border-[#E8BC68] text-[#FFF4DC] hover:bg-[#D9A959] hover:text-[#14111F] cursor-pointer'
              }`}
            >
              {locked ? (
                <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
              ) : (
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="text-[11px] font-bold">{reg.name}</span>
              {locked && <span className="text-[10px]">({reg.minAge}+)</span>}
            </button>
          );
        })}
      </div>

      {/* Quick Region Legend Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {ADVENTURE_REGIONS.map((reg) => {
          const locked = save.age < reg.minAge;
          const cleared = save.completedExpeditions.includes(reg.id);
          return (
            <button
              key={reg.id}
              type="button"
              disabled={locked}
              onClick={() => {
                audioService.playSfx('confirm');
                onSelectRegion(reg.id);
              }}
              className={`text-left p-2.5 rounded-lg border transition-colors ${
                locked
                  ? 'bg-[#171328] border-[#2D2647] opacity-65 cursor-not-allowed'
                  : 'bg-[#1C1732] border-[#3B325E] hover:border-[#D9A959] cursor-pointer'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-[#F5D996] truncate">{reg.name}</span>
                {cleared && (
                  <span className="text-[10px] text-[#7BE0AE] font-semibold shrink-0">Superada</span>
                )}
              </div>
              <p className="text-[10px] text-[#BEB5D4] mt-0.5 line-clamp-2">{reg.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
