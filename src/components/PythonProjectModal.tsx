import React, { useState } from 'react';
import { Check, Copy, Download, Terminal, X } from 'lucide-react';
import appPyRaw from '../../F1-Championship-Analytics/app.py?raw';
import requirementsRaw from '../../F1-Championship-Analytics/requirements.txt?raw';
import readmeRaw from '../../F1-Championship-Analytics/README.md?raw';
import { generateSampleCsvTexts } from '../data/sampleDataset';
import { DatasetKey } from '../types/f1';

interface PythonProjectModalProps {
  open: boolean;
  onClose: () => void;
}

type FileTab = 'app.py' | 'requirements.txt' | 'README.md' | 'setup';

export const PythonProjectModal: React.FC<PythonProjectModalProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<FileTab>('setup');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const getFileContent = (): string => {
    if (activeTab === 'app.py') return appPyRaw;
    if (activeTab === 'requirements.txt') return requirementsRaw;
    if (activeTab === 'README.md') return readmeRaw;
    return '';
  };

  const downloadTextFile = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllSampleCsvs = () => {
    const csvMap = generateSampleCsvTexts();
    (Object.keys(csvMap) as DatasetKey[]).forEach((k) => {
      downloadTextFile(`${k}.csv`, csvMap[k]);
    });
  };

  const handleCopy = async () => {
    const content = getFileContent();
    if (!content) return;
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Streamlit Python Project Kit"
    >
      <div className="w-full max-w-4xl max-h-[88vh] bg-[#121419] border border-white/[0.12] rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-2xl font-bold text-white tracking-wide">
              F1-Championship-Analytics · Python & Streamlit Kit
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Complete executable Streamlit, Pandas, NumPy, and Matplotlib source code and setup guide
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/[0.06] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="px-6 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-[#0E1014]">
          <div className="flex flex-wrap gap-1.5">
            {(['setup', 'app.py', 'requirements.txt', 'README.md'] as FileTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  activeTab === tab
                    ? 'bg-[#E10600] text-white'
                    : 'text-[#CBD5E1] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {tab === 'setup' ? 'Setup & Run Commands' : tab}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {activeTab !== 'setup' && (
              <>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-white border border-white/[0.1]"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Code'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(activeTab, getFileContent())}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-white border border-white/[0.1]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download {activeTab}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {activeTab === 'setup' ? (
            <div className="space-y-5 text-sm text-[#CBD5E1]">
              <div>
                <h3 className="text-base font-semibold text-white mb-2">1. Project Folder Structure</h3>
                <pre className="bg-[#0B0C0E] border border-white/[0.08] rounded-lg p-4 font-mono text-xs text-[#E2E8F0] overflow-x-auto">
{`F1-Championship-Analytics/
│
├── app.py
├── requirements.txt
├── README.md
│
└── datasets/
    ├── drivers.csv
    ├── constructors.csv
    ├── circuits.csv
    ├── races.csv
    ├── results.csv
    └── qualifying.csv`}
                </pre>
              </div>

              <div>
                <h3 className="text-base font-semibold text-white mb-2">2. Install Dependencies & Run Streamlit</h3>
                <div className="bg-[#0B0C0E] border border-white/[0.08] rounded-lg p-4 font-mono text-xs text-[#E2E8F0] space-y-1.5">
                  <div className="flex items-center gap-2 text-[#94A3B8] mb-1">
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Terminal Commands (Python 3.11+)</span>
                  </div>
                  <p>cd F1-Championship-Analytics</p>
                  <p>pip install -r requirements.txt</p>
                  <p className="text-[#E10600] font-semibold">streamlit run app.py</p>
                </div>
              </div>

              <div>
                <h3 className="text-base font-semibold text-white mb-2">3. Download Files & Datasets</h3>
                <p className="text-xs text-[#94A3B8] mb-3">
                  For real historical F1 data, download the Kaggle Formula 1 World Championship dataset or Ergast/Jolpica CSV exports and place all 6 CSVs inside{' '}
                  <code className="font-mono text-white">datasets/</code>, or download our demonstration CSV bundle below.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => downloadTextFile('app.py', appPyRaw)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-white border border-white/[0.1]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download app.py</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile('requirements.txt', requirementsRaw)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-white border border-white/[0.1]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download requirements.txt</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadTextFile('README.md', readmeRaw)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1A1D24] hover:bg-[#242832] text-white border border-white/[0.1]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download README.md</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadAllSampleCsvs}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E10600] hover:bg-[#C70500] text-white"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download All 6 Sample CSVs</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <pre className="bg-[#0B0C0E] border border-white/[0.08] rounded-lg p-4 font-mono text-xs text-[#E2E8F0] overflow-x-auto leading-relaxed">
              {getFileContent()}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
