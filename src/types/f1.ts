export type DatasetKey =
  | 'drivers'
  | 'constructors'
  | 'circuits'
  | 'races'
  | 'results'
  | 'qualifying';

export type PageKey =
  | 'overview'
  | 'drivers'
  | 'constructors'
  | 'races'
  | 'trends'
  | 'explorer';

export interface DriverRow {
  driverId: number;
  forename: string;
  surname: string;
  fullName: string;
  nationality: string;
  dateOfBirth: string;
}

export interface ConstructorRow {
  constructorId: number;
  constructorName: string;
  nationality: string;
}

export interface CircuitRow {
  circuitId: number;
  circuitName: string;
  location: string;
  country: string;
}

export interface RaceRow {
  raceId: number;
  year: number;
  round: number;
  raceName: string;
  circuitId: number;
}

export interface ResultRow {
  resultId: number;
  raceId: number;
  driverId: number;
  constructorId: number;
  grid: number | null;
  position: number | null;
  points: number;
}

export interface QualifyingRow {
  qualifyId: number;
  raceId: number;
  driverId: number;
  constructorId: number;
  position: number | null;
}

export interface RawTableData {
  headers: string[];
  rows: Record<string, string>[];
  fileName: string;
}

export interface MissingColumnStat {
  column: string;
  missingCount: number;
  missingPct: number;
  totalRows: number;
}

export interface DatasetValidationInfo {
  key: DatasetKey;
  label: string;
  fileName: string;
  requiredColumns: string[];
  loaded: boolean;
  valid: boolean;
  rowCount: number;
  columnCount: number;
  missingColumns: string[];
  missingStats: MissingColumnStat[];
  errors: string[];
}

export interface MergedRaceResult {
  resultId: number;
  raceId: number;
  year: number;
  round: number;
  raceName: string;
  circuitId: number;
  circuitName: string;
  location: string;
  country: string;
  driverId: number;
  driverName: string;
  driverNationality: string;
  driverDob: string;
  constructorId: number;
  constructorName: string;
  constructorNationality: string;
  grid: number | null;
  position: number | null;
  points: number;
  qualifyingPosition: number | null;
}

export interface F1DatasetStore {
  sourceMode: 'none' | 'sample' | 'uploaded';
  rawTables: Partial<Record<DatasetKey, RawTableData>>;
  drivers: DriverRow[];
  constructors: ConstructorRow[];
  circuits: CircuitRow[];
  races: RaceRow[];
  results: ResultRow[];
  qualifying: QualifyingRow[];
  mergedResults: MergedRaceResult[];
  validation: Record<DatasetKey, DatasetValidationInfo>;
}

export const DATASET_SCHEMAS: Record<
  DatasetKey,
  {
    fileName: string;
    label: string;
    requiredColumns: string[];
    aliases?: Record<string, string[]>;
  }
> = {
  drivers: {
    fileName: 'drivers.csv',
    label: 'Drivers',
    requiredColumns: ['driverId', 'forename', 'surname', 'nationality', 'dateOfBirth'],
    aliases: {
      dateOfBirth: ['dob'],
    },
  },
  constructors: {
    fileName: 'constructors.csv',
    label: 'Constructors',
    requiredColumns: ['constructorId', 'constructorName', 'nationality'],
    aliases: {
      constructorName: ['name'],
    },
  },
  circuits: {
    fileName: 'circuits.csv',
    label: 'Circuits',
    requiredColumns: ['circuitId', 'circuitName', 'location', 'country'],
    aliases: {
      circuitName: ['name'],
    },
  },
  races: {
    fileName: 'races.csv',
    label: 'Races',
    requiredColumns: ['raceId', 'year', 'round', 'raceName', 'circuitId'],
    aliases: {
      raceName: ['name'],
    },
  },
  results: {
    fileName: 'results.csv',
    label: 'Results',
    requiredColumns: ['resultId', 'raceId', 'driverId', 'constructorId', 'grid', 'position', 'points'],
    aliases: {
      position: ['positionOrder'],
    },
  },
  qualifying: {
    fileName: 'qualifying.csv',
    label: 'Qualifying',
    requiredColumns: ['qualifyId', 'raceId', 'driverId', 'constructorId', 'position'],
  },
};
