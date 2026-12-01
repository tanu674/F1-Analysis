import { DatasetKey, RawTableData } from '../types/f1';
import { parseCsvText } from '../utils/csvParser';

/**
 * Sample Demonstration Dataset (Simulated F1-style records across 10 seasons: 2015–2024)
 * Clearly marked as demonstration data for testing and academic walkthroughs.
 */
export function generateSampleCsvTexts(): Record<DatasetKey, string> {
  const driversCsv = [
    'driverId,forename,surname,nationality,dateOfBirth',
    '1,Alex,Mercer,British,1993-04-12',
    '2,Mateo,Vargas,Spanish,1995-09-21',
    '3,Lukas,Berger,German,1992-01-18',
    '4,Liam,OConnor,Australian,1996-07-03',
    '5,Pierre,Moreau,French,1994-11-29',
    '6,Kenji,Takahashi,Japanese,1997-02-14',
    '7,Marco,Bellini,Italian,1991-06-08',
    '8,Soren,Lindqvist,Finnish,1994-03-25',
    '9,Noah,Van Dijk,Dutch,1998-08-19',
    '10,Carlos,Mendoza,Mexican,1992-12-04',
    '11,Oliver,Bennett,British,1999-05-11',
    '12,Henrik,Solberg,Danish,1995-10-30',
  ].join('\n');

  const constructorsCsv = [
    'constructorId,constructorName,nationality',
    '1,Apex GP Racing,British',
    '2,Scuderia Rossa,Italian',
    '3,Silver Arrow Motorsport,German',
    '4,Alpine Crest F1,French',
    '5,Vortex Red Engineering,Austrian',
    '6,Pacific Works Racing,Japanese',
  ].join('\n');

  const circuitsCsv = [
    'circuitId,circuitName,location,country',
    '1,Silverstone International,Silverstone,UK',
    '2,Autodromo Nazionale Monza,Monza,Italy',
    '3,Circuit de Monaco,Monte-Carlo,Monaco',
    '4,Suzuka Grand Prix Circuit,Suzuka,Japan',
    '5,Circuit de Spa-Francorchamps,Spa,Belgium',
    '6,Circuit of the Americas,Austin,USA',
    '7,Marina Bay Street Circuit,Marina Bay,Singapore',
    '8,Red Bull Ring,Spielberg,Austria',
    '9,Interlagos Autodromo,Sao Paulo,Brazil',
    '10,Albert Park Circuit,Melbourne,Australia',
  ].join('\n');

  const racesList = [
    { name: 'Australian Grand Prix', circuitId: 10 },
    { name: 'Monaco Grand Prix', circuitId: 3 },
    { name: 'British Grand Prix', circuitId: 1 },
    { name: 'Austrian Grand Prix', circuitId: 8 },
    { name: 'Belgian Grand Prix', circuitId: 5 },
    { name: 'Italian Grand Prix', circuitId: 2 },
    { name: 'Singapore Grand Prix', circuitId: 7 },
    { name: 'Japanese Grand Prix', circuitId: 4 },
    { name: 'United States Grand Prix', circuitId: 6 },
    { name: 'Brazilian Grand Prix', circuitId: 9 },
  ];

  const raceRows: string[] = ['raceId,year,round,raceName,circuitId'];
  const resultRows: string[] = ['resultId,raceId,driverId,constructorId,grid,position,points'];
  const qualifyingRows: string[] = ['qualifyId,raceId,driverId,constructorId,position'];

  const pointsTable = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

  // Driver-to-constructor pairing across eras (2015-2024)
  const getDriverConstructor = (driverId: number, year: number): number => {
    if (year >= 2021 && driverId === 9) return 5;
    if (year >= 2022 && driverId === 11) return 1;
    return ((driverId - 1) % 6) + 1;
  };

  // Deterministic pseudo-random helper so sample data is stable across loads
  const seededScore = (seed: number): number => {
    const x = Math.sin(seed * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };

  let raceId = 1;
  let resultId = 1;
  let qualifyId = 1;

  for (let year = 2015; year <= 2024; year++) {
    const roundsCount = year >= 2021 ? 10 : year >= 2018 ? 8 : 6;
    for (let round = 1; round <= roundsCount; round++) {
      const template = racesList[(round - 1) % racesList.length];
      raceRows.push(`${raceId},${year},${round},${template.name},${template.circuitId}`);

      // Compute driver qualifying performance
      const qualScores = Array.from({ length: 12 }, (_, idx) => {
        const driverId = idx + 1;
        const constructorId = getDriverConstructor(driverId, year);
        // Era strength shifts cleanly over time
        let baseSkill = 0.5;
        if (year <= 2018 && (constructorId === 3 || driverId === 3 || driverId === 1)) baseSkill += 0.35;
        if (year >= 2019 && year <= 2021 && (constructorId === 2 || driverId === 2 || driverId === 7)) baseSkill += 0.32;
        if (year >= 2022 && (constructorId === 5 || constructorId === 1 || driverId === 9 || driverId === 11)) baseSkill += 0.38;
        if (driverId === 1 || driverId === 9) baseSkill += 0.14;
        const noise = seededScore(raceId * 31 + driverId * 17) * 0.45;
        return { driverId, constructorId, score: baseSkill + noise };
      }).sort((a, b) => b.score - a.score);

      const gridMap = new Map<number, number>();
      qualScores.forEach((entry, idx) => {
        const qPos = idx + 1;
        gridMap.set(entry.driverId, qPos);
        qualifyingRows.push(`${qualifyId},${raceId},${entry.driverId},${entry.constructorId},${qPos}`);
        qualifyId++;
      });

      // Compute race finishing order with slight variance and occasional DNF (\N)
      const raceScores = qualScores
        .map((entry, idx) => {
          const gridPos = idx + 1;
          const raceNoise = seededScore(raceId * 71 + entry.driverId * 43);
          const dnf = raceNoise < 0.055; // ~5.5% mechanical retirement rate
          const racePace = (13 - gridPos) * 0.65 + raceNoise * 4.2;
          return { ...entry, gridPos, racePace, dnf };
        })
        .sort((a, b) => {
          if (a.dnf !== b.dnf) return a.dnf ? 1 : -1;
          return b.racePace - a.racePace;
        });

      raceScores.forEach((entry, idx) => {
        const finishPos = entry.dnf ? '\\N' : String(idx + 1);
        const pts = entry.dnf ? 0 : (pointsTable[idx] ?? 0);
        // Include occasional missing grid value to demonstrate data cleaning
        const gridStr = entry.driverId === 12 && round === 1 && year === 2016 ? '\\N' : String(entry.gridPos);
        resultRows.push(
          `${resultId},${raceId},${entry.driverId},${entry.constructorId},${gridStr},${finishPos},${pts}`
        );
        resultId++;
      });

      raceId++;
    }
  }

  return {
    drivers: driversCsv,
    constructors: constructorsCsv,
    circuits: circuitsCsv,
    races: raceRows.join('\n'),
    results: resultRows.join('\n'),
    qualifying: qualifyingRows.join('\n'),
  };
}

export function loadSampleRawTables(): Record<DatasetKey, RawTableData> {
  const csvMap = generateSampleCsvTexts();
  return {
    drivers: parseCsvText(csvMap.drivers, 'drivers.csv'),
    constructors: parseCsvText(csvMap.constructors, 'constructors.csv'),
    circuits: parseCsvText(csvMap.circuits, 'circuits.csv'),
    races: parseCsvText(csvMap.races, 'races.csv'),
    results: parseCsvText(csvMap.results, 'results.csv'),
    qualifying: parseCsvText(csvMap.qualifying, 'qualifying.csv'),
  };
}
