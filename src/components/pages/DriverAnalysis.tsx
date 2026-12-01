import React, { useMemo, useState } from 'react';
import { F1DatasetStore } from '../../types/f1';
import { computeDriverAnalytics } from '../../utils/analytics';
import { BarChart, F1_CHART_PALETTE, LineChart, PieChart } from '../Charts';

interface DriverAnalysisProps {
  store: F1DatasetStore;
}

export const DriverAnalysis: React.FC<DriverAnalysisProps> = ({ store }) => {
  const analytics = useMemo(() => computeDriverAnalytics(store), [store]);

  const [selectedDriverId, setSelectedDriverId] = useState<number>(() => {
    return analytics.summaries[0]?.driverId ?? 0;
  });
  const [compareDriverId, setCompareDriverId] = useState<number>(() => {
    return analytics.summaries[1]?.driverId ?? analytics.summaries[0]?.driverId ?? 0;
  });

  const selectedDriver =
    analytics.summaries.find((d) => d.driverId === selectedDriverId) ?? analytics.summaries[0];
  const compareDriver =
    analytics.summaries.find((d) => d.driverId === compareDriverId) ?? analytics.summaries[1];

  const trendYears = useMemo(() => {
    const years = new Set<number>();
    selectedDriver?.yearlyTrend.forEach((y) => years.add(y.year));
    if (compareDriver && compareDriver.driverId !== selectedDriver?.driverId) {
      compareDriver.yearlyTrend.forEach((y) => years.add(y.year));
    }
    return Array.from(years).sort((a, b) => a - b);
  }, [selectedDriver, compareDriver]);

  const trendSeries = useMemo(() => {
    if (!selectedDriver) return [];
    const list = [
      {
        name: selectedDriver.name,
        color: '#E10600',
        values: trendYears.map(
          (yr) => selectedDriver.yearlyTrend.find((t) => t.year === yr)?.points ?? 0
        ),
      },
    ];
    if (compareDriver && compareDriver.driverId !== selectedDriver.driverId) {
      list.push({
        name: compareDriver.name,
        color: F1_CHART_PALETTE[1],
        values: trendYears.map(
          (yr) => compareDriver.yearlyTrend.find((t) => t.year === yr)?.points ?? 0
        ),
      });
    }
    return list;
  }, [selectedDriver, compareDriver, trendYears]);

  return (
    <div className="space-y-6">
      {/* Header + Interactive Driver Selection Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
            Driver Performance Analysis
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Inspect race participations, finishing averages, nationality distribution, and season point trajectories.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
            <span>Primary Driver</span>
            <select
              value={selectedDriver?.driverId ?? ''}
              onChange={(e) => setSelectedDriverId(Number(e.target.value))}
              className="bg-[#14161B] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              {analytics.summaries.map((d) => (
                <option key={d.driverId} value={d.driverId}>
                  {d.name} ({d.nationality})
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
            <span>Compare With</span>
            <select
              value={compareDriver?.driverId ?? ''}
              onChange={(e) => setCompareDriverId(Number(e.target.value))}
              className="bg-[#14161B] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              {analytics.summaries.map((d) => (
                <option key={d.driverId} value={d.driverId}>
                  {d.name} ({d.nationality})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Selected Driver Profile & KPIs */}
      {selectedDriver && (
        <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.06]">
            <div>
              <h3 className="text-lg font-semibold text-white">{selectedDriver.name}</h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                <span>{selectedDriver.nationality}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>DOB: {selectedDriver.dateOfBirth}</span>
                <span className="mx-2" aria-hidden="true">·</span>
                <span>Best Finish: {selectedDriver.bestFinish ? `P${selectedDriver.bestFinish}` : '—'}</span>
              </p>
            </div>
            <div className="text-xs text-[#94A3B8] font-mono tabular-nums">
              Pole Positions: <strong className="text-white">{selectedDriver.poles}</strong>
              <span className="mx-2" aria-hidden="true">·</span>
              DNFs: <strong className="text-white">{selectedDriver.dnfs}</strong>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 pt-4">
            <div>
              <div className="text-xs text-[#94A3B8]">Race Participations</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
                {selectedDriver.participations}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8]">Total Points</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-[#E10600] mt-1">
                {selectedDriver.totalPoints.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8]">Race Wins</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
                {selectedDriver.wins}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8]">Podium Finishes</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
                {selectedDriver.podiums}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#94A3B8]">Avg Finishing Pos</div>
              <div className="font-mono tabular-nums text-2xl font-semibold text-white mt-1">
                {selectedDriver.avgFinish !== null ? `P${selectedDriver.avgFinish}` : '—'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Charts Row 1: Top 10 Drivers by Wins & Driver Nationality Distribution */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <BarChart
            title="Top 10 Drivers by Race Wins"
            subtitle="Ranked by total Grand Prix victories"
            horizontal
            data={analytics.top10ByWins.map((d) => ({
              label: d.name,
              value: d.wins,
              color: d.driverId === selectedDriver?.driverId ? '#E10600' : '#E1060099',
            }))}
            xAxisLabel="Total Wins"
            yAxisLabel="Driver"
            height={330}
          />
        </div>

        <div className="xl:col-span-5">
          <PieChart
            title="Driver Nationality Distribution"
            subtitle="Share of drivers by country of origin"
            data={analytics.nationalityDistribution}
            unitLabel="Drivers"
          />
        </div>
      </div>

      {/* Charts Row 2: Driver Championship Trend & Head-to-Head Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7">
          <LineChart
            title="Driver Championship Points by Year"
            subtitle="Season-by-season championship points comparison"
            labels={trendYears.map(String)}
            series={trendSeries}
            xAxisLabel="Season Year"
            yAxisLabel="Points Scored"
          />
        </div>

        <div className="xl:col-span-5 bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
          <h3 className="text-base font-semibold text-white">Head-to-Head Comparison</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 mb-4">
            {selectedDriver?.name ?? 'Driver A'} vs {compareDriver?.name ?? 'Driver B'}
          </p>

          {selectedDriver && compareDriver && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs text-[#94A3B8]">
                    <th className="py-2 text-left font-medium">Metric</th>
                    <th className="py-2 text-right font-medium text-white">{selectedDriver.name}</th>
                    <th className="py-2 text-right font-medium text-sky-400">{compareDriver.name}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] font-mono tabular-nums text-xs">
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Race Participations</td>
                    <td className="py-2.5 text-right text-white">{selectedDriver.participations}</td>
                    <td className="py-2.5 text-right text-white">{compareDriver.participations}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Total Points</td>
                    <td className="py-2.5 text-right text-white">{selectedDriver.totalPoints}</td>
                    <td className="py-2.5 text-right text-white">{compareDriver.totalPoints}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Grand Prix Wins</td>
                    <td className="py-2.5 text-right text-white">{selectedDriver.wins}</td>
                    <td className="py-2.5 text-right text-white">{compareDriver.wins}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Podiums</td>
                    <td className="py-2.5 text-right text-white">{selectedDriver.podiums}</td>
                    <td className="py-2.5 text-right text-white">{compareDriver.podiums}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Pole Positions</td>
                    <td className="py-2.5 text-right text-white">{selectedDriver.poles}</td>
                    <td className="py-2.5 text-right text-white">{compareDriver.poles}</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Average Finish</td>
                    <td className="py-2.5 text-right text-white">
                      {selectedDriver.avgFinish !== null ? `P${selectedDriver.avgFinish}` : '—'}
                    </td>
                    <td className="py-2.5 text-right text-white">
                      {compareDriver.avgFinish !== null ? `P${compareDriver.avgFinish}` : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 text-[#CBD5E1] font-sans">Average Grid</td>
                    <td className="py-2.5 text-right text-white">
                      {selectedDriver.avgGrid !== null ? `P${selectedDriver.avgGrid}` : '—'}
                    </td>
                    <td className="py-2.5 text-right text-white">
                      {compareDriver.avgGrid !== null ? `P${compareDriver.avgGrid}` : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
