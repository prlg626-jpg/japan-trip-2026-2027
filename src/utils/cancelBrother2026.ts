import type { TripState } from "../types";
import { NOVEMBER_PAYMENTS_KEY } from "./confirmedNovemberPayments2026";

export const BROTHER_CANCELLED_KEY = "brother-cancelled-2026-12-08-v1";
const ids = new Set(["v7-8-brother", "d8-brother"]);
const isBrother = (value: string | null | undefined) => Boolean(value && /brother|WUG357201/i.test(value));

/** Keep the cancellation effective even if an older protected backup restores the activity. */
export function applyBrotherCancellation(input: TripState): { state: TripState; migrated: boolean } {
  const state = structuredClone(input);
  const migrated = !state.notes?.[BROTHER_CANCELLED_KEY] ||
    state.activities.some(a => ids.has(a.id)) ||
    state.purchases.some(p => ids.has(p.activityId || "") || isBrother(p.name) || isBrother(p.confirmationNumber));

  state.activities = state.activities.filter(a => !ids.has(a.id) && !isBrother(a.title));
  state.purchases = state.purchases.filter(p => !ids.has(p.activityId || "") && !isBrother(p.name) && !isBrother(p.confirmationNumber));
  state.reservations = state.reservations.filter(r => !ids.has(r.activityId || "") && !isBrother(r.name));
  state.costs = state.costs.filter(c => !ids.has(c.id) && !ids.has(c.activityId || "") && !isBrother(c.title));
  state.routeSegments = state.routeSegments.filter(r => !ids.has(r.fromId) && !ids.has(r.toId));
  for (const day of state.days) day.activityIds = day.activityIds.filter(id => !ids.has(id));
  const day = state.days.find(d => d.id === "2027-01-08");
  if (day && (!input.notes?.[BROTHER_CANCELLED_KEY] || /brother/i.test([day.summary, day.why, day.routeNote, day.dayRoute?.text].join(" ")))) {
    day.title = "Toyosu → Ginza";
    day.pace = "teamLab y Ginza flexible";
    day.summary = "teamLab en Toyosu y después tiempo flexible para pasear, comer y comprar en Ginza.";
    day.why = "Después de Toyosu, regresen al centro y escojan las paradas según su energía y preferencias.";
    day.routeNote = "Toyosu → Ginza. Las paradas de Ginza son opcionales y flexibles.";
    if (day.dayRoute) day.dayRoute.text = "Shimbashi → teamLab Planets en Toyosu → Ginza para un paseo flexible.";
  }
  for (const place of state.zonePlaces) if (place.id === "zp-ginza-itoya") place.description = place.description.replace(/ Está entre Ginza y Kyobashi, así que encaja naturalmente antes de Brother\./, " Está entre Ginza y Kyobashi.");
  for (const activity of state.activities) if (activity.id === "jan8-suggestion-zp-ginza-itoya") activity.description = activity.description.replace(/ Está entre Ginza y Kyobashi, así que encaja naturalmente antes de Brother\./, " Está entre Ginza y Kyobashi.");
  if (state.hotelRoutes.Tokyo) state.hotelRoutes.Tokyo = state.hotelRoutes.Tokyo.filter(route => !isBrother(route.name));
  state.notes = { ...state.notes, [BROTHER_CANCELLED_KEY]: state.notes?.[BROTHER_CANCELLED_KEY] || "Brother cancelado y retirado del viaje." };
  if (state.notes[NOVEMBER_PAYMENTS_KEY]) state.notes[NOVEMBER_PAYMENTS_KEY] = "Pagos registrados: Shinkansen ¥39.180, Kuu ¥74.000 y Kintsugi €34,13. Brother fue cancelado y el reembolso está pendiente. Taller de anillos descartado. Valores COP estimados; sustituir por los cargos bancarios cuando estén disponibles.";
  return { state, migrated };
}
