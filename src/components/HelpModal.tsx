import React from 'react';
import { X } from 'lucide-react';

interface HelpModalProps {
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ onClose }) => {
  return (
    <div className="combat-overlay" style={{ justifyContent: 'center', alignItems: 'center', padding: 14 }}>
      <div
        style={{
          background: '#0c1b2e',
          border: '1px solid #1e3a5f',
          borderRadius: 14,
          maxWidth: 640,
          width: '100%',
          maxHeight: '88dvh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 16px',
            background: '#081526',
            borderBottom: '1px solid #1e3a5f',
          }}
        >
          <div style={{ fontWeight: 800, fontSize: 16, color: '#e2b04a' }}>
            📖 新手快速上手指南 — Silent War 2.0
          </div>
          <button className="btn-secondary" style={{ padding: '5px 8px' }} onClick={onClose} aria-label="關閉說明">
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', fontSize: 13, lineHeight: 1.65, color: '#cbd5e1', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ background: 'rgba(34, 211, 238, 0.1)', border: '1px solid rgba(34, 211, 238, 0.35)', borderRadius: 10, padding: 12 }}>
            <div style={{ fontWeight: 800, color: '#22d3ee', marginBottom: 4 }}>🎯 遊戲目標</div>
            您扮演美軍太平洋潛艇艦隊司令（ComSubPac），在戰役期限內指揮潛艇擊沉足夠噸位的日本商船與軍艦！所有擲骰、查表與維護都由系統自動完成。
          </div>

          <div>
            <div style={{ fontWeight: 800, color: '#e2b04a', fontSize: 14, marginBottom: 6 }}>🔄 每回合只要做 3 件事</div>
            <ol style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <li>
                <strong>派基地潛艇出航</strong>：在「艦隊」分頁找到「基地待命出航」的潛艇 → 點擊 <strong>🚢 出航部署</strong> → 點擊地圖上<strong>綠色發光海域</strong>即可出發。
              </li>
              <li>
                <strong>海上潛艇搜索與戰鬥</strong>：已在海上的潛艇點擊 <strong>🎯 搜索接觸</strong>，系統會自動擲骰尋找日軍船團。若發現敵艦，依畫面步驟：選欄位 → 選姿態 → 翻開敵艦 → 放 TDC → 分配攻擊點數 → 發射魚雷！
              </li>
              <li>
                <strong>結束回合</strong>：點擊右上角 <strong>結束回合</strong>，系統會自動結算返航潛艇、基地整備、受損維修、魚雷改良、天候與下一週的 ULTRA 情報。
              </li>
            </ol>
          </div>

          <div>
            <div style={{ fontWeight: 800, color: '#e2b04a', fontSize: 14, marginBottom: 6 }}>⚔️ 戰鬥小秘訣</div>
            <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
              <li><strong>TDC 射控解算</strong>：<strong>越負越準！</strong>（-3 最佳、+3 最差）。把攻擊點數集中在 TDC 負值且防禦低（1–2）的商船，最容易擊沉。</li>
              <li><strong>即時命中率</strong>：分配攻擊點數時，畫面會直接算出<strong>命中 %</strong>，不用自己算公式！</li>
              <li><strong>ASW 反潛值</strong>：已翻開的日軍驅逐艦/反潛機會增加反擊風險；若只翻出商船（ASW 0），本輪就沒有反潛反擊。</li>
            </ul>
          </div>

          <div>
            <div style={{ fontWeight: 800, color: '#e2b04a', fontSize: 14, marginBottom: 6 }}>🔖 常見圖示與數值</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 6, fontSize: 12 }}>
              <div className="stat-pill">📡 ULTRA：該海域接觸+1、敵艦+1</div>
              <div className="stat-pill">🌧️ / 🌀：風暴/颱風，搜索與攻擊受限</div>
              <div className="stat-pill">👁️ 被發現：反潛反擊 +1，返航或回合末有機會解除</div>
              <div className="stat-pill">⭐ 超級艦長：單戰擊沉 3 艦且 16t 以上獲得</div>
              <div className="stat-pill">攻/防/戰：攻擊點數 / 防禦力 / 每輪識別與TDC數</div>
              <div className="stat-pill">速/程/續航：每週移動格數 / 離基地最大距離 / 續航等級</div>
            </div>
          </div>
        </div>

        <div style={{ padding: '10px 16px', borderTop: '1px solid #1e3a5f', background: '#081526', display: 'flex', justifyContent: 'flex-end' }}>
          <button className="btn-primary" onClick={onClose}>
            我懂了，開始指揮！
          </button>
        </div>
      </div>
    </div>
  );
};
