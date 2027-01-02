import {BellBook} from './components/BellBook';
import {groveMap,record,finale} from './engine/chronicle';
import {active as currentHero} from './engine/contracts';
import {bootState,desktop,checkpoint,save} from './engine/desktop';
import {preferences,updatePreferences} from './engine/preferences';
import {monitor,GameClock,STEP,rasterScale} from './engine/performance';
import {Archives,PerformanceReadout} from './components/ClientPanel';
import {pin,offers,value,activity} from './engine/bounties';
import {expeditionMap} from './engine/expedition';
import {RunOverlay} from './components/ExpeditionPanel';
import { ContractBoard } from './components/ContractBoard';
import { arena,jobs,payRitual,periods,ready } from './engine/contracts';
import { adapt,weapon } from './engine/weapons';
import { Journey, Settings, Survey } from './components/AdventureHUD';
import { GUIDE_DONE } from './engine/adventure';
import React, { useEffect, useRef, useState } from 'react';
import { ASSET_MANIFEST } from './data/assetManifest';
import { ALL_SKILLS, CLASS_META } from './data/skillsData';
import { assetCache } from './engine/assetsLoader';
import { soundEngine } from './engine/audio';
import {
  DungeonCombatRuntime,
  HudSnapshot,
  NpcPanelKind,
  isBlockedBrowserMouseButton,
  isImeKeyEvent,
  reconcileNavGuardState,
  resolveActionCode,
  syncHeldMouseButtons
} from './engine/combatEngine';
import { DungeonMap, generateDungeonMap, generateTownMap } from './engine/dungeonGen';
import {
  createNewCharacter,
  exportSaveCode,
  importSaveCode,
  loadAccountState
} from './engine/saveStorage';
import { AccountSaveState, CharacterSave, ClassId, DifficultyId, EquipmentItem } from './types/game';
import { CraftingAndTownModal } from './components/CraftingAndTownModal';
import { InventoryModal } from './components/InventoryModal';
import { ItemTooltip } from './components/ItemTooltip';
import { SkillsAndTreeModal } from './components/SkillsAndTreeModal';
import { hasEnigma } from './engine/statsCalc';

type ActiveModal =
  | null
  | { type:'book'; start:'story'|'school'|'workshop'|'moves' }
  | { type:'board'; start:'任务'|'主城商城'|'召唤祭坛'|'远征' }
  | { type: 'survey' | 'settings' }
  | { type: 'inventory' }
  | { type: 'skills'; tab: 'skills' | 'tree' }
  | { type: 'town'; tab: NpcPanelKind };

export const App: React.FC = () => {
  const [account, setAccount] = useState<AccountSaveState>(() => bootState??loadAccountState());
  const [screen, setScreen] = useState<'title' | 'play'>('title');
  const [assetsReady, setAssetsReady] = useState(false);

  // Title screen character creation & save code state
  const [newCharName, setNewCharName] = useState('凯尔·猎魔人');
  const [newCharClass, setNewCharClass] = useState<ClassId>('vanguard');
  const [newCharHardcore, setNewCharHardcore] = useState(false);
  const [saveCodeBox, setSaveCodeBox] = useState('');
  const [saveFeedback, setSaveFeedback] = useState('');

  // In-game modal & HUD state
  const [modal, setModal] = useState<ActiveModal>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [currentDiff, setCurrentDiff] = useState<DifficultyId>('normal');
  const [imeWarning, setImeWarning] = useState(false);
  const [showKeys, setShowKeys] = useState(() => new URLSearchParams(window.location.search).get('keys') === '1');
  const lastMove = useRef('等待按键');
  const [navGuardWarning, setNavGuardWarning] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const runtimeRef = useRef<DungeonCombatRuntime | null>(null);
  const priorStats=useRef<CharacterSave|null>(null);
  const accountRef = useRef<AccountSaveState>(account);
  const modalRef = useRef<ActiveModal>(modal);
  const imeWarnTimerRef = useRef<number | null>(null);
  const navWarnTimerRef = useRef<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);

  const focusGameCanvas = () => {
    const active = document.activeElement as HTMLElement | null;
    if (active && active !== canvasRef.current && typeof active.blur === 'function') {
      const tag = active.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
        active.blur();
      }
    }
    canvasRef.current?.focus({ preventScroll: true });
  };

  const flagImeInterference = () => {
    setImeWarning(true);
    if (imeWarnTimerRef.current !== null) window.clearTimeout(imeWarnTimerRef.current);
    imeWarnTimerRef.current = window.setTimeout(() => {
      setImeWarning(false);
      imeWarnTimerRef.current = null;
    }, 5500);
  };

  const flagNavGuardIntercept = () => {
    setNavGuardWarning(true);
    if (navWarnTimerRef.current !== null) window.clearTimeout(navWarnTimerRef.current);
    navWarnTimerRef.current = window.setTimeout(() => {
      setNavGuardWarning(false);
      navWarnTimerRef.current = null;
    }, 6500);
  };

  const ensureHistoryGuard = (currentState: unknown) => {
    try {
      const steps = reconcileNavGuardState(currentState);
      for (const embersGuard of steps) {
        window.history.pushState({ embersGuard }, '', window.location.href);
      }
    } catch {
      // Ignore if sandboxed history API is restricted
    }
  };

  const resetInput = () => {
    runtimeRef.current?.resetInput();
  };
  useEffect(() => {
    if (modal) {
      resetInput();
      soundEngine.menu();
    } else if (screen === 'play') {
      requestAnimationFrame(() => focusGameCanvas());
    }
  }, [modal, screen]);
  modalRef.current = modal;

  const activeChar: CharacterSave =
    account.characters.find((c) => c.id === account.activeCharId) ?? account.characters[0];

  useEffect(() => {
    assetCache.preloadCore().then(() => setAssetsReady(true));
  }, []);

  useEffect(() => {
    soundEngine.sfxEnabled = account.soundEnabled;
    soundEngine.setMusic(account.musicEnabled);
    save(account,setSaveFailed);
    if (runtimeRef.current) {
      const ch = account.characters.find((c) => c.id === account.activeCharId) ?? account.characters[0];
      const old=priorStats.current;
      if(!old||old.id!==ch.id||old.school!==ch.school||old.level!==ch.level||old.equipment!==ch.equipment||
         old.allocatedPassives!==ch.allocatedPassives||old.skillLevels!==ch.skillLevels||
         old.allocatedStr!==ch.allocatedStr||old.allocatedInt!==ch.allocatedInt||old.allocatedDex!==ch.allocatedDex||
         old.ascendancy!==ch.ascendancy||old.hotbar!==ch.hotbar||old.selectedSkillRunes!==ch.selectedSkillRunes){
        runtimeRef.current.refreshStats(ch);
      }
      priorStats.current=ch;
      if (ch.dead) {
        resetInput();
        setModal(null);
        setScreen('title');
      }
    }
  }, [account]);

  const mutateAccount = (mutator: (prev: AccountSaveState) => AccountSaveState) => {
    // Resolve pickups synchronously. React may defer or replay functional updaters.
    let next = mutator(accountRef.current);
    const selected=next.characters.find(c=>c.id===next.activeCharId);
    if(selected&&selected.contracts&&!periods(selected).day.offers){
      next={...next,characters:next.characters.map(c=>c===selected?pin(c):c)};
    }
    accountRef.current = next;
    setAccount(next);
  };

  const replace=async(imported:AccountSaveState)=>{
    if(!window.confirm('将替换所有角色和仓库。'+(desktop?'系统会先备份当前进度。':'请先导出当前存档。')+'继续？'))return;
    const before=accountRef.current;
    try{await checkpoint(before)}
    catch{setSaveFeedback('备份失败，已取消替换。');return}
    if(before!==accountRef.current){setSaveFeedback('进度有变化，请重试。');return}
    mutateAccount(()=>imported);
    setSaveFeedback('已恢复角色和仓库。');
  };

  const loadMapIntoRuntime = (map: DungeonMap, charSnap: CharacterSave) => {
    const previous = !modalRef.current ? runtimeRef.current : null;
    setCurrentDiff(map.difficulty);
    setHud(null);
    const nextRt = new DungeonCombatRuntime(map, charSnap, {
      onMutateAccount: mutateAccount,
      onOpenNpcPanel: (panel) => setModal({ type: 'town', tab: panel }),
      onRequestFloorChange: (mode) => {
        const curAcc = accountRef.current;
        const curChar = curAcc.characters.find((c) => c.id === curAcc.activeCharId) ?? curAcc.characters[0];
        const curMap = runtimeRef.current?.map;
        if (!curMap) return;

        if (mode === 'town') {
          loadMapIntoRuntime(generateTownMap(curMap.difficulty), curChar);
        } else if (mode === 'next_floor') {
          const nextFloor = Math.min(25, curMap.globalFloor + 1);
          mutateAccount((prev) => ({
            ...prev,
            characters: prev.characters.map((c) =>
              c.id === curChar.id
                ? {
                    ...c,
                    unlockedFloorByDiff: {
                      ...c.unlockedFloorByDiff,
                      [curMap.difficulty]: Math.max(c.unlockedFloorByDiff[curMap.difficulty], nextFloor)
                    }
                  }
                : c
            )
          }));
          loadMapIntoRuntime(generateDungeonMap({ difficulty: curMap.difficulty, globalFloor: nextFloor }), curChar);
        } else if (mode === 'advance_difficulty') {
          if (curMap.difficulty === 'normal') {
            mutateAccount((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === curChar.id
                  ? {
                      ...c,
                      highestDifficulty: c.highestDifficulty === 'hell' ? 'hell' : 'nightmare',
                      unlockedFloorByDiff: { ...c.unlockedFloorByDiff, nightmare: Math.max(1, c.unlockedFloorByDiff.nightmare) }
                    }
                  : c
              )
            }));
            loadMapIntoRuntime(generateDungeonMap({ difficulty: 'nightmare', globalFloor: 1 }), curChar);
          } else if (curMap.difficulty === 'nightmare') {
            mutateAccount((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === curChar.id
                  ? {
                      ...c,
                      highestDifficulty: 'hell',
                      unlockedFloorByDiff: { ...c.unlockedFloorByDiff, hell: Math.max(1, c.unlockedFloorByDiff.hell) }
                    }
                  : c
              )
            }));
            loadMapIntoRuntime(generateDungeonMap({ difficulty: 'hell', globalFloor: 1 }), curChar);
          } else {
            mutateAccount((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === curChar.id ? { ...c, highestAtlasTier: Math.max(1, c.highestAtlasTier) } : c
              )
            }));
            loadMapIntoRuntime(generateTownMap('hell'), curChar);
            setModal({ type: 'town', tab: 'waypoint' });
          }
        }
      }
    });
    if (previous) {
      previous.keysDown.forEach((key) => nextRt.keysDown.add(key));
      previous.imeKeyTimers.forEach((timer, key) => nextRt.imeKeyTimers.set(key, timer));
    }
    nextRt.openBook=()=>setModal({type:'book',start:'workshop'});
    runtimeRef.current = nextRt;
  };

  const enterGame = (charToPlay: CharacterSave) => {
    const active = document.activeElement as HTMLElement | null;
    if (active && typeof active.blur === 'function') active.blur();
    soundEngine.unlock();
    setModal(null);
    setImeWarning(false);
    setNavGuardWarning(false);
    ensureHistoryGuard(window.history.state);
    setScreen('play');
    mutateAccount(a=>({...a,characters:a.characters.map(c=>c.id===charToPlay.id?pin(c):c)}));
    loadMapIntoRuntime(generateTownMap(charToPlay.highestDifficulty), charToPlay);
    if (charToPlay.trainingStep === undefined && runtimeRef.current?.training.step === 0) {
      // Remember the first step even when the player leaves before moving.
      mutateAccount(prev => ({...prev, characters: prev.characters.map(c=>
        c.id === charToPlay.id ? {...c, trainingStep:0} : c)}));
    }
  };

  // Main 60FPS Game Loop & Input Bindings
  useEffect(() => {
    if (screen !== 'play') {runtimeRef.current=null;priorStats.current=null;return}
    const clock=new GameClock();
    monitor.reset();
    ensureHistoryGuard(window.history.state);
    requestAnimationFrame(() => focusGameCanvas());

    const isEditableTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || Boolean(el.isContentEditable);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if(runtimeRef.current?.expedition.paused&&!modalRef.current)return;
      if (e.ctrlKey || e.metaKey || e.altKey) {
        if (!modalRef.current && !isEditableTarget(e.target)) lastMove.current = '组合键 · 请松开 Ctrl / Alt / Win';
        return;
      }
      if ((e.key === 'Escape' || (e.code === 'KeyO' && modalRef.current?.type === 'settings')) && modalRef.current) {
        e.preventDefault();
        setModal(null);
        return;
      }
      if (isEditableTarget(e.target)) return;

      if(e.code==='F3'&&!modalRef.current){
        e.preventDefault();
        if(!e.repeat)updatePreferences({meter:!preferences.meter});
        return;
      }
      // 1. Capture movement before action hotkeys and page shortcuts.
      if (!modalRef.current && runtimeRef.current) {
        const moveKey = runtimeRef.current.pressKeyEvent(e);
        if (moveKey) {
          lastMove.current = ({ KeyW:'W ↑', KeyA:'A ←', KeyS:'S ↓', KeyD:'D →', ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→' })[moveKey];
          e.preventDefault();
          e.stopImmediatePropagation();
          return;
        }
      }

      if (isImeKeyEvent(e) && !modalRef.current) {
        flagImeInterference();
        focusGameCanvas();
      }

      const actionCode = resolveActionCode(e);

      if (actionCode === 'KeyZ' && !modalRef.current && runtimeRef.current) {
        e.preventDefault();
        runtimeRef.current.revealLoot = true;
        return;
      }
      if (actionCode === 'Tab' && (!modalRef.current || modalRef.current.type === 'survey')) {
        e.preventDefault();
        if (!e.repeat) setModal(m=>m ? null : {type:'survey'});
        return;
      }
      if (actionCode === 'KeyO' && (!modalRef.current || modalRef.current.type === 'settings')) {
        if (!e.repeat) setModal(m=>m ? null : {type:'settings'});
        return;
      }

      // Allow holding X as a gesture-free keyboard mirror for Right-Click Skill (Slot 1)
      if (actionCode === 'KeyX' && !modalRef.current && runtimeRef.current) {
        e.preventDefault();
        const rt = runtimeRef.current;
        const curAcc = accountRef.current;
        const curChar = curAcc.characters.find((c) => c.id === curAcc.activeCharId) ?? curAcc.characters[0];
        if (!curChar.dead) {
          rt.keysDown.add('KeyX');
          rt.mouseRightDown = true;
          if (!e.repeat) {
            const cvs = canvasRef.current;
            if (cvs) {
              const { x, y } = rt.screenToWorld(cvs.clientWidth, cvs.clientHeight);
              rt.castSkillSlot(1, curChar, x, y);
            }
          }
        }
        return;
      }

      // 2. One-shot action & modal hotkeys skip OS key-repeat
      if (e.repeat) return;

      if (actionCode === 'Escape') {
        setModal((m) => (m ? null : m));
        return;
      }
      if(e.code==='KeyL'||e.code==='KeyU'){
        e.preventDefault();
        const start=e.code==='KeyL'?'story':'school';
        setModal(m=>m?.type==='book'&&m.start===start?null:{type:'book',start});
        return;
      }
      if (actionCode==='KeyJ'){
        e.preventDefault();
        setModal(m=>m?.type==='board'?null:{type:'board',start:'任务'});
        return;
      }
      if (actionCode === 'KeyI' || actionCode === 'KeyB') {
        e.preventDefault();
        setModal((m) => (m?.type === 'inventory' ? null : { type: 'inventory' }));
        return;
      }
      if (actionCode === 'KeyK') {
        e.preventDefault();
        setModal((m) => (m?.type === 'skills' && m.tab === 'skills' ? null : { type: 'skills', tab: 'skills' }));
        return;
      }
      if (actionCode === 'KeyT' || actionCode === 'KeyP') {
        e.preventDefault();
        setModal((m) => (m?.type === 'skills' && m.tab === 'tree' ? null : { type: 'skills', tab: 'tree' }));
        return;
      }
      if (actionCode === 'KeyF' || actionCode === 'KeyC') {
        e.preventDefault();
        setModal((m) => (m?.type === 'town' && m.tab === 'blacksmith' ? null : { type: 'town', tab: 'blacksmith' }));
        return;
      }
      if(actionCode==='KeyV' && runtimeRef.current?.map.isTown){
        e.preventDefault();setModal({type:'board',start:'远征'});return;
      }
      if (actionCode === 'KeyM') {
        e.preventDefault();
        setModal((m) => (m?.type === 'town' && m.tab === 'waypoint' ? null : { type: 'town', tab: 'waypoint' }));
        return;
      }

      if (modalRef.current) return;
      const rt = runtimeRef.current;
      if (!rt) return;

      const curAcc = accountRef.current;
      const curChar = curAcc.characters.find((c) => c.id === curAcc.activeCharId) ?? curAcc.characters[0];
      if (curChar.dead) return;
      if(e.code==='KeyG'){
        e.preventDefault();rt.startArt(curChar);return;
      }
      if(e.code==='KeyY'){
        e.preventDefault();rt.parry(curChar);return;
      }
      if (actionCode === 'Space') {
        e.preventDefault();
        rt.triggerDash();
      } else if (actionCode === 'KeyQ') {
        e.preventDefault();
        rt.useFlask('hp');
      } else if (actionCode === 'Digit5' || actionCode === 'KeyR') {
        e.preventDefault();
        rt.useFlask('mp');
      } else if (actionCode === 'KeyE') {
        e.preventDefault();
        if (!rt.executeBoss(curChar)&&!rt.interactNearestProp(curChar)) rt.pickupNearest();
      } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(actionCode)) {
        e.preventDefault();
        const slotIdx = Number(actionCode.replace('Digit', '')) + 1; // Digit1 -> slot 2, Digit4 -> slot 5
        const cvs = canvasRef.current;
        if (cvs) {
          const { x, y } = rt.screenToWorld(cvs.clientWidth, cvs.clientHeight);
          rt.castSkillSlot(slotIdx, curChar, x, y);
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const rt = runtimeRef.current;
      if (!rt) return;
      if(e.code==='KeyG'&&!modalRef.current)rt.releaseArt(currentHero(accountRef.current));
      rt.releaseKeyEvent(e);
      if (resolveActionCode(e) === 'KeyZ') rt.revealLoot = false;
      if (resolveActionCode(e) === 'KeyX') {
        rt.keysDown.delete('KeyX');
        rt.mouseRightDown = false;
      }
    };

    const handleCompositionStart = (e: CompositionEvent) => {
      if (modalRef.current || isEditableTarget(e.target)) return;
      flagImeInterference();
      focusGameCanvas();
    };

    // Block native context menu everywhere in play screen (without stopPropagation so React Inventory right-click still fires)
    const handleContextMenu = (e: MouseEvent) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    // Block Mouse4/Mouse5 browser Back/Forward, Middle-click autoscroll, and non-editable RMB native actions
    const handleGlobalMouseDown = (e: MouseEvent) => {
      if (e.button === 1 || e.button === 3 || e.button === 4) {
        e.preventDefault();
        if (e.button === 3 || e.button === 4) flagNavGuardIntercept();
      } else if (e.button === 2 && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const releaseMouse = (e: MouseEvent) => {
      if (isBlockedBrowserMouseButton(e.button) && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
      const rt = runtimeRef.current;
      if (!rt) return;
      if (e.button === 0) rt.mouseLeftDown = false;
      if (e.button === 2) rt.mouseRightDown = false;
    };

    const handleAuxClick = (e: MouseEvent) => {
      if (isBlockedBrowserMouseButton(e.button) && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    // Prevent browser "Super Drag" from opening HUD icons or text in a new tab
    const handleDragStart = (e: DragEvent) => {
      if (!isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    // Prevent Shift+Wheel (browser Back/Forward) and Ctrl+Wheel (page zoom) on the game canvas
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault();
        return;
      }
      if (!modalRef.current && (e.target === canvasRef.current || e.shiftKey)) {
        e.preventDefault();
      }
    };

    // Absorb browser-level Right-Click Mouse Gestures (e.g. Edge/360/QQ Right-Drag-Left = History Back) in-place without leaving the game
    const handlePopState = (e: PopStateEvent) => {
      if (runtimeRef.current) {
        runtimeRef.current.mouseRightDown = false;
        runtimeRef.current.mouseLeftDown = false;
      }
      ensureHistoryGuard(e.state);
      flagNavGuardIntercept();
      focusGameCanvas();
    };

    // Last-resort guard against mouse gestures that try to close tab or jump to an external URL mid-session
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if(desktop)return;
      e.preventDefault();
      e.returnValue = '';
    };

    const handleWindowBlur = () => resetInput();

    const handleVisibilityChange = () => {
      if (document.hidden) resetInput();
      clock.reset();monitor.reset();
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('compositionstart', handleCompositionStart, { capture: true });
    window.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('mousedown', handleGlobalMouseDown, { capture: true });
    window.addEventListener('mouseup', releaseMouse, { capture: true });
    window.addEventListener('auxclick', handleAuxClick, { capture: true });
    window.addEventListener('dragstart', handleDragStart, { capture: true });
    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    window.addEventListener('popstate', handlePopState);
    window.addEventListener('beforeunload', handleBeforeUnload);
    window.addEventListener('blur', handleWindowBlur);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    let animId = 0;
    let wasPaused=false;
    let hudTick = 0;
    let playSecAccum = 0;

    const frame = (now: number) => {
      animId=requestAnimationFrame(frame);
      if(document.hidden)return;
      const paused=!!modalRef.current||!!runtimeRef.current?.expedition.paused;
      if(paused!==wasPaused){clock.reset();monitor.reset();wasPaused=paused}
      const frameTime=clock.advance(now,paused?15:preferences.fps);
      if(!frameTime)return;
      const {elapsed,steps}=frameTime;
      const dt=elapsed/1000;
      monitor.sync();
      const begin=performance.now();
      const cvs = canvasRef.current;
      const rt = runtimeRef.current;
      const curAcc = accountRef.current;
      const curChar = curAcc.characters.find((c) => c.id === curAcc.activeCharId) ?? curAcc.characters[0];

      if (cvs && rt) {
        const width = cvs.clientWidth, height = cvs.clientHeight;
        if(!width||!height)return;
        const dpr = rasterScale(width,height,window.devicePixelRatio||1);
        const w = Math.round(width * dpr), h = Math.round(height * dpr);
        if (cvs.width !== w || cvs.height !== h) {
          cvs.width = w;
          cvs.height = h;
          if (pointer.current) positionMouse(rt, cvs, pointer.current.x, pointer.current.y);
        }
        if (!modalRef.current && !document.hidden && !curChar.dead) {
          for(let i=0;i<steps;i++){
            if(runtimeRef.current!==rt||rt.expedition.paused||rt.hp<=0)break;
            const latest=accountRef.current;
            const hero=latest===curAcc?curChar:latest.characters.find(c=>c.id===latest.activeCharId)??curChar;
            if(hero.dead)break;
            rt.update(STEP,hero,width,height);
          }
          if(runtimeRef.current!==rt)return;
        }
        const ctx = cvs.getContext('2d');
        if (ctx && width && height) {
          ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
          rt.render(ctx, width, height, curChar);
        }

        hudTick += dt;
        if (hudTick >= 0.08) {
          hudTick = 0;
          rt.training.sync(curChar);
          setHud(rt.getHudSnapshot(curChar, width, height));
          drawMinimap(minimapRef.current, rt);
        }

        if (!paused) playSecAccum += Math.min(dt, 0.25);
        if (playSecAccum >= 10) {
          playSecAccum = 0;
          mutateAccount((prev) => ({
            ...prev,
            characters: prev.characters.map((c) =>
              c.id === prev.activeCharId ? { ...c, playTimeSec: c.playTimeSec + 10 } : c
            )
          }));
        }
      }
      if(!paused)monitor.frame(elapsed,performance.now()-begin);
    };

    animId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('compositionstart', handleCompositionStart, { capture: true });
      window.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('mousedown', handleGlobalMouseDown, { capture: true });
      window.removeEventListener('mouseup', releaseMouse, { capture: true });
      window.removeEventListener('auxclick', handleAuxClick, { capture: true });
      window.removeEventListener('dragstart', handleDragStart, { capture: true });
      window.removeEventListener('wheel', handleWheel, { capture: true });
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.removeEventListener('blur', handleWindowBlur);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resetInput();
    };
  }, [screen]);

  const positionMouse = (rt: DungeonCombatRuntime, cvs: HTMLCanvasElement, x: number, y: number) => {
    pointer.current = { x, y };
    const rect = cvs.getBoundingClientRect();
    rt.mouseScreenX = (x - rect.left) * cvs.clientWidth / Math.max(1, rect.width);
    rt.mouseScreenY = (y - rect.top) * cvs.clientHeight / Math.max(1, rect.height);
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    soundEngine.unlock();
    focusGameCanvas();
    const rt = runtimeRef.current;
    const cvs = canvasRef.current;
    if (!rt || !cvs || modal || activeChar.dead || e.button === 1 || e.button === 3 || e.button === 4) return;
    positionMouse(rt, cvs, e.clientX, e.clientY);
    const { x, y } = rt.screenToWorld(cvs.clientWidth, cvs.clientHeight);
    if (e.button === 0 && !e.shiftKey && rt.clickTarget(activeChar, x, y)) return;
    if (e.button === 0) rt.mouseLeftDown = true;
    else if (e.button === 2) rt.mouseRightDown = true;
    else return;
    rt.castSkillSlot(e.button === 0 ? 0 : 1, activeChar, x, y);
  };

  // ==================== RENDER TITLE & CHARACTER CREATION SCREEN ====================
  if (screen === 'title') {
    return (
      <main className="title-screen">
        <div className="title-container">
          <header className="title-header">
            <h1>深渊余烬：像素刷宝录</h1>
            <div className="title-subtitle">
              EMBERS OF THE ABYSS　/　5.2 {desktop?'桌面版':'网页版'} · 遗忘之钟　第一章「不存在的少女」 · L 主线　U 流派　G 战技
            </div>
          </header>

          <div className="title-grid">
            {/* Existing Character Slots & Save Export/Import */}
            <section className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2>英雄档案列表 (跨角色共享仓库与通货)</h2>
              <div className="char-slot-list">
                {account.characters.map((c) => {
                  const isSel = c.id === activeChar.id;
                  return (
                    <div
                      key={c.id}
                      className={`char-slot-card ${isSel ? 'active' : ''}`}
                      onClick={() => mutateAccount((prev) => ({ ...prev, activeCharId: c.id }))}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <img
                          src={ASSET_MANIFEST.skills[CLASS_META[c.classId].defaultHotbar[0] as keyof typeof ASSET_MANIFEST.skills]}
                          alt={c.name}
                          style={{ width: 34, height: 34, border: '1px solid var(--bronze-dim)' }}
                        />
                        <div>
                          <div style={{ fontWeight: 700, color: c.dead ? '#ff5555' : '#fff0cc' }}>
                            {c.name} {c.hardcore ? '💀[专家一命]' : ''} {c.pinnacleCleared ? '👑[弑神真通关]' : ''}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            Lv.{c.level} {CLASS_META[c.classId].name} ｜ 讨伐 {c.kills} 魔物 ｜ 耗时{' '}
                            {Math.floor(c.playTimeSec / 60)} 分钟
                          </div>
                        </div>
                      </div>
                      {account.characters.length > 1 && (
                        <button
                          className="rpg-btn danger"
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={async(e) => {
                            e.stopPropagation();
                        if (!window.confirm('永久删除角色「' + c.name + '」及其随身装备？')) return;
                            try{await checkpoint(accountRef.current)}catch{setSaveFeedback('备份失败，未删除角色。');return}
                            mutateAccount((prev) => {
                              const rem = prev.characters.filter((x) => x.id !== c.id);
                              return { ...prev, characters: rem, activeCharId: prev.activeCharId === c.id ? rem[0].id : prev.activeCharId };
                            });
                          }}
                        >
                          删除
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                id="btn-enter-abyss"
                className="rpg-btn primary"
                style={{ padding: '12px 20px', fontSize: '1.05rem', width: '100%' }}
                disabled={!assetsReady || Boolean(activeChar.dead)}
                onClick={() => enterGame(activeChar)}
              >
                {!assetsReady
                  ? '正在加载像素美术图集...'
                  : activeChar.dead
                    ? '专家英雄已阵亡，请切换或新建角色'
                    : `以【${activeChar.name} (Lv.${activeChar.level})】踏入灰烬营地`}
              </button>

              {/* Save Code Backup Export / Import */}
              <div style={{ borderTop: '1px solid var(--stone-700)', paddingTop: 12, marginTop: 'auto' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--gold-bright)', marginBottom: 6 }}>
                  长线存档备份 (.abyss 存档码导出 / 导入)
                </div>
                <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input
                    className="rpg-input"
                    placeholder="粘贴 ABYSS2:... 存档码导入或点击右侧导出"
                    value={saveCodeBox}
                    onChange={(e) => setSaveCodeBox(e.target.value)}
                  />
                  <button
                    className="rpg-btn"
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={async () => {
                      const code = exportSaveCode(account);
                      setSaveCodeBox(code);
                    try {
                      await navigator.clipboard.writeText(code);
                      setSaveFeedback('存档码已生成并复制至剪贴板！');
                    } catch {
                      setSaveFeedback('存档码已生成，请手动复制文本框内容。');
                    }
                    }}
                  >
                    导出存档
                  </button>
                  <button
                    className="rpg-btn"
                    style={{ whiteSpace: 'nowrap' }}
                    onClick={() => {
                      const imported = importSaveCode(saveCodeBox);
                      if(imported)void replace(imported);
                      else setSaveFeedback('存档码格式无效！');
                    }}
                  >
                    导入
                  </button>
                </div>
                <Archives account={account} replace={replace}/>
                {saveFeedback && <div style={{ fontSize: '0.75rem', color: '#6be88f' }}>{saveFeedback}</div>}
              {saveFailed && <div role="alert">本地存档写入失败，请导出存档备份。</div>}
              </div>
            </section>

            {/* Right: Create New Hero Character */}
            <section className="stone-box" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2>创建新深渊猎手</h2>
              <div className="class-cards">
                {(['vanguard', 'arcanist', 'ranger'] as ClassId[]).map((cid) => {
                  const m = CLASS_META[cid];
                  const sel = newCharClass === cid;
                  return (
                    <div key={cid} className={`class-pick-card ${sel ? 'selected' : ''}`} onClick={() => setNewCharClass(cid)}>
                      <img
                        src={ASSET_MANIFEST.skills[m.defaultHotbar[0] as keyof typeof ASSET_MANIFEST.skills]}
                        alt={m.name}
                        style={{ width: 42, height: 42, marginBottom: 6 }}
                      />
                      <div style={{ fontWeight: 800, color: 'var(--gold-bright)', fontSize: '0.95rem' }}>{m.name}</div>
                      <div style={{ fontSize: '0.72rem', color: m.resourceColor, marginTop: 2 }}>{m.resourceName}机制</div>
                    </div>
                  );
                })}
              </div>

              <div style={{ fontSize: '0.82rem', color: '#ddd3c2', lineHeight: 1.55, background: 'var(--stone-950)', padding: 10, border: '1px solid var(--stone-800)' }}>
                <strong>{CLASS_META[newCharClass].title}</strong>：{CLASS_META[newCharClass].summary}
              </div>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  className="rpg-input"
                  value={newCharName}
                  maxLength={18}
                  onChange={(e) => setNewCharName(e.target.value)}
                  placeholder="输入角色名称..."
                />
                <label style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#ff8a8a', cursor: 'pointer' }}>
                  <input type="checkbox" checked={newCharHardcore} onChange={(e) => setNewCharHardcore(e.target.checked)} />
                  专家一命模式
                </label>
              </div>

              <button
                className="rpg-btn"
                onClick={() => {
                  const created = createNewCharacter(newCharName, newCharClass, newCharHardcore);
                  mutateAccount((prev) => ({
                    ...prev,
                    activeCharId: created.id,
                    characters: [...prev.characters, created]
                  }));
                  enterGame(created);
                }}
              >
                创建新角色并立即启程
              </button>

              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.55, marginTop: 'auto' }}>
                操作指南：<code>V</code> 远征 ｜ <code>J</code> 任务与召唤 ｜ <code>Tab</code> 地图导航 ｜ <code>O</code> 设置 ｜ <code>WASD / ↑ ↓ ← →</code> 移动 ｜ <code>左键</code>、<code>右键 / X</code> 与 <code>1~4</code> 释放 6 槽主动技能 ｜ <code>Space</code> 无敌闪避 ｜ <code>Q / R</code> 生命与能量药剂 ｜ <code>E</code> 交互拾取 ｜ Shift + 左键 强制攻击 ｜ <code>I</code> 背包 ｜ <code>K</code> 技能符文 ｜ <code>T</code> 星盘天赋
              </div>
            </section>
          </div>
        </div>
      </main>
    );
  }

  const canLeave=()=>!runtimeRef.current?.map.expedition||window.confirm('退出本局？未撤出的临时货物和本局祝福会消失。');
  const ledger=periods(activeChar);
  const available=jobs.filter(j=>j.period==='week'&&ready(ledger.week,j)).length+(activeChar.uncollected?.length??0)
    +offers(activeChar,ledger.day).filter(j=>value(ledger.day,j)>=j.target&&!ledger.day.claimed.includes(j.id)).length
    +[25,50,75,100].filter(n=>activity(ledger.day)>=n&&!ledger.day.milestones?.includes(n)).length
    +Number((ledger.week.counters?.win??0)>=8&&!ledger.week.claimed.includes('choice'));
  const classMeta = CLASS_META[activeChar.classId];
  const hpPct = hud ? Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100)) : 100;
  const mpPct = hud ? Math.max(0, Math.min(100, (hud.mp / Math.max(1, hud.maxMp)) * 100)) : 100;
  const xpPct = hud ? Math.max(0, Math.min(100, (hud.xp / Math.max(1, hud.xpNeed)) * 100)) : 0;

  return (
    <div
      className="game-root"
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (target && target.closest('button') && !modalRef.current) {
          requestAnimationFrame(() => focusGameCanvas());
        }
      }}
    >
      {preferences.meter&&!modal&&runtimeRef.current&&<PerformanceReadout rt={runtimeRef.current}/>}
      <canvas
        ref={canvasRef}
        className="game-canvas"
        tabIndex={0}
        inputMode="none"
        onPointerDown={(e) => {
          if (e.button === 0 || e.button === 2) {
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore if synthetic/unsupported pointerId
            }
          }
        }}
        onPointerUp={(e) => {
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore
          }
        }}
        onPointerCancel={(e) => {
          const rt = runtimeRef.current;
          if (rt) {
            rt.mouseLeftDown = false;
            if (!rt.keysDown.has('KeyX')) rt.mouseRightDown = false;
          }
          try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              e.currentTarget.releasePointerCapture(e.pointerId);
            }
          } catch {
            // Ignore
          }
        }}
        onMouseDown={handleCanvasMouseDown}
        onMouseMove={(e) => {
          const rt = runtimeRef.current;
          const cvs = canvasRef.current;
          if (!rt || !cvs) return;
          syncHeldMouseButtons(rt, rt.keysDown.has('KeyX') ? e.buttons | 2 : e.buttons);
          positionMouse(rt, cvs, e.clientX, e.clientY);
        }}
      />

      {showKeys && !modal && runtimeRef.current && (
        <div data-testid="movement-check" style={{
          position:'absolute', top:8, left:'50%', transform:'translateX(-50%)', zIndex:12,
          background:'#17131bf2', color:'#ffdf9e', border:'1px solid #966639',
          padding:'5px 10px', borderRadius:5, fontSize:13, fontVariantNumeric:'tabular-nums'
        }}>
          {lastMove.current}　·　{runtimeRef.current.isMoving ? '移动中' : '静止'}　
          X {Math.round(runtimeRef.current.playerX)}　Y {Math.round(runtimeRef.current.playerY)}
          <button className="menu-btn" aria-label="关闭按键检测" onClick={()=>setShowKeys(false)}>×</button>
        </div>
      )}

      {/* TOP-LEFT HERO PORTRAIT, ALERTS & TOWN DPS DUMMY METER */}
      <div className="hud-top-left">
        {saveFailed && <div role="alert">本地存档写入失败，请导出备份</div>}
        {imeWarning && (
          <div className="ime-tip-badge" role="status">
            字母快捷键无响应时，按 <strong>Shift</strong> 切换英文。移动可用 WASD 或方向键。
          </div>
        )}
        {navGuardWarning && (
          <div className="ime-tip-badge" role="status">
            🛡️ 已拦截浏览器右键手势/侧键跳页！右键技能也可按 <strong>X</strong> 键释放（或关闭浏览器「鼠标手势」）
          </div>
        )}
        <div className="hero-badge">
          <div className="hero-level-pill">Lv.{activeChar.level}</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: '0.92rem', color: '#fff2d2' }}>
              {activeChar.name} {activeChar.hardcore ? '💀' : ''}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
              {classMeta.name} · 金币 <span style={{ color: '#ffd859', fontWeight: 700 }}>{activeChar.gold.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="unspent-alerts">
          {activeChar.statPoints > 0 && (
            <button className="alert-chip" onClick={() => setModal({ type: 'inventory' })}>
              +{activeChar.statPoints} 属性点可分配 [I]
            </button>
          )}
          {activeChar.skillPoints > 0 && (
            <button className="alert-chip" onClick={() => setModal({ type: 'skills', tab: 'skills' })}>
              +{activeChar.skillPoints} 技能专精点 [K]
            </button>
          )}
          {activeChar.passivePoints > 0 && (
            <button className="alert-chip" onClick={() => setModal({ type: 'skills', tab: 'tree' })}>
              +{activeChar.passivePoints} 星盘天赋点 [T]
            </button>
          )}
          {activeChar.level >= 35 && !activeChar.ascendancy && (
            <button className="alert-chip" onClick={() => setModal({ type: 'skills', tab: 'tree' })}>
              ★ 可觉醒升华转职！
            </button>
          )}
        </div>

        {hud && hud.activeBuffs.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {hud.activeBuffs.map((bf) => (
              <span
                key={bf.name}
                style={{
                  background: 'rgba(12,10,16,0.9)',
                  border: `1px solid ${bf.color}`,
                  color: bf.color,
                  padding: '3px 8px',
                  fontSize: '0.74rem',
                  fontWeight: 700
                }}
              >
                {bf.name} ({bf.remain}s)
              </span>
            ))}
          </div>
        )}

        {hud?.dummyDps && (
          <div className="dummy-meter">
            <div style={{ color: 'var(--gold-bright)', fontWeight: 700 }}>🎯 试炼木桩实时统计</div>
            <div>实时秒伤 (DPS): <strong style={{ color: '#52f285' }}>{hud.dummyDps.currentDps.toLocaleString()}</strong></div>
            <div>最高单次伤害: <strong style={{ color: '#ffd859' }}>{hud.dummyDps.maxHit.toLocaleString()}</strong></div>
            <div>累计总伤害: {hud.dummyDps.totalDmg.toLocaleString()}</div>
          </div>
        )}
      </div>

      {/* TOP-CENTER BOSS BAR, CURSED CHEST EVENT & FLOOR BANNERS */}
      <div className="hud-top-center">
        {hud?.bossBar && (
          <div className="boss-bar-frame">
            <div className="boss-bar-title">
              <span>☠ {hud.bossBar.name}</span>
              <span>
                {hud.bossBar.hp.toLocaleString()} / {hud.bossBar.maxHp.toLocaleString()}
              </span>
            </div>
            <div className="boss-hp-track" style={{position:'relative'}}>
              {runtimeRef.current?.map.expedition==='world'&&[15,40,70].map(n=><i key={n} style={{position:'absolute',left:n+'%',top:0,bottom:0,width:2,background:'#ffdf9a',boxShadow:'0 0 4px #201010',zIndex:1}}/>)}
              <div className="boss-hp-fill" style={{ width: `${(hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100}%` }} />
            </div>
            <div className="bell-break"><span>{hud.bossBar.broken>0?'靠近按 E 处决 · '+hud.bossBar.broken.toFixed(1)+' 秒':'破防 '+hud.bossBar.stagger+' / 100'}</span>
              <progress max={100} value={hud.bossBar.broken>0?100:hud.bossBar.stagger}/></div>
            {hud.bossBar.affixes.length > 0 && (
              <div style={{ fontSize: '0.73rem', color: '#e2c2ff', marginTop: 3, textAlign: 'center' }}>
                {hud.bossBar.affixes.join(' · ')}
              </div>
            )}
          </div>
        )}

        {hud?.curseEvent && (
          <div className="boss-bar-frame" style={{ borderColor: '#ff8c38' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', color: '#ffb366', fontWeight: 700 }}>
              <span>🔥 诅咒宝箱怪物潮试炼</span>
              <span>
                讨伐 {hud.curseEvent.kills}/{hud.curseEvent.target} ｜ 倒计时 {hud.curseEvent.remain}s
              </span>
            </div>
          </div>
        )}

        {hud?.bannerMsg && (
          <div className="banner-toast">
            <div style={{ fontFamily: 'var(--font-title)', fontWeight: 800, fontSize: '1.08rem', color: hud.bannerMsg.color }}>
              {hud.bannerMsg.title}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-main)', marginTop: 2 }}>{hud.bannerMsg.sub}</div>
          </div>
        )}
      </div>

      {/* TOP-RIGHT FOG-OF-WAR MINIMAP & QUICK ACTION BUTTONS */}
      <div className={runtimeRef.current?.map.isTown ? 'hud-top-right in-town' : 'hud-top-right'}>
        <div className="minimap-box">
          <canvas ref={minimapRef} width={172} height={124} style={{ display: 'block' }} />
          <div className="minimap-label">{runtimeRef.current?.map.title}</div>
        </div>

        <div className="quick-menu-bar">
          {runtimeRef.current?.map.isTown&&<button className="menu-btn expedition-link" onClick={()=>setModal({type:'board',start:'远征'})}>深渊远征 [V]</button>}
          <button className="menu-btn" style={{color:available?'#ffe183':undefined}} onClick={()=>setModal({type:'board',start:'任务'})}>
            任务 [J]{available?' · '+available:''}
          </button>
          {runtimeRef.current?.map.isTown && <button className="menu-btn" onClick={()=>setModal({type:'board',start:'召唤祭坛'})}>商城 / 召唤</button>}
          <button className="menu-btn" onClick={() => setModal({type:'survey'})}>地图 [Tab]</button>
          <button className="menu-btn" onClick={() => setModal({type:'settings'})}>设置 [O]</button>
          <button className="menu-btn" onClick={() => setModal({ type: 'inventory' })}>
            背包 [I]
          </button>
          <button className="menu-btn" onClick={() => setModal({ type: 'skills', tab: 'skills' })}>
            技能 [K]
          </button>
          <button className="menu-btn" onClick={() => setModal({ type: 'skills', tab: 'tree' })}>
            星盘 [T]
          </button>
          <button className="menu-btn" onClick={() => setModal({ type: 'town', tab: 'blacksmith' })}>
            打造 [F]
          </button>
          <button className="menu-btn" onClick={() => setModal({ type: 'town', tab: 'waypoint' })}>
            传送 [M]
          </button>
          {!runtimeRef.current?.map.isTown && (
            <button
              className="menu-btn"
              style={{ color: '#7dc8ff' }}
              onClick={() => {
                if(canLeave())
                  loadMapIntoRuntime(generateTownMap(currentDiff), activeChar)
              }}
            >
              回城
            </button>
          )}
          <button
            className="menu-btn"
            onClick={() => {
              soundEngine.sfxEnabled = !account.soundEnabled;
              soundEngine.unlock();
              mutateAccount(p => ({...p, soundEnabled:!p.soundEnabled}));
            }}
            title="音效开关"
          >
            {account.soundEnabled ? '🔊' : '🔇'}
          </button>
          <button
            className="menu-btn"
            onClick={() => mutateAccount((p) => ({ ...p, musicEnabled: !p.musicEnabled }))}
            title="暗黑环境配乐开关"
          >
            {account.musicEnabled ? '🎵开' : '🎵关'}
          </button>
          <button className="menu-btn" onClick={() => {if(canLeave())setScreen('title')}}>
            角色选单
          </button>
        </div>
      </div>

      {runtimeRef.current && !modal && <Journey rt={runtimeRef.current} char={activeChar} book={start=>setModal({type:'book',start})} open={()=>setModal({type:'survey'})} />}
      {/* HOVERED GROUND LOOT COMPARISON POPUP */}
      {hud?.hoveredLoot?.equip && !modal && (
        <FloatingItem key={hud.hoveredLoot.id} item={hud.hoveredLoot.equip} char={activeChar} difficulty={currentDiff}
          x={pointer.current?.x ?? 0} y={pointer.current?.y ?? 0} />
      )}

      {/* NEARBY PROP / NPC INTERACTION PILL */}
      {hud?.nearbyPrompt && !modal && (
        <div className="interact-pill" onClick={() => runtimeRef.current?.interactNearestProp(activeChar)}>
          <div style={{ fontWeight: 800, color: 'var(--gold-bright)', fontSize: '0.88rem' }}>{hud.nearbyPrompt.label}</div>
          {hud.nearbyPrompt.subLabel && (
            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>{hud.nearbyPrompt.subLabel}</div>
          )}
        </div>
      )}

      {/* BOTTOM GOTHIC DUAL-ORB HUD & 6-SKILL HOTBAR */}
      <div className="hud-bottom-bar">
        {/* Left Crimson Life Orb */}
        <div className="orb-shell" title="生命与护盾">
          <div
            className={`orb-liquid hp ${hud && hud.shield > 0 ? 'shield-ring' : ''}`}
            style={{ height: `${hpPct}%` }}
          />
          <div className="orb-shine" />
          <div className="orb-text">
            <span>
              {hud?.hp ?? 0}/{hud?.maxHp ?? 0}
            </span>
            {hud && hud.shield > 0 && <span style={{ color: '#8ae8ff', fontSize: '0.68rem' }}>盾+{hud.shield}</span>}
          </div>
        </div>

        {/* Center Stone-Carved Skill & Flask Console */}
        <div className="center-console">
          <div className="console-row">
            {['左键', '右键/X', '1', '2', '3', '4'].map((keyLbl, idx) => {
              const baseSkill=ALL_SKILLS.find(s=>s.id===activeChar.hotbar[idx]);
              const sk=baseSkill && adapt(baseSkill,weapon(activeChar));
              const cd = hud?.skillCds[idx] ?? 0;
              const granted = sk?.id === 'ar_blink' && hasEnigma(activeChar);
              const locked = sk && !granted && (activeChar.level < sk.unlockCharLvl || sk.classId !== activeChar.classId);
              const extraHint = idx === 1 ? ' [鼠标右键 或 X键释放]' : '';
              return (
                <div
                  key={keyLbl}
                  className="skill-slot"
                  title={sk ? `${sk.name}${extraHint} (点击打开技能书更换)` : '点击装配技能'}
                  onClick={() => setModal({ type: 'skills', tab: 'skills' })}
                >
                  <span className="slot-keybind">{keyLbl}</span>
                  {sk && <img src={sk.icon} alt={sk.name} draggable={false} style={{ opacity: locked ? 0.35 : 1 }} />}
                  {locked && sk && (
                    <div className="slot-cd-mask" style={{ fontSize: '0.66rem', color: '#ff8a8a' }}>
                      {sk.classId !== activeChar.classId ? '需谜团' : 'Lv.' + sk.unlockCharLvl}
                    </div>
                  )}
                  {!locked && cd > 0.15 && <div className="slot-cd-mask">{cd}</div>}
                </div>
              );
            })}

            <div style={{ width: 1, height: 38, background: 'var(--stone-700)', margin: '0 4px' }} />

            {/* Health Flask [Q] */}
            <div className="skill-slot" title="生命药剂 [Q]" onClick={() => runtimeRef.current?.useFlask('hp')}>
              <span className="slot-keybind">Q</span>
              <img src={ASSET_MANIFEST.items.potions[0]} alt="生命药剂" />
              <span style={{ position: 'absolute', bottom: 1, right: 4, fontSize: '0.72rem', fontWeight: 800, color: '#ff8c8c' }}>
                {hud?.hpFlasks ?? 0}
              </span>
            </div>

            {/* Mana/Resource Flask [R] */}
            <div className="skill-slot" title="能量药剂 [R/5]" onClick={() => runtimeRef.current?.useFlask('mp')}>
              <span className="slot-keybind">R</span>
              <img src={ASSET_MANIFEST.items.potions[1]} alt="能量药剂" />
              <span style={{ position: 'absolute', bottom: 1, right: 4, fontSize: '0.72rem', fontWeight: 800, color: '#8cc8ff' }}>
                {hud?.mpFlasks ?? 0}
              </span>
            </div>

            {/* Space Tactical Dash */}
            <div className="skill-slot" title="战术无敌闪避 [Space]" onClick={() => runtimeRef.current?.triggerDash()}>
              <span className="slot-keybind">SPC</span>
              <img src={ASSET_MANIFEST.items.boots[0]} alt="闪避" style={{ width: 30, height: 30 }} />
              {hud && hud.dashCd > 0 && <div className="slot-cd-mask">{hud.dashCd}</div>}
            </div>
          </div>

          {/* Golden Segmented XP Bar */}
          <div className="xp-bar-wrap">
            <div className="xp-bar-fill" style={{ width: `${xpPct}%` }} />
          </div>
          <div className="xp-bar-label">
            <span>
              等级 Lv.{activeChar.level}/100 ({xpPct.toFixed(2)}%)
            </span>
            <span>
              经验 {(hud?.xp ?? 0).toLocaleString()} / {(hud?.xpNeed ?? 1).toLocaleString()}
            </span>
          </div>
        </div>

        {/* Right Class Resource Orb (Crimson Rage / Sapphire Mana / Emerald Energy) */}
        <div className="orb-shell" title={classMeta.resourceName}>
          <div
            className="orb-liquid"
            style={{
              height: `${mpPct}%`,
              background: `radial-gradient(circle at 38% 35%, ${classMeta.resourceColor}, #0f1622 85%)`
            }}
          />
          <div className="orb-shine" />
          <div className="orb-text">
            <span style={{ fontSize: '0.66rem', color: '#e6dec8' }}>{hud?.maxMp === 0 ? '祭血术' : classMeta.resourceName}</span>
            <span>
                {hud?.maxMp === 0 ? '耗生命' : (hud?.mp ?? 0) + '/' + (hud?.maxMp ?? 0)}
            </span>
          </div>
        </div>
      </div>

      {runtimeRef.current && modal?.type==='book' &&
        <BellBook key={modal.start} rt={runtimeRef.current} account={account} start={modal.start}
          close={()=>setModal(null)} altar={()=>setModal({type:'board',start:'召唤祭坛'})}
          apply={fn=>{
            const before=accountRef.current;
            if(!runtimeRef.current?.map.isTown||before.activeCharId!==activeChar.id)return false;
            const next=fn(before);
            if(before===next)return false;
            mutateAccount(()=>next);
            return true;
          }}
          travel={town=>{
            const rt=runtimeRef.current,hero=currentHero(accountRef.current),b=record(hero);
            if(!rt||hero.dead||!canLeave())return;
            if(!town&&(!rt.map.isTown||b.scene<0||b.scene===finale||b.scene===5&&!b.vow))return;
            loadMapIntoRuntime(town?generateTownMap(rt.map.difficulty):groveMap(hero,rt.map.difficulty),hero);
            setModal(null);
          }}/>}
      {runtimeRef.current && modal?.type === 'survey' &&
        <Survey rt={runtimeRef.current} close={()=>setModal(null)} paint={drawMinimap} />}
      {runtimeRef.current && modal?.type === 'settings' &&
        <Settings rt={runtimeRef.current} close={()=>setModal(null)} />}
      {runtimeRef.current&&!modal&&<RunOverlay rt={runtimeRef.current} char={activeChar}/>}
      {modal?.type==='board' && runtimeRef.current &&
        <ContractBoard account={account} char={activeChar} town={runtimeRef.current.map.isTown}
          start={modal.start} close={()=>setModal(null)} mutate={mutateAccount}
          embark={mode=>{
            const rt=runtimeRef.current;
            if(!rt?.map.isTown||activeChar.dead)return;
            loadMapIntoRuntime(expeditionMap(mode,activeChar,rt.map.difficulty),activeChar);
            setModal(null);
          }}
          summon={id=>{
            const current=accountRef.current, rt=runtimeRef.current;
            if(!rt?.map.isTown || current.activeCharId!==activeChar.id) return;
            const next=payRitual(current,id,true);
            if(current===next) return;
            const hero=next.characters.find(c=>c.id===next.activeCharId)!;
            const map=arena(id,hero.level,rt.map.difficulty);
            loadMapIntoRuntime(map,hero);
            mutateAccount(()=>next);
            setModal(null);
          }} />}
      {/* MODALS */}
      {modal?.type === 'inventory' && (
        <InventoryModal
          account={account}
          char={activeChar}
          difficulty={currentDiff}
          onMutateAccount={mutateAccount}
          onOpenAtlasMap={() => setModal({ type: 'town', tab: 'waypoint' })}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'skills' && (
        <SkillsAndTreeModal
          key={modal.tab}
          initialTab={modal.tab}
          char={activeChar}
          onMutateAccount={mutateAccount}
          onClose={() => setModal(null)}
        />
      )}

      {modal?.type === 'town' && (
        <CraftingAndTownModal
          key={modal.tab}
          initialTab={modal.tab}
          account={account}
          char={activeChar}
          currentDifficulty={currentDiff}
          onMutateAccount={mutateAccount}
          onTravelCampaign={(diff, gf) => {
            if(!canLeave())return;
            if (runtimeRef.current?.map.isTown && runtimeRef.current.training.step !== GUIDE_DONE)
              runtimeRef.current.training.go(GUIDE_DONE);
            setModal(null);
            loadMapIntoRuntime(generateDungeonMap({ difficulty: diff, globalFloor: gf }), activeChar);
          }}
          onLaunchAtlasMap={(mapStone) => {
            if(!canLeave())return;
            if (!mapStone.isMapStone || !mapStone.mapTier || mapStone.mapTier > activeChar.highestAtlasTier ||
                !activeChar.inventory.some(i => i.uid === mapStone.uid)) return;
            mutateAccount((prev) => ({
              ...prev,
              characters: prev.characters.map((c) =>
                c.id === activeChar.id ? { ...c, inventory: c.inventory.filter((x) => x.uid !== mapStone.uid) } : c
              )
            }));
            setModal(null);
            loadMapIntoRuntime(
              generateDungeonMap({
                difficulty: 'hell',
                globalFloor: 25,
                mapTier: mapStone.mapTier ?? 1,
                mapBiome: mapStone.mapBiome,
                mapModifiers: {
                  quantBonus: mapStone.mapQuantBonus ?? 50,
                  rarityBonus: mapStone.mapRarityBonus ?? 60,
                  monsterDmgMult: 1 + (mapStone.mapMonsterDmg ?? 20) / 100,
                  monsterHpMult: 1 + (mapStone.mapMonsterHp ?? 30) / 100,
                  labels: [mapStone.uniquePowerText ?? '']
                }
              }),
              activeChar
            );
          }}
          onLaunchPinnacleBoss={() => {
            if(!canLeave())return;
            if (activeChar.highestAtlasTier < 16 || Object.values(account.apostleKeys).some(n => n < 1)) return;
            mutateAccount((prev) => ({
              ...prev,
              apostleKeys: {
                famine: Math.max(0, prev.apostleKeys.famine - 1),
                pestilence: Math.max(0, prev.apostleKeys.pestilence - 1),
                war: Math.max(0, prev.apostleKeys.war - 1),
                death: Math.max(0, prev.apostleKeys.death - 1)
              }
            }));
            setModal(null);
            loadMapIntoRuntime(generateDungeonMap({ difficulty: 'hell', globalFloor: 25, isPinnacle: true }), activeChar);
          }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
};

function FloatingItem({ item, char, difficulty, x, y }: {
  item: EquipmentItem; char: CharacterSave; difficulty: DifficultyId; x: number; y: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onWheel = (event: WheelEvent) => {
      const el = ref.current;
      if (el && el.scrollHeight > el.clientHeight) el.scrollTop += event.deltaY;
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    return () => window.removeEventListener('wheel', onWheel);
  }, []);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = (at: number, size: number, limit: number) =>
      Math.max(8, Math.min(limit - size - 8, at + size + 22 > limit ? at - size - 14 : at + 14));
    el.style.left = fit(x, el.offsetWidth, window.innerWidth) + 'px';
    el.style.top = fit(y, el.offsetHeight, window.innerHeight) + 'px';
  });
  return <div ref={ref} className="floating-item">
    <ItemTooltip item={item} char={char} difficulty={difficulty} />
  </div>;
}

function drawMinimap(cvs: HTMLCanvasElement | null, rt: DungeonCombatRuntime) {
  if (!cvs) return;
  const ctx = cvs.getContext('2d');
  if (!ctx) return;
  const w = cvs.width;
  const h = cvs.height;
  ctx.fillStyle = '#08070c';
  ctx.fillRect(0, 0, w, h);

  const map = rt.map;
  const scale = Math.min(w / map.width, h / map.height);
  const ox = Math.floor((w - map.width * scale) / 2);
  const oy = Math.floor((h - map.height * scale) / 2);
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      if (map.visibility[y][x] === 0) continue;
      const t = map.tiles[y][x];
      if (t === 'wall') ctx.fillStyle = map.visibility[y][x] === 2 ? '#594e5e' : '#312b36';
      else if (t === 'hazard') ctx.fillStyle = '#c94a29';
      else ctx.fillStyle = map.visibility[y][x] === 2 ? '#29242e' : '#18151c';
      ctx.fillRect(ox + x * scale, oy + y * scale, Math.ceil(scale), Math.ceil(scale));
    }
  }

  const big = w >= 500;
  const marker = big ? 10 : 4;
  if (rt.route.length) {
    ctx.save();
    ctx.strokeStyle = '#ffce58';
    ctx.lineWidth = big ? 3 : 1.4;
    ctx.setLineDash(big ? [6,4] : [3,1]);
    ctx.beginPath();
    ctx.moveTo(ox+rt.playerX/map.tileSize*scale,oy+rt.playerY/map.tileSize*scale);
    for (const p of rt.route) ctx.lineTo(ox+p.x/map.tileSize*scale,oy+p.y/map.tileSize*scale);
    ctx.stroke();
    ctx.restore();
  }

  // Portals & Shrines on Minimap
  for (const p of map.props) {
    const tx = Math.floor(p.x / map.tileSize);
    const ty = Math.floor(p.y / map.tileSize);
    if (!map.isTown && (map.visibility[ty]?.[tx] ?? 0) === 0) continue;
    const mx = ox+p.x/map.tileSize*scale, my = oy+p.y/map.tileSize*scale;
    if (p.kind.startsWith('portal_') || p.kind === 'npc_waypoint') ctx.fillStyle = '#c56eff';
    else if ((p.kind.startsWith('shrine_') || p.kind.endsWith('chest')) && !p.opened) ctx.fillStyle = '#ffd859';
    else if (p.kind.startsWith('npc_')) ctx.fillStyle = '#7be2f4';
    else continue;
    ctx.fillRect(mx-marker/2,my-marker/2,marker,marker);
    if (big && map.isTown && p.label) {
      ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(p.label, mx, my-10);
    }
  }

  // Legendary / Set Loot Stars on Minimap!
  for (const l of rt.groundLoots) {
    if (!map.visibility[Math.floor(l.y/map.tileSize)]?.[Math.floor(l.x/map.tileSize)]) continue;
    if (l.kind === 'equip' && (l.equip?.rarity === 'legendary' || l.equip?.rarity === 'set' || l.equip?.rarity === 'runeword')) {
      const lx = ox + (l.x / map.tileSize) * scale;
      const ly = oy + (l.y / map.tileSize) * scale;
      ctx.fillStyle = l.equip.rarity === 'set' ? '#38ff88' : '#ff9124';
      ctx.fillRect(lx - 2, ly - 2, 5, 5);
    }
  }

  // Visible Monsters & Boss
  for (const m of rt.monsters) {
    if (m.hp <= 0) continue;
    const tx = Math.floor(m.x / map.tileSize);
    const ty = Math.floor(m.y / map.tileSize);
    if (!map.isTown && (map.visibility[ty]?.[tx] ?? 0) !== 2) continue;
    ctx.fillStyle = m.tier === 'boss' ? '#ff2942' : m.tier === 'rare' ? '#ffe04d' : '#d64545';
    const sz = m.tier === 'boss' ? marker*1.35 : marker*0.7;
    ctx.fillRect(ox + m.x/map.tileSize*scale - sz/2, oy + m.y/map.tileSize*scale - sz/2, sz, sz);
  }

  // Player Green Dot
  const px = ox + (rt.playerX / map.tileSize) * scale;
  const py = oy + (rt.playerY / map.tileSize) * scale;
  ctx.fillStyle = '#4dff88';
  ctx.fillRect(px - marker/2, py - marker/2, marker, marker);
}
