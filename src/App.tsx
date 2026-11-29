import { useEffect, useState } from 'react';
import { AcademyWindow } from './components/AcademyWindow';
import { ActivitySceneModal } from './components/ActivitySceneModal';
import { AdventureWindow, type AdventureMusicMode } from './components/AdventureWindow';
import { AudioStudioPanel } from './components/AudioStudioPanel';
import { CalendarPlanner } from './components/CalendarPlanner';
import { DiaryRelationsPanel } from './components/DiaryRelationsPanel';
import { FestivalWindow } from './components/FestivalWindow';
import { GameWindow } from './components/GameWindow';
import { InventoryWindow } from './components/InventoryWindow';
import { LeftStatusPanel } from './components/LeftStatusPanel';
import { MapWindow } from './components/MapWindow';
import { NewGameWizard } from './components/NewGameWizard';
import { NicolStage } from './components/NicolStage';
import { OrientationGuard } from './components/OrientationGuard';
import { RightCommandPanel, type GameWindowId } from './components/RightCommandPanel';
import { SaveLoadModal } from './components/SaveLoadModal';
import { ShopsWindow } from './components/ShopsWindow';
import { StatsPanel } from './components/StatsPanel';
import { TitleScreen } from './components/TitleScreen';
import { TopHudBar } from './components/TopHudBar';
import { WardrobeWindow } from './components/WardrobeWindow';
import { BACKGROUND_SCENES, getSeasonForMonth, OUTFIT_CONTEXT_LABELS } from './config/gameConstants';
import { getFestivalForSeason } from './data/festivals';
import { getNpcById } from './data/npcs';
import { takeAcademyClass, takePromotionExam } from './engine/academyEngine';
import {
  createNewGameSave,
  executeMonth,
  talkToNpcInHome,
  type NewGameInput,
} from './engine/calendarEngine';
import {
  buyShopItem,
  equipEquipmentItem,
  equipOutfit,
  equipWardrobeLayer,
  giveGiftToNpc,
  sellInventoryItem,
  switchOutfitContext,
  unequipEquipmentSlot,
  unequipWardrobeLayer,
  useInventoryItem,
  useShopService,
} from './engine/economyEngine';
import { applyEventChoice, getEventById } from './engine/eventEngine';
import {
  hasCompetedInFestivalThisYear,
  participateInFestival,
} from './engine/festivalEngine';
import { audioService, type MusicThemeId } from './services/audioService';
import {
  AUTO_SAVE_SLOT,
  listSaveSlots,
  loadFromSlot,
  saveToSlot,
} from './services/saveService';
import type {
  AudioSettings,
  EquipmentSlotKind,
  EventChoice,
  GameSave,
  MonthlyLog,
  MonthPlan,
  OutfitContext,
  SaveSlotSummary,
  WardrobeLayerSlot,
} from './types/game';

type AppScreen = 'title' | 'new_game' | 'playing';

const WINDOW_TITLES: Record<GameWindowId, { title: string; subtitle: string; maxWidth?: string }> = {
  calendar: {
    title: 'Calendario Mensual (3 Períodos)',
    subtitle: 'Planifica las actividades de Nicol y observa su ejecución animada',
    maxWidth: 'max-w-5xl',
  },
  academy: {
    title: 'Academias de Valverde del Alba',
    subtitle: 'Progresión individual de Inicial a Maestro, clases, exámenes y certificados',
    maxWidth: 'max-w-5xl',
  },
  map: {
    title: 'Mapa de Valverde del Alba y Regiones',
    subtitle: 'Explora los distritos de la ciudad o parte hacia las cuatro regiones del valle',
    maxWidth: 'max-w-5xl',
  },
  shops: {
    title: 'Comercios de Valverde del Alba',
    subtitle: 'Ocho establecimientos dedicados con comerciantes ilustrados y catálogo propio',
    maxWidth: 'max-w-5xl',
  },
  wardrobe: {
    title: 'Guardarropa, Equipo Visible y Perfiles',
    subtitle: 'Vista previa en vivo, armas, escudos, accesorios calibrados y cambio por contexto',
    maxWidth: 'max-w-5xl',
  },
  festival: {
    title: 'Festivales Estacionales y Rivales',
    subtitle: 'Primavera, Verano, Otoño e Invierno · Certámenes con memoria de rivales',
    maxWidth: 'max-w-5xl',
  },
  adventure: {
    title: 'Exploración Top-Down y Combate Anime',
    subtitle: 'Recorre mapas por casillas, esquiva o enfrenta enemigos visibles y guarda tu progreso',
    maxWidth: 'max-w-6xl',
  },
  inventory: {
    title: 'Inventario, Equipo y Finanzas',
    subtitle: 'Objetos ilustrados, armas, escudos, protecciones y registro contable',
    maxWidth: 'max-w-4xl',
  },
  stats: {
    title: 'Atributos, Habilidades y Proyección de Finales',
    subtitle: 'Evolución completa de Nicol y horizonte de epílogos',
    maxWidth: 'max-w-5xl',
  },
  relations: {
    title: 'Vínculos, Retratos y Diario Mensual',
    subtitle: 'Habitantes de Valverde del Alba, obsequios y crónicas pasadas',
    maxWidth: 'max-w-5xl',
  },
  audio: {
    title: 'Audio Local y Estudio Musical',
    subtitle: 'Sintetizador Web Audio multicapa 100% local e importador de pistas',
    maxWidth: 'max-w-4xl',
  },
  save: {
    title: 'Guardar y Cargar Partidas',
    subtitle: 'Ranuras persistentes en el navegador y respaldo JSON',
    maxWidth: 'max-w-3xl',
  },
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('title');
  const [save, setSave] = useState<GameSave | null>(null);
  const [autoSaveSummary, setAutoSaveSummary] = useState<SaveSlotSummary | null>(null);
  const [hasAnySave, setHasAnySave] = useState(false);

  const [windowStack, setWindowStack] = useState<GameWindowId[]>([]);
  const [selectedRegionId, setSelectedRegionId] = useState<string | undefined>(undefined);
  const [selectedShopId, setSelectedShopId] = useState<string | undefined>(undefined);
  const [adventureMusicMode, setAdventureMusicMode] = useState<AdventureMusicMode>('exploracion');

  const [plan, setPlan] = useState<MonthPlan>({
    forTurnIndex: 0,
    periods: [null, null, null],
  });
  const [lastMonthLog, setLastMonthLog] = useState<MonthlyLog | null>(null);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  const [dialogueSpeaker, setDialogueSpeaker] = useState('Nicol');
  const [dialogueSpeakerId, setDialogueSpeakerId] = useState<string | null>(null);
  const [dialogueText, setDialogueText] = useState(
    '«¡Buenos días! ¿Qué planes organizaremos hoy en Valverde del Alba?»',
  );

  const [shopFeedback, setShopFeedback] = useState<string | null>(null);
  const [academyFeedback, setAcademyFeedback] = useState<string | null>(null);
  const [wardrobeFeedback, setWardrobeFeedback] = useState<string | null>(null);
  const [festivalFeedback, setFestivalFeedback] = useState<string | null>(null);
  const [diaryFeedback, setDiaryFeedback] = useState<string | null>(null);

  const [audioUnlocked, setAudioUnlocked] = useState<boolean>(audioService.isUnlocked());

  const activeWindow = windowStack.length > 0 ? windowStack[windowStack.length - 1] : null;

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  useEffect(() => {
    audioService.loadCustomTracks();
    return audioService.subscribeLockState(setAudioUnlocked);
  }, []);

  // Contextual local procedural music theme synchronization
  useEffect(() => {
    let targetTheme: MusicThemeId = 'menu';
    if (screen === 'playing' && save) {
      if (activeWindow === 'adventure') {
        targetTheme = adventureMusicMode;
      } else if (activeWindow === 'academy') {
        targetTheme = 'academia';
      } else if (activeWindow === 'shops') {
        targetTheme = 'tienda';
      } else if (activeWindow === 'festival') {
        targetTheme = 'festival';
      } else if (activeWindow === 'map') {
        targetTheme = 'ciudad';
      } else {
        const bgTheme = BACKGROUND_SCENES[save.activeBackgroundId]?.musicTheme;
        targetTheme = (bgTheme as MusicThemeId) ?? 'hogar';
      }
    }
    audioService.setTheme(targetTheme);
  }, [screen, save?.activeBackgroundId, activeWindow, adventureMusicMode]);

  // Automatic contextual outfit profile switching (Hogar / Academia / Ciudad / Aventura / Combate)
  useEffect(() => {
    if (screen !== 'playing' || !save) return;
    if (activeWindow === 'wardrobe') return; // User manually inspects & edits profiles in Wardrobe
    let desiredContext: OutfitContext = 'hogar';
    if (activeWindow === 'adventure') {
      desiredContext =
        adventureMusicMode === 'combate' || adventureMusicMode === 'jefe'
          ? 'combate'
          : 'aventura';
    } else if (activeWindow === 'academy') {
      desiredContext = 'academia';
    } else if (activeWindow === 'shops' || activeWindow === 'map' || activeWindow === 'festival') {
      desiredContext = 'ciudad';
    }
    if (save.activeOutfitContext !== desiredContext) {
      const switched = switchOutfitContext(save, desiredContext);
      setSave(switched);
    }
  }, [screen, activeWindow, adventureMusicMode, save]);

  // Initial load of save summaries + ?autostart=1 support
  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const slots = await listSaveSlots();
      if (!mounted) return;
      const auto = slots[AUTO_SAVE_SLOT] ?? null;
      setAutoSaveSummary(auto);
      setHasAnySave(Object.values(slots).some(Boolean));

      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const existing = await loadFromSlot(AUTO_SAVE_SLOT);
        const startSave =
          existing ??
          createNewGameSave({
            lastName: 'Navarro',
            mode: 'full_story',
            difficulty: 'normal',
            birthdayMonth: 5,
            guardianSignId: 'lucero_alba',
            backgroundId: 'taller_libros',
            seed: 20261128,
          });
        if (!mounted) return;
        applyLoadedSave(startSave);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, []);

  const persistAutoSave = async (next: GameSave) => {
    await saveToSlot(AUTO_SAVE_SLOT, next);
    const slots = await listSaveSlots();
    setAutoSaveSummary(slots[AUTO_SAVE_SLOT] ?? null);
    setHasAnySave(Object.values(slots).some(Boolean));
  };

  const applyLoadedSave = (loaded: GameSave) => {
    setSave(loaded);
    setPlan({ forTurnIndex: loaded.calendar.turnIndex, periods: [null, null, null] });
    setLastMonthLog(null);
    setCalendarError(null);
    setShopFeedback(null);
    setAcademyFeedback(null);
    setWardrobeFeedback(null);
    setFestivalFeedback(null);
    setDiaryFeedback(null);
    setWindowStack([]);
    setDialogueSpeaker(`${loaded.profile.firstName} ${loaded.profile.lastName}`);
    setDialogueSpeakerId(null);
    setDialogueText(
      loaded.calendar.turnIndex === 0
        ? '«¡Qué emoción empezar nuestra crónica en Valverde del Alba!»'
        : '«Lista para continuar con nuestros planes de este mes.»',
    );
    audioService.updateSettings(loaded.audioSettings);
    setScreen('playing');
  };

  const handleStartNewGame = async (input: NewGameInput) => {
    const fresh = createNewGameSave(input);
    await persistAutoSave(fresh);
    applyLoadedSave(fresh);
  };

  const handleContinueAutoSave = async () => {
    const loaded = await loadFromSlot(AUTO_SAVE_SLOT);
    if (loaded) {
      applyLoadedSave(loaded);
    } else {
      setScreen('new_game');
    }
  };

  const updateSaveAndAutoPersist = (next: GameSave) => {
    setSave(next);
    persistAutoSave(next);
  };

  const openRootWindow = (id: GameWindowId) => {
    setWindowStack([id]);
  };

  const pushWindow = (id: GameWindowId) => {
    setWindowStack((prev) => (prev[prev.length - 1] === id ? prev : [...prev, id]));
  };

  const popWindow = () => {
    setWindowStack((prev) => prev.slice(0, -1));
  };

  const closeAllWindows = () => {
    setWindowStack([]);
    setAdventureMusicMode('exploracion');
  };

  const handleExecuteMonth = () => {
    if (!save) return;
    setCalendarError(null);
    const result = executeMonth(save, plan);
    if (!result.ok) {
      audioService.playSfx('alert');
      setCalendarError(result.error ?? 'No se pudo procesar el mes.');
      return;
    }
    audioService.playSfx('reward');
    updateSaveAndAutoPersist(result.save);
    setPlan({
      forTurnIndex: result.save.calendar.turnIndex,
      periods: [null, null, null],
    });
    setLastMonthLog(result.log ?? null);
  };

  const handleCloseMonthlySummary = () => {
    const hasEvent = Boolean(save?.pendingEventId);
    setLastMonthLog(null);
    if (hasEvent) {
      closeAllWindows();
    }
  };

  const handleSelectEventChoice = (choice: EventChoice) => {
    if (!save) return;
    const evt = getEventById(save.pendingEventId);
    if (!evt) return;
    const next = applyEventChoice(save, evt, choice);
    updateSaveAndAutoPersist(next);
    setDialogueSpeaker(evt.speakerName);
    setDialogueSpeakerId(evt.speakerId ?? null);
    setDialogueText(choice.resultText);
  };

  const handleChangeScene = (bgId: string) => {
    if (!save) return;
    const next = { ...save, activeBackgroundId: bgId };
    updateSaveAndAutoPersist(next);
  };

  const handleTalkNpc = (npcId: string) => {
    if (!save) return;
    const res = talkToNpcInHome(save, npcId);
    const npcDef = getNpcById(npcId);
    if (res.ok) {
      updateSaveAndAutoPersist(res.save);
      setDialogueSpeaker(npcDef?.name ?? 'Habitante de Valverde');
      setDialogueSpeakerId(npcId);
      setDialogueText(res.dialogue);
      setDiaryFeedback(res.dialogue);
    } else {
      setDialogueText(res.dialogue);
      setDiaryFeedback(res.dialogue);
    }
  };

  const handleTakeAcademyClass = (disciplineId: string) => {
    if (!save) return;
    const res = takeAcademyClass(save, disciplineId);
    setAcademyFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleTakeAcademyExam = (disciplineId: string) => {
    if (!save) return;
    const res = takePromotionExam(save, disciplineId);
    setAcademyFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleBuyItem = (itemId: string, shopId: string) => {
    if (!save) return;
    const res = buyShopItem(save, itemId, shopId);
    setShopFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleSellItem = (itemId: string, shopId: string) => {
    if (!save) return;
    const res = sellInventoryItem(save, itemId, shopId);
    setShopFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleUseShopService = (shopId: string) => {
    if (!save) return;
    const res = useShopService(save, shopId);
    setShopFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleUseItem = (itemId: string) => {
    if (!save) return;
    const res = useInventoryItem(save, itemId);
    setShopFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleEquipOutfit = (outfitId: string) => {
    if (!save) return;
    const res = equipOutfit(save, outfitId);
    setWardrobeFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleEquipLayer = (layerId: string) => {
    if (!save) return;
    const res = equipWardrobeLayer(save, layerId);
    setWardrobeFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleUnequipLayer = (slot: WardrobeLayerSlot) => {
    if (!save) return;
    const res = unequipWardrobeLayer(save, slot);
    setWardrobeFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleEquipGear = (itemId: string) => {
    if (!save) return;
    const res = equipEquipmentItem(save, itemId);
    setWardrobeFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleUnequipGear = (slot: EquipmentSlotKind) => {
    if (!save) return;
    const res = unequipEquipmentSlot(save, slot);
    setWardrobeFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleSwitchOutfitContext = (ctx: OutfitContext) => {
    if (!save) return;
    const next = switchOutfitContext(save, ctx);
    setWardrobeFeedback(`Perfil de vestuario cambiado a «${OUTFIT_CONTEXT_LABELS[ctx]}».`);
    updateSaveAndAutoPersist(next);
  };

  const handleToggleCompanion = () => {
    if (!save) return;
    const nextCompanion = save.activeCompanionId === 'clara' ? null : 'clara';
    setWardrobeFeedback(
      nextCompanion
        ? 'Clara Mendoza acompañará a Nicol en la exploración y el combate.'
        : 'Nicol explorará las regiones en solitario.',
    );
    updateSaveAndAutoPersist({ ...save, activeCompanionId: nextCompanion });
  };

  const handleChangePose = (poseKey: string) => {
    if (!save) return;
    updateSaveAndAutoPersist({ ...save, activePoseKey: poseKey });
  };

  const handleParticipateFestival = (festivalId: string) => {
    if (!save) return;
    const res = participateInFestival(save, festivalId);
    setFestivalFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleGiveGift = (itemId: string, npcId: string) => {
    if (!save) return;
    const res = giveGiftToNpc(save, itemId, npcId);
    setDiaryFeedback(res.message);
    if (res.ok) updateSaveAndAutoPersist(res.save);
  };

  const handleUpdateAudioSettings = (nextAudio: AudioSettings) => {
    audioService.updateSettings(nextAudio);
    if (!save) return;
    updateSaveAndAutoPersist({ ...save, audioSettings: nextAudio });
  };

  if (screen === 'title') {
    return (
      <>
        <OrientationGuard />
        <TitleScreen
          autoSaveSummary={autoSaveSummary}
          hasAnySave={hasAnySave}
          onNewGame={() => setScreen('new_game')}
          onContinue={handleContinueAutoSave}
          onOpenLoad={() => setWindowStack(['save'])}
        />
        {activeWindow === 'save' && (
          <SaveLoadModal
            currentSave={save}
            onClose={closeAllWindows}
            onLoadSave={applyLoadedSave}
          />
        )}
      </>
    );
  }

  if (screen === 'new_game' || !save) {
    return (
      <>
        <OrientationGuard />
        <NewGameWizard
          onBack={() => setScreen('title')}
          onStart={handleStartNewGame}
        />
      </>
    );
  }

  const activeEvent = getEventById(save.pendingEventId);
  const currentSeason = getSeasonForMonth(save.calendar.month);
  const activeSeasonFestival = getFestivalForSeason(currentSeason);
  const festivalPending = !hasCompetedInFestivalThisYear(save, activeSeasonFestival.id);

  return (
    <div className="h-[100dvh] w-[100dvw] overflow-hidden bg-[#100D1C] text-[#F4EFE6] flex flex-col">
      <OrientationGuard />

      <TopHudBar
        save={save}
        audioUnlocked={audioUnlocked}
        onUnlockAudio={() => {
          audioService.unlockAudio();
          audioService.playSfx('confirm');
        }}
        onToggleMute={() =>
          handleUpdateAudioSettings({
            ...save.audioSettings,
            muted: !save.audioSettings.muted,
          })
        }
        onOpenSaveLoad={() => {
          audioService.playSfx('click');
          openRootWindow('save');
        }}
        onOpenFestival={() => {
          audioService.playSfx('page');
          openRootWindow('festival');
        }}
        onReturnTitle={() => {
          audioService.playSfx('cancel');
          closeAllWindows();
          setScreen('title');
        }}
      />

      {/* Fixed Horizontal Game Shell: Left Status + Center Stage + Right Commands */}
      <main className="flex-1 min-h-0 flex overflow-hidden">
        <LeftStatusPanel
          save={save}
          onOpenStats={() => {
            audioService.playSfx('page');
            openRootWindow('stats');
          }}
          onOpenWardrobe={() => {
            audioService.playSfx('page');
            openRootWindow('wardrobe');
          }}
        />

        <NicolStage
          save={save}
          activeEvent={activeEvent}
          dialogueText={dialogueText}
          dialogueSpeaker={dialogueSpeaker}
          dialogueSpeakerId={dialogueSpeakerId}
          onSelectEventChoice={handleSelectEventChoice}
          onChangeScene={handleChangeScene}
          onTalkMateo={() => handleTalkNpc('mateo')}
          onGoCalendar={() => openRootWindow('calendar')}
          onDismissTutorial={() =>
            updateSaveAndAutoPersist({ ...save, tutorialCompleted: true })
          }
        />

        <RightCommandPanel
          activeWindow={activeWindow}
          festivalBadge={festivalPending}
          onOpenWindow={openRootWindow}
        />
      </main>

      {/* Nine-Slice Overlay Window Stack */}
      {activeWindow && activeWindow !== 'save' && (
        <GameWindow
          title={WINDOW_TITLES[activeWindow].title}
          subtitle={WINDOW_TITLES[activeWindow].subtitle}
          maxWidthClass={WINDOW_TITLES[activeWindow].maxWidth}
          onClose={closeAllWindows}
          onBack={windowStack.length > 1 ? popWindow : closeAllWindows}
          backLabel={windowStack.length > 1 ? 'Volver' : 'Escenario'}
        >
          {activeWindow === 'calendar' && (
            <CalendarPlanner
              save={save}
              plan={plan}
              onUpdatePlan={setPlan}
              onExecuteMonth={handleExecuteMonth}
              lastMonthLog={lastMonthLog}
              onCloseSummary={handleCloseMonthlySummary}
              errorMessage={calendarError}
            />
          )}

          {activeWindow === 'academy' && (
            <AcademyWindow
              save={save}
              feedback={academyFeedback}
              onTakeClass={handleTakeAcademyClass}
              onTakeExam={handleTakeAcademyExam}
            />
          )}

          {activeWindow === 'map' && (
            <MapWindow
              save={save}
              onGoHome={closeAllWindows}
              onOpenAcademy={() => pushWindow('academy')}
              onOpenShops={() => {
                setSelectedShopId(undefined);
                pushWindow('shops');
              }}
              onOpenFestival={() => pushWindow('festival')}
              onSelectRegion={(regId) => {
                setSelectedRegionId(regId);
                pushWindow('adventure');
              }}
            />
          )}

          {activeWindow === 'shops' && (
            <ShopsWindow
              save={save}
              initialShopId={selectedShopId}
              feedback={shopFeedback}
              onBuyItem={handleBuyItem}
              onSellItem={handleSellItem}
              onUseService={handleUseShopService}
            />
          )}

          {activeWindow === 'wardrobe' && (
            <WardrobeWindow
              save={save}
              feedback={wardrobeFeedback}
              onEquipOutfit={handleEquipOutfit}
              onEquipLayer={handleEquipLayer}
              onUnequipLayer={handleUnequipLayer}
              onEquipGear={handleEquipGear}
              onUnequipGear={handleUnequipGear}
              onSwitchContext={handleSwitchOutfitContext}
              onToggleCompanion={handleToggleCompanion}
              onChangePose={handleChangePose}
            />
          )}

          {activeWindow === 'festival' && (
            <FestivalWindow
              save={save}
              feedback={festivalFeedback}
              onParticipate={handleParticipateFestival}
            />
          )}

          {activeWindow === 'adventure' && (
            <AdventureWindow
              save={save}
              initialRegionId={selectedRegionId}
              onUpdateSave={updateSaveAndAutoPersist}
              onMusicModeChange={setAdventureMusicMode}
              onExitRegion={popWindow}
            />
          )}

          {activeWindow === 'inventory' && (
            <InventoryWindow
              save={save}
              feedback={shopFeedback}
              onUseItem={handleUseItem}
            />
          )}

          {activeWindow === 'stats' && <StatsPanel save={save} />}

          {activeWindow === 'relations' && (
            <DiaryRelationsPanel
              save={save}
              onTalkNpc={handleTalkNpc}
              onGiveGift={handleGiveGift}
              feedbackMessage={diaryFeedback}
            />
          )}

          {activeWindow === 'audio' && (
            <AudioStudioPanel
              settings={save.audioSettings}
              onUpdateSettings={handleUpdateAudioSettings}
            />
          )}
        </GameWindow>
      )}

      {/* Animated 3-Period Activity Execution & Monthly Summary Modal */}
      {lastMonthLog && (
        <ActivitySceneModal
          save={save}
          log={lastMonthLog}
          onFinish={handleCloseMonthlySummary}
        />
      )}

      {activeWindow === 'save' && (
        <SaveLoadModal
          currentSave={save}
          onClose={closeAllWindows}
          onLoadSave={applyLoadedSave}
        />
      )}
    </div>
  );
}
