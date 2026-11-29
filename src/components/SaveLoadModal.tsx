import { useEffect, useState } from 'react';
import { Download, FolderOpen, Save, Trash2, Upload } from 'lucide-react';
import { LIFE_STAGE_SHORT, MONTHS_ES } from '../config/gameConstants';
import { audioService } from '../services/audioService';
import {
  AUTO_SAVE_SLOT,
  deleteSlot,
  exportSaveToJsonString,
  listSaveSlots,
  loadFromSlot,
  MANUAL_SLOTS,
  parseImportedSaveJson,
  saveToSlot,
} from '../services/saveService';
import type { GameSave, SaveSlotSummary } from '../types/game';
import { GameWindow } from './GameWindow';

interface SaveLoadModalProps {
  currentSave: GameSave | null;
  onClose: () => void;
  onLoadSave: (save: GameSave) => void;
}

export function SaveLoadModal({ currentSave, onClose, onLoadSave }: SaveLoadModalProps) {
  const [slots, setSlots] = useState<Record<string, SaveSlotSummary | null>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const refreshSlots = async () => {
    const list = await listSaveSlots();
    setSlots(list);
  };

  useEffect(() => {
    refreshSlots();
  }, []);

  const handleSaveSlot = async (slotKey: string) => {
    if (!currentSave) return;
    await saveToSlot(slotKey, currentSave);
    audioService.playSfx('confirm');
    setStatusMessage(`Partida guardada correctamente en ${slotKey.replace('slot_', 'Ranura ')}.`);
    await refreshSlots();
  };

  const handleLoadSlot = async (slotKey: string) => {
    const loaded = await loadFromSlot(slotKey);
    if (!loaded) {
      audioService.playSfx('alert');
      setStatusMessage('No se pudo cargar la ranura seleccionada.');
      return;
    }
    audioService.playSfx('reward');
    onLoadSave(loaded);
    onClose();
  };

  const handleDeleteSlot = async (slotKey: string) => {
    await deleteSlot(slotKey);
    audioService.playSfx('cancel');
    setStatusMessage('Ranura eliminada.');
    await refreshSlots();
  };

  const handleExportJson = () => {
    if (!currentSave) return;
    const text = exportSaveToJsonString(currentSave);
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nicol_life_maker_${currentSave.profile.lastName.toLowerCase()}_anio${currentSave.calendar.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
    audioService.playSfx('confirm');
    setStatusMessage('Respaldo JSON descargado.');
  };

  const handleImportJson = async (file: File | null) => {
    if (!file) return;
    const text = await file.text();
    const parsed = parseImportedSaveJson(text);
    if (!parsed.ok || !parsed.save) {
      audioService.playSfx('alert');
      setStatusMessage(parsed.error ?? 'Archivo JSON inválido.');
      return;
    }
    await saveToSlot(AUTO_SAVE_SLOT, parsed.save);
    audioService.playSfx('reward');
    onLoadSave(parsed.save);
    onClose();
  };

  const orderedKeys = [AUTO_SAVE_SLOT, ...MANUAL_SLOTS];

  return (
    <GameWindow
      title="Guardar y Cargar Partidas"
      subtitle="Almacenamiento persistente local (IndexedDB + copia localStorage + respaldo JSON)"
      onClose={onClose}
      maxWidthClass="max-w-3xl"
      headerExtra={
        <div className="flex items-center gap-1.5">
          {currentSave && (
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#272044] border border-[#443A6E] text-xs font-medium text-[#EFEAF7] hover:border-[#D9A959] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
              <span className="hidden sm:inline">Exportar JSON</span>
            </button>
          )}
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#272044] border border-[#443A6E] text-xs font-medium text-[#EFEAF7] hover:border-[#D9A959] cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
            <span className="hidden sm:inline">Importar JSON</span>
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => handleImportJson(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>
      }
    >
      <div className="space-y-2.5">
        {statusMessage && (
          <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
            {statusMessage}
          </div>
        )}

        <div className="space-y-2">
          {orderedKeys.map((key) => {
            const summary = slots[key];
            const isAuto = key === AUTO_SAVE_SLOT;
            return (
              <div
                key={key}
                className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#F5D996]">
                      {isAuto ? 'Guardado automático' : `Ranura ${key.replace('slot_', '')}`}
                    </span>
                    {summary && (
                      <span className="text-[11px] text-[#BFB6D4]">
                        {summary.fullName} · {summary.age} años ({LIFE_STAGE_SHORT[summary.lifeStage]})
                      </span>
                    )}
                  </div>
                  {summary ? (
                    <p className="text-[11px] text-[#A89FC0]">
                      Año {summary.year}, {MONTHS_ES[summary.month - 1]} · {summary.gold} monedas
                    </p>
                  ) : (
                    <p className="text-[11px] text-[#7D7496]">Ranura vacía</p>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isAuto && currentSave && (
                    <button
                      type="button"
                      onClick={() => handleSaveSlot(key)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#D9A959] text-[#14111F] text-xs font-bold hover:bg-[#E7BC72] cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Guardar</span>
                    </button>
                  )}

                  {summary && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleLoadSlot(key)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2A224A] border border-[#4C407A] text-xs font-semibold text-white hover:border-[#D9A959] cursor-pointer"
                      >
                        <FolderOpen className="w-3.5 h-3.5 text-[#D9A959]" aria-hidden="true" />
                        <span>Cargar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSlot(key)}
                        aria-label={`Eliminar ${isAuto ? 'guardado automático' : key}`}
                        className="w-8 h-8 rounded-lg bg-[#352035] text-[#F29BA2] hover:bg-[#4A2B4A] flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </GameWindow>
  );
}
