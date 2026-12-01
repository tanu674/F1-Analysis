import React, { useMemo } from 'react';
import { F1DatasetStore } from '../../types/f1';
import { computeOverviewMetrics } from '../../utils/analytics';
import { BarChart } from '../Charts';

interface DashboardOverviewProps {
  store: F1DatasetStore;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({ store }) => {
  const metrics = useMemo(() => computeOverviewMetrics(store), [store]);

  const kpis = [
    { label: 'Total Drivers', value: metrics.totalDrivers.toLocaleString() },
    { label: 'Total Constructors', value: metrics.totalConstructors.toLocaleString() },
    { label: 'Total Races', value: metrics.totalRaces.toLocaleString() },
    { label: 'Total Circuits', value: metrics.totalCircuits.toLocaleString() },
    { label: 'Total Seasons', value: metrics.totalSeasons.toLocaleString() },
    { label: 'Recorded Points', value: metrics.totalPoints.toLocaleString() },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
            Championship Overview
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Historical Formula 1 performance summary computed across{' '}
            {metrics.minSeason && metrics.maxSeason
              ? `${metrics.minSeason}–${metrics.maxSeason}`
              : 'all loaded records'}
            .
          </p>
        </div>
        <div className="text-xs text-[#94A3B8] font-mono tabular-nums">
          <span>{store.mergedResults.length.toLocaleString()} merged race entries</span>
          <span className="mx-2" aria-hidden="true">·</span>
          <span>{store.qualifying.length.toLocaleString()} qualifying records</span>
        </div>
      </div>

      {/* 6 KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#14161B] border border-white/[0.08] rounded-xl p-4 flex flex-col justify-between gap-2"
          >
            <span className="text-xs font-medium text-[#94A3B8]">{kpi.label}</span>
            <span className="font-mono tabular-nums text-2xl font-semibold text-white">
              {kpi.value}
            </span>
          </div>
        ))}
      </div>

      {/* Recent Season Statistics & Statistical Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Season Snapshot */}
        <div className="lg:col-span-5 bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              Recent Season Snapshot {metrics.recentSeasonStats ? `(${metrics.recentSeasonStats.year})` : ''}
            </h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Latest season metrics derived from races and championship results
            </p>
          </div>

          {metrics.recentSeasonStats ? (
            <div className="divide-y divide-white/[0.06] text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#94A3B8]">Races Held</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  {metrics.recentSeasonStats.racesCount}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#94A3B8]">Season Points Awarded</span>
                <span className="font-mono tabular-nums font-semibold text-white">
                  {metrics.recentSeasonStats.totalPoints.toLocaleString()}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">Leading Driver</span>
                <span className="text-right font-medium text-white">
                  {metrics.recentSeasonStats.topDriver
                    ? `${metrics.recentSeasonStats.topDriver.name} (${metrics.recentSeasonStats.topDriver.points} pts · ${metrics.recentSeasonStats.topDriver.wins} wins)`
                    : '—'}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-[#94A3B8]">Leading Constructor</span>
                <span className="text-right font-medium text-white">
                  {metrics.recentSeasonStats.topConstructor
                    ? `${metrics.recentSeasonStats.topConstructor.name} (${metrics.recentSeasonStats.topConstructor.points} pts · ${metrics.recentSeasonStats.topConstructor.wins} wins)`
                    : '—'}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#64748B]">No recent season records found.</p>
          )}
        </div>

        {/* Interesting Statistical Insights */}
        <div className="lg:col-span-7 bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Statistical Insights</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Key performance benchmarks calculated directly from historical race and qualifying tables
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {metrics.insights.map((item) => (
              <div
                key={item.label}
                className="bg-[#0E1014] border border-white/[0.06] rounded-lg p-4 flex flex-col justify-between gap-2"
              >
                <div className="text-xs font-medium text-[#94A3B8]">{item.label}</div>
                <div className="font-mono tabular-nums text-xl font-semibold text-[#E10600]">
                  {item.value}
                </div>
                <div className="text-xs text-[#CBD5E1] leading-relaxed">{item.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top 5 Drivers & Top 5 Constructors Bar Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <BarChart
          title="Top 5 Drivers by Race Wins"
          subtitle="All-time race victories (position = 1)"
          data={metrics.top5DriversByWins.map((d) => ({
            label: d.label,
            value: d.value,
          }))}
          xAxisLabel="Driver"
          yAxisLabel="Race Wins"
        />

        <BarChart
          title="Top 5 Constructors by Race Wins"
          subtitle="All-time constructor victories (position = 1)"
          data={metrics.top5ConstructorsByWins.map((c) => ({
            label: c.label,
            value: c.value,
          }))}
          xAxisLabel="Constructor"
          yAxisLabel="Race Wins"
        />
      </div>
    </div>
  );
};
