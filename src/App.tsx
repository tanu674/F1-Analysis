import { useMemo, useState } from 'react';
import { DatasetLoader } from './components/DatasetLoader';
import { PythonProjectModal } from './components/PythonProjectModal';
import { Sidebar } from './components/Sidebar';
import { ChampionshipTrends } from './components/pages/ChampionshipTrends';
import { ConstructorAnalysis } from './components/pages/ConstructorAnalysis';
import { DashboardOverview } from './components/pages/DashboardOverview';
import { DataExplorer } from './components/pages/DataExplorer';
import { DriverAnalysis } from './components/pages/DriverAnalysis';
import { RaceAnalysis } from './components/pages/RaceAnalysis';
import { loadSampleRawTables } from './data/sampleDataset';
import { DatasetKey, PageKey, RawTableData } from './types/f1';
import { buildDatasetStore } from './utils/csvParser';

const REQUIRED_KEYS: DatasetKey[] = [
  'drivers',
  'constructors',
  'circuits',
  'races',
  'results',
  'qualifying',
];

export default function App() {
  const [activePage, setActivePage] = useState<PageKey>('overview');
  const [rawTables, setRawTables] = useState<Partial<Record<DatasetKey, RawTableData>>>({});
  const [sourceMode, setSourceMode] = useState<'none' | 'sample' | 'uploaded'>('none');
  const [showDatasetManager, setShowDatasetManager] = useState<boolean>(false);
  const [showPythonModal, setShowPythonModal] = useState<boolean>(false);

  const store = useMemo(
    () => buildDatasetStore(rawTables, sourceMode),
    [rawTables, sourceMode]
  );

  const allDatasetsValid = REQUIRED_KEYS.every((k) => store.validation[k].valid);

  const handleLoadFiles = (updates: Partial<Record<DatasetKey, RawTableData>>) => {
    setRawTables((prev) => ({
      ...(sourceMode === 'sample' ? {} : prev),
      ...updates,
    }));
    setSourceMode('uploaded');
  };

  const handleLoadSampleData = () => {
    setRawTables(loadSampleRawTables());
    setSourceMode('sample');
    setShowDatasetManager(false);
  };

  const handleClearDatasets = () => {
    setRawTables({});
    setSourceMode('none');
  };

  const pageLabels: Record<PageKey, string> = {
    overview: 'Dashboard Overview',
    drivers: 'Driver Analysis',
    constructors: 'Constructor Analysis',
    races: 'Race Analysis',
    trends: 'Championship Trends',
    explorer: 'Data Explorer',
  };

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F5F7] flex flex-col lg:flex-row">
      <Sidebar
        activePage={activePage}
        onSelectPage={(page) => {
          setActivePage(page);
          setShowDatasetManager(false);
        }}
        store={store}
        onOpenDatasetManager={() => setShowDatasetManager((prev) => !prev)}
        onOpenPythonKit={() => setShowPythonModal(true)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Bar */}
        <header className="px-6 py-4 border-b border-white/[0.08] bg-[#0E1014] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#94A3B8] min-w-0">
            <span className="font-semibold text-white whitespace-nowrap">
              F1 CHAMPIONSHIP ANALYTICS
            </span>
            <span aria-hidden="true">/</span>
            <span className="truncate">
              {showDatasetManager ? 'Dataset Manager' : pageLabels[activePage]}
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            {store.sourceMode === 'sample' && (
              <span className="text-amber-300 font-medium">
                Sample Demonstration Data Active
              </span>
            )}
            {store.sourceMode === 'uploaded' && allDatasetsValid && (
              <span className="text-emerald-400 font-medium">
                Uploaded CSV Datasets Active
              </span>
            )}
            {allDatasetsValid && (
              <button
                type="button"
                onClick={() => setShowDatasetManager((prev) => !prev)}
                className="px-3 py-1.5 rounded-md bg-[#1A1D24] hover:bg-[#232730] text-[#E2E8F0] border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
              >
                {showDatasetManager ? 'Back to Analytics' : 'Switch / Upload CSVs'}
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {showDatasetManager || !allDatasetsValid ? (
            <DatasetLoader
              store={store}
              onLoadFiles={handleLoadFiles}
              onLoadSampleData={handleLoadSampleData}
              onClearDatasets={handleClearDatasets}
              onClose={() => setShowDatasetManager(false)}
            />
          ) : (
            <>
              {activePage === 'overview' && <DashboardOverview store={store} />}
              {activePage === 'drivers' && <DriverAnalysis store={store} />}
              {activePage === 'constructors' && <ConstructorAnalysis store={store} />}
              {activePage === 'races' && <RaceAnalysis store={store} />}
              {activePage === 'trends' && <ChampionshipTrends store={store} />}
              {activePage === 'explorer' && <DataExplorer store={store} />}
            </>
          )}
        </main>
      </div>

      <PythonProjectModal
        open={showPythonModal}
        onClose={() => setShowPythonModal(false)}
      />
    </div>
  );
}
