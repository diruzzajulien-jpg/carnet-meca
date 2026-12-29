import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { useSession } from '@/context/SessionContext';
import { defaultSchedulesFor } from '@/data/defaultSchedules';
import {
  demoInterventions,
  demoLegalRecords,
  demoSchedules,
  demoVehicles,
} from '@/data/demoGarage';
import type { Intervention, LegalRecord, NewVehicleInput, ScheduleItem, Vehicle } from '@/types/carnet';
import { createId } from '@/utils/dates';

interface GarageContextValue {
  vehicles: Vehicle[];
  schedules: ScheduleItem[];
  interventions: Intervention[];
  legalRecords: LegalRecord[];
  activeVehicleId: string | null;
  activeVehicle: Vehicle | null;
  setActiveVehicleId: (id: string) => void;
  addVehicle: (input: NewVehicleInput) => Vehicle;
  addIntervention: (input: Omit<Intervention, 'id' | 'vehicleId'> & { vehicleId?: string }) => Intervention | null;
}

const GarageContext = createContext<GarageContextValue | null>(null);

export function GarageProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [interventions, setInterventions] = useState<Intervention[]>([]);
  const [legalRecords, setLegalRecords] = useState<LegalRecord[]>([]);
  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setVehicles([]);
      setSchedules([]);
      setInterventions([]);
      setLegalRecords([]);
      setActiveVehicleId(null);
      return;
    }
    if (user.mode === 'demo') {
      setVehicles(demoVehicles);
      setSchedules(demoSchedules);
      setInterventions(demoInterventions);
      setLegalRecords(demoLegalRecords);
      setActiveVehicleId(demoVehicles[0]?.id ?? null);
      return;
    }
    setVehicles([]);
    setSchedules([]);
    setInterventions([]);
    setLegalRecords([]);
    setActiveVehicleId(null);
  }, [user]);

  const value = useMemo<GarageContextValue>(() => {
    const activeVehicle = vehicles.find((item) => item.id === activeVehicleId) ?? vehicles[0] ?? null;
    return {
      vehicles,
      schedules,
      interventions,
      legalRecords,
      activeVehicleId: activeVehicle?.id ?? null,
      activeVehicle,
      setActiveVehicleId,
      addVehicle(input) {
        const vehicle: Vehicle = {
          id: createId('veh'),
          ownerId: user?.id ?? 'local',
          market: input.market,
          make: input.make,
          model: input.model,
          year: input.year,
          vin: input.vin,
          fuel: input.fuel,
          energy: input.energy,
          gearbox: input.gearbox,
          powertrainLabel: input.powertrainLabel,
          purchasedOn: input.purchasedOn,
          purchaseOdometerKm: input.purchaseOdometerKm,
          currentOdometerKm: input.currentOdometerKm,
          usageCondition: input.usageCondition,
          severityModifiers: input.severityModifiers,
        };
        setVehicles((current) => [...current, vehicle]);
        setSchedules((current) => [...current, ...defaultSchedulesFor(vehicle.id, vehicle.market)]);
        setActiveVehicleId(vehicle.id);
        return vehicle;
      },
      addIntervention(input) {
        const vehicleId = input.vehicleId ?? activeVehicle?.id;
        if (!vehicleId) return null;
        const intervention: Intervention = {
          id: createId('int'),
          vehicleId,
          scheduleId: input.scheduleId,
          performedOn: input.performedOn,
          odometerKm: input.odometerKm,
          evidenceLevel: input.evidenceLevel,
          ownerScope: input.ownerScope,
          isPreventive: input.isPreventive,
          title: input.title,
          notes: input.notes,
          amountCents: input.amountCents,
          currency: input.currency,
          oemCode: input.oemCode ?? null,
          oemMatchStatus: input.oemMatchStatus ?? null,
        };
        setInterventions((current) => [...current, intervention]);
        setVehicles((current) =>
          current.map((vehicle) =>
            vehicle.id === vehicleId && intervention.odometerKm > vehicle.currentOdometerKm
              ? { ...vehicle, currentOdometerKm: intervention.odometerKm }
              : vehicle,
          ),
        );
        return intervention;
      },
    };
  }, [activeVehicleId, interventions, legalRecords, schedules, user?.id, vehicles]);

  return <GarageContext.Provider value={value}>{children}</GarageContext.Provider>;
}

export function useGarage(): GarageContextValue {
  const value = useContext(GarageContext);
  if (!value) throw new Error('useGarage doit être utilisé dans GarageProvider.');
  return value;
}
