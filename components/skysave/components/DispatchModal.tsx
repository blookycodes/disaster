import React, { useEffect, useState } from 'react';
import { BuildingRecord, RescueUnit } from '../data/disasterData';

interface DispatchModalProps {
  open: boolean;
  onClose: () => void;
  units: RescueUnit[];
  buildings: BuildingRecord[];
  preselectedBuildingId?: string | null;
  onDispatchUnit: (unitId: string, targetLabel: string, buildingId?: string) => void;
}

export const DispatchModal: React.FC<DispatchModalProps> = ({
  open,
  onClose,
  units,
  buildings,
  preselectedBuildingId,
  onDispatchUnit,
}) => {
  const standbyUnits = units.filter((u) => u.status === 'Standby');
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    standbyUnits[0]?.id ?? units[0]?.id ?? ''
  );
  const defaultBuilding =
    buildings.find((b) => b.id === preselectedBuildingId) ??
    buildings.find((b) => b.severity === 'destroyed' && !b.rescueDispatched) ??
    buildings[0];

  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(
    defaultBuilding?.id ?? ''
  );
  const [priority, setPriority] = useState<'Immediate' | 'Urgent' | 'Standard'>('Immediate');

  useEffect(() => {
    if (!open) return;
    const nextStandby = units.find((u) => u.status === 'Standby') ?? units[0];
    if (nextStandby) setSelectedUnitId(nextStandby.id);
    if (preselectedBuildingId) {
      setSelectedBuildingId(preselectedBuildingId);
    } else if (defaultBuilding) {
      setSelectedBuildingId(defaultBuilding.id);
    }
  }, [open, preselectedBuildingId, units, defaultBuilding]);

  if (!open) return null;

  const activeUnit = units.find((u) => u.id === selectedUnitId) ?? standbyUnits[0] ?? units[0];
  const activeBuilding = buildings.find((b) => b.id === selectedBuildingId) ?? defaultBuilding;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUnit || !activeBuilding) return;
    onDispatchUnit(
      activeUnit.id,
      `${activeBuilding.id} (${priority})`,
      activeBuilding.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg bg-surface-container-lowest border border-primary font-mono text-[11px]">
        <div className="px-4 py-2.5 bg-surface-container-high border-b border-surface-container-highest flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[16px]">
              local_shipping
            </span>
            <span className="text-on-surface font-bold uppercase tracking-wider">
              Simulate a Local Demo Dispatch
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <form onSubmit={handleConfirm} className="p-4 space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase text-on-surface-variant font-bold">
              Select Sample Unit ({standbyUnits.length} demo standby)
            </label>
            <select
              value={activeUnit?.id ?? ''}
              onChange={(e) => setSelectedUnitId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-surface-container-highest text-on-surface focus:outline-none focus:border-primary"
            >
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.callsign} ({u.agency}) — {u.personnel} pax, {u.boats} boats [{u.status}]
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase text-on-surface-variant font-bold">
              Sample Building / Sector
            </label>
            <select
              value={activeBuilding?.id ?? ''}
              onChange={(e) => setSelectedBuildingId(e.target.value)}
              className="w-full px-3 py-2 bg-surface-container border border-surface-container-highest text-on-surface focus:outline-none focus:border-primary"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.id} — {b.statusLabel} ({b.peopleAtRisk} residents at risk)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[10px] uppercase text-on-surface-variant font-bold">
              Demo Priority
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Immediate', 'Urgent', 'Standard'] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setPriority(level)}
                  className={`py-2 border text-center uppercase font-bold cursor-pointer transition-colors ${
                    priority === level
                      ? 'bg-primary-container text-on-primary-container border-primary'
                      : 'bg-surface-container text-on-surface-variant border-surface-container-highest hover:text-on-surface'
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {activeBuilding && (
            <div className="p-2.5 bg-surface-container border border-surface-container-highest space-y-1 text-[10px]">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Coordinates:</span>
                <span className="text-on-surface font-semibold">{activeBuilding.coordinates}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Evac Corridor:</span>
                <span className="text-secondary font-semibold">
                  Bypass NH-32 Breach via Northern Spur
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Estimated Arrival:</span>
                <span className="text-primary font-bold">
                  {activeUnit?.etaMinutes || 5} mins
                </span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-surface-container-highest">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-surface-container border border-surface-container-highest text-on-surface uppercase font-bold hover:border-outline cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-primary-container text-on-primary-container border border-primary-container uppercase font-bold hover:bg-primary cursor-pointer"
            >
              Record Demo Dispatch
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
