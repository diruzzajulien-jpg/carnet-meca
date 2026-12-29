import { addMonths } from '@/services/scoreEngine';
import type { Intervention, ScheduleItem, Vehicle } from '@/types/carnet';

export interface UpcomingItem {
  schedule: ScheduleItem;
  dueOn?: string;
  dueKm?: number;
  overdue: boolean;
}

/** Prochaine échéance par carnet, à partir de la dernière intervention liée. */
export function listUpcoming(
  vehicle: Vehicle,
  schedules: readonly ScheduleItem[],
  interventions: readonly Intervention[],
  asOf: string,
): UpcomingItem[] {
  return schedules
    .filter((schedule) => schedule.vehicleId === vehicle.id)
    .map((schedule) => {
      const last = interventions
        .filter((item) => item.vehicleId === vehicle.id && item.scheduleId === schedule.id)
        .slice()
        .sort((left, right) => right.performedOn.localeCompare(left.performedOn) || right.odometerKm - left.odometerKm)[0];

      const baseOn = last?.performedOn ?? schedule.baselineOn ?? vehicle.purchasedOn;
      const baseKm = last?.odometerKm ?? schedule.baselineOdometerKm ?? vehicle.purchaseOdometerKm;
      const dueOn = schedule.intervalMonths ? addMonths(baseOn, schedule.intervalMonths) : undefined;
      const dueKm = schedule.intervalKm ? baseKm + schedule.intervalKm : undefined;
      const overdue =
        (dueOn != null && dueOn < asOf) || (dueKm != null && dueKm < vehicle.currentOdometerKm);

      return { schedule, dueOn, dueKm, overdue };
    })
    .sort((left, right) => Number(right.overdue) - Number(left.overdue));
}
