import { useMemo, useState } from 'react';
import { formatCurrency, getCategory } from '../constants/categories';

export function CategoryDonutChart({ expenses, currency, onSelectCategory, activeCategory }) {
  const [hoveredId, setHoveredId] = useState(null);

  const { segments, total } = useMemo(() => {
    const sums = {};
    let grandTotal = 0;
    for (const item of expenses) {
      const catId = item.category || 'other';
      sums[catId] = (sums[catId] || 0) + item.amount;
      grandTotal += item.amount;
    }

    const sorted = Object.entries(sums)
      .map(([id, value]) => ({
        id,
        value,
        meta: getCategory(id),
        percent: grandTotal > 0 ? (value / grandTotal) * 100 : 0,
      }))
      .sort((a, b) => b.value - a.value);

    const radius = 58;
    const circumference = 2 * Math.PI * radius;

    const { computed } = sorted.reduce(
      (acc, seg) => {
        const length = grandTotal > 0 ? (seg.value / grandTotal) * circumference : 0;
        acc.computed.push({
          ...seg,
          dashArray: `${Math.max(length - 2, 0)} ${circumference}`,
          dashOffset: -acc.offset,
        });
        acc.offset += length;
        return acc;
      },
      { computed: [], offset: 0 }
    );

    return { segments: computed, total: grandTotal };
  }, [expenses]);

  const focused = segments.find((s) => s.id === (hoveredId || (activeCategory !== 'all' ? activeCategory : null)));

  if (segments.length === 0) {
    return (
      <div className="chart-empty">
        <div className="chart-empty-ring" />
        <p>Add expenses to see your category breakdown.</p>
      </div>
    );
  }

  return (
    <div className="donut-layout">
      <div className="donut-svg-wrap">
        <svg viewBox="0 0 160 160" className="donut-svg" role="img" aria-label="Spending by category chart">
          <circle
            cx="80"
            cy="80"
            r="58"
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="18"
          />
          {segments.map((seg) => {
            const isDimmed = hoveredId && hoveredId !== seg.id;
            const isSelected = activeCategory === seg.id;
            return (
              <circle
                key={seg.id}
                cx="80"
                cy="80"
                r="58"
                fill="none"
                stroke={seg.meta.color}
                strokeWidth={hoveredId === seg.id || isSelected ? 21 : 18}
                strokeDasharray={seg.dashArray}
                strokeDashoffset={seg.dashOffset}
                strokeLinecap="butt"
                transform="rotate(-90 80 80)"
                style={{
                  opacity: isDimmed ? 0.35 : 1,
                  transition: 'opacity 180ms ease, stroke-width 180ms ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={() => setHoveredId(seg.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectCategory(activeCategory === seg.id ? 'all' : seg.id)}
              />
            );
          })}
        </svg>
        <div className="donut-center">
          <span className="donut-center-label">
            {focused ? focused.meta.label : 'Total Spend'}
          </span>
          <strong className="donut-center-value mono">
            {formatCurrency(focused ? focused.value : total, currency)}
          </strong>
          {focused && (
            <span className="donut-center-pct">{focused.percent.toFixed(1)}%</span>
          )}
        </div>
      </div>

      <div className="donut-legend">
        {segments.slice(0, 6).map((seg) => {
          const isActive = activeCategory === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              className={`legend-row ${isActive ? 'is-active' : ''}`}
              onMouseEnter={() => setHoveredId(seg.id)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectCategory(isActive ? 'all' : seg.id)}
            >
              <span className="legend-left">
                <span className="legend-dot" style={{ backgroundColor: seg.meta.color }} />
                <span className="legend-name">{seg.meta.label}</span>
              </span>
              <span className="legend-right">
                <span className="legend-amount mono">{formatCurrency(seg.value, currency)}</span>
                <span className="legend-pct">{seg.percent.toFixed(0)}%</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function SpendingTrendChart({ expenses, selectedMonth, currency }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const { bars, maxVal, subtitle } = useMemo(() => {
    if (selectedMonth === 'all') {
      // Group by month (last 6 active months or up to 8 months)
      const monthMap = new Map();
      for (const exp of expenses) {
        const key = (exp.date || '').slice(0, 7);
        if (!key) continue;
        monthMap.set(key, (monthMap.get(key) || 0) + exp.amount);
      }
      const keys = Array.from(monthMap.keys()).sort().slice(-8);
      const items = keys.map((k) => {
        const [y, m] = k.split('-').map(Number);
        const label = new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
        const fullLabel = new Date(y, m - 1, 1).toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric',
        });
        return { key: k, label, fullLabel, value: monthMap.get(k) || 0 };
      });
      const max = Math.max(...items.map((i) => i.value), 1);
      return { bars: items, maxVal: max, subtitle: 'Monthly trend' };
    }

    // Daily trend for selected month (show up to all days in month that have data or last 14 days / full month)
    const [year, month] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    const dayTotals = new Array(daysInMonth).fill(0);

    for (const exp of expenses) {
      if ((exp.date || '').startsWith(selectedMonth)) {
        const dayNum = Number(exp.date.slice(8, 10));
        if (dayNum >= 1 && dayNum <= daysInMonth) {
          dayTotals[dayNum - 1] += exp.amount;
        }
      }
    }

    const items = dayTotals.map((value, idx) => {
      const dayNum = idx + 1;
      const d = new Date(year, month - 1, dayNum);
      return {
        key: `${selectedMonth}-${String(dayNum).padStart(2, '0')}`,
        label: dayNum === 1 || dayNum % 5 === 0 || dayNum === daysInMonth ? String(dayNum) : '',
        fullLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        value,
      };
    });

    const max = Math.max(...items.map((i) => i.value), 1);
    return { bars: items, maxVal: max, subtitle: 'Daily spending' };
  }, [expenses, selectedMonth]);

  if (expenses.length === 0 || bars.length === 0) {
    return (
      <div className="chart-empty">
        <p>Your spending timeline will appear here as you log transactions.</p>
      </div>
    );
  }

  const activeBar = hoveredIdx !== null ? bars[hoveredIdx] : null;

  return (
    <div className="trend-wrap">
      <div className="trend-meta">
        <span className="trend-subtitle">{subtitle}</span>
        <span className="trend-hover-readout mono">
          {activeBar
            ? `${activeBar.fullLabel}: ${formatCurrency(activeBar.value, currency)}`
            : `Peak: ${formatCurrency(maxVal, currency)}`}
        </span>
      </div>

      <div className="trend-bars" role="img" aria-label="Spending trend bar chart">
        {bars.map((bar, idx) => {
          const heightPct = bar.value > 0 ? Math.max((bar.value / maxVal) * 100, 5) : 2;
          const isHovered = hoveredIdx === idx;
          return (
            <div
              key={bar.key}
              className="trend-col"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <div className="trend-bar-track">
                <div
                  className={`trend-bar-fill ${bar.value === 0 ? 'is-zero' : ''} ${isHovered ? 'is-hovered' : ''}`}
                  style={{ height: `${heightPct}%` }}
                  title={`${bar.fullLabel}: ${formatCurrency(bar.value, currency)}`}
                />
              </div>
              <span className="trend-xlabel">{bar.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
