import React, {useMemo, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  LayoutGrid,
  Search,
} from 'lucide-react';
import {
  CPG_PAGE_ANALYSIS,
  INTEGRATED_WORKFLOW_STAGES,
  type CpgPageSection,
} from '../data/cpgAnalysisData';
import {
  BPF_PAGE_ANALYSIS,
  UI_BRAINSTORM_IDEAS,
  UI_IMPLEMENTATION_PLAN,
  type BpfPageSection,
} from '../data/bpfGuidelineData';
import type {NavSection} from './SidebarNav';

interface CpgBlueprintViewProps {
  onNavigate: (section: NavSection) => void;
}

const CPG_CHAPTER_FILTERS: Array<'Semua' | CpgPageSection['chapter']> = [
  'Semua',
  'Pengenalan',
  'Bab 1: SOP Utama',
  'Bab 1: Lampiran (1–28)',
  'Bab 2: Lokap',
  'Bab 3: Nelayan Laut Dalam',
  'Bab 4: Fasiliti Swasta',
  'Rujukan',
];

const BPF_CATEGORY_FILTERS: Array<'Semua' | BpfPageSection['category']> = [
  'Semua',
  'Pengenalan & Polisi',
  'Protokol Pendispensan',
  'SPUB, Rujukan & Kes Khas',
  'Borang Piawai (BR/KEW/SPUB/CP4)',
  'Prosedur & Carta Alir (PR1–PR7)',
  'Pelabelan & Kestabilan',
];

function mapModuleToSection(linked: CpgPageSection['linkedModule']): NavSection {
  switch (linked) {
    case 'Pendispensan & Kedatangan':
    case 'Kes Khas':
      return 'dispensing';
    case 'Pesakit & Temujanji':
      return 'patients';
    case 'Makmal & Urin':
      return 'labs';
    case 'Reten & Stok':
      return 'reten';
    default:
      return 'dashboard';
  }
}

const MODULE_LABELS: Record<NavSection, string> = {
  dashboard: 'Utama',
  dispensing: 'Pendispensan',
  patients: 'Pesakit',
  labs: 'Makmal & Urin',
  reten: 'Reten & Stok',
  reports: 'Laporan',
  blueprint: 'Rujukan SOP',
};

export const CpgBlueprintView: React.FC<CpgBlueprintViewProps> = ({onNavigate}) => {
  const [activeTab, setActiveTab] = useState<'analysis' | 'plan'>('analysis');
  const [docSource, setDocSource] = useState<'bpf' | 'cpg'>('bpf');
  const [cpgChapter, setCpgChapter] = useState<'Semua' | CpgPageSection['chapter']>('Semua');
  const [bpfCategory, setBpfCategory] = useState<'Semua' | BpfPageSection['category']>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredCpg = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CPG_PAGE_ANALYSIS.filter((item) => {
      if (cpgChapter !== 'Semua' && item.chapter !== cpgChapter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.pdfPages.toLowerCase().includes(q) ||
        item.systemRequirements.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [cpgChapter, searchQuery]);

  const filteredBpf = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BPF_PAGE_ANALYSIS.filter((item) => {
      if (bpfCategory !== 'Semua' && item.category !== bpfCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.pdfPages.toLowerCase().includes(q) ||
        item.systemIntegration.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [bpfCategory, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Single Clean Toolbar: 2 Tabs on Left, Official PDF Links on Right */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setActiveTab('analysis')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'analysis'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Analisis SOP
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('plan')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === 'plan'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Pelan UI &amp; Aliran
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href="/assets/aistudio/garis-panduan-pendispensan-rawatan-terapi-gantian-methadone_5df9e786.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-300 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-900 hover:bg-teal-100 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            PDF BPF (40 Hal.)
          </a>
          <a
            href="/assets/aistudio/CPG_Methadone_MEI_2016_bdbf9480.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            PDF CPG (146 Hal.)
          </a>
        </div>
      </div>

      {/* TAB 1: PAGE-BY-PAGE ANALYSIS (BPF 40 + CPG 146) */}
      {activeTab === 'analysis' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs self-start">
                <button
                  type="button"
                  onClick={() => {
                    setDocSource('bpf');
                    setSearchQuery('');
                  }}
                  className={`rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                    docSource === 'bpf'
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  BPF (40 Hal.)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDocSource('cpg');
                    setSearchQuery('');
                  }}
                  className={`rounded-md px-3 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                    docSource === 'cpg'
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-700 hover:text-slate-900'
                  }`}
                >
                  CPG 2016 (146 Hal.)
                </button>
              </div>

              <div className="relative flex-1 max-w-sm">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Cari seksyen"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari SPUB, BR1, muntah, QTc..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {docSource === 'bpf'
                ? BPF_CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setBpfCategory(cat)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        bpfCategory === cat
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))
                : CPG_CHAPTER_FILTERS.map((chap) => (
                    <button
                      key={chap}
                      type="button"
                      onClick={() => setCpgChapter(chap)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                        cpgChapter === chap
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      {chap}
                    </button>
                  ))}
            </div>
          </div>

          {docSource === 'bpf' && (
            <div className="grid grid-cols-1 gap-3">
              {filteredBpf.map((sec) => (
                <article
                  key={sec.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-teal-800 font-semibold">
                        {sec.pdfPages} · {sec.category}
                      </p>
                      <h2 className="text-sm font-bold text-slate-900 mt-0.5">{sec.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(sec.linkedModule)}
                      className="self-start inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {MODULE_LABELS[sec.linkedModule]}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{sec.summary}</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700 pt-1.5 border-t border-slate-100">
                    {sec.systemIntegration.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}

          {docSource === 'cpg' && (
            <div className="grid grid-cols-1 gap-3">
              {filteredCpg.map((sec) => (
                <article
                  key={sec.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 space-y-2.5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono text-teal-800 font-semibold">
                        {sec.pdfPages} · {sec.chapter}
                      </p>
                      <h2 className="text-sm font-bold text-slate-900 mt-0.5">{sec.title}</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(mapModuleToSection(sec.linkedModule))}
                      className="self-start inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {MODULE_LABELS[mapModuleToSection(sec.linkedModule)]}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{sec.summary}</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-700 pt-1.5 border-t border-slate-100">
                    {sec.systemRequirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONSOLIDATED UI IMPROVEMENTS, PHASED PLAN & WORKFLOW */}
      {activeTab === 'plan' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Penambahbaikan UI</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {UI_BRAINSTORM_IDEAS.map((item, idx) => (
                <div
                  key={item.id}
                  className={`rounded-xl border border-slate-200 bg-white p-4 space-y-2 ${
                    idx === UI_BRAINSTORM_IDEAS.length - 1 && UI_BRAINSTORM_IDEAS.length % 2 === 1
                      ? 'md:col-span-2'
                      : ''
                  }`}
                >
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800 shrink-0 whitespace-nowrap">
                      {item.code}
                    </span>
                    <h3 className="text-sm font-semibold text-slate-900">{item.area}</h3>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {item.proposedImprovement}
                  </p>
                  <p className="text-xs text-emerald-800 font-medium">{item.clinicalImpact}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Pelan Implementasi 4 Fasa</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {UI_IMPLEMENTATION_PLAN.map((plan) => (
                <div
                  key={plan.phase}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-teal-800 shrink-0 whitespace-nowrap">
                      {plan.phase.toUpperCase()}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      {plan.status}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900">{plan.title}</h3>
                  <ul className="list-disc pl-4 space-y-0.5 text-xs text-slate-600">
                    {plan.deliverables.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900">Aliran Kerja 6 Peringkat</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {INTEGRATED_WORKFLOW_STAGES.map((stage) => (
                <div
                  key={stage.step}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono font-bold text-teal-800">0{stage.step}</span>
                    <span className="text-slate-500 truncate">{stage.roles}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900">{stage.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{stage.output}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
