import React, { useMemo, useState } from 'react';
import { F1DatasetStore } from '../../types/f1';
import { computeRaceAndCircuitAnalytics } from '../../utils/analytics';
import { BarChart, LineChart } from '../Charts';

interface RaceAnalysisProps {
  store: F1DatasetStore;
}

export const RaceAnalysis: React.FC<RaceAnalysisProps> = ({ store }) => {
  const availableYears = useMemo(
    () => Array.from(new Set(store.races.map((r) => r.year))).sort((a, b) => b - a),
    [store.races]
  );

  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedCircuitId, setSelectedCircuitId] = useState<number | 'all'>('all');

  const analytics = useMemo(
    () => computeRaceAndCircuitAnalytics(store, selectedYear, selectedCircuitId),
    [store, selectedYear, selectedCircuitId]
  );

  return (
    <div className="space-y-6">
      {/* Header + Year & Circuit Filters */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
            Race & Circuit Analysis
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Explore season schedules, races by country, most frequently used circuits, and Grand Prix winners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
            <span>Season Filter</span>
            <select
              value={selectedYear}
              onChange={(e) =>
                setSelectedYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-[#14161B] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              <option value="all">All Seasons ({availableYears.length})</option>
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr} Season
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
            <span>Circuit Filter</span>
            <select
              value={selectedCircuitId}
              onChange={(e) =>
                setSelectedCircuitId(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="bg-[#14161B] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              <option value="all">All Circuits ({store.circuits.length})</option>
              {store.circuits.map((c) => (
                <option key={c.circuitId} value={c.circuitId}>
                  {c.circuitName} ({c.country})
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Charts Row 1: Total Races per Season & Number of Races by Country */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <LineChart
          title="Total Races per Season"
          subtitle={
            selectedCircuitId === 'all'
              ? 'Grand Prix count across recorded championship years'
              : 'Appearances per season for selected circuit'
          }
          labels={analytics.racesPerSeason.map((r) => r.label)}
          series={[
            {
              name: 'Races Held',
              values: analytics.racesPerSeason.map((r) => r.value),
              color: '#E10600',
            },
          ]}
          xAxisLabel="Season Year"
          yAxisLabel="Number of Races"
        />

        <BarChart
          title="Number of Races by Country"
          subtitle="Geographical distribution of Grand Prix events"
          horizontal
          data={analytics.racesByCountry.slice(0, 10)}
          xAxisLabel="Races Hosted"
          yAxisLabel="Country"
          height={290}
        />
      </div>

      {/* Most Frequently Used Circuits Bar Chart & Circuit Directory Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6">
          <BarChart
            title="Most Frequently Used Circuits"
            subtitle="Top venues by total Grands Prix hosted"
            horizontal
            data={analytics.circuitStats.slice(0, 10).map((c) => ({
              label: c.circuitName,
              value: c.racesHosted,
            }))}
            xAxisLabel="Grands Prix Hosted"
            yAxisLabel="Circuit"
            height={320}
          />
        </div>

        <div className="xl:col-span-6 bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Circuit Statistics</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Venue details and winningest driver within the active filter
            </p>
          </div>
          <div className="overflow-x-auto max-h-[320px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-[#14161B]">
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="py-2 pr-3 text-left font-medium">Circuit</th>
                  <th className="py-2 px-3 text-left font-medium">Country</th>
                  <th className="py-2 px-3 text-right font-medium">Races</th>
                  <th className="py-2 pl-3 text-left font-medium">Top Winner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {analytics.circuitStats.map((c) => (
                  <tr key={c.circuitId} className="hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-medium text-white">
                      <div>{c.circuitName}</div>
                      <div className="text-[11px] text-[#94A3B8] font-normal">{c.location}</div>
                    </td>
                    <td className="py-2.5 px-3 text-[#CBD5E1]">{c.country}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white font-semibold">
                      {c.racesHosted}
                    </td>
                    <td className="py-2.5 pl-3 text-[#CBD5E1]">{c.topWinner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Historical Race Results Table */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-white">Historical Race Records</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Showing {Math.min(analytics.raceHistory.length, 100)} of {analytics.raceHistory.length} filtered races
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                <th className="py-2.5 pr-3 text-left font-medium">Year</th>
                <th className="py-2.5 px-3 text-right font-medium">Round</th>
                <th className="py-2.5 px-3 text-left font-medium">Grand Prix</th>
                <th className="py-2.5 px-3 text-left font-medium">Circuit</th>
                <th className="py-2.5 px-3 text-left font-medium">Race Winner</th>
                <th className="py-2.5 px-3 text-left font-medium">Constructor</th>
                <th className="py-2.5 pl-3 text-right font-medium">Grid Start</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {analytics.raceHistory.slice(0, 100).map((r) => (
                <tr key={r.raceId} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 pr-3 font-mono tabular-nums text-white font-medium">{r.year}</td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#94A3B8]">
                    R{r.round}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-white">{r.raceName}</td>
                  <td className="py-2.5 px-3 text-[#CBD5E1]">
                    {r.circuitName} · {r.country}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#E10600]">{r.winnerName}</td>
                  <td className="py-2.5 px-3 text-[#CBD5E1]">{r.winnerConstructor}</td>
                  <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#CBD5E1]">
                    {r.winnerGrid !== null ? `P${r.winnerGrid}` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
