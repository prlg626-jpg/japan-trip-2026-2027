import type { TripState } from "../types";

export const ART_PAYMENT_KEY = "confirmed-art-aquarium-purchase-2026-12-02-v1";
export const ART_ACTIVITY_ID = "jan8-suggestion-zp-art-aquarium-ginza";

/** Import the paid museum once; retain later edits and the user's card attribution. */
export function applyConfirmedArtAquarium(input: TripState): { state: TripState; migrated: boolean } {
  if (input.notes?.[ART_PAYMENT_KEY]) return { state: input, migrated: false };
  const state = structuredClone(input);
  const amountCOP = Math.round(5000 * state.settings.fx.JPY);
  const confirmationNumber = "26C52KP9FK0001283143";
  const link = "https://ticket.artaquarium.jp/hist/";
  const detail = "ART AQUARIUM MUSEUM GINZA comprado para dos adultos: 2 ene 2027, entrada 12:00–12:30; visita prevista hasta 13:30. JPY 5.000 (JPY 2.500 por adulto), atribuido a tarjeta 0116 por indicación expresa del usuario. Compra del 2 dic en Colombia (3 dic en Japón). Dos QR individuales y comprobante original guardados en la carpeta privada Japón 2026 de Google Drive. Sin reingreso; conservar el QR hasta salir. Consultar las condiciones vigentes en el historial para cualquier cambio.";
  const note = `${detail} COP estimado con la tasa configurada (${state.settings.fx.JPY} COP/JPY); ajustar al cargo bancario real cuando esté disponible.`;
  const purchase = { id: "purchase-art-aquarium-2026-12-02", activityId: ART_ACTIVITY_ID, name: "ART AQUARIUM GINZA · 2 adultos · 2 ene 12:00", category: "Actividades", city: "Tokyo", provider: "ART AQUARIUM · taquilla oficial", originalAmount: 5000, currency: "JPY", amountCOP, date: "2026-12-02", confirmationNumber, status: "Pagado" as const, paymentMethodLabel: "Tarjeta terminada en 0116", notes: note, link, receipt: { url: "", driveUrl: "", fileName: "ART-AQUARIUM-comprobante-compra.pdf", storagePath: "" } };
  const existing = state.purchases.findIndex(p => p.activityId === ART_ACTIVITY_ID || p.id === purchase.id);
  if (existing < 0) state.purchases.push(purchase);
  else state.purchases[existing] = { ...state.purchases[existing], ...purchase };
  const activity = state.activities.find(a => a.id === ART_ACTIVITY_ID);
  if (activity) Object.assign(activity, { dayId: "2027-01-02", start: "12:00", end: "13:30", status: "pagada", legacyStatus: "Pagado · tarjeta 0116", description: detail, note, bookingLabel: "Comprado · entrada 12:00–12:30 · 2 adultos", estimatedCostCOP: amountCOP, totalForTwoCOP: amountCOP, actualPaidCOP: 0, priceScope: "per_person", priceOriginal: { currency: "JPY", unit: 2500, quantity: 1 }, priceLabel: "JPY 5.000 pagados para dos · tarjeta 0116 · COP estimado", priceVerifiedAt: "2026-12-02", priceDynamic: false, bookingUrl: link });
  for (const cost of state.costs.filter(c => c.activityId === ART_ACTIVITY_ID || c.id === activity?.costItemId || c.id === ART_ACTIVITY_ID)) Object.assign(cost, { date: "2027-01-02", title: purchase.name, original: { currency: "JPY", unit: 2500, quantity: 2 }, estimateCOP: amountCOP, reservationStatus: "PAGADO", reservationCode: "paid", opens: "Comprado", note, link });
  const fields = { activityId: ART_ACTIVITY_ID, travelDate: "2027-01-02", name: purchase.name, currentStatus: "PAGADO", opens: "Comprado", estimatedPriceCOP: amountCOP, link, provider: purchase.provider, reminderNotes: note };
  const reservation = state.reservations.find(r => r.activityId === ART_ACTIVITY_ID);
  if (reservation) Object.assign(reservation, fields);
  else state.reservations.push({ id: "res-paid-art-aquarium-2026-12-02", ...fields });
  state.notes = { ...state.notes, [ART_PAYMENT_KEY]: note };
  return { state, migrated: true };
}
