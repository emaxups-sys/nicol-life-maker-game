import {
  Backpack,
  BarChart3,
  BookOpen,
  CalendarDays,
  Compass,
  GraduationCap,
  MapPin,
  Music,
  Shirt,
  Sparkles,
  Store,
} from 'lucide-react';
import { audioService } from '../services/audioService';

export type GameWindowId =
  | 'calendar'
  | 'academy'
  | 'map'
  | 'shops'
  | 'wardrobe'
  | 'festival'
  | 'adventure'
  | 'inventory'
  | 'stats'
  | 'relations'
  | 'audio'
  | 'save';

interface RightCommandPanelProps {
  activeWindow: GameWindowId | null;
  festivalBadge: boolean;
  onOpenWindow: (id: GameWindowId) => void;
}

const COMMANDS: {
  id: GameWindowId;
  label: string;
  hint: string;
  icon: typeof CalendarDays;
  accent?: boolean;
}[] = [
  { id: 'calendar', label: 'Calendario', hint: 'Plan de 3 períodos', icon: CalendarDays, accent: true },
  { id: 'academy', label: 'Academias', hint: 'Clases y exámenes', icon: GraduationCap },
  { id: 'map', label: 'Mapa de Valverde', hint: 'Ciudad y regiones', icon: MapPin },
  { id: 'shops', label: 'Comercios (8)', hint: 'Tiendas y servicios', icon: Store },
  { id: 'wardrobe', label: 'Guardarropa', hint: 'Atuendos y capas', icon: Shirt },
  { id: 'festival', label: 'Festivales', hint: 'Certamen estacional', icon: Sparkles },
  { id: 'adventure', label: 'Exploración', hint: 'Expedición y combate', icon: Compass },
  { id: 'inventory', label: 'Inventario', hint: 'Objetos y equipo', icon: Backpack },
  { id: 'stats', label: 'Atributos y Finales', hint: 'Progreso y epílogo', icon: BarChart3 },
  { id: 'relations', label: 'Vínculos y Diario', hint: 'Retratos e historial', icon: BookOpen },
  { id: 'audio', label: 'Audio y Estudio', hint: 'Música local', icon: Music },
];

export function RightCommandPanel({
  activeWindow,
  festivalBadge,
  onOpenWindow,
}: RightCommandPanelProps) {
  return (
    <nav
      aria-label="Comandos principales del juego"
      className="w-[176px] sm:w-[202px] lg:w-[222px] shrink-0 h-full bg-[#151125]/95 border-l border-[#D9A959]/25 p-2 flex flex-col gap-1 overflow-y-auto"
    >
      <p className="text-[10px] uppercase tracking-[0.18em] text-[#D9A959] font-semibold px-1.5 pt-0.5 pb-1">
        Comandos
      </p>

      {COMMANDS.map((cmd) => {
        const Icon = cmd.icon;
        const isActive = activeWindow === cmd.id;
        return (
          <button
            key={cmd.id}
            type="button"
            onClick={() => {
              audioService.playSfx(cmd.accent ? 'confirm' : 'page');
              onOpenWindow(cmd.id);
            }}
            className={`w-full text-left px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer flex items-center gap-2 shrink-0 ${
              isActive
                ? 'bg-[#D9A959] border-[#F5D996] text-[#14111F]'
                : cmd.accent
                  ? 'bg-[#2C234B] border-[#D9A959]/60 text-[#FBF7F0] hover:bg-[#3A2E61]'
                  : 'bg-[#1D1833] border-[#332B52] text-[#E6DFEF] hover:border-[#D9A959]/60 hover:bg-[#272044]'
            }`}
          >
            <Icon
              className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#14111F]' : 'text-[#D9A959]'}`}
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 leading-tight">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold truncate">{cmd.label}</span>
                {cmd.id === 'festival' && festivalBadge && !isActive && (
                  <span className="w-2 h-2 rounded-full bg-[#F2C14E] shrink-0" aria-label="Festival disponible" />
                )}
              </div>
              <span
                className={`text-[10px] block truncate ${
                  isActive ? 'text-[#2B2012]' : 'text-[#A69DBB]'
                }`}
              >
                {cmd.hint}
              </span>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
