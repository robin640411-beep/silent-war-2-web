import React, { useEffect, useMemo, useState } from 'react';
import {
  bypassAndRtbSub,
  combatChoosePosture,
  combatExecuteAttack,
  combatPlaceSub,
  combatPlaceTdc,
  combatReattack,
  combatRevealShip,
  combatSetAllocation,
  combatWithdraw,
  createInitialGame,
  deployOrMoveSub,
  endTurnAndAdvance,
  getReachableOpAreas,
  startSearchAndContact,
} from './engine/gameEngine';
import { SCENARIOS, SUB_ZH_MAP } from './engine/roster';
import { MONTH_NAMES_ZH } from './engine/tables';
import { GameState } from './engine/types';
import { CombatModal } from './components/CombatModal';
import { FleetPanel } from './components/FleetPanel';
import { HelpModal } from './components/HelpModal';
import { MapBoard } from './components/MapBoard';
import { Anchor, BookOpen, Compass, FastForward, Map as MapIcon, RotateCcw, ScrollText } from 'lucide-react';

const SAVE_KEY = 'silent_war_2_save_v1';

export default function App() {
  const [state, setState] = useState<GameState | null>(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as GameState;
      // Migrate existing saved submarine names to Chinese translations
      parsed.subs = parsed.subs.map((sub) => {
        const zh = SUB_ZH_MAP[sub.id];
        return zh ? { ...sub, name: zh.name, subClass: zh.subClass } : sub;
      });
      return parsed;
    } catch {
      return null;
    }
  });

  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [filterLocId, setFilterLocId] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<'fleet' | 'log'>('fleet');
  const [mobileTab, setMobileTab] = useState<'map' | 'fleet' | 'log'>('map');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    if (state) {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(state));
      } catch {
        // ignore storage quota
      }
    }
  }, [state]);

  const reachableOpIds = useMemo(() => {
    if (!state || !selectedSubId) return [];
    return getReachableOpAreas(state, selectedSubId);
  }, [state, selectedSubId]);

  if (!state) {
    return (
      <div className="landing-screen">
        <div style={{ textAlign: 'center', maxWidth: 680 }}>
          <div style={{ fontSize: 13, color: '#22d3ee', fontWeight: 800, letterSpacing: 2 }}>
            COMSUBPAC COMMAND CENTER
          </div>
          <h1 style={{ margin: '8px 0', fontSize: 32, color: '#e2b04a', letterSpacing: 1 }}>
            SILENT WAR 2.0
          </h1>
          <p style={{ color: '#94a3b8', fontSize: 14, lineHeight: 1.6 }}>
            太平洋潛艇戰單人全自動網頁版。所有戰爭事件、ULTRA 情報、天候、整備維修、War Mix 抽艦、命中與反潛反擊結算皆由系統自動完成，您只需專注於指揮艦隊部署與魚雷攻擊決策！
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
            <span className="stat-pill cyan">1️⃣ 基地潛艇 → 出航部署</span>
            <span className="stat-pill gold">2️⃣ 海上潛艇 → 搜索戰鬥</span>
            <span className="stat-pill green">3️⃣ 結束回合 → 系統全自動結算</span>
            <button className="btn-secondary" onClick={() => setShowHelp(true)}>
              <BookOpen size={14} /> 完整新手說明
            </button>
          </div>
        </div>

        <div className="scenario-grid">
          {SCENARIOS.map((sc, idx) => (
            <div key={sc.id} className="scenario-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: '#e2b04a' }}>{sc.zhName}</span>
                  {idx === 0 && <span className="stat-pill green" style={{ fontSize: 10 }}>⭐ 新手推薦</span>}
                </div>
                <div style={{ fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
                  {sc.description}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <span className="stat-pill gold">目標 {sc.victoryTonnage.toLocaleString()},000t</span>
                <button
                  className="btn-primary"
                  onClick={() => {
                    setState(createInitialGame(sc.id));
                    setSelectedSubId(null);
                    setFilterLocId(null);
                  }}
                >
                  開始戰役 →
                </button>
              </div>
            </div>
          ))}
        </div>
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      </div>
    );
  }

  const sc = SCENARIOS.find((x) => x.id === state.scenarioId) ?? SCENARIOS[0];
  const pendingActionCount = state.subs.filter(
    (s) => s.status === 'patrol' || s.status === 'ready'
  ).length;

  const handleSelectSub = (subId: string) => {
    if (selectedSubId === subId) {
      setSelectedSubId(null);
    } else {
      setSelectedSubId(subId);
      setMobileTab('map'); // switch to map on mobile so user can tap destination!
    }
  };

  const handleMoveToOpArea = (opId: string) => {
    if (!selectedSubId) return;
    setState((prev) => (prev ? deployOrMoveSub(prev, selectedSubId, opId, 'patrol', false) : prev));
    setSelectedSubId(null);
  };

  const handleEndTurn = () => {
    setSelectedSubId(null);
    setState((prev) => (prev ? endTurnAndAdvance(prev) : prev));
  };

  const handleResetGame = () => {
    localStorage.removeItem(SAVE_KEY);
    setState(null);
    setSelectedSubId(null);
    setFilterLocId(null);
  };

  return (
    <div className="app-shell">
      {/* Top HUD */}
      <header className="hud-bar">
        <div className="hud-title">
          <Anchor size={18} />
          <span>SILENT WAR 2.0</span>
          <span className="sub-subtitle" style={{ fontSize: 12, color: '#8aa4c2', fontWeight: 600 }}>
            {state.year}年 {MONTH_NAMES_ZH[state.month]} 第{state.week}週 (WP{state.warPeriod})
          </span>
        </div>

        <div className="hud-stats">
          <span className="stat-pill cyan">
            魚雷 {state.torpedoValue >= 0 ? `+${state.torpedoValue}` : state.torpedoValue}
          </span>
          <span className="stat-pill gold">
            擊沉 {state.tonnageSunk.toLocaleString()}k / {sc.victoryTonnage.toLocaleString()}k 噸 ({state.shipsSunk}艦)
          </span>
          <span className="stat-pill red">損失 {state.subsLost}</span>
          <button className="btn-primary" onClick={handleEndTurn} disabled={Boolean(state.combat || state.gameOver)}>
            <FastForward size={14} />
            結束回合 {pendingActionCount > 0 ? `(${pendingActionCount}待命)` : ''}
          </button>
          <button className="btn-secondary" onClick={() => setShowHelp(true)} title="新手教學與規則說明" style={{ padding: '7px 10px' }}>
            <BookOpen size={14} /> 說明
          </button>
          <button className="btn-secondary" onClick={handleResetGame} title="返回劇本選單" style={{ padding: '7px 9px' }}>
            <RotateCcw size={14} />
          </button>
        </div>
      </header>

      {/* Smart Next-Step Guide Banner */}
      {selectedSubId ? (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.18)',
            borderBottom: '1px solid rgba(52, 211, 153, 0.5)',
            padding: '7px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 13,
            fontWeight: 700,
            color: '#a7f3d0',
            gap: 8,
          }}
        >
          <span>
            📍 已選取 {state.subs.find((s) => s.id === selectedSubId)?.name} — 請點擊地圖上「綠色發光海域」完成部署或機動
          </span>
          <button className="btn-secondary" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => setSelectedSubId(null)}>
            取消
          </button>
        </div>
      ) : (
        (() => {
          const patrolCount = state.subs.filter((s) => s.status === 'patrol').length;
          const readyCount = state.subs.filter((s) => s.status === 'ready').length;
          return (
            <div
              style={{
                background: 'rgba(34, 211, 238, 0.1)',
                borderBottom: '1px solid rgba(34, 211, 238, 0.3)',
                padding: '6px 12px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: 12,
                color: '#e0f2fe',
                gap: 8,
                flexWrap: 'wrap',
              }}
            >
              <span>
                {patrolCount > 0
                  ? `💡 下一步：有 ${patrolCount} 艘潛艇在海上巡邏，點擊「🎯 搜索接觸」尋找日軍船團！`
                  : readyCount > 0
                    ? `💡 下一步：有 ${readyCount} 艘潛艇在基地待命，點擊「🚢 出航部署」派往太平洋海域！`
                    : '✅ 本回合所有潛艇已行動完畢！請點擊「結束回合」自動結算並進入下一週。'}
              </span>
              {patrolCount > 0 || readyCount > 0 ? (
                <button
                  className="btn-cyan"
                  style={{ padding: '3px 9px', fontSize: 11 }}
                  onClick={() => {
                    setFilterLocId(null);
                    setSideTab('fleet');
                    setMobileTab('fleet');
                  }}
                >
                  前往艦隊操作 →
                </button>
              ) : (
                <button
                  className="btn-primary"
                  style={{ padding: '3px 9px', fontSize: 11 }}
                  onClick={handleEndTurn}
                  disabled={Boolean(state.combat || state.gameOver)}
                >
                  立即結束回合 →
                </button>
              )}
            </div>
          );
        })()
      )}

      {/* Main Split Body */}
      <div className="main-body">
        <div className={`map-pane ${mobileTab !== 'map' ? 'mobile-hidden' : ''}`} style={{ display: 'flex' }}>
          <MapBoard
            state={state}
            selectedSubId={selectedSubId}
            reachableOpIds={reachableOpIds}
            selectedOpId={filterLocId}
            onSelectOpArea={(opId) => {
              setFilterLocId(opId);
              setSideTab('fleet');
              setMobileTab('fleet');
            }}
            onSelectBase={(baseId) => {
              setFilterLocId(baseId);
              setSideTab('fleet');
              setMobileTab('fleet');
            }}
            onMoveToOpArea={handleMoveToOpArea}
          />
        </div>

        <aside className={`side-pane ${mobileTab === 'map' ? 'mobile-hidden' : ''}`}>
          <div className="side-tabs">
            <button
              className={`side-tab ${sideTab === 'fleet' ? 'active' : ''}`}
              onClick={() => { setSideTab('fleet'); setMobileTab('fleet'); }}
            >
              ⚓ 艦隊指揮 ({state.subs.filter((s) => !['sunk', 'withdrawn'].includes(s.status)).length})
            </button>
            <button
              className={`side-tab ${sideTab === 'log' ? 'active' : ''}`}
              onClick={() => { setSideTab('log'); setMobileTab('log'); }}
            >
              📜 戰報日誌 ({state.logs.length})
            </button>
          </div>

          <div className="side-content">
            {sideTab === 'fleet' ? (
              <FleetPanel
                state={state}
                selectedSubId={selectedSubId}
                filterLocationId={filterLocId}
                onClearFilter={() => setFilterLocId(null)}
                onSelectSub={handleSelectSub}
                onSearchContact={(subId) => {
                  setSelectedSubId(null);
                  setState((prev) => (prev ? startSearchAndContact(prev, subId) : prev));
                }}
                onBypassRtb={(subId) => {
                  setSelectedSubId(null);
                  setState((prev) => (prev ? bypassAndRtbSub(prev, subId) : prev));
                }}
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {state.logs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'rgba(18, 38, 63, 0.7)',
                      borderLeft: `3px solid ${
                        log.category === 'sink'
                          ? '#34d399'
                          : log.category === 'danger'
                            ? '#f87171'
                            : log.category === 'event'
                              ? '#e2b04a'
                              : '#22d3ee'
                      }`,
                      fontSize: 12,
                      lineHeight: 1.5,
                    }}
                  >
                    <div style={{ fontSize: 10, color: '#8aa4c2', marginBottom: 2 }}>{log.turnLabel}</div>
                    <div>{log.text}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="mobile-nav">
        <button
          className={`mobile-nav-btn ${mobileTab === 'map' ? 'active' : ''}`}
          onClick={() => setMobileTab('map')}
        >
          <MapIcon size={18} />
          <span>戰區地圖</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'fleet' ? 'active' : ''}`}
          onClick={() => { setMobileTab('fleet'); setSideTab('fleet'); }}
        >
          <Compass size={18} />
          <span>艦隊 ({pendingActionCount})</span>
        </button>
        <button
          className={`mobile-nav-btn ${mobileTab === 'log' ? 'active' : ''}`}
          onClick={() => { setMobileTab('log'); setSideTab('log'); }}
        >
          <ScrollText size={18} />
          <span>戰報</span>
        </button>
      </nav>

      {/* Combat Modal */}
      {state.combat && (
        <CombatModal
          state={state}
          onPlaceSub={(col) => setState((prev) => (prev ? combatPlaceSub(prev, col) : prev))}
          onChoosePosture={(p) => setState((prev) => (prev ? combatChoosePosture(prev, p) : prev))}
          onRevealShip={(col, idx) => setState((prev) => (prev ? combatRevealShip(prev, col, idx) : prev))}
          onPlaceTdc={(col, idx) => setState((prev) => (prev ? combatPlaceTdc(prev, col, idx) : prev))}
          onSetAllocation={(col, idx, delta) => setState((prev) => (prev ? combatSetAllocation(prev, col, idx, delta) : prev))}
          onExecuteAttack={() => setState((prev) => (prev ? combatExecuteAttack(prev) : prev))}
          onReattack={(newCol) => setState((prev) => (prev ? combatReattack(prev, newCol) : prev))}
          onWithdraw={() => setState((prev) => (prev ? combatWithdraw(prev) : prev))}
        />
      )}

      {/* Help Modal */}
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {/* Game Over Modal */}
      {state.gameOver && (
        <div className="combat-overlay" style={{ justifyContent: 'center', alignItems: 'center', padding: 20 }}>
          <div className="scenario-card" style={{ maxWidth: 440, textAlign: 'center' }}>
            <h2 style={{ color: state.gameOver.won ? '#34d399' : '#f87171', margin: 0 }}>
              {state.gameOver.won ? '🏆 戰役勝利！' : '⚓ 戰役結束'}
            </h2>
            <p style={{ color: '#cbd5e1', fontSize: 14, lineHeight: 1.6 }}>{state.gameOver.reason}</p>
            <button className="btn-primary" style={{ justifyContent: 'center' }} onClick={handleResetGame}>
              返回劇本選單
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
