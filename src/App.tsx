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
import { SCENARIOS } from './engine/roster';
import { MONTH_NAMES_ZH } from './engine/tables';
import { GameState } from './engine/types';
import { CombatModal } from './components/CombatModal';
import { FleetPanel } from './components/FleetPanel';
import { MapBoard } from './components/MapBoard';
import { Anchor, Compass, FastForward, Map as MapIcon, RotateCcw, ScrollText } from 'lucide-react';

const SAVE_KEY = 'silent_war_2_save_v1';

export default function App() {
  const [state, setState] = useState<GameState | null>(() => {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? (JSON.parse(raw) as GameState) : null;
    } catch {
      return null;
    }
  });

  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [filterLocId, setFilterLocId] = useState<string | null>(null);
  const [sideTab, setSideTab] = useState<'fleet' | 'log'>('fleet');
  const [mobileTab, setMobileTab] = useState<'map' | 'fleet' | 'log'>('map');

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
        </div>

        <div className="scenario-grid">
          {SCENARIOS.map((sc) => (
            <div key={sc.id} className="scenario-card">
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: '#e2b04a', marginBottom: 6 }}>
                  {sc.zhName}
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
          <button className="btn-secondary" onClick={handleResetGame} title="返回劇本選單" style={{ padding: '7px 9px' }}>
            <RotateCcw size={14} />
          </button>
        </div>
      </header>

      {/* Selected Sub Banner */}
      {selectedSubId && (
        <div
          style={{
            background: 'rgba(16, 185, 129, 0.18)',
            borderBottom: '1px solid rgba(52, 211, 153, 0.5)',
            padding: '6px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 13,
            fontWeight: 700,
            color: '#a7f3d0',
          }}
        >
          <span>
            📍 已選取 {state.subs.find((s) => s.id === selectedSubId)?.name} — 請點擊地圖上「綠色發光海域」進行部署或機動
          </span>
          <button className="btn-secondary" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => setSelectedSubId(null)}>
            取消
          </button>
        </div>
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
