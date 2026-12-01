import React from 'react';

interface GlobalSidebarProps {
  dispatchedCount: number;
  floodedSqKm: string;
  sheltersOpen: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onQuickJump: (section: 'workflow' | 'evacuation' | 'drone') => void;
}

export const GlobalSidebar: React.FC<GlobalSidebarProps> = ({
  dispatchedCount,
  floodedSqKm,
  sheltersOpen,
  mobileOpen,
  onCloseMobile,
  onQuickJump,
}) => {
  const sidebarBody = (
    <div className="flex flex-col justify-between h-full bg-surface-container-lowest">
      <div className="flex flex-col">
        <div className="h-8 px-3 border-b border-surface-container-highest flex items-center justify-between bg-surface-container-low">
          <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
            Emergency Operations
          </span>
          <span className="material-symbols-outlined text-[14px] text-on-surface-variant">
            emergency
          </span>
        </div>

        <div className="p-2 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onQuickJump('workflow')}
            className="px-2 py-1.5 bg-surface-container border border-surface-container-highest flex items-center justify-between hover:border-outline transition-colors text-left cursor-pointer"
          >
            <span className="font-mono text-[10px] text-on-surface-variant">Satellite Radar</span>
            <span className="font-mono text-[11px] text-secondary font-semibold">
              Demo sample
            </span>
          </button>

          <button
            type="button"
            onClick={() => onQuickJump('drone')}
            className="px-2 py-1.5 bg-surface-container border border-surface-container-highest flex items-center justify-between hover:border-outline transition-colors text-left cursor-pointer"
          >
            <span className="font-mono text-[10px] text-on-surface-variant">GPS Tracking</span>
            <span className="font-mono text-[11px] text-primary font-semibold">
              Simulated
            </span>
          </button>

          <div className="px-2 py-1.5 bg-surface-container border border-surface-container-highest flex items-center justify-between">
            <span className="font-mono text-[10px] text-on-surface-variant">Weather Scan</span>
            <span className="font-mono text-[11px] text-on-surface font-semibold">
              Static sample
            </span>
          </div>

          <button
            type="button"
            onClick={() => onQuickJump('evacuation')}
            className="px-2 py-1.5 bg-surface-container border border-surface-container-highest flex items-center justify-between hover:border-outline transition-colors text-left cursor-pointer"
          >
            <span className="font-mono text-[10px] text-on-surface-variant">Rescue Teams</span>
            <span className="font-mono text-[11px] text-secondary font-semibold">
              {dispatchedCount} Dispatched
            </span>
          </button>
        </div>

        <div className="h-8 px-3 border-y border-surface-container-highest flex items-center justify-between bg-surface-container-low">
          <span className="font-mono text-[10px] uppercase tracking-wider text-on-surface font-bold">
            Synthetic reference
          </span>
          <span className="font-mono text-[10px] text-primary font-semibold">Cuddalore / TN</span>
        </div>

        <div className="p-2.5 font-mono text-[10px] flex flex-col gap-1.5 text-on-surface-variant">
          <div className="flex items-center justify-between">
            <span>Center:</span>
            <span className="font-mono text-[11px] text-on-surface font-semibold">
              11.75° N, 79.77° E
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span>Wind Gusts:</span>
            <span className="font-mono text-[11px] text-error font-semibold">185 km/h NE</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Barometer:</span>
            <span className="font-mono text-[11px] text-on-surface font-semibold">948 hPa</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Total Flooded:</span>
            <span className="font-mono text-[11px] text-primary font-semibold">
              {floodedSqKm} sq km
            </span>
          </div>
          <div className="flex items-center justify-between">
              <span>Sample shelters:</span>
            <span className="font-mono text-[11px] text-secondary font-semibold">
              {sheltersOpen} sample locations
            </span>
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-surface-container-highest bg-surface-container-low">
        <div className="flex items-center justify-between font-mono text-[10px] text-on-surface-variant mb-1.5">
          <span>Network Link</span>
            <span className="text-primary font-bold">Demo only</span>
        </div>
        <div className="w-full bg-surface-container-highest h-1.5">
          <div className="bg-primary h-1.5 w-full" />
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed left operations rail */}
      <aside className="hidden lg:flex fixed left-0 top-[5.5rem] bottom-0 w-64 border-r border-surface-container-highest z-40 flex-col">
        {sidebarBody}
      </aside>

      {/* Mobile/Tablet overlay drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[80vw] h-full border-r border-surface-container-highest z-10 flex flex-col">
            <div className="h-10 px-3 bg-surface-container-low border-b border-surface-container-highest flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-primary font-bold">
                Operations Rail
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarBody}</div>
          </aside>
        </div>
      )}
    </>
  );
};
