import { useEffect, useState } from 'react';
import { Music, Play, Trash2, Upload, Volume2, VolumeX } from 'lucide-react';
import audioCatalog from '../data/audioCatalog.json';
import {
  audioService,
  type CustomTrackRecord,
  type MusicThemeId,
} from '../services/audioService';
import type { AudioSettings } from '../types/game';

interface AudioStudioPanelProps {
  settings: AudioSettings;
  onUpdateSettings: (next: AudioSettings) => void;
}

export function AudioStudioPanel({ settings, onUpdateSettings }: AudioStudioPanelProps) {
  const [customTracks, setCustomTracks] = useState<CustomTrackRecord[]>([]);
  const [activeTheme, setActiveTheme] = useState<string>(audioService.getCurrentTheme());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    audioService.loadCustomTracks().then(setCustomTracks);
  }, []);

  const handleImport = async (scene: string, file: File | null) => {
    if (!file) return;
    try {
      await audioService.importTrackForScene(scene, file);
      const list = await audioService.loadCustomTracks();
      setCustomTracks(list);
      setStatusMessage(`Pista «${file.name}» importada localmente para el tema ${scene}.`);
    } catch {
      setStatusMessage('No se pudo importar el archivo de audio seleccionado.');
    }
  };

  const handleRemove = async (scene: string) => {
    await audioService.removeTrackForScene(scene);
    const list = await audioService.loadCustomTracks();
    setCustomTracks(list);
    setStatusMessage(`Se restauró el sintetizador local por defecto para ${scene}.`);
  };

  return (
    <div className="space-y-3">
      {/* Local-only guarantee notice */}
      <div className="rounded-xl bg-[#221A3D] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F4E7C8] flex flex-wrap items-center justify-between gap-2">
        <span>
          <strong>Audio 100% local (sin APIs de pago):</strong> música multicapa generada en tiempo
          real mediante Web Audio API + importador local MP3/WAV/OGG.
        </span>
        <button
          type="button"
          onClick={() => {
            audioService.unlockAudio();
            audioService.playSfx('confirm');
            setStatusMessage('Motor de audio local activado y sonando.');
          }}
          className="px-2.5 py-1 rounded-lg bg-[#D9A959] text-[#14111F] text-[11px] font-bold hover:bg-[#E7BC72] cursor-pointer"
        >
          Probar sonido ahora
        </button>
      </div>

      {statusMessage && (
        <div className="rounded-lg bg-[#1F1A36] border border-[#473D73] px-3 py-1.5 text-xs text-[#E8D5A8]">
          {statusMessage}
        </div>
      )}

      {/* Mixer Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="vol-music" className="font-semibold text-[#F5D996]">
              Música ({Math.round(settings.musicVolume * 100)}%)
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] text-[#D2CAE4] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.musicEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, musicEnabled: e.target.checked })
                }
                className="accent-[#D9A959]"
              />
              Activa
            </label>
          </div>
          <input
            id="vol-music"
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.musicVolume}
            onChange={(e) =>
              onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) })
            }
            className="w-full accent-[#D9A959]"
          />
        </div>

        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="vol-ambient" className="font-semibold text-[#F5D996]">
              Ambiente ({Math.round(settings.ambientVolume * 100)}%)
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] text-[#D2CAE4] cursor-pointer">
              <input
                type="checkbox"
                checked={settings.ambientEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, ambientEnabled: e.target.checked })
                }
                className="accent-[#D9A959]"
              />
              Activo
            </label>
          </div>
          <input
            id="vol-ambient"
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={settings.ambientVolume}
            onChange={(e) =>
              onUpdateSettings({ ...settings, ambientVolume: Number(e.target.value) })
            }
            className="w-full accent-[#D9A959]"
          />
        </div>

        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="vol-sfx" className="font-semibold text-[#F5D996]">
              Efectos SFX ({Math.round(settings.sfxVolume * 100)}%)
            </label>
            <button
              type="button"
              onClick={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
              className="inline-flex items-center gap-1 text-[11px] text-[#F0CF8E] hover:underline cursor-pointer"
            >
              {settings.muted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-[#E06C75]" aria-hidden="true" />
                  <span>Silenciado</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Silenciar todo</span>
                </>
              )}
            </button>
          </div>
          <input
            id="vol-sfx"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) =>
              onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) })
            }
            className="w-full accent-[#D9A959]"
          />
        </div>
      </div>

      {/* Local Theme Catalog & Custom Track Importer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {audioCatalog.tracks.map((track) => {
          const custom = customTracks.find((c) => c.scene === track.scene);
          const isPlaying = activeTheme === track.scene;
          return (
            <div
              key={track.id}
              className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 ${
                isPlaying
                  ? 'bg-[#2B224B] border-[#D9A959]'
                  : 'bg-[#19142C] border-[#332B52]'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#D9A959] shrink-0" aria-hidden="true" />
                  <span className="truncate">{track.title}</span>
                </div>
                <p className="text-[10px] text-[#B6ADCA] truncate">
                  {custom ? `Personalizada: ${custom.fileName}` : `${track.mood} · ${track.bpm} BPM`}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioService.unlockAudio();
                    audioService.setTheme(track.scene as MusicThemeId);
                    setActiveTheme(track.scene);
                  }}
                  aria-label={`Escuchar ${track.title}`}
                  className="w-7 h-7 rounded-lg bg-[#D9A959] text-[#14111F] hover:bg-[#E7BC72] flex items-center justify-center cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </button>

                <label
                  title="Importar MP3/WAV/OGG local"
                  className="w-7 h-7 rounded-lg bg-[#272044] border border-[#443A6E] text-[#EFEAF7] hover:border-[#D9A959] flex items-center justify-center cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <input
                    type="file"
                    accept="audio/mpeg,audio/wav,audio/ogg"
                    className="hidden"
                    onChange={(e) => handleImport(track.scene, e.target.files?.[0] ?? null)}
                  />
                </label>

                {custom && (
                  <button
                    type="button"
                    onClick={() => handleRemove(track.scene)}
                    aria-label={`Quitar pista personalizada de ${track.scene}`}
                    className="w-7 h-7 rounded-lg bg-[#3A2236] text-[#F29BA2] hover:bg-[#4F2D49] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
