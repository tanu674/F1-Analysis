import {
  CircuitRow,
  ConstructorRow,
  DATASET_SCHEMAS,
  DatasetKey,
  DatasetValidationInfo,
  DriverRow,
  F1DatasetStore,
  MergedRaceResult,
  MissingColumnStat,
  QualifyingRow,
  RaceRow,
  RawTableData,
  ResultRow,
} from '../types/f1';

const MISSING_TOKENS = new Set(['', 'null', 'nan', 'na', 'n/a', '\\n', 'none', 'undefined']);

export function isMissingValue(value: string | null | undefined): boolean {
  if (value === null || value === undefined) return true;
  return MISSING_TOKENS.has(value.trim().toLowerCase());
}

export function cleanText(value: string | undefined, fallback = 'Unknown'): string {
  if (isMissingValue(value)) return fallback;
  return (value ?? '').trim();
}

export function parseNullableInt(value: string | undefined): number | null {
  if (isMissingValue(value)) return null;
  const parsed = Number.parseInt((value ?? '').trim(), 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function parseNumberOrZero(value: string | undefined): number {
  if (isMissingValue(value)) return 0;
  const parsed = Number.parseFloat((value ?? '').trim());
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, and CRLF/LF.
 */
export function parseCsvText(csvText: string, fileName: string): RawTableData {
  const normalized = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i++) {
    const char = normalized[i];
    const nextChar = normalized[i + 1];

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentField += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentField += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (char === '\r' && nextChar === '\n') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
      i++;
    } else if (char === '\n' || char === '\r') {
      currentRow.push(currentField.trim());
      if (currentRow.some((cell) => cell !== '')) {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = '';
    } else {
      currentField += char;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    if (currentRow.some((cell) => cell !== '')) {
      rows.push(currentRow);
    }
  }

  if (rows.length === 0) {
    return { headers: [], rows: [], fileName };
  }

  const headers = rows[0].map((h) => h.trim());
  const dataRows: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const rawValues = rows[r];
    const rowObj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      rowObj[header] = rawValues[idx] ?? '';
    });
    dataRows.push(rowObj);
  }

  return { headers, rows: dataRows, fileName };
}

export function serializeToCsv(headers: string[], rows: Record<string, string>[]): string {
  const escapeCell = (val: string): string => {
    if (val.includes('"') || val.includes(',') || val.includes('\n') || val.includes('\r')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  const headerLine = headers.map(escapeCell).join(',');
  const lines = rows.map((row) => headers.map((h) => escapeCell(row[h] ?? '')).join(','));
  return [headerLine, ...lines].join('\n');
}

export function downloadCsvFile(fileName: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function resolveColumnName(
  headers: string[],
  canonicalCol: string,
  aliases?: Record<string, string[]>
): string | null {
  if (headers.includes(canonicalCol)) return canonicalCol;
  const lowerMap = new Map(headers.map((h) => [h.toLowerCase(), h]));
  const directLower = lowerMap.get(canonicalCol.toLowerCase());
  if (directLower) return directLower;

  const altList = aliases?.[canonicalCol] ?? [];
  for (const alt of altList) {
    const match = lowerMap.get(alt.toLowerCase());
    if (match) return match;
  }
  return null;
}

export function computeMissingStats(table: RawTableData): MissingColumnStat[] {
  const totalRows = table.rows.length;
  return table.headers.map((col) => {
    let missingCount = 0;
    for (const row of table.rows) {
      if (isMissingValue(row[col])) {
        missingCount++;
      }
    }
    const missingPct = totalRows > 0 ? (missingCount / totalRows) * 100 : 0;
    return {
      column: col,
      missingCount,
      missingPct,
      totalRows,
    };
  });
}

export function validateTable(key: DatasetKey, table?: RawTableData): DatasetValidationInfo {
  const schema = DATASET_SCHEMAS[key];
  if (!table) {
    return {
      key,
      label: schema.label,
      fileName: schema.fileName,
      requiredColumns: schema.requiredColumns,
      loaded: false,
      valid: false,
      rowCount: 0,
      columnCount: 0,
      missingColumns: schema.requiredColumns,
      missingStats: [],
      errors: [`Missing required file: ${schema.fileName}`],
    };
  }

  const missingColumns: string[] = [];
  for (const reqCol of schema.requiredColumns) {
    const resolved = resolveColumnName(table.headers, reqCol, schema.aliases);
    if (!resolved) {
      missingColumns.push(reqCol);
    }
  }

  const errors: string[] = [];
  if (table.rows.length === 0) {
    errors.push(`${table.fileName} contains no data rows.`);
  }
  if (missingColumns.length > 0) {
    errors.push(`Missing required columns: ${missingColumns.join(', ')}`);
  }

  return {
    key,
    label: schema.label,
    fileName: table.fileName || schema.fileName,
    requiredColumns: schema.requiredColumns,
    loaded: true,
    valid: errors.length === 0,
    rowCount: table.rows.length,
    columnCount: table.headers.length,
    missingColumns,
    missingStats: computeMissingStats(table),
    errors,
  };
}

function getField(
  row: Record<string, string>,
  headers: string[],
  canonicalCol: string,
  aliases?: Record<string, string[]>
): string | undefined {
  const resolved = resolveColumnName(headers, canonicalCol, aliases);
  return resolved ? row[resolved] : undefined;
}

export function buildDatasetStore(
  rawTables: Partial<Record<DatasetKey, RawTableData>>,
  sourceMode: 'none' | 'sample' | 'uploaded'
): F1DatasetStore {
  const keys: DatasetKey[] = ['drivers', 'constructors', 'circuits', 'races', 'results', 'qualifying'];
  const validation = {} as Record<DatasetKey, DatasetValidationInfo>;

  for (const k of keys) {
    validation[k] = validateTable(k, rawTables[k]);
  }

  const drivers: DriverRow[] = [];
  if (rawTables.drivers && validation.drivers.valid) {
    const h = rawTables.drivers.headers;
    const aliases = DATASET_SCHEMAS.drivers.aliases;
    for (const r of rawTables.drivers.rows) {
      const id = parseNullableInt(getField(r, h, 'driverId', aliases));
      if (id === null) continue;
      const forename = cleanText(getField(r, h, 'forename', aliases), '');
      const surname = cleanText(getField(r, h, 'surname', aliases), '');
      const fullName = `${forename} ${surname}`.trim() || `Driver #${id}`;
      drivers.push({
        driverId: id,
        forename: forename || 'Unknown',
        surname: surname || 'Driver',
        fullName,
        nationality: cleanText(getField(r, h, 'nationality', aliases), 'Unknown'),
        dateOfBirth: cleanText(getField(r, h, 'dateOfBirth', aliases), 'Unknown'),
      });
    }
  }

  const constructors: ConstructorRow[] = [];
  if (rawTables.constructors && validation.constructors.valid) {
    const h = rawTables.constructors.headers;
    const aliases = DATASET_SCHEMAS.constructors.aliases;
    for (const r of rawTables.constructors.rows) {
      const id = parseNullableInt(getField(r, h, 'constructorId', aliases));
      if (id === null) continue;
      constructors.push({
        constructorId: id,
        constructorName: cleanText(getField(r, h, 'constructorName', aliases), `Constructor #${id}`),
        nationality: cleanText(getField(r, h, 'nationality', aliases), 'Unknown'),
      });
    }
  }

  const circuits: CircuitRow[] = [];
  if (rawTables.circuits && validation.circuits.valid) {
    const h = rawTables.circuits.headers;
    const aliases = DATASET_SCHEMAS.circuits.aliases;
    for (const r of rawTables.circuits.rows) {
      const id = parseNullableInt(getField(r, h, 'circuitId', aliases));
      if (id === null) continue;
      circuits.push({
        circuitId: id,
        circuitName: cleanText(getField(r, h, 'circuitName', aliases), `Circuit #${id}`),
        location: cleanText(getField(r, h, 'location', aliases), 'Unknown'),
        country: cleanText(getField(r, h, 'country', aliases), 'Unknown'),
      });
    }
  }

  const races: RaceRow[] = [];
  if (rawTables.races && validation.races.valid) {
    const h = rawTables.races.headers;
    const aliases = DATASET_SCHEMAS.races.aliases;
    for (const r of rawTables.races.rows) {
      const id = parseNullableInt(getField(r, h, 'raceId', aliases));
      const year = parseNullableInt(getField(r, h, 'year', aliases));
      const round = parseNullableInt(getField(r, h, 'round', aliases));
      const circuitId = parseNullableInt(getField(r, h, 'circuitId', aliases));
      if (id === null || year === null) continue;
      races.push({
        raceId: id,
        year,
        round: round ?? 1,
        raceName: cleanText(getField(r, h, 'raceName', aliases), `Grand Prix #${id}`),
        circuitId: circuitId ?? -1,
      });
    }
  }

  const results: ResultRow[] = [];
  if (rawTables.results && validation.results.valid) {
    const h = rawTables.results.headers;
    const aliases = DATASET_SCHEMAS.results.aliases;
    for (const r of rawTables.results.rows) {
      const resultId = parseNullableInt(getField(r, h, 'resultId', aliases));
      const raceId = parseNullableInt(getField(r, h, 'raceId', aliases));
      const driverId = parseNullableInt(getField(r, h, 'driverId', aliases));
      const constructorId = parseNullableInt(getField(r, h, 'constructorId', aliases));
      if (resultId === null || raceId === null || driverId === null || constructorId === null) continue;
      results.push({
        resultId,
        raceId,
        driverId,
        constructorId,
        grid: parseNullableInt(getField(r, h, 'grid', aliases)),
        position: parseNullableInt(getField(r, h, 'position', aliases)),
        points: parseNumberOrZero(getField(r, h, 'points', aliases)),
      });
    }
  }

  const qualifying: QualifyingRow[] = [];
  if (rawTables.qualifying && validation.qualifying.valid) {
    const h = rawTables.qualifying.headers;
    for (const r of rawTables.qualifying.rows) {
      const qualifyId = parseNullableInt(getField(r, h, 'qualifyId'));
      const raceId = parseNullableInt(getField(r, h, 'raceId'));
      const driverId = parseNullableInt(getField(r, h, 'driverId'));
      const constructorId = parseNullableInt(getField(r, h, 'constructorId'));
      if (qualifyId === null || raceId === null || driverId === null || constructorId === null) continue;
      qualifying.push({
        qualifyId,
        raceId,
        driverId,
        constructorId,
        position: parseNullableInt(getField(r, h, 'position')),
      });
    }
  }

  // Merge datasets by their relational IDs (raceId, driverId, constructorId, circuitId)
  const driverMap = new Map(drivers.map((d) => [d.driverId, d]));
  const constructorMap = new Map(constructors.map((c) => [c.constructorId, c]));
  const circuitMap = new Map(circuits.map((c) => [c.circuitId, c]));
  const raceMap = new Map(races.map((r) => [r.raceId, r]));
  const qualifyingMap = new Map<string, number | null>();
  for (const q of qualifying) {
    qualifyingMap.set(`${q.raceId}_${q.driverId}`, q.position);
  }

  const mergedResults: MergedRaceResult[] = [];
  for (const res of results) {
    const race = raceMap.get(res.raceId);
    const driver = driverMap.get(res.driverId);
    const constructor = constructorMap.get(res.constructorId);
    if (!race || !driver || !constructor) continue;

    const circuit = circuitMap.get(race.circuitId);
    const qPos = qualifyingMap.get(`${res.raceId}_${res.driverId}`) ?? null;

    mergedResults.push({
      resultId: res.resultId,
      raceId: res.raceId,
      year: race.year,
      round: race.round,
      raceName: race.raceName,
      circuitId: race.circuitId,
      circuitName: circuit?.circuitName ?? `Circuit #${race.circuitId}`,
      location: circuit?.location ?? 'Unknown',
      country: circuit?.country ?? 'Unknown',
      driverId: res.driverId,
      driverName: driver.fullName,
      driverNationality: driver.nationality,
      driverDob: driver.dateOfBirth,
      constructorId: res.constructorId,
      constructorName: constructor.constructorName,
      constructorNationality: constructor.nationality,
      grid: res.grid,
      position: res.position,
      points: res.points,
      qualifyingPosition: qPos,
    });
  }

  return {
    sourceMode,
    rawTables,
    drivers,
    constructors,
    circuits,
    races,
    results,
    qualifying,
    mergedResults,
    validation,
  };
}
