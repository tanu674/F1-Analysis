import React, { useMemo, useState } from 'react';
import { F1DatasetStore } from '../../types/f1';
import { computeChampionshipTrends } from '../../utils/analytics';
import { HistogramChart, LineChart } from '../Charts';

interface ChampionshipTrendsProps {
  store: F1DatasetStore;
}

const POINTS_BINS = [
  { label: '0 pts', min: 0, max: 0 },
  { label: '1–4 pts', min: 0.1, max: 4.99 },
  { label: '5–10 pts', min: 5, max: 10.99 },
  { label: '11–18 pts', min: 11, max: 18.99 },
  { label: '19–26+ pts', min: 19, max: 100 },
];

export const ChampionshipTrends: React.FC<ChampionshipTrendsProps> = ({ store }) => {
  const trends = useMemo(() => computeChampionshipTrends(store), [store]);

  const [histYear, setHistYear] = useState<number | 'all'>('all');

  const histogramValues = useMemo(() => {
    const filtered =
      histYear === 'all'
        ? store.mergedResults
        : store.mergedResults.filter((r) => r.year === histYear);
    return filtered.map((r) => r.points);
  }, [store.mergedResults, histYear]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
            Championship Trends
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Multi-season championship trajectories for leading drivers, constructors, and race points distributions.
          </p>
        </div>

        <label className="flex flex-col gap-1 text-xs text-[#94A3B8]">
          <span>Points Distribution Scope</span>
          <select
            value={histYear}
            onChange={(e) =>
              setHistYear(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="bg-[#14161B] border border-white/[0.12] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
          >
            <option value="all">All Seasons Combined</option>
            {[...trends.seasons].reverse().map((yr) => (
              <option key={yr} value={yr}>
                {yr} Season Only
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Driver & Constructor Championship Trajectories */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <LineChart
          title="Top 5 Drivers — Championship Points Across Seasons"
          subtitle="Season-by-season points progression of top all-time point scorers"
          labels={trends.seasons.map(String)}
          series={trends.driverSeries.map((s) => ({ name: s.name, values: s.points }))}
          xAxisLabel="Season Year"
          yAxisLabel="Season Points"
        />

        <LineChart
          title="Top 5 Constructors — Championship Points Across Seasons"
          subtitle="Season-by-season constructor points progression over time"
          labels={trends.seasons.map(String)}
          series={trends.constructorSeries.map((s) => ({ name: s.name, values: s.points }))}
          xAxisLabel="Season Year"
          yAxisLabel="Season Points"
        />
      </div>

      {/* Points Distribution Histogram & Historical Season Leaders Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-5">
          <HistogramChart
            title="Race Points Distribution"
            subtitle={
              histYear === 'all'
                ? 'Frequency of points scored per race finish across all seasons'
                : `Frequency of points scored per race finish in ${histYear}`
            }
            values={histogramValues}
            bins={POINTS_BINS}
            xAxisLabel="Points Bracket"
            yAxisLabel="Race Finishes Count"
          />
        </div>

        <div className="xl:col-span-7 bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-semibold text-white">Historical Championship Comparison</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Top-performing driver and constructor per recorded season
            </p>
          </div>

          <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
            <table className="w-full text-xs">
              <thead className="sticky top-0 bg-[#14161B]">
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  <th className="py-2 pr-3 text-left font-medium">Year</th>
                  <th className="py-2 px-3 text-right font-medium">Races</th>
                  <th className="py-2 px-3 text-left font-medium">Leading Driver</th>
                  <th className="py-2 px-3 text-right font-medium">Driver Pts</th>
                  <th className="py-2 px-3 text-left font-medium">Leading Constructor</th>
                  <th className="py-2 pl-3 text-right font-medium">Team Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {trends.seasonChampions.map((s) => (
                  <tr key={s.year} className="hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold text-white">
                      {s.year}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#94A3B8]">
                      {s.racesCount}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-white">
                      {s.driverChampion}{' '}
                      <span className="text-[#94A3B8] font-normal">({s.driverWins}W)</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#E10600] font-semibold">
                      {s.driverPoints}
                    </td>
                    <td className="py-2.5 px-3 text-[#CBD5E1]">
                      {s.constructorChampion}{' '}
                      <span className="text-[#94A3B8]">({s.constructorWins}W)</span>
                    </td>
                    <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-white font-semibold">
                      {s.constructorPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
