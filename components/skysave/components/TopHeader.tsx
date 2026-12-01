import React, { useState } from 'react';
import { NavTabId } from '../data/disasterData';

interface TopHeaderProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  onOpenDispatch: () => void;
  utcClock: string;
  incidentTitle: string;
  dispatchedCount: number;
  totalTeams: number;
  onToggleMobileSidebar: () => void;
}

const NAV_TABS: { id: NavTabId; label: string }[] = [
  { id: 'overview', label: 'Overview & Map' },
  { id: 'drone', label: 'Drone Video & Tracking' },
  { id: 'workflow', label: 'AI Agent Workflow' },
  { id: 'evacuation', label: 'Response & Evacuation Plan' },
  { id: 'accuracy', label: 'Accuracy Evaluation' },
  { id: 'upload', label: 'Upload & Data' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeTab,
  onSelectTab,
  onOpenDispatch,
  utcClock,
  incidentTitle,
  dispatchedCount,
  totalTeams,
  onToggleMobileSidebar,
}) => {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest border-b border-surface-container-highest">
      {/* Row 1: Primary Identity & Telemetry Status */}
      <div className="h-12 w-full px-3 flex items-center justify-between border-b border-surface-container-highest gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            aria-label="Toggle operations sidebar"
            className="lg:hidden w-8 h-8 flex items-center justify-center bg-surface-container border border-surface-container-highest text-on-surface hover:border-primary transition-colors shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]">menu</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex items-center gap-1.5 shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-primary"
          >
            <span className="material-symbols-outlined text-primary text-[18px]">radar</span>
            <span className="font-mono text-[10px] tracking-wider uppercase text-primary font-bold whitespace-nowrap">
              SkySave<span className="hidden sm:inline"> · TN Command</span>
            </span>
          </button>

          <div className="h-4 w-px bg-surface-container-highest shrink-0 hidden sm:block" />

          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            <span className="font-mono text-[10px] text-on-surface-variant uppercase whitespace-nowrap">
              Incident:
            </span>
            <span className="font-mono text-[11px] text-on-surface font-bold truncate">
              {incidentTitle}
            </span>
          </div>

          <div className="hidden md:block px-2 py-0.5 bg-surface-container border border-surface-container-highest font-mono text-[10px] text-secondary tracking-wider whitespace-nowrap shrink-0">
            Offline Demo Ready
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0 relative">
          <div className="hidden xl:flex items-center gap-1.5 px-2 py-1 bg-surface-container-low border border-surface-container-highest">
            <span className="w-2 h-2 bg-primary" />
            <span className="font-mono text-[10px] text-on-surface-variant uppercase">GPS telemetry:</span>
            <span className="font-mono text-[11px] text-primary font-semibold">
              Synthetic sample
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2 py-1 bg-surface-container border border-secondary/50 text-secondary font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap">
            Synthetic data · backend demo
          </div>

          <div className="flex items-center gap-1.5 px-2 py-1 bg-surface-container-low border border-surface-container-highest">
            <span className="material-symbols-outlined text-on-surface-variant text-[14px]">
              schedule
            </span>
            <span className="font-mono text-[11px] text-on-surface font-semibold whitespace-nowrap">
              <span className="hidden sm:inline">Simulation: </span>{utcClock} UTC
            </span>
          </div>

          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            aria-label="Command duty officer profile"
            className="w-8 h-8 rounded-full bg-primary flex items-center justify-center hover:bg-primary-fixed-dim transition-colors cursor-pointer focus-visible:outline focus-visible:outline-secondary"
          >
            <span className="material-symbols-outlined text-on-primary text-[18px]">person</span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-11 w-72 bg-surface-container-lowest border border-primary p-3 z-50 font-mono text-[11px]">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-surface-container-highest">
                <span className="text-primary font-bold uppercase tracking-wider">
                  SkySave Demo Operator
                </span>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
              <div className="space-y-1.5 text-on-surface-variant">
                <div className="flex justify-between">
                  <span>Station:</span>
                  <span className="text-on-surface font-semibold">Synthetic demo control room</span>
                </div>
                <div className="flex justify-between">
                  <span>Sector Auth:</span>
                  <span className="text-secondary font-semibold">Tamil Nadu demo scope</span>
                </div>
                <div className="flex justify-between">
                  <span>Active Units:</span>
                  <span className="text-primary font-semibold">
                    {dispatchedCount} / {totalTeams} Teams Deployed
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Shift Window:</span>
                  <span className="text-on-surface">00:00 – 08:00 UTC</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2: Navigation Tabs & Primary Action */}
      <div className="h-10 w-full px-2 bg-surface-container-low flex items-center justify-between gap-4">
        <nav className="flex items-center h-full gap-0.5 overflow-x-auto tactical-scroll">
          {NAV_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`h-full flex items-center px-3 border-b-2 font-mono text-[10px] tracking-wider uppercase whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'border-primary bg-surface-container-highest text-primary font-bold'
                    : 'border-transparent text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high font-semibold'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 font-mono text-[10px] text-on-surface-variant whitespace-nowrap">
            <span className="w-1.5 h-1.5 bg-secondary" />
            <span>Synthetic demo layers</span>
          </div>
          <div className="hidden md:block h-3 w-px bg-surface-container-highest" />
          <button
            type="button"
            onClick={onOpenDispatch}
            className="px-3 py-1 bg-primary-container text-on-primary-container font-mono text-[10px] uppercase font-bold border border-primary-container hover:bg-primary transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Simulate Dispatch
          </button>
        </div>
      </div>
    </header>
  );
};
