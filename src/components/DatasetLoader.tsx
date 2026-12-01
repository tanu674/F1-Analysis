import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileSpreadsheet, Play, Trash2, Upload } from 'lucide-react';
import { DATASET_SCHEMAS, DatasetKey, F1DatasetStore, RawTableData } from '../types/f1';
import { parseCsvText } from '../utils/csvParser';

interface DatasetLoaderProps {
  store: F1DatasetStore;
  onLoadFiles: (updates: Partial<Record<DatasetKey, RawTableData>>) => void;
  onLoadSampleData: () => void;
  onClearDatasets: () => void;
  compact?: boolean;
  onClose?: () => void;
}

const ORDERED_KEYS: DatasetKey[] = [
  'drivers',
  'constructors',
  'circuits',
  'races',
  'results',
  'qualifying',
];

export const DatasetLoader: React.FC<DatasetLoaderProps> = ({
  store,
  onLoadFiles,
  onLoadSampleData,
  onClearDatasets,
  compact = false,
  onClose,
}) => {
  const multiInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);

  const matchDatasetKeyByFileName = (fileName: string): DatasetKey | null => {
    const lower = fileName.toLowerCase();
    for (const key of ORDERED_KEYS) {
      if (lower === `${key}.csv` || lower.includes(key)) {
        return key;
      }
    }
    return null;
  };

  const handleFilesSelected = async (files: FileList | null, explicitKey?: DatasetKey) => {
    if (!files || files.length === 0) return;
    const updates: Partial<Record<DatasetKey, RawTableData>> = {};
    const unmatched: string[] = [];

    for (const file of Array.from(files)) {
      const targetKey = explicitKey ?? matchDatasetKeyByFileName(file.name);
      if (!targetKey) {
        unmatched.push(file.name);
        continue;
      }
      const text = await file.text();
      updates[targetKey] = parseCsvText(text, file.name);
    }

    if (Object.keys(updates).length > 0) {
      onLoadFiles(updates);
      setUploadNotice(
        unmatched.length > 0
          ? `Loaded ${Object.keys(updates).length} file(s). Unrecognized filenames skipped: ${unmatched.join(', ')}.`
          : `Successfully processed ${Object.keys(updates).length} CSV file(s).`
      );
    } else if (unmatched.length > 0) {
      setUploadNotice(
        `Could not match filenames (${unmatched.join(', ')}). Name files drivers.csv, constructors.csv, circuits.csv, races.csv, results.csv, qualifying.csv or upload using the individual slots below.`
      );
    }
  };

  const allValid = ORDERED_KEYS.every((k) => store.validation[k].valid);

  return (
    <div className="space-y-6">
      {/* Header & Action Row */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white tracking-wide">
              {allValid ? 'Dataset Management & Validation' : 'Upload Formula 1 CSV Datasets'}
            </h2>
            <p className="text-sm text-[#94A3B8] mt-1 max-w-2xl">
              Load all six relational CSV datasets (<span className="text-[#CBD5E1]">drivers.csv</span>,{' '}
              <span className="text-[#CBD5E1]">constructors.csv</span>,{' '}
              <span className="text-[#CBD5E1]">circuits.csv</span>,{' '}
              <span className="text-[#CBD5E1]">races.csv</span>,{' '}
              <span className="text-[#CBD5E1]">results.csv</span>, and{' '}
              <span className="text-[#CBD5E1]">qualifying.csv</span>) or test immediately using sample demonstration data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <input
              ref={multiInputRef}
              type="file"
              accept=".csv,text/csv"
              multiple
              className="hidden"
              onChange={(e) => {
                handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => multiInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[#1D2028] hover:bg-[#272B35] text-white border border-white/[0.12] transition-colors whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Upload CSV Files</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onLoadSampleData();
                if (onClose) onClose();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[#E10600] hover:bg-[#C70500] text-white transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" />
              <span>Load Sample Demonstration Data</span>
            </button>

            {store.sourceMode !== 'none' && (
              <button
                type="button"
                onClick={onClearDatasets}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg text-sm font-medium bg-transparent hover:bg-white/[0.05] text-[#CBD5E1] border border-white/[0.1] transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {uploadNotice && (
          <div className="mt-4 px-4 py-3 rounded-lg bg-[#0B0C0E] border border-white/[0.1] text-xs text-[#CBD5E1]">
            {uploadNotice}
          </div>
        )}
      </div>

      {/* Required 6 CSV Files Grid */}
      <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'} gap-4`}>
        {ORDERED_KEYS.map((key) => {
          const schema = DATASET_SCHEMAS[key];
          const info = store.validation[key];
          return (
            <div
              key={key}
              className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileSpreadsheet className="w-4 h-4 text-[#E10600] shrink-0" />
                    <span className="font-mono text-sm font-semibold text-white truncate">
                      {schema.fileName}
                    </span>
                  </div>
                  {info.valid ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Ready</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 shrink-0">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{info.loaded ? 'Invalid' : 'Required'}</span>
                    </span>
                  )}
                </div>

                <div className="mt-3 text-xs text-[#94A3B8]">
                  <span className="text-[#CBD5E1] font-medium">Columns: </span>
                  <span className="font-mono text-[11px]">{schema.requiredColumns.join(', ')}</span>
                </div>

                {info.loaded && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-[#94A3B8] font-mono tabular-nums">
                    <span>{info.rowCount} rows</span>
                    <span aria-hidden="true">·</span>
                    <span>{info.columnCount} columns</span>
                  </div>
                )}

                {info.errors.length > 0 && (
                  <p className="mt-2 text-xs text-rose-400">{info.errors[0]}</p>
                )}
              </div>

              <label className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-[#E2E8F0] border border-white/[0.08] cursor-pointer transition-colors">
                <Upload className="w-3.5 h-3.5" />
                <span>{info.loaded ? `Replace ${schema.fileName}` : `Select ${schema.fileName}`}</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files, key);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
};
