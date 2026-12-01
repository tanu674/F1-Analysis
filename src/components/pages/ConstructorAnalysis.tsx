import React, { useMemo, useState } from 'react';
import { F1DatasetStore } from '../../types/f1';
import { computeConstructorAnalytics } from '../../utils/analytics';
import { BarChart, F1_CHART_PALETTE, LineChart, PieChart } from '../Charts';

interface ConstructorAnalysisProps {
  store: F1DatasetStore;
}

export const ConstructorAnalysis: React.FC<ConstructorAnalysisProps> = ({ store }) => {
  const analytics = useMemo(() => computeConstructorAnalytics(store), [store]);

  const [selectedIds, setSelectedIds] = useState<number[]>(() =>
    analytics.summaries.slice(0, 3).map((c) => c.constructorId)
  );

  const toggleConstructor = (id: number) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const selectedConstructors = analytics.summaries.filter((c) =>
    selectedIds.includes(c.constructorId)
  );

  const trendYears = useMemo(() => {
    const years = new Set<number>();
    selectedConstructors.forEach((c) => c.yearlyTrend.forEach((y) => years.add(y.year)));
    return Array.from(years).sort((a, b) => a - b);
  }, [selectedConstructors]);

  const trendSeries = useMemo(
    () =>
      selectedConstructors.map((c, idx) => ({
        name: c.name,
        color: F1_CHART_PALETTE[idx % F1_CHART_PALETTE.length],
        values: trendYears.map(
          (yr) => c.yearlyTrend.find((t) => t.year === yr)?.points ?? 0
        ),
      })),
    [selectedConstructors, trendYears]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
          Constructor Performance Analysis
        </h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Select constructors to compare championship points, race victories, rankings, and historical team trends.
        </p>
      </div>

      {/* Multi-Constructor Interactive Selector */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-white">Select Constructors to Compare</h3>
          <span className="text-xs text-[#94A3B8] font-mono tabular-nums">
            {selectedConstructors.length} selected
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {analytics.summaries.map((c) => {
            const active = selectedIds.includes(c.constructorId);
            return (
              <button
                key={c.constructorId}
                type="button"
                onClick={() => toggleConstructor(c.constructorId)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap border ${
                  active
                    ? 'bg-[#E10600] border-[#E10600] text-white'
                    : 'bg-[#1A1D24] border-white/[0.08] text-[#CBD5E1] hover:text-white hover:bg-[#222630]'
                }`}
              >
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Charts Row 1: Top Constructors by Wins & Points Comparison of Selected */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <BarChart
          title="Top Constructors by Race Wins"
          subtitle="All-time constructor race victories"
          horizontal
          data={analytics.topByWins.map((c) => ({
            label: c.name,
            value: c.wins,
            color: selectedIds.includes(c.constructorId) ? '#E10600' : '#E1060066',
          }))}
          xAxisLabel="Race Wins"
          yAxisLabel="Constructor"
          height={290}
        />

        <BarChart
          title="Selected Constructors — Total Points Comparison"
          subtitle="Cumulative championship points for compared teams"
          data={selectedConstructors.map((c, idx) => ({
            label: c.name,
            value: c.totalPoints,
            color: F1_CHART_PALETTE[idx % F1_CHART_PALETTE.length],
          }))}
          xAxisLabel="Constructor"
          yAxisLabel="Total Points"
          height={290}
        />
      </div>

      {/* Charts Row 2: Constructor Championship Trends & Nationality Share */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <LineChart
            title="Constructor Championship Points Trend"
            subtitle="Season-by-season points scored by selected constructors"
            labels={trendYears.map(String)}
            series={trendSeries}
            xAxisLabel="Season Year"
            yAxisLabel="Points Scored"
          />
        </div>

        <div className="xl:col-span-5">
          <PieChart
            title="Points Share by Constructor Nationality"
            subtitle="Distribution of championship points across nations"
            data={analytics.nationalityDistribution}
            unitLabel="Points"
          />
        </div>
      </div>

      {/* Team-wise Rankings & Statistics Table */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
        <div className="mb-4">
          <h3 className="text-base font-semibold text-white">Constructor Rankings & Team Statistics</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Complete standings ordered by total championship points scored
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
                <th className="py-2.5 pr-4 text-left font-medium">Rank</th>
                <th className="py-2.5 px-4 text-left font-medium">Constructor</th>
                <th className="py-2.5 px-4 text-left font-medium">Nationality</th>
                <th className="py-2.5 px-4 text-right font-medium">Entries</th>
                <th className="py-2.5 px-4 text-right font-medium">Wins</th>
                <th className="py-2.5 px-4 text-right font-medium">Podiums</th>
                <th className="py-2.5 px-4 text-right font-medium">Poles</th>
                <th className="py-2.5 px-4 text-right font-medium">Avg Finish</th>
                <th className="py-2.5 pl-4 text-right font-medium">Total Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {analytics.summaries.map((c, idx) => {
                const isSelected = selectedIds.includes(c.constructorId);
                return (
                  <tr
                    key={c.constructorId}
                    className={`hover:bg-white/[0.03] transition-colors ${
                      isSelected ? 'bg-white/[0.02]' : ''
                    }`}
                  >
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[#94A3B8]">#{idx + 1}</td>
                    <td className="py-2.5 px-4 font-medium text-white">{c.name}</td>
                    <td className="py-2.5 px-4 text-[#CBD5E1]">{c.nationality}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {c.entries}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-white font-semibold">
                      {c.wins}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {c.podiums}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {c.poles}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {c.avgFinish !== null ? `P${c.avgFinish}` : '—'}
                    </td>
                    <td className="py-2.5 pl-4 text-right font-mono tabular-nums text-[#E10600] font-semibold">
                      {c.totalPoints.toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
