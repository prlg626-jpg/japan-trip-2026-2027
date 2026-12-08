import type { TripState } from "../types";
import { normalizeActivityV7 } from "./migration";

export const STRAY_KIDS_PLAN_KEY = "stray-kids-vr-pending-2026-12-07-v1";
export const STRAY_KIDS_ACTIVITY_ID = "jan6-stray-kids-vr-season2";
const DAY = "2027-01-06";
const URL = "https://t.pia.jp/pia/ticketInformation.do?eventCd=2643255&rlsCd=001";

/** Add the requested visit once; do not turn a ticket selection into a paid booking. */
export function applyStrayKidsPlan(input: TripState): { state: TripState; migrated: boolean } {
  if (input.notes?.[STRAY_KIDS_PLAN_KEY]) return { state: input, migrated: false };
  const state = structuredClone(input);
  const title = "Stray Kids VR Season2 · LUMINE 0 · pendiente de compra";
  const address = "NEWoMan Shinjuku 5F · 5-24-55 Sendagaya, Shibuya-ku, Tokyo";
  const note = "6 ene 2027: ingreso 17:00 e inicio 17:10 JST, dos adultos. No comprado ni reservado. Pia exige teléfono japonés propio y limita el registro a residentes de Japón (art. 2.3); una dirección de hotel y una SIM turística no equivalen a residencia. No se creó cuenta ni se pagó. La venta oficial ofrece compra en 7-Eleven con código P 663-036: confirmar dos entradas, fecha, hora y total en tienda. Cupos sujetos a disponibilidad; la selección online no asegura plazas. Base ¥8.800 ambos; cargo online de sistema ¥660: subtotal conocido ¥9.460, otros cargos de emisión sin confirmar. El total presencial puede diferir. No se envió consulta al organizador por decisión del usuario. Guía editable en la carpeta privada Japón 2026 / Actividades de Drive; no hay QR emitidos.";
  const access = "JR Shinjuku: seguir New South (新南エリア) y NEWoMan; acceso directo desde esa zona a LUMINE 0, piso 5. Estar antes de las 17:00: llegar tarde puede impedir ver la proyección. Compras y perfumerías antes de esta hora; Nakano flexible.";
  const estimate = Math.round(9460 * state.settings.fx.JPY);
  if (!state.activities.some(a => a.id === STRAY_KIDS_ACTIVITY_ID)) {
    const others = state.activities.filter(a => a.dayId === DAY && a.included).sort((a,b) => a.order-b.order);
    const nakano = others.findIndex(a => /Nakano Broadway/i.test(a.title));
    const order = nakano < 0 ? others.length : nakano;
    others.forEach((a,index) => { a.order = index >= order ? index+1 : index; });
    state.activities.push(normalizeActivityV7({
      id: STRAY_KIDS_ACTIVITY_ID, dayId: DAY, order, title,
      start: "17:00", end: "", durationMinutes: null,
      place: "LUMINE 0 · NEWoMan Shinjuku 5F", address,
      nearestStation: "JR Shinjuku · New South / 新南エリア",
      status: "pendiente_de_reservar", legacyStatus: "Pendiente de compra · bloqueo de registro online",
      included: true, flexible: false, fixed: true, priority: true, displayMode: "timed",
      category: "experience", subCategory: "Concierto VR", zoneId: "tokyo-shinjuku-nakano",
      description: "Proyección de concierto VR para ver sentado y exposición de vestuario; no es un concierto presencial del grupo. Una fotocard aleatoria por entrada. " + note,
      note: note + " " + access + " Sin cambios ni reembolso por decisión del comprador. Revisar condiciones del visor; no se certifica aptitud médica. Fin de la visita por confirmar.",
      bookingUrl: URL, bookingLabel: "Pendiente · 7-Eleven · P 663-036", reservationRequired: true,
      googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=LUMINE+0+5-24-55+Sendagaya+Tokyo",
      openingHours: "6 ene: ingreso 17:00, inicio 17:10 JST", holidayNote: "No hay reserva ni entradas emitidas; compra presencial sujeta a cupos.",
      estimatedCostCOP: estimate, totalForTwoCOP: estimate, actualPaidCOP: 0,
      costItemId: "cost-jan6-stray-kids-vr", priceScope: "for_two",
      priceOriginal: { currency: "JPY", unit: 9460, quantity: 1 },
      priceLabel: "Base ¥8.800 dos + ¥660 sistema online; otros cargos por confirmar · sin pagar",
      priceVerifiedAt: "2026-12-07", priceSourceUrl: URL, priceDynamic: true,
      tags: ["VR", "Stray Kids", "compra pendiente"], routeStrategy: "ordered",
    }));
  }
  if (!state.costs.some(c => c.activityId === STRAY_KIDS_ACTIVITY_ID)) state.costs.push({
    id: "cost-jan6-stray-kids-vr", activityId: STRAY_KIDS_ACTIVITY_ID, date: DAY, title,
    category: "Actividades", original: { currency: "JPY", unit: 9460, quantity: 1 },
    estimateCOP: estimate, reservationStatus: "POR RESERVAR", reservationCode: "", opens: "7-Eleven · P 663-036 · sujeto a cupos", note, link: URL,
  });
  if (!state.reservations.some(r => r.activityId === STRAY_KIDS_ACTIVITY_ID)) state.reservations.push({
    id: "res-jan6-stray-kids-vr", activityId: STRAY_KIDS_ACTIVITY_ID, travelDate: DAY, name: title,
    currentStatus: "POR COMPRAR", opens: "Venta abierta · registro online restringido · alternativa 7-Eleven",
    estimatedPriceCOP: estimate, link: URL, provider: "Ticket Pia · P 663-036", reminderNotes: note + " " + access,
  });
  const day = state.days.find(d => d.id === DAY);
  if (day) {
    day.summary += " Stray Kids VR Season2 previsto en LUMINE 0: ingreso 17:00, inicio 17:10; pendiente de compra por bloqueo de registro online de Pia.";
    day.routeNote += " " + access;
  }
  state.notes = { ...state.notes, [STRAY_KIDS_PLAN_KEY]: note };
  return { state, migrated: true };
}
