import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { DATASET_SCHEMAS, DatasetKey, F1DatasetStore } from '../../types/f1';
import { downloadCsvFile, isMissingValue, serializeToCsv } from '../../utils/csvParser';

interface DataExplorerProps {
  store: F1DatasetStore;
}

const DATASET_KEYS: DatasetKey[] = [
  'drivers',
  'constructors',
  'circuits',
  'races',
  'results',
  'qualifying',
];

export const DataExplorer: React.FC<DataExplorerProps> = ({ store }) => {
  const [activeKey, setActiveKey] = useState<DatasetKey>('drivers');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterColumn, setFilterColumn] = useState<string>('ALL');
  const [selectedColumnsMap, setSelectedColumnsMap] = useState<Partial<Record<DatasetKey, string[]>>>({});
  const [rowLimit, setRowLimit] = useState<number>(100);

  const rawTable = store.rawTables[activeKey];
  const validationInfo = store.validation[activeKey];
  const allHeaders = rawTable?.headers ?? [];

  const activeColumns = useMemo(() => {
    const saved = selectedColumnsMap[activeKey];
    if (!saved || saved.length === 0) return allHeaders;
    const validSaved = saved.filter((col) => allHeaders.includes(col));
    return validSaved.length > 0 ? validSaved : allHeaders;
  }, [selectedColumnsMap, activeKey, allHeaders]);

  const toggleColumn = (col: string) => {
    setSelectedColumnsMap((prev) => {
      const current = prev[activeKey] ?? allHeaders;
      if (current.includes(col)) {
        if (current.length === 1) return prev;
        return { ...prev, [activeKey]: current.filter((c) => c !== col) };
      }
      const next = allHeaders.filter((h) => current.includes(h) || h === col);
      return { ...prev, [activeKey]: next };
    });
  };

  const filteredRows = useMemo(() => {
    if (!rawTable) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawTable.rows;

    return rawTable.rows.filter((row) => {
      if (filterColumn !== 'ALL') {
        return (row[filterColumn] ?? '').toLowerCase().includes(q);
      }
      return allHeaders.some((h) => (row[h] ?? '').toLowerCase().includes(q));
    });
  }, [rawTable, searchQuery, filterColumn, allHeaders]);

  const handleDownloadFiltered = () => {
    if (!rawTable || filteredRows.length === 0) return;
    const csv = serializeToCsv(activeColumns, filteredRows);
    downloadCsvFile(`filtered_${activeKey}.csv`, csv);
  };

  const totalMissingCells = validationInfo.missingStats.reduce((acc, s) => acc + s.missingCount, 0);

  return (
    <div className="space-y-6">
      {/* Header + Dataset Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-white tracking-wide">
            CSV Data Explorer
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Inspect raw CSV dimensions, missing-value diagnostics, filter records, and export filtered subsets.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadFiltered}
          disabled={filteredRows.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-[#E10600] hover:bg-[#C70500] disabled:opacity-40 text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Download Filtered CSV ({filteredRows.length})</span>
        </button>
      </div>

      {/* 6 Dataset Switcher */}
      <div className="flex flex-wrap gap-2 bg-[#14161B] border border-white/[0.08] rounded-xl p-2">
        {DATASET_KEYS.map((key) => {
          const isActive = activeKey === key;
          const info = store.validation[key];
          return (
            <button
              key={key}
              type="button"
              onClick={() => {
                setActiveKey(key);
                setFilterColumn('ALL');
                setSearchQuery('');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#E10600] text-white'
                  : 'text-[#CBD5E1] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span>{DATASET_SCHEMAS[key].fileName}</span>
              <span className="ml-2 font-mono tabular-nums opacity-80">({info.rowCount})</span>
            </button>
          );
        })}
      </div>

      {/* Dimensions & Missing-Value Statistics */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#14161B] border border-white/[0.08] rounded-xl p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">Dataset Dimensions</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">{validationInfo.fileName}</p>
          </div>
          <div className="divide-y divide-white/[0.06] text-sm">
            <div className="py-2.5 flex justify-between">
              <span className="text-[#94A3B8]">Total Rows</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {validationInfo.rowCount.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#94A3B8]">Total Columns</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {validationInfo.columnCount}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#94A3B8]">Filtered Rows</span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {filteredRows.length.toLocaleString()}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-[#94A3B8]">Missing / \N Cells</span>
              <span className="font-mono tabular-nums font-semibold text-amber-400">
                {totalMissingCells.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#14161B] border border-white/[0.08] rounded-xl p-5">
          <div className="mb-3">
            <h3 className="text-base font-semibold text-white">Missing-Value Diagnostics</h3>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Count of blank, NaN, or \N entries detected per column (automatically handled during analysis)
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {validationInfo.missingStats.map((stat) => (
              <div
                key={stat.column}
                className="bg-[#0E1014] border border-white/[0.06] rounded-lg px-3.5 py-2.5 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-white font-medium">{stat.column}</span>
                  <span className="font-mono tabular-nums text-[#94A3B8]">
                    {stat.missingCount} ({stat.missingPct.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#E10600]"
                    style={{ width: `${Math.min(100, stat.missingPct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Search, Filter & Column Selector */}
      <div className="bg-[#14161B] border border-white/[0.08] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search records in ${DATASET_SCHEMAS[activeKey].fileName}...`}
              className="w-full bg-[#0E1014] border border-white/[0.1] rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-[#E10600]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={filterColumn}
              onChange={(e) => setFilterColumn(e.target.value)}
              className="w-full bg-[#0E1014] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              <option value="ALL">Search All Columns</option>
              {allHeaders.map((h) => (
                <option key={h} value={h}>
                  Column: {h}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={rowLimit}
              onChange={(e) => setRowLimit(Number(e.target.value))}
              className="w-full bg-[#0E1014] border border-white/[0.1] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#E10600]"
            >
              <option value={50}>Show up to 50 rows</option>
              <option value={100}>Show up to 100 rows</option>
              <option value={250}>Show up to 250 rows</option>
              <option value={1000}>Show up to 1,000 rows</option>
            </select>
          </div>
        </div>

        {/* Column Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs text-[#94A3B8] mr-1">Visible Columns:</span>
          {allHeaders.map((col) => {
            const selected = activeColumns.includes(col);
            return (
              <button
                key={col}
                type="button"
                onClick={() => toggleColumn(col)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors border ${
                  selected
                    ? 'bg-white/[0.1] border-white/[0.2] text-white'
                    : 'bg-transparent border-white/[0.06] text-[#64748B] hover:text-[#CBD5E1]'
                }`}
              >
                {col}
              </button>
            );
          })}
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto border-t border-white/[0.06] pt-3">
          {filteredRows.length === 0 ? (
            <div className="py-12 text-center text-sm text-[#64748B]">
              No matching records found. Adjust your search query or column filter.
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#94A3B8]">
                  {activeColumns.map((col) => (
                    <th key={col} className="py-2.5 px-3 text-left font-mono font-medium whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredRows.slice(0, rowLimit).map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/[0.03]">
                    {activeColumns.map((col) => {
                      const rawVal = row[col] ?? '';
                      const missing = isMissingValue(rawVal);
                      return (
                        <td
                          key={col}
                          className={`py-2 px-3 font-mono tabular-nums whitespace-nowrap ${
                            missing ? 'text-amber-400/80 italic' : 'text-[#E2E8F0]'
                          }`}
                        >
                          {missing ? (rawVal || 'NULL') : rawVal}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
