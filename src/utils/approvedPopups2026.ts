import type { Activity, TripState } from "../types";

/** Explicitly applied by the traveller from the authenticated, verified itinerary. */
export const POPUP_PLAN_KEY = "approved-popups-japan-2026-12-27-v1";

export const POPUP_PLAN = [
  {
    id: "dec29-apothecary-diaries-lucua",
    dayId: "2026-12-29",
    title: "The Apothecary Diaries · SPECIAL POP-UP",
    place: "baseyard tokyo · LUCUA Osaka 9F",
    address: "LUCUA Osaka 9F, 3-1-3 Umeda, Kita-ku, Osaka, Japón",
    zoneId: "osaka-umeda",
    nearestStation: "JR Osaka / Umeda",
    start: "", end: "", duration: 45, lat: 34.7025, lon: 135.4958,
    anchor: "zone-activity-zp-nintendo-osaka",
    hours: "10:30–20:30 · 11 dic 2026–3 feb 2027",
    url: "https://www.palcloset.jp/shared/pc_pal/event/baseyard/2026/kusuriyanohitorigoto_movie-byt/",
    note: "Visita única en Osaka, aprovechando Umeda y las tiendas de Nintendo y Pokémon. Preferiblemente por la mañana; horario flexible. Merchandising oficial de Maomao y Jinshi y artículos de la película. Entrada sin reserva anunciada; stock sujeto a disponibilidad. No duplicar en Tokio. Si no se logra, mover la actividad a otra fecha.",
    essential: false,
  },
  {
    id: "jan3-bt21-solamachi-popup",
    dayId: "2027-01-03",
    title: "BT21 · POP-UP Tokyo Solamachi",
    place: "Tokyo Solamachi 2F · East Yard 11 · Tokyo Skytree",
    address: "Tokyo Solamachi 2F East Yard 11, 1-1-2 Oshiage, Sumida-ku, Tokyo, Japón",
    zoneId: "tokyo-ueno-asakusa",
    nearestStation: "Oshiage / Tokyo Skytree",
    start: "", end: "", duration: 60, lat: 35.7101, lon: 139.8107,
    anchor: "zone-activity-library-zone-lib-hado",
    hours: "10:00–21:00 · 11 dic 2026–11 ene 2027",
    url: "https://bt21.jp/news/_rTLQ09L",
    note: "Prioridad alta. Visitar en el recorrido de Asakusa y Skytree, preferiblemente después de las demás actividades de Asakusa, alrededor de las 18:00 si conviene. Mercancía BT21; guardar el recibo de una compra elegible de ¥5.500 o más para la campaña cruzada con LINE FRIENDS Shibuya (beneficios sujetos a existencias).",
    essential: true,
  },
  {
    id: "jan5-bt21-line-friends-anniversary",
    dayId: "2027-01-05",
    title: "BT21 · LOVE HOUSE 10th Anniversary · PRIORIDAD MÁXIMA",
    place: "LINE FRIENDS SQUARE SHIBUYA · 1F",
    address: "Parkway Sq'2, 1-19-10 Jinnan, Shibuya-ku, Tokyo, Japón",
    zoneId: "tokyo-shibuya-aoyama",
    nearestStation: "Shibuya",
    start: "14:00", end: "15:30", duration: 90, lat: 35.66277, lon: 139.699458,
    anchor: "v7-5-perfume",
    hours: "11:00–20:00 · 16 dic 2026–6 ene 2027 (último día)",
    url: "https://bt21.jp/news/uDt3Faji",
    note: "Prioridad máxima e imprescindible. Bloque de agenda orientativo tras la reserva de LIBERTA (11:00–13:00), con margen para el traslado a Shibuya. Pop-up oficial del décimo aniversario de BT21: artículos nuevos, cápsulas, decoración y fotos. No hay reserva anunciada; stock sujeto a disponibilidad. Si no se logra el día 5, reprogramar al 6 de enero a primera hora: termina ese día. Presentar recibo elegible de Solamachi si aplica la campaña.",
    essential: true,
  },
] as const;

export function popupPlanPending(state: TripState) {
  return !state.notes?.[POPUP_PLAN_KEY] &&
    POPUP_PLAN.every((item) => state.days.some((day) => day.id === item.dayId));
}

function isAlreadyPresent(state: TripState, plan: (typeof POPUP_PLAN)[number]) {
  return state.activities.some((item) => {
    if (item.id === plan.id) return true;
    const label = (item.title + " " + item.place).toLowerCase();
    if (plan.id === "dec29-apothecary-diaries-lucua") {
      return /apothecary|kusuriya|薬屋/.test(label);
    }
    if (plan.id === "jan3-bt21-solamachi-popup") {
      return /bt21|bt 21/.test(label) && /solamachi|skytree/.test(label);
    }
    return /bt21|bt 21/.test(label) && /line friends|love house|anniversary/.test(label);
  });
}

/** Add just these approved visits to the current state, not to a stale recovery snapshot. */
export function addApprovedPopups(draft: TripState) {
  if (!popupPlanPending(draft)) return;
  for (const plan of POPUP_PLAN) {
    if (isAlreadyPresent(draft, plan)) continue;
    const dayActivities = draft.activities.filter((item) => item.dayId === plan.dayId);
    const anchor = dayActivities.find((item) => item.id === plan.anchor && item.included);
    const order = anchor ? anchor.order + 0.5 : Math.max(-1, ...dayActivities.map((item) => item.order)) + 1;
    const sourceId = "src-" + plan.id;
    const activity: Activity = {
      id: plan.id, dayId: plan.dayId, order,
      start: plan.start, end: plan.end, durationMinutes: plan.duration,
      title: plan.title, place: plan.place, kind: "shopping",
      lat: plan.lat, lon: plan.lon, bookingUrl: "",
      googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(plan.place + " " + plan.address),
      legacyStatus: "Agendada · sin reserva",
      status: "idea", note: plan.note, priority: true,
      included: true, flexible: true, fixed: false,
      sourceIds: [sourceId], costItemId: null, estimatedCostCOP: null, actualPaidCOP: 0,
      description: plan.note, zoneId: plan.zoneId,
      displayMode: plan.start ? "timed" : "flex-list",
      category: "shopping", subCategory: "POP-UP",
      tags: ["pop-up", "merchandising oficial"],
      priorityRank: plan.essential ? "essential" : "recommended",
      priceScope: "variable", priceLabel: "Compras opcionales · total según productos", priceOriginal: null,
      totalForTwoCOP: null, priceVerifiedAt: "2026-12-27", priceSourceUrl: plan.url,
      priceDynamic: false, estimatedDurationMinutes: plan.duration, recommendedVisitMinutes: plan.duration,
      address: plan.address, nearestStation: plan.nearestStation, openingHours: plan.hours,
      holidayNote: plan.essential && plan.dayId === "2027-01-05" ? "El pop-up termina el 6 de enero. No aplazar más allá de esa fecha." : "",
      reservationRequired: false, bookingLabel: "", mustKeep: plan.essential,
      routeStrategy: "flexible", mealSlot: null,
    };
    draft.activities.push(activity);
    if (!draft.sources.some((source) => source.id === sourceId)) {
      draft.sources.push({
        id: sourceId, type: "Web oficial", handle: plan.place, url: plan.url,
        note: plan.hours, used: [plan.title], associatedActivityIds: [plan.id],
      });
    }
  }
  draft.notes = { ...draft.notes, [POPUP_PLAN_KEY]: "Tres pop-ups aprobados: LUCUA Osaka (29 dic), BT21 Solamachi (3 ene) y BT21 LINE FRIENDS (5 ene). Conservar cambios posteriores del viajero." };
}
