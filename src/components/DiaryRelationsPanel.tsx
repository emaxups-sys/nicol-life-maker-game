import { useState } from 'react';
import { BookOpen, Gift, Heart, MessageCircle } from 'lucide-react';
import { MONTHS_ES, SEASON_LABELS } from '../config/gameConstants';
import { getItemById } from '../data/items';
import { NPCS } from '../data/npcs';
import { audioService } from '../services/audioService';
import type { GameSave } from '../types/game';
import { NpcAvatar } from './NpcAvatar';

interface DiaryRelationsPanelProps {
  save: GameSave;
  onTalkNpc: (npcId: string) => void;
  onGiveGift: (itemId: string, npcId: string) => void;
  feedbackMessage: string | null;
}

export function DiaryRelationsPanel({
  save,
  onTalkNpc,
  onGiveGift,
  feedbackMessage,
}: DiaryRelationsPanelProps) {
  const [subTab, setSubTab] = useState<'vinculos' | 'diario'>('vinculos');
  const [selectedGiftByNpc, setSelectedGiftByNpc] = useState<Record<string, string>>({});

  const giftEntries = save.inventory.filter((entry) => {
    const def = getItemById(entry.itemId);
    return def?.category === 'regalo' && entry.quantity > 0;
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            audioService.playSfx('page');
            setSubTab('vinculos');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'vinculos'
              ? 'bg-[#D9A959] text-[#14111F]'
              : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
          }`}
        >
          <Heart className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Vínculos y Personajes ({NPCS.length})</span>
        </button>
        <button
          type="button"
          onClick={() => {
            audioService.playSfx('page');
            setSubTab('diario');
          }}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
            subTab === 'diario'
              ? 'bg-[#D9A959] text-[#14111F]'
              : 'bg-[#211B38] text-[#D2CAE4] hover:bg-[#2C244A]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Crónica mensual ({save.monthlyHistory.length})</span>
        </button>
      </div>

      {feedbackMessage && (
        <div className="rounded-lg bg-[#251E3F] border border-[#D9A959]/45 px-3 py-2 text-xs text-[#F5E6C4]">
          {feedbackMessage}
        </div>
      )}

      {subTab === 'vinculos' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {NPCS.map((npc) => {
            const st = save.npcs[npc.id] ?? {
              id: npc.id,
              affinity: 15,
              trust: 20,
              memories: [`Conoce a Nicol en ${npc.location}.`],
              talkedThisMonth: false,
            };
            const chosenGift = selectedGiftByNpc[npc.id] ?? giftEntries[0]?.itemId ?? '';

            return (
              <div
                key={npc.id}
                className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <NpcAvatar npc={npc} sizeClass="w-14 h-14" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold text-[#FBF7F0] truncate">
                        {npc.name}
                      </h3>
                      <span className="text-[10px] text-[#F0CF8E] shrink-0">{npc.ageDescription}</span>
                    </div>
                    <p className="text-[11px] text-[#C8B9E6] font-medium">{npc.role}</p>
                    <p className="text-[11px] text-[#B8AFC9] mt-0.5 line-clamp-2">{npc.bio}</p>
                  </div>
                </div>

                {/* Affinity & Trust Bars */}
                <div className="grid grid-cols-2 gap-2 text-[10px]">
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[#D8D0EA]">
                      <span>Afinidad</span>
                      <span className="font-mono text-[#F5D996]">{st.affinity}/100</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#100D1C] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#D9A959]"
                        style={{ width: `${st.affinity}%` }}
                      />
                    </div>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[#D8D0EA]">
                      <span>Confianza</span>
                      <span className="font-mono text-[#7BE0AE]">{st.trust}/100</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#100D1C] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#4CAF82]"
                        style={{ width: `${st.trust}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions: Talk & Gift */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={st.talkedThisMonth}
                    onClick={() => {
                      audioService.playSfx('click');
                      onTalkNpc(npc.id);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#272044] border border-[#443A6E] text-[11px] font-semibold text-[#EFEAF7] hover:border-[#D9A959] disabled:opacity-45 cursor-pointer"
                  >
                    <MessageCircle className="w-3 h-3 text-[#D9A959]" aria-hidden="true" />
                    <span>{st.talkedThisMonth ? 'Charlado' : 'Conversar'}</span>
                  </button>

                  {giftEntries.length > 0 && (
                    <div className="flex items-center gap-1 flex-1 min-w-[160px]">
                      <select
                        aria-label={`Elegir regalo para ${npc.name}`}
                        value={chosenGift}
                        onChange={(e) =>
                          setSelectedGiftByNpc((prev) => ({ ...prev, [npc.id]: e.target.value }))
                        }
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#141024] border border-[#3B325E] text-[11px] text-white"
                      >
                        {giftEntries.map((g) => {
                          const def = getItemById(g.itemId);
                          return (
                            <option key={g.itemId} value={g.itemId}>
                              {def?.name} (x{g.quantity})
                            </option>
                          );
                        })}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          if (!chosenGift) return;
                          audioService.playSfx('reward');
                          onGiveGift(chosenGift, npc.id);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D9A959] text-[#14111F] text-[11px] font-bold hover:bg-[#E7BC72] cursor-pointer shrink-0"
                      >
                        <Gift className="w-3 h-3" aria-hidden="true" />
                        <span>Regalar</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : save.monthlyHistory.length === 0 ? (
        <div className="rounded-xl bg-[#1A152E] border border-[#342C54] p-6 text-center text-xs text-[#C2B9D6]">
          Todavía no se ha completado ningún mes. Abre el Calendario para planificar los tres
          períodos del primer mes.
        </div>
      ) : (
        <div className="space-y-2">
          {save.monthlyHistory.map((log) => (
            <div
              key={log.turnIndex}
              className="rounded-xl bg-[#1A152E] border border-[#342C54] p-3 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <strong className="text-[#F5D996]">
                  Año {log.year} · {MONTHS_ES[log.month - 1]} ({SEASON_LABELS[log.season]}) · {log.age} años
                </strong>
                <span
                  className={`font-mono font-semibold ${
                    log.netGoldDelta >= 0 ? 'text-[#7BE0AE]' : 'text-[#F29BA2]'
                  }`}
                >
                  {log.netGoldDelta >= 0 ? `+${log.netGoldDelta}` : log.netGoldDelta} monedas
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
                {log.periodResults.map((p) => (
                  <div
                    key={p.periodIndex}
                    className="rounded-lg bg-[#141024] border border-[#2C2547] px-2.5 py-1.5"
                  >
                    <div className="font-semibold text-[#EFEAF7]">{p.activityName}</div>
                    <div className="text-[10px] text-[#BFB6D4]">{p.summaryText}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
