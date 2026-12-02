import type { TripState } from "../types";

export const KAIYUKAN_PAYMENT_KEY = "confirmed-kaiyukan-purchase-2026-12-02-v1";
export const KAIYUKAN_ACTIVITY_ID = "v7-30-kaiyukan";

/** Apply the confirmed payment once, preserving later edits and bank amounts. */
export function applyConfirmedKaiyukan(input: TripState): { state: TripState; migrated: boolean } {
  if (input.notes?.[KAIYUKAN_PAYMENT_KEY]) return { state: input, migrated: false };
  const state = structuredClone(input);
  const amountCOP = Math.round(7000 * state.settings.fx.JPY);
  const confirmationNumber = "00290-2026-1203-8100-1670-0009";
  const link = "https://webket.jp/pc/member/top?fc=00290&ac=0000&lang=1";
  const detail = "Kaiyukan comprado para dos adultos: 30 dic 2026, entrada 11:00–11:15. Visita prevista 11:00–14:00. JPY 7.000 (JPY 3.500 por adulto), tarjeta terminada en 0116. Compra del 2 dic en Colombia (3 dic en Japón). Un QR original por persona, guardados junto con el correo en la carpeta privada Japón 2026 de Google Drive. Sin reingreso; cancelación por tarjeta hasta el día de uso y hasta dos cambios a fechas del mismo precio según Webket.";
  const note = `${detail} COP estimado con la tasa configurada (${state.settings.fx.JPY} COP/JPY); ajustar al cargo bancario real cuando esté disponible.`;
  const purchase = { id: "purchase-kaiyukan-2026-12-02", activityId: KAIYUKAN_ACTIVITY_ID, name: "Kaiyukan · 2 adultos · 30 dic 11:00", category: "Actividades", city: "Osaka", provider: "Kaiyukan · Webket oficial", originalAmount: 7000, currency: "JPY", amountCOP, date: "2026-12-02", confirmationNumber, status: "Pagado" as const, paymentMethodLabel: "Tarjeta terminada en 0116", notes: note, link, receipt: { url: "", driveUrl: "", fileName: "Kaiyukan-correo-confirmacion.pdf", storagePath: "" } };
  const existing = state.purchases.findIndex(p => p.activityId === KAIYUKAN_ACTIVITY_ID || p.id === purchase.id);
  if (existing < 0) state.purchases.push(purchase);
  else state.purchases[existing] = { ...state.purchases[existing], ...purchase };
  const activity = state.activities.find(a => a.id === KAIYUKAN_ACTIVITY_ID);
  if (activity) Object.assign(activity, { start: "11:00", end: "14:00", status: "pagada", legacyStatus: "Pagado · tarjeta 0116", description: detail, note, bookingLabel: "Comprado · entrada 11:00–11:15 · 2 adultos", estimatedCostCOP: amountCOP, totalForTwoCOP: amountCOP, actualPaidCOP: 0, priceScope: "per_person", priceOriginal: { currency: "JPY", unit: 3500, quantity: 1 }, priceLabel: "JPY 7.000 pagados para dos · tarjeta 0116 · COP estimado", priceVerifiedAt: "2026-12-02", priceDynamic: false, bookingUrl: link });
  const costs = state.costs.filter(c => c.activityId === KAIYUKAN_ACTIVITY_ID || c.id === activity?.costItemId || c.id === KAIYUKAN_ACTIVITY_ID);
  for (const cost of costs) Object.assign(cost, { title: purchase.name, original: { currency: "JPY", unit: 3500, quantity: 2 }, estimateCOP: amountCOP, reservationStatus: "PAGADO", reservationCode: "paid", opens: "Comprado", note, link });
  const fields = { activityId: KAIYUKAN_ACTIVITY_ID, travelDate: "2026-12-30", name: purchase.name, currentStatus: "PAGADO", opens: "Comprado", estimatedPriceCOP: amountCOP, link, provider: purchase.provider, reminderNotes: note };
  const reservation = state.reservations.find(r => r.activityId === KAIYUKAN_ACTIVITY_ID);
  if (reservation) Object.assign(reservation, fields);
  else state.reservations.push({ id: "res-paid-kaiyukan-2026-12-02", ...fields });
  state.notes = { ...state.notes, [KAIYUKAN_PAYMENT_KEY]: note };
  return { state, migrated: true };
}
