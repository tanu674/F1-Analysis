import { F1DatasetStore, MergedRaceResult } from '../types/f1';

export interface OverviewMetrics {
  totalDrivers: number;
  totalConstructors: number;
  totalRaces: number;
  totalCircuits: number;
  totalSeasons: number;
  totalPoints: number;
  minSeason: number | null;
  maxSeason: number | null;
  recentSeasonStats: {
    year: number;
    racesCount: number;
    totalPoints: number;
    topDriver: { name: string; points: number; wins: number } | null;
    topConstructor: { name: string; points: number; wins: number } | null;
  } | null;
  top5DriversByWins: { label: string; value: number; points: number; nationality: string }[];
  top5ConstructorsByWins: { label: string; value: number; points: number; nationality: string }[];
  insights: { label: string; value: string; detail: string }[];
}

export function computeOverviewMetrics(store: F1DatasetStore): OverviewMetrics {
  const { drivers, constructors, races, circuits, mergedResults } = store;

  const seasons = Array.from(new Set(races.map((r) => r.year))).sort((a, b) => a - b);
  const totalPoints = mergedResults.reduce((acc, r) => acc + r.points, 0);

  // Driver wins and points
  const driverStats = new Map<
    number,
    { name: string; wins: number; podiums: number; points: number; starts: number; nationality: string }
  >();
  const constructorStats = new Map<
    number,
    { name: string; wins: number; podiums: number; points: number; starts: number; nationality: string }
  >();

  let poleStarts = 0;
  let poleWins = 0;

  for (const row of mergedResults) {
    const d = driverStats.get(row.driverId) ?? {
      name: row.driverName,
      wins: 0,
      podiums: 0,
      points: 0,
      starts: 0,
      nationality: row.driverNationality,
    };
    d.starts += 1;
    d.points += row.points;
    if (row.position === 1) d.wins += 1;
    if (row.position !== null && row.position <= 3) d.podiums += 1;
    driverStats.set(row.driverId, d);

    const c = constructorStats.get(row.constructorId) ?? {
      name: row.constructorName,
      wins: 0,
      podiums: 0,
      points: 0,
      starts: 0,
      nationality: row.constructorNationality,
    };
    c.starts += 1;
    c.points += row.points;
    if (row.position === 1) c.wins += 1;
    if (row.position !== null && row.position <= 3) c.podiums += 1;
    constructorStats.set(row.constructorId, c);

    const isPole = row.qualifyingPosition === 1 || row.grid === 1;
    if (isPole) {
      poleStarts += 1;
      if (row.position === 1) poleWins += 1;
    }
  }

  const top5DriversByWins = Array.from(driverStats.values())
    .sort((a, b) => b.wins - a.wins || b.points - a.points)
    .slice(0, 5)
    .map((d) => ({
      label: d.name,
      value: d.wins,
      points: Math.round(d.points * 10) / 10,
      nationality: d.nationality,
    }));

  const top5ConstructorsByWins = Array.from(constructorStats.values())
    .sort((a, b) => b.wins - a.wins || b.points - a.points)
    .slice(0, 5)
    .map((c) => ({
      label: c.name,
      value: c.wins,
      points: Math.round(c.points * 10) / 10,
      nationality: c.nationality,
    }));

  // Recent season stats
  let recentSeasonStats: OverviewMetrics['recentSeasonStats'] = null;
  if (seasons.length > 0) {
    const latestYear = seasons[seasons.length - 1];
    const seasonRaces = races.filter((r) => r.year === latestYear);
    const seasonResults = mergedResults.filter((r) => r.year === latestYear);

    const sDriverMap = new Map<string, { name: string; points: number; wins: number }>();
    const sConstructorMap = new Map<string, { name: string; points: number; wins: number }>();

    for (const r of seasonResults) {
      const sd = sDriverMap.get(r.driverName) ?? { name: r.driverName, points: 0, wins: 0 };
      sd.points += r.points;
      if (r.position === 1) sd.wins += 1;
      sDriverMap.set(r.driverName, sd);

      const sc = sConstructorMap.get(r.constructorName) ?? { name: r.constructorName, points: 0, wins: 0 };
      sc.points += r.points;
      if (r.position === 1) sc.wins += 1;
      sConstructorMap.set(r.constructorName, sc);
    }

    const topDriver = Array.from(sDriverMap.values()).sort((a, b) => b.points - a.points || b.wins - a.wins)[0] ?? null;
    const topConstructor =
      Array.from(sConstructorMap.values()).sort((a, b) => b.points - a.points || b.wins - a.wins)[0] ?? null;

    recentSeasonStats = {
      year: latestYear,
      racesCount: seasonRaces.length,
      totalPoints: Math.round(seasonResults.reduce((acc, r) => acc + r.points, 0) * 10) / 10,
      topDriver,
      topConstructor,
    };
  }

  // Interesting insights strictly derived from loaded CSVs
  const insights: { label: string; value: string; detail: string }[] = [];

  if (poleStarts > 0) {
    const pct = ((poleWins / poleStarts) * 100).toFixed(1);
    insights.push({
      label: 'Pole-to-Win Conversion',
      value: `${pct}%`,
      detail: `${poleWins} wins from ${poleStarts} pole-position starts across recorded races`,
    });
  }

  const bestWinRateDriver = Array.from(driverStats.values())
    .filter((d) => d.starts >= 5)
    .sort((a, b) => b.wins / b.starts - a.wins / a.starts)[0];
  if (bestWinRateDriver) {
    const rate = ((bestWinRateDriver.wins / bestWinRateDriver.starts) * 100).toFixed(1);
    insights.push({
      label: 'Highest Driver Win Rate',
      value: `${rate}%`,
      detail: `${bestWinRateDriver.name} (${bestWinRateDriver.wins} wins in ${bestWinRateDriver.starts} starts)`,
    });
  }

  const mostPodiumsConstructor = Array.from(constructorStats.values()).sort((a, b) => b.podiums - a.podiums)[0];
  if (mostPodiumsConstructor) {
    insights.push({
      label: 'Most Constructor Podiums',
      value: `${mostPodiumsConstructor.podiums}`,
      detail: `${mostPodiumsConstructor.name} (${mostPodiumsConstructor.wins} victories overall)`,
    });
  }

  // Season with highest race count
  const racesPerSeason = new Map<number, number>();
  for (const race of races) {
    racesPerSeason.set(race.year, (racesPerSeason.get(race.year) ?? 0) + 1);
  }
  const busiestSeason = Array.from(racesPerSeason.entries()).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0];
  if (busiestSeason) {
    insights.push({
      label: 'Longest Recorded Calendar',
      value: `${busiestSeason[1]} Races`,
      detail: `Peak season schedule recorded in ${busiestSeason[0]}`,
    });
  }

  return {
    totalDrivers: drivers.length,
    totalConstructors: constructors.length,
    totalRaces: races.length,
    totalCircuits: circuits.length,
    totalSeasons: seasons.length,
    totalPoints: Math.round(totalPoints * 10) / 10,
    minSeason: seasons[0] ?? null,
    maxSeason: seasons[seasons.length - 1] ?? null,
    recentSeasonStats,
    top5DriversByWins,
    top5ConstructorsByWins,
    insights,
  };
}

export interface DriverSummary {
  driverId: number;
  name: string;
  nationality: string;
  dateOfBirth: string;
  participations: number;
  wins: number;
  podiums: number;
  poles: number;
  totalPoints: number;
  avgFinish: number | null;
  avgGrid: number | null;
  bestFinish: number | null;
  dnfs: number;
  yearlyTrend: { year: number; points: number; wins: number; participations: number }[];
}

export function computeDriverAnalytics(store: F1DatasetStore) {
  const grouped = new Map<number, MergedRaceResult[]>();
  for (const row of store.mergedResults) {
    const list = grouped.get(row.driverId) ?? [];
    list.push(row);
    grouped.set(row.driverId, list);
  }

  const summaries: DriverSummary[] = store.drivers.map((driver) => {
    const rows = grouped.get(driver.driverId) ?? [];
    let wins = 0;
    let podiums = 0;
    let poles = 0;
    let totalPoints = 0;
    let finishSum = 0;
    let finishCount = 0;
    let gridSum = 0;
    let gridCount = 0;
    let bestFinish: number | null = null;
    let dnfs = 0;

    const yearMap = new Map<number, { points: number; wins: number; participations: number }>();

    for (const r of rows) {
      totalPoints += r.points;
      if (r.position === 1) wins += 1;
      if (r.position !== null && r.position <= 3) podiums += 1;
      if (r.qualifyingPosition === 1 || r.grid === 1) poles += 1;
      if (r.position !== null) {
        finishSum += r.position;
        finishCount += 1;
        bestFinish = bestFinish === null ? r.position : Math.min(bestFinish, r.position);
      } else {
        dnfs += 1;
      }
      if (r.grid !== null && r.grid > 0) {
        gridSum += r.grid;
        gridCount += 1;
      }

      const y = yearMap.get(r.year) ?? { points: 0, wins: 0, participations: 0 };
      y.points += r.points;
      y.participations += 1;
      if (r.position === 1) y.wins += 1;
      yearMap.set(r.year, y);
    }

    const yearlyTrend = Array.from(yearMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, val]) => ({
        year,
        points: Math.round(val.points * 10) / 10,
        wins: val.wins,
        participations: val.participations,
      }));

    return {
      driverId: driver.driverId,
      name: driver.fullName,
      nationality: driver.nationality,
      dateOfBirth: driver.dateOfBirth,
      participations: rows.length,
      wins,
      podiums,
      poles,
      totalPoints: Math.round(totalPoints * 10) / 10,
      avgFinish: finishCount > 0 ? Math.round((finishSum / finishCount) * 100) / 100 : null,
      avgGrid: gridCount > 0 ? Math.round((gridSum / gridCount) * 100) / 100 : null,
      bestFinish,
      dnfs,
      yearlyTrend,
    };
  });

  const top10ByWins = [...summaries]
    .sort((a, b) => b.wins - a.wins || b.totalPoints - a.totalPoints)
    .slice(0, 10);

  const nationalityCounts = new Map<string, number>();
  for (const d of store.drivers) {
    nationalityCounts.set(d.nationality, (nationalityCounts.get(d.nationality) ?? 0) + 1);
  }
  const nationalityDistribution = Array.from(nationalityCounts.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  return {
    summaries: summaries.sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins),
    top10ByWins,
    nationalityDistribution,
  };
}

export interface ConstructorSummary {
  constructorId: number;
  name: string;
  nationality: string;
  entries: number;
  wins: number;
  podiums: number;
  poles: number;
  totalPoints: number;
  avgFinish: number | null;
  yearlyTrend: { year: number; points: number; wins: number }[];
}

export function computeConstructorAnalytics(store: F1DatasetStore) {
  const grouped = new Map<number, MergedRaceResult[]>();
  for (const row of store.mergedResults) {
    const list = grouped.get(row.constructorId) ?? [];
    list.push(row);
    grouped.set(row.constructorId, list);
  }

  const summaries: ConstructorSummary[] = store.constructors.map((c) => {
    const rows = grouped.get(c.constructorId) ?? [];
    let wins = 0;
    let podiums = 0;
    let poles = 0;
    let totalPoints = 0;
    let finishSum = 0;
    let finishCount = 0;

    const yearMap = new Map<number, { points: number; wins: number }>();

    for (const r of rows) {
      totalPoints += r.points;
      if (r.position === 1) wins += 1;
      if (r.position !== null && r.position <= 3) podiums += 1;
      if (r.qualifyingPosition === 1 || r.grid === 1) poles += 1;
      if (r.position !== null) {
        finishSum += r.position;
        finishCount += 1;
      }

      const y = yearMap.get(r.year) ?? { points: 0, wins: 0 };
      y.points += r.points;
      if (r.position === 1) y.wins += 1;
      yearMap.set(r.year, y);
    }

    const yearlyTrend = Array.from(yearMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, val]) => ({
        year,
        points: Math.round(val.points * 10) / 10,
        wins: val.wins,
      }));

    return {
      constructorId: c.constructorId,
      name: c.constructorName,
      nationality: c.nationality,
      entries: rows.length,
      wins,
      podiums,
      poles,
      totalPoints: Math.round(totalPoints * 10) / 10,
      avgFinish: finishCount > 0 ? Math.round((finishSum / finishCount) * 100) / 100 : null,
      yearlyTrend,
    };
  });

  const ranked = [...summaries].sort((a, b) => b.totalPoints - a.totalPoints || b.wins - a.wins);

  const nationalityPoints = new Map<string, number>();
  for (const c of ranked) {
    nationalityPoints.set(c.nationality, (nationalityPoints.get(c.nationality) ?? 0) + c.totalPoints);
  }

  const nationalityDistribution = Array.from(nationalityPoints.entries())
    .map(([label, value]) => ({ label, value: Math.round(value * 10) / 10 }))
    .sort((a, b) => b.value - a.value);

  return {
    summaries: ranked,
    topByWins: [...ranked].sort((a, b) => b.wins - a.wins || b.totalPoints - a.totalPoints).slice(0, 10),
    nationalityDistribution,
  };
}

export function computeRaceAndCircuitAnalytics(
  store: F1DatasetStore,
  selectedYear: number | 'all',
  selectedCircuitId: number | 'all'
) {
  const circuitMap = new Map(store.circuits.map((c) => [c.circuitId, c]));

  const filteredRaces = store.races.filter((r) => {
    if (selectedYear !== 'all' && r.year !== selectedYear) return false;
    if (selectedCircuitId !== 'all' && r.circuitId !== selectedCircuitId) return false;
    return true;
  });

  // Total races per season (using circuit filter if active, all years)
  const seasonMap = new Map<number, number>();
  for (const r of store.races) {
    if (selectedCircuitId !== 'all' && r.circuitId !== selectedCircuitId) continue;
    seasonMap.set(r.year, (seasonMap.get(r.year) ?? 0) + 1);
  }
  const racesPerSeason = Array.from(seasonMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([year, count]) => ({ label: String(year), value: count }));

  // Races by country (using year filter if active)
  const countryMap = new Map<string, number>();
  for (const r of filteredRaces) {
    const circuit = circuitMap.get(r.circuitId);
    const country = circuit?.country ?? 'Unknown';
    countryMap.set(country, (countryMap.get(country) ?? 0) + 1);
  }
  const racesByCountry = Array.from(countryMap.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);

  // Most frequently used circuits
  const circuitCountMap = new Map<number, number>();
  for (const r of filteredRaces) {
    circuitCountMap.set(r.circuitId, (circuitCountMap.get(r.circuitId) ?? 0) + 1);
  }

  // Winner lookup by raceId
  const winnerByRaceId = new Map<number, MergedRaceResult>();
  for (const res of store.mergedResults) {
    if (res.position === 1) {
      winnerByRaceId.set(res.raceId, res);
    }
  }

  const circuitStats = store.circuits
    .map((c) => {
      const count = circuitCountMap.get(c.circuitId) ?? 0;
      const circuitRaces = filteredRaces.filter((r) => r.circuitId === c.circuitId);
      const driverWins = new Map<string, number>();
      for (const cr of circuitRaces) {
        const w = winnerByRaceId.get(cr.raceId);
        if (w) {
          driverWins.set(w.driverName, (driverWins.get(w.driverName) ?? 0) + 1);
        }
      }
      const topWinner = Array.from(driverWins.entries()).sort((a, b) => b[1] - a[1])[0];
      return {
        circuitId: c.circuitId,
        circuitName: c.circuitName,
        location: c.location,
        country: c.country,
        racesHosted: count,
        topWinner: topWinner ? `${topWinner[0]} (${topWinner[1]})` : '—',
      };
    })
    .filter((c) => (selectedCircuitId === 'all' ? c.racesHosted > 0 : c.circuitId === selectedCircuitId))
    .sort((a, b) => b.racesHosted - a.racesHosted);

  const raceHistory = [...filteredRaces]
    .sort((a, b) => b.year - a.year || a.round - b.round)
    .map((race) => {
      const circuit = circuitMap.get(race.circuitId);
      const winner = winnerByRaceId.get(race.raceId);
      const raceParticipants = store.mergedResults.filter((m) => m.raceId === race.raceId).length;
      return {
        raceId: race.raceId,
        year: race.year,
        round: race.round,
        raceName: race.raceName,
        circuitName: circuit?.circuitName ?? `Circuit #${race.circuitId}`,
        country: circuit?.country ?? 'Unknown',
        winnerName: winner?.driverName ?? '—',
        winnerConstructor: winner?.constructorName ?? '—',
        winnerGrid: winner?.grid ?? null,
        finishersCount: raceParticipants,
      };
    });

  return {
    racesPerSeason,
    racesByCountry,
    circuitStats,
    raceHistory,
  };
}

export function computeChampionshipTrends(store: F1DatasetStore) {
  const seasons = Array.from(new Set(store.races.map((r) => r.year))).sort((a, b) => a - b);

  // Determine overall top 5 drivers and constructors for multi-line trend charts
  const driverTotals = new Map<string, number>();
  const constructorTotals = new Map<string, number>();

  for (const r of store.mergedResults) {
    driverTotals.set(r.driverName, (driverTotals.get(r.driverName) ?? 0) + r.points);
    constructorTotals.set(r.constructorName, (constructorTotals.get(r.constructorName) ?? 0) + r.points);
  }

  const topDrivers = Array.from(driverTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);

  const topConstructors = Array.from(constructorTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name]) => name);

  const driverSeries = topDrivers.map((name) => ({
    name,
    points: seasons.map((yr) => {
      const sum = store.mergedResults
        .filter((r) => r.year === yr && r.driverName === name)
        .reduce((acc, r) => acc + r.points, 0);
      return Math.round(sum * 10) / 10;
    }),
  }));

  const constructorSeries = topConstructors.map((name) => ({
    name,
    points: seasons.map((yr) => {
      const sum = store.mergedResults
        .filter((r) => r.year === yr && r.constructorName === name)
        .reduce((acc, r) => acc + r.points, 0);
      return Math.round(sum * 10) / 10;
    }),
  }));

  // Year-wise champions summary
  const seasonChampions = seasons
    .map((yr) => {
      const seasonRows = store.mergedResults.filter((r) => r.year === yr);
      const dMap = new Map<string, { points: number; wins: number }>();
      const cMap = new Map<string, { points: number; wins: number }>();
      let totalSeasonPoints = 0;

      for (const r of seasonRows) {
        totalSeasonPoints += r.points;
        const d = dMap.get(r.driverName) ?? { points: 0, wins: 0 };
        d.points += r.points;
        if (r.position === 1) d.wins += 1;
        dMap.set(r.driverName, d);

        const c = cMap.get(r.constructorName) ?? { points: 0, wins: 0 };
        c.points += r.points;
        if (r.position === 1) c.wins += 1;
        cMap.set(r.constructorName, c);
      }

      const dLeader = Array.from(dMap.entries()).sort((a, b) => b[1].points - a[1].points || b[1].wins - a[1].wins)[0];
      const cLeader = Array.from(cMap.entries()).sort((a, b) => b[1].points - a[1].points || b[1].wins - a[1].wins)[0];

      return {
        year: yr,
        racesCount: store.races.filter((r) => r.year === yr).length,
        totalPoints: Math.round(totalSeasonPoints * 10) / 10,
        driverChampion: dLeader?.[0] ?? '—',
        driverPoints: dLeader ? Math.round(dLeader[1].points * 10) / 10 : 0,
        driverWins: dLeader?.[1].wins ?? 0,
        constructorChampion: cLeader?.[0] ?? '—',
        constructorPoints: cLeader ? Math.round(cLeader[1].points * 10) / 10 : 0,
        constructorWins: cLeader?.[1].wins ?? 0,
      };
    })
    .reverse();

  return {
    seasons,
    driverSeries,
    constructorSeries,
    seasonChampions,
  };
}
