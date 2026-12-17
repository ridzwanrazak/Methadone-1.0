import React, {useState} from 'react';
import {
  Activity,
  BookOpen,
  CalendarClock,
  Download,
  FileBarChart2,
  FlaskConical,
  LayoutDashboard,
  Printer,
  Syringe,
  WifiOff,
  X,
} from 'lucide-react';
import {useOnlineStatus, usePWAInstall} from '../hooks/usePWAInstall';

export type NavSection =
  | 'dashboard'
  | 'dispensing'
  | 'patients'
  | 'labs'
  | 'reten'
  | 'reports'
  | 'blueprint';

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  facilityName: string;
  alertCounts: {
    missedOrExpired: number;
    pendingLabs: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'dashboard', label: 'Utama', icon: LayoutDashboard},
  {id: 'dispensing', label: 'Pendispensan', icon: Syringe},
  {id: 'patients', label: 'Pesakit', icon: CalendarClock},
  {id: 'labs', label: 'Makmal & Urin', icon: FlaskConical},
];

const MANAGEMENT_NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{className?: string}>;
}> = [
  {id: 'reten', label: 'Reten & Stok', icon: FileBarChart2},
  {id: 'reports', label: 'Laporan', icon: Printer},
  {id: 'blueprint', label: 'Rujukan SOP', icon: BookOpen},
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  facilityName,
  alertCounts,
  mobileOpen,
  onCloseMobile,
}) => {
  const isOnline = useOnlineStatus();
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const renderNavItem = (item: {
    id: NavSection;
    label: string;
    icon: React.ComponentType<{className?: string}>;
  }) => {
    const Icon = item.icon;
    const isActive = activeSection === item.id;
    const count =
      item.id === 'dispensing'
        ? alertCounts.missedOrExpired
        : item.id === 'labs'
          ? alertCounts.pendingLabs
          : 0;

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => {
          onSelectSection(item.id);
          onCloseMobile();
        }}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full min-h-[42px] flex items-center justify-between gap-3 rounded-lg px-3.5 py-2 text-left text-sm transition-colors whitespace-nowrap ${
          isActive
            ? 'bg-teal-50 text-teal-900 font-semibold'
            : 'text-slate-700 hover:bg-slate-100/70 hover:text-slate-900 font-medium'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-400'}`}
            aria-hidden="true"
          />
          <span className="truncate">{item.label}</span>
        </span>
        {count > 0 && (
          <span className="font-mono tabular-nums text-xs font-semibold text-amber-800 shrink-0">
            {count}
          </span>
        )}
      </button>
    );
  };

  const navContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      <div className="flex items-center justify-between px-5 h-16 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
            <Activity className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-base font-bold tracking-tight text-slate-900 truncate font-display whitespace-nowrap">
            MethaCare KKM
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
          className="lg:hidden rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Navigasi utama" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        <div className="space-y-1">
          <p className="px-3.5 pb-1 text-xs font-medium text-slate-400">Aliran Harian</p>
          {PRIMARY_NAV_ITEMS.map(renderNavItem)}
        </div>

        <div className="pt-4 border-t border-slate-200/80 space-y-1">
          <p className="px-3.5 pb-1 text-xs font-medium text-slate-400">Pengurusan</p>
          {MANAGEMENT_NAV_ITEMS.map(renderNavItem)}
        </div>
      </nav>

      <div className="border-t border-slate-200 px-4 py-4 space-y-2.5 bg-slate-50/50">
        <p className="text-xs font-medium text-slate-700 leading-snug truncate" title={facilityName}>
          {facilityName}
        </p>

        {!isOnline && (
          <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs text-amber-900">
            <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
            <span>Mod Offline · Data disimpan lokal</span>
          </div>
        )}

        {!isInstalled && isInstallable && (
          <button
            type="button"
            onClick={install}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
            Pasang Aplikasi
          </button>
        )}

        {!isInstalled && !isInstallable && isIOS && (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 rounded-lg border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-medium text-teal-800 hover:bg-teal-100 transition-colors whitespace-nowrap"
          >
            Pasang pada iOS
          </button>
        )}
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-sm rounded-xl bg-white p-6 border border-slate-200 shadow-lg">
            <h3 className="text-base font-semibold text-slate-900">Pasang pada iOS</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              1. Tekan <strong>Kongsi (Share)</strong> pada Safari.
              <br />
              2. Pilih <strong>Tambah ke Skrin Utama</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-4 w-full min-h-[40px] rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen no-print">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden no-print" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 w-64 max-w-[85vw] h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
