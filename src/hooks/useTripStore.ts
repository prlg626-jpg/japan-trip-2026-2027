import { useCallback, useEffect, useMemo, useState } from "react";
import recoveryTrip from "../data/recoveryTrip.json";
import type {
  Activity,
  BudgetCategory,
  Hotel,
  LibraryItem,
  Purchase,
  Reservation,
  SourceLink,
  TripState,
  ZonePlace,
} from "../types";
import { libraryToActivity, normalizeOrders } from "../utils/trip";
import { migrateStoredState, normalizeActivityV7 } from "../utils/migration";
import { enrichTokyoJan8 } from "../utils/tokyoJan8Enrichment";
import { applyBookedHotels2026 } from "../utils/bookedHotels2026";
import { applyCurrentItinerary2027 } from "../utils/currentItinerary2027";
import { syncMoneyPage } from "../utils/money";
import {
  captureActivityBlackBox,
  newestActivityBlackBox,
  readLocalActivityBlackBox,
  restoreActivityBlackBox,
  writeLocalActivityBlackBox,
} from "../utils/activityBlackBox";
import { defaultMealStart, inferMealSlot, inferZoneMealSlot, mealInsertionIndex } from "../utils/mealSlots";
import {
  applyAuthorizedItineraryBalanceV1,
  bestGeographicInsertionIndex,
} from "../utils/itineraryIntelligence";
import {
  applyCurrentActivityPricing,
  removePlaceholderNyeDinnerV1,
} from "../utils/pricingCleanup2026";
import {
  applyDec26RouteReviewV1,
  applyReservationPlanningCopy,
} from "../utils/reservationPlanning2026";
import { applyBookingCalendarRebalanceV1 } from "../utils/bookingCalendar2026";
import { applyConfirmedKlookPurchasesV1 } from "../utils/confirmedPurchases2026";
import { applyConfirmedUniversalPurchaseV1 } from "../utils/confirmedUniversal2026";
import { applyConfirmedDisneyPurchaseV1 } from "../utils/confirmedDisney2026";
import { applyPaymentMethodRegister } from "../utils/paymentMethods2026";
import {
  CURRENT_RECOVERY_BASELINE,
  RECOVERY_BASELINE_STORAGE_KEY,
} from "../utils/recoveryBaseline";
import { recoverProtectedTrip } from "../utils/protectedRecovery";
import { applyPerfumePlan2027 } from "../utils/perfumePlan2027";
import { applyConfirmedLibertaReservation } from "../utils/confirmedLiberta2026";
import { applyConfirmedNovemberPayments } from "../utils/confirmedNovemberPayments2026";
import { applyConfirmedNarita } from "../utils/confirmedNarita2026";
import { applyConfirmedKaiyukan } from "../utils/confirmedKaiyukan2026";
import { applyConfirmedArtAquarium } from "../utils/confirmedArtAquarium2026";
import { applyStrayKidsPlan } from "../utils/strayKidsPlan2027";
import { applyBagShopping2027 } from "../utils/bagShopping2027";
import { applyFashionShopping2027 } from "../utils/fashionShopping2027";
import { applyOsakaVintageShopping2026 } from "../utils/osakaVintageShopping2026";
import { applyTokyoVintageShopping2027 } from "../utils/tokyoVintageShopping2027";
import { applyBrotherCancellation } from "../utils/cancelBrother2026";
import { applyChurchMoveJan8 } from "../utils/moveChurchJan8";

const STORAGE_KEY = "japan-trip-2026-2027-state-v1";

function cleanState(state: TripState): TripState {
  return normalizeOrders(syncMoneyPage(state));
}

// Runtime patches must never re-apply itinerary recommendations that can overwrite
// choices made by the user. Osaka rebalance is therefore only used for a brand-new
// initial state, not for localStorage/Firestore states.
function withRuntimeEnrichment(state: TripState): TripState {
  return cleanState(
    applyCurrentItinerary2027(
      applyBookedHotels2026(enrichTokyoJan8(state)),
    ),
  );
}

// Correcciones cotejadas con comprobantes de Klook y los operadores, 2 ene 2027.
function applyVerifiedJanuaryBookings(input: TripState): TripState {
  const state = structuredClone(input);
  const hotel = state.hotels.find(h => h.id === "hotel-tokyo");
  if (hotel) Object.assign(hotel, {
    name: "Hotel Monte Hermana Tokyo", address: "3-3-15 Nihonbashi, Chuo-ku, Tokyo 103-0027, Japan",
    lat: null, lon: null, checkIn: "2027-01-02", checkOut: "2027-01-09",
    nights: 7, plannedNights: 7, quotedNights: 7, status: "Confirmado y pagado",
    reservation: "TKE363286", paid: true, roomType: "2 camas individuales, no fumadores",
    mealPlan: "Sin desayuno", link: "https://www.monte-hermana.jp/en/tokyo/",
    klookUrl: "", notes: "Klook confirmó 2–9 enero, check-in desde las 15:00, salida antes de las 11:00. No reembolsable. Tokyu Stay fue cancelado. Total pagado US$1.305,44.",
    price: { amount: 1305.44, currency: "USD", amountCOP: 0 }, quoteWarning: "COP pendiente de verificar", quoteCoverage: "full",
  });
  const oldHotelPurchase = state.purchases.find(p => p.id === "purchase-hotel-tokyo-tokyustay");
  if (oldHotelPurchase) Object.assign(oldHotelPurchase, { status: "Cancelado", notes: "Tokyu Stay cancelado según correo de Klook del 1 de enero. La reserva vigente es Hotel Monte Hermana Tokyo, 2–9 de enero." });
  const kintsugi = state.activities.find(a => a.id === "v7-3-kintsugi");
  if (kintsugi) Object.assign(kintsugi, { dayId: "2027-01-06", start: "10:00", end: "", title: "Kintsugi · taller Asakusa", place: "Asakusa TOSEI Building, piso 10", status: "pagada", fixed: true, included: true, googleMapsUrl: "https://maps.app.goo.gl/y6vRSsuHmwp3ifaB6", note: "Confirmado por Klook y el operador para dos personas. Llegar 09:55. Reserva XPJ251840. La hora de finalización no está confirmada." });
  const jeans = state.activities.find(a => a.id === "d7-jeans");
  if (jeans) Object.assign(jeans, { dayId: "2027-01-07", start: "11:00", end: "", title: "Personalización de jeans · DARUMA JEANS", place: "DARUMA JEANS", status: "pagada", fixed: true, included: true, googleMapsUrl: "https://maps.app.goo.gl/2GUC5aHLVoCpwstZ6", note: "Reserva Klook YEJ967561. Llegar 10:55. Más de 10 minutos de retraso impide participar. Sin bordado, recogida desde las 18:30; con bordado, el 9 desde las 18:30, después del vuelo; consultar envío. Confirmar entrega en el taller." });
  const teamlab = state.activities.find(a => a.id === "v7-8-teamlab");
  if (teamlab) Object.assign(teamlab, { status: "pagada", bookingLabel: "Premium Pass · entrada entre 08:00 y 21:00", note: "Reserva para el 8 de enero: Premium Pass para dos; entrada en cualquier momento entre 08:00 y 21:00. Las 11:00 son hora propuesta, no cita obligatoria. Volver al hotel a las 16:00." });
  const church = state.activities.find(a => a.id === "d3-church");
  if (church) Object.assign(church, { dayId: "2027-01-08", start: "19:00", end: "20:30", included: true, note: "Cambio indicado por Pedro: no asistir el 3 de enero; visita el viernes 8 a las 19:00. Fin orientativo. Estar en el hotel a las 16:00 para arreglarse." });
  const prep = state.activities.find(a => a.id === "jan8-hotel-preparation");
  if (prep) Object.assign(prep, { place: "Hotel Monte Hermana Tokyo", address: "3-3-15 Nihonbashi, Chuo-ku, Tokyo 103-0027, Japan", lat: null, lon: null, googleMapsUrl: "https://www.google.com/maps/search/?api=1&query=Hotel+Monte+Hermana+Tokyo" });
  const jeansReservation = state.reservations.find(r => r.activityId === "d7-jeans");
  if (jeansReservation) Object.assign(jeansReservation, { name: "DARUMA JEANS · personalización", travelDate: "2027-01-07", currentStatus: "PAGADO", provider: "Klook · Traveling Tokyo", reminderNotes: "11:00, llegar 10:55. Reserva YEJ967561; entrega según tipo de personalización." });
  const kintsugiReservation = state.reservations.find(r => r.activityId === "v7-3-kintsugi");
  if (kintsugiReservation) Object.assign(kintsugiReservation, { travelDate: "2027-01-06", currentStatus: "PAGADO", reminderNotes: "10:00, llegar 09:55. Asakusa TOSEI Building 10F. Klook XPJ251840." });
  state.notes["revision-reservas-2027-01-02"] = "Correos cotejados: DisneySea 4 ene (2 entradas, hora no especificada); Kintsugi 6 ene 10:00; DARUMA JEANS 7 ene 11:00; teamLab 8 ene Premium Pass 08:00–21:00; Brother 8 ene cancelado; hotel Monte Hermana 2–9 ene; iglesia 8 ene 19:00 por instrucción de Pedro. Klook no se consultó directamente. ZIPAIR ZG022 confirmado en el tiquete: 9 ene 16:00 desde Narita. Pendientes de verificar: almohada y hora confirmada del spa.";
  return state;
}

function finalizeProtectedState(state: TripState, existingBlackBox?: TripState["activityBlackBox"] | null) {
  const balanceMigration = applyAuthorizedItineraryBalanceV1(state);
  const dinnerCleanup = removePlaceholderNyeDinnerV1(balanceMigration.state);
  const dec26Route = applyDec26RouteReviewV1(dinnerCleanup.state);
  const bookingRebalance = applyBookingCalendarRebalanceV1(dec26Route.state);
  const priced = applyCurrentActivityPricing(bookingRebalance.state);
  const clarified = applyReservationPlanningCopy(priced);
  const confirmedPurchases = applyConfirmedKlookPurchasesV1(clarified);
  const confirmedUniversal = applyConfirmedUniversalPurchaseV1(confirmedPurchases.state);
  const confirmedDisney = applyConfirmedDisneyPurchaseV1(confirmedUniversal.state);
  const withPaymentMethods = applyPaymentMethodRegister(confirmedDisney.state);
  // Recommendations may update metadata, but cannot delete or deselect the
  // protected input. In particular the NYE cleanup removed a selected record.
  const novemberPayments = applyConfirmedNovemberPayments(applyConfirmedLibertaReservation(applyPerfumePlan2027(cleanState(recoverProtectedTrip(withPaymentMethods, state, false)))));
  const naritaPurchase = applyConfirmedNarita(novemberPayments.state);
  const kaiyukanPurchase = applyConfirmedKaiyukan(naritaPurchase.state);
  const artPurchase = applyConfirmedArtAquarium(kaiyukanPurchase.state);
  const strayKidsPlan = applyStrayKidsPlan(artPurchase.state);
  const brotherCancellation = applyBrotherCancellation(applyTokyoVintageShopping2027(applyOsakaVintageShopping2026(applyFashionShopping2027(applyBagShopping2027(strayKidsPlan.state)))));
  const churchMove = applyChurchMoveJan8(brotherCancellation.state);
  const cleaned = cleanState(churchMove.state);
  const activityFlags = new Map(state.activities.map((item) => [item.id, item.included]));
  const placeFlags = new Map(state.zonePlaces.map((item) => [item.id, item.selected]));
  cleaned.activities.forEach((item) => {
    if (activityFlags.has(item.id) && !(novemberPayments.migrated && item.id === "v7-6-ring")) item.included = activityFlags.get(item.id)!;
  });
  cleaned.zonePlaces.forEach((item) => {
    if (placeFlags.has(item.id)) item.selected = placeFlags.get(item.id)!;
  });
  const migrationChangedSelections =
    balanceMigration.migrated ||
    dinnerCleanup.migrated ||
    dec26Route.migrated ||
    bookingRebalance.migrated ||
    confirmedPurchases.migrated ||
    confirmedUniversal.migrated ||
    confirmedDisney.migrated || novemberPayments.migrated || naritaPurchase.migrated || kaiyukanPurchase.migrated || artPurchase.migrated || strayKidsPlan.migrated || brotherCancellation.migrated || churchMove.migrated;

  if (migrationChangedSelections) {
    // Refresh the protected decisions produced by code migrations, but preserve
    // the previous decision timestamp. A runtime migration is not a user edit
    // and must never make an incomplete browser look newer than Firestore.
    const refreshedBlackBox = captureActivityBlackBox(cleaned);
    const previousUpdatedAt =
      existingBlackBox?.updatedAt ?? cleaned.activityBlackBox?.updatedAt;
    cleaned.activityBlackBox = previousUpdatedAt
      ? { ...refreshedBlackBox, updatedAt: previousUpdatedAt }
      : refreshedBlackBox;
  } else {
    cleaned.activityBlackBox = {
      ...captureActivityBlackBox(cleaned),
      updatedAt: existingBlackBox?.updatedAt ?? state.activityBlackBox?.updatedAt ?? "",
    };
  }
  return applyVerifiedJanuaryBookings(applyFridayHotelBuffer2027(applyJapanesePerfumeSelection2027(cleaned)));
}

export function loadInitialState(): TripState {
  const protectedRecovery = migrateStoredState(
    structuredClone(recoveryTrip as TripState),
  );

  try {
    const recoveryApplied =
      localStorage.getItem(RECOVERY_BASELINE_STORAGE_KEY) ===
      CURRENT_RECOVERY_BASELINE;
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      // Preserve the entire previous state before any recovery/migration.
      if (!recoveryApplied && !localStorage.getItem(`${STORAGE_KEY}-before-recovery`)) {
        localStorage.setItem(`${STORAGE_KEY}-before-recovery`, saved);
      }
      const stored = migrateStoredState(JSON.parse(saved) as TripState);
      const canonicalDataIsIncomplete =
        stored.activities.length < protectedRecovery.activities.length ||
        stored.zonePlaces.length < protectedRecovery.zonePlaces.length;

      const lostSelections = !recoveryApplied && (
        stored.activities.filter((item) => item.included).length < 121 ||
        stored.zonePlaces.filter((item) => item.selected).length < 80
      );
      if (canonicalDataIsIncomplete || lostSelections) {
        console.warn(
          "Incomplete local trip state detected; restoring protected 124-activity baseline.",
        );
        const recovered = withRuntimeEnrichment(recoverProtectedTrip(stored, protectedRecovery, lostSelections));
        return finalizeProtectedState(
          recovered,
          recovered.activityBlackBox,
        );
      }

      const enriched = withRuntimeEnrichment(stored);
      const blackBox = newestActivityBlackBox(
        stored.activityBlackBox,
        readLocalActivityBlackBox(),
      );
      const restored = restoreActivityBlackBox(enriched, blackBox);
      restored.activityBlackBox = blackBox ?? captureActivityBlackBox(restored);
      return finalizeProtectedState(restored, blackBox);
    }
  } catch (error) {
    console.warn("Could not load local trip state", error);
  }

  const fresh = withRuntimeEnrichment(protectedRecovery);
  return finalizeProtectedState(fresh, protectedRecovery.activityBlackBox);
}

function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function matchingZonePlace(draft: TripState, activity: Activity) {
  if (!activity.zoneId) return undefined;
  return draft.zonePlaces.find(
    (place) =>
      place.zoneId === activity.zoneId &&
      place.title.trim().toLowerCase() === activity.title.trim().toLowerCase(),
  );
}

function findMaterializedActivity(draft: TripState, place: ZonePlace) {
  const canonicalId = `zone-activity-${place.id}`;
  return draft.activities.find(
    (activity) =>
      activity.id === canonicalId ||
      activity.id === `jan8-suggestion-${place.id}` ||
      (activity.zoneId === place.zoneId &&
        activity.title.trim().toLowerCase() === place.title.trim().toLowerCase()),
  );
}

function materializeZonePlace(draft: TripState, place: ZonePlace, dayId: string, selected: boolean) {
  const storedPlace = draft.zonePlaces.find((item) => item.id === place.id);
  if (storedPlace) {
    storedPlace.selected = selected;
    storedPlace.suggestedDayId = dayId;
  }

  let activity = findMaterializedActivity(draft, place);
  if (!selected) {
    if (activity) activity.included = false;
    return;
  }

  const active = draft.activities
    .filter((item) => item.dayId === dayId && item.included && item.id !== activity?.id)
    .sort((a, b) => a.order - b.order);
  const mealSlot = inferZoneMealSlot(place);
  const nextOrder = mealSlot
    ? mealInsertionIndex(mealSlot, active.length)
    : bestGeographicInsertionIndex(active, place.lat, place.lon);
  active.forEach((item, index) => {
    item.order = index >= nextOrder ? index + 1 : index;
  });

  if (activity) {
    activity.dayId = dayId;
    activity.included = true;
    activity.order = nextOrder;
    activity.mealSlot = activity.mealSlot ?? mealSlot;
    if (!activity.start && mealSlot) activity.start = defaultMealStart(mealSlot);
    activity.zoneId = place.zoneId;
    activity.place = activity.place || place.address || place.title;
    activity.lat = activity.lat ?? place.lat;
    activity.lon = activity.lon ?? place.lon;
    return;
  }

  activity = normalizeActivityV7({
    id: `zone-activity-${place.id}`,
    dayId,
    order: nextOrder,
    start: defaultMealStart(mealSlot),
    end: "",
    durationMinutes: place.estimatedDurationMinutes,
    title: place.title,
    place: place.address || place.title,
    kind: place.category,
    lat: place.lat,
    lon: place.lon,
    bookingUrl: place.reservationRequired ? place.officialUrl : "",
    googleMapsUrl: place.googleMapsUrl,
    legacyStatus: "Seleccionada",
    status: "idea",
    note: place.holidayNote || "",
    priority: place.priorityRank === "essential",
    included: true,
    flexible: true,
    fixed: false,
    sourceIds: place.sourceIds,
    description: place.description,
    zoneId: place.zoneId,
    displayMode: "flex-list",
    category: place.category,
    subCategory: place.subCategory,
    priorityRank: place.priorityRank,
    priceScope: place.priceScope,
    priceLabel: place.priceLabel,
    priceOriginal: place.priceOriginal,
    address: place.address || place.title,
    nearestStation: place.nearestStation,
    openingHours: place.openingHours,
    holidayNote: place.holidayNote,
    reservationRequired: place.reservationRequired,
    bookingLabel: place.reservationRequired ? "Ver / reservar" : "",
    routeStrategy: "ordered",
    mealSlot,
  });
  draft.activities.push(activity);
}

// Explicit user selection on 31 Dec 2026. Three flexible shopping blocks;
// leave existing reservations, purchase records and subsequent edits intact.
const JAPANESE_PERFUME_SELECTION_KEY = "japanese-perfume-selection-2026-12-31-v1";
const JAPANESE_PERFUME_VISITS = [
  {
    "key": "kitowa",
    "day": "2027-01-02",
    "zone": "tokyo-ginza-central",
    "title": "KITOWA · Ginza Mitsukoshi",
    "address": "4-6-16 Ginza, Chuo-ku, Tokyo, Japan · Ginza Mitsukoshi 5F",
    "station": "Ginza",
    "hours": "2 ene: 10:00–18:00",
    "note": "Después del Art Aquarium, en el mismo edificio. Distribuidor, cosmética masculina 5F. Probar Hinoki y Hiba; surtido por confirmar.",
    "url": "https://www.kitowa.co.jp/pages/shop-list",
    "holiday": "https://www.mistore.jp/store/ginza/news/news_eigyoujikan.html",
    "minutes": 30
  },
  {
    "key": "shiro-ginza",
    "day": "2027-01-02",
    "zone": "tokyo-ginza-central",
    "title": "SHIRO · Ginza flagship",
    "address": "3-3-12 Ginza, Chuo-ku, Tokyo, Japan · 1–2F",
    "station": "Ginza",
    "hours": "2 ene: hasta las 18:00",
    "note": "Después de KITOWA y antes de las 18:00. Probar fragancias amaderadas, té y almizcles limpios en piel.",
    "url": "https://shiro-shiro.jp/",
    "holiday": "https://info.shiro-shiro.jp/information/20261204-hello-post-4/",
    "minutes": 30
  },
  {
    "key": "sholayered",
    "day": "2027-01-02",
    "zone": "tokyo-ginza-central",
    "title": "SHOLAYERED · KITTE Marunouchi",
    "address": "2-7-2 Marunouchi, Chiyoda-ku, Tokyo, Japan · KITTE 1F",
    "station": "Tokyo / Marunouchi",
    "hours": "2 ene: 10:00–19:00",
    "note": "Última parada del bloque Ginza–Marunouchi. Horario del 2 ene confirmado en el PDF del centro. Probar fragancias por separado y combinadas.",
    "url": "https://marunouchi.jp-kitte.jp/shop/index.jsp?bf=1&fmt=6&shopid=1024",
    "holiday": "https://marunouchi.jp-kitte.jp/shop/pdfimage.jsp?id=247",
    "minutes": 30
  },
  {
    "key": "di-ser",
    "day": "2027-01-05",
    "zone": "tokyo-shibuya-aoyama",
    "title": "DI SER · amritara house Omotesando",
    "address": "5-12-12 Jingumae, Shibuya-ku, Tokyo, Japan · J-Wing Right 1F",
    "station": "Meiji-jingumae / Omotesando",
    "hours": "11:00–19:30",
    "note": "Después de LIBERTA y de las prioridades BT21/Shibuya, si están programadas. Reabre el 4 ene. Distribuidor; probar Kaze Hikaru y otras fragancias naturales; stock por confirmar.",
    "url": "https://www.diser-parfum.com/en/index.html",
    "holiday": "https://www.amritara.com/news-category/20261214-3/",
    "minutes": 30
  },
  {
    "key": "aiam-aoyama",
    "day": "2027-01-05",
    "zone": "tokyo-shibuya-aoyama",
    "title": "Aíam · Aoyama Kotto-dori",
    "address": "5-10-1 Minamiaoyama, Minato-ku, Tokyo, Japan · Futaba Building 1F",
    "station": "Omotesando",
    "hours": "11:30–20:00",
    "note": "Después de DI SER, en la misma zona Omotesando/Aoyama. Explorar la colección Chapter; probar Chapter 65 y otros en piel.",
    "url": "https://aiambeauty.jp/pages/store-list",
    "holiday": "https://aiambeauty.jp/pages/261216_info_rt",
    "minutes": 30
  },
  {
    "key": "satori",
    "day": "2027-01-08",
    "zone": "tokyo-roppongi-akasaka",
    "title": "Parfum Satori · Roppongi",
    "address": "3-6-8 Roppongi, Minato-ku, Tokyo, Japan · OURS 2F",
    "station": "Roppongi / Roppongi-itchome",
    "hours": "11:00–17:00; última entrada 16:30",
    "note": "Prioridad de Pedro. Visitar inmediatamente después de teamLab, antes de las 16:30. Reabre el 5 ene. Probar Hyouge y aromas japoneses de autor. Desvío a Roppongi antes de Ginza.",
    "url": "https://parfum-satori.com/?mode=f12",
    "holiday": "https://parfum-satori.com/apps/note/year-end-new-year-2026-2027/",
    "minutes": 45
  },
  {
    "key": "j-scent",
    "day": "2027-01-08",
    "zone": "tokyo-ginza-central",
    "title": "J-Scent · Ginza Tsutaya Books",
    "address": "6-10-1 Ginza, Chuo-ku, Tokyo, Japan · GINZA SIX 6F",
    "station": "Ginza",
    "hours": "Consultar horario de Tsutaya Books; visita antes de la iglesia",
    "note": "Tras Satori, antes de la iglesia de las 19:00. GINZA SIX cerrado el 1 y 2 ene; distribuidor, no boutique propia. Probar Roasted Green Tea, Agarwood y Yuzu; disponibilidad por confirmar.",
    "url": "https://luzfragrance.pro/j-scent/storelist",
    "holiday": "https://ginza6.tokyo/news/detail/info/224396/",
    "minutes": 30
  }
];

export function applyJapanesePerfumeSelection2027(input: TripState): TripState {
  if (input.notes?.[JAPANESE_PERFUME_SELECTION_KEY]) return input;
  if (!JAPANESE_PERFUME_VISITS.every((visit) => input.days.some((day) => day.id === visit.day))) return input;
  const draft = structuredClone(input);
  const insertedByDay = new Map<string, string[]>();
  for (const [index, visit] of JAPANESE_PERFUME_VISITS.entries()) {
    const id = `perfume-option-${visit.key}`;
    const oldPlace = draft.zonePlaces.find((item) => item.id === id);
    const existing = oldPlace ? findMaterializedActivity(draft, oldPlace) :
      draft.activities.find((item) => item.id === `zone-activity-${id}` || item.id === `jan8-suggestion-${id}`);
    // A paid, completed or fixed record is authoritative; do not reschedule it.
    if (existing && (existing.fixed || ["completada", "reservada", "pagada"].includes(existing.status))) continue;
    const sourceId = `source-perfume-selection-${visit.key}`;
    const holidayId = `${sourceId}-hours`;
    const place: ZonePlace = {
      id, zoneId: visit.zone, title: visit.title, description: visit.note,
      category: "shopping", subCategory: "Perfumería japonesa", priorityRank: "recommended",
      lat: null, lon: null, address: visit.address, nearestStation: visit.station,
      estimatedDurationMinutes: visit.minutes, priceScope: "variable", priceOriginal: null,
      priceLabel: "Compra opcional · precio según producto", reservationRequired: false,
      openingHours: visit.hours, holidayNote: visit.note,
      officialUrl: visit.url,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(visit.title + " " + visit.address)}`,
      sourceIds: [sourceId, holidayId], ratingContext: "Ubicación y horarios publicados consultados el 31 dic 2026",
      seasonalFit: "Visita seleccionada por Pedro; flexible y sujeta al stock de la tienda",
      selected: true, suggestedDayId: visit.day, suggestionDayIds: [visit.day],
      order: oldPlace?.order ?? 1200 + index,
    };
    // The new explicit selection supersedes earlier removal of these exact shops.
    draft.removedItems = draft.removedItems.filter((item) =>
      ![id, `zone-activity-${id}`, `jan8-suggestion-${id}`].includes(item.id));
    if (oldPlace) Object.assign(oldPlace, place);
    else draft.zonePlaces.push(place);
    // Preserve the legacy activity identity even if the selected branch changes.
    if (existing) {
      Object.assign(existing, { title: place.title, zoneId: place.zoneId,
        address: place.address, place: place.address, googleMapsUrl: place.googleMapsUrl,
        lat: null, lon: null, nearestStation: place.nearestStation, openingHours: place.openingHours,
        holidayNote: place.holidayNote, sourceIds: [...new Set([...existing.sourceIds, ...place.sourceIds])],
        description: place.description, note: [...new Set([existing.note, visit.note].filter(Boolean))].join("\n"),
        durationMinutes: existing.durationMinutes ?? visit.minutes });
    }
    materializeZonePlace(draft, place, visit.day, true);
    const activity = findMaterializedActivity(draft, place);
    if (!activity) continue;
    const ids = insertedByDay.get(visit.day) ?? [];
    ids.push(activity.id);
    insertedByDay.set(visit.day, ids);
    const day = draft.days.find((item) => item.id === visit.day)!;
    day.zoneIds = [...new Set([...(day.zoneIds ?? []), visit.zone])];
    for (const source of [
      { id: sourceId, url: visit.url, note: "Ubicación / distribuidor oficial." },
      { id: holidayId, url: visit.holiday, note: "Horario ordinario o especial de Año Nuevo." },
    ]) {
      if (!draft.sources.some((item) => item.id === source.id)) draft.sources.push({
        ...source, type: "official", handle: visit.title, used: [visit.day],
        associatedActivityIds: [activity.id],
      });
    }
    // Drop cached legs to a changed shop address, not unrelated journeys.
    draft.routeSegments = draft.routeSegments.filter((segment) => segment.fromId !== activity.id && segment.toId !== activity.id);
  }
  for (const [dayId, ids] of insertedByDay) {
    const ordered = draft.activities.filter((item) => item.dayId === dayId && item.included && !ids.includes(item.id))
      .sort((a, b) => a.order - b.order);
    const anchors = dayId === "2027-01-02"
      ? ["jan8-suggestion-zp-art-aquarium-ginza"]
      : dayId === "2027-01-05"
        ? []
        : ["v7-8-teamlab"];
    // January 5 block goes after the existing Shibuya priorities and near Omotesando.
    let after = dayId === "2027-01-05"
      ? ordered.reduce((last, item, index) => /BT21|omotesando/i.test(item.title) ? index : last, -1)
      : ordered.findIndex((item) => anchors.includes(item.id));
    if (after < 0 && dayId === "2027-01-05") after = ordered.findIndex((item) => item.id === "v7-5-perfume");
    const block = ids.map((id) => draft.activities.find((item) => item.id === id)!);
    ordered.splice(after < 0 ? ordered.length : after + 1, 0, ...block);
    ordered.forEach((item, index) => { item.order = index; });
  }
  draft.notes = { ...draft.notes, [JAPANESE_PERFUME_SELECTION_KEY]:
    "Selección solicitada: KITOWA, SHIRO y SHOLAYERED el 2 ene; DI SER y Aíam el 5 ene; Parfum Satori y J-Scent el 8 ene. Sin cambiar las reservas existentes." };
  const cleaned = cleanState(draft);
  cleaned.activityBlackBox = { ...captureActivityBlackBox(cleaned), updatedAt: input.activityBlackBox?.updatedAt ?? "" };
  return cleaned;
}

// Explicit follow-up: keep Friday afternoon free and reach the hotel by 16:00.
const FRIDAY_HOTEL_BUFFER_KEY = "friday-jan8-hotel-before-church-2026-12-31-v1";
export function applyFridayHotelBuffer2027(input: TripState): TripState {
  if (input.notes?.[FRIDAY_HOTEL_BUFFER_KEY]) return input;
  const friday = "2027-01-08", wednesday = "2027-01-06";
  if (!input.days.some(d => d.id === friday) || !input.days.some(d => d.id === wednesday)) return input;
  const draft = structuredClone(input);
  const day = draft.days.find(d => d.id === friday)!;
  const wed = draft.days.find(d => d.id === wednesday)!;
  const moved: Activity[] = [];
  const protectedVisit = (a: Activity) => a.fixed || a.mustKeep || ["reservada", "pagada", "completada"].includes(a.status);
  for (const key of ["satori", "j-scent"]) {
    const place = draft.zonePlaces.find(p => p.id === `perfume-option-${key}`);
    if (!place) continue;
    const activity = findMaterializedActivity(draft, place);
    if (!activity || activity.dayId !== friday || protectedVisit(activity)) continue;
    const old = JAPANESE_PERFUME_VISITS.find(v => v.key === key)!;
    const newInfo = key === "satori" ? {
      title: place.title, address: place.address, zoneId: place.zoneId, nearestStation: place.nearestStation,
      openingHours: "11:00–17:00; última entrada 16:30",
      note: "Prioridad de Pedro. Visitar el miércoles 6, idealmente a partir de las 11:00 antes de continuar hacia Shinjuku. Reabre el 5 ene. Probar Hyouge; sin reserva.",
      url: "https://parfum-satori.com/?mode=f12", hoursUrl: "https://parfum-satori.com/apps/note/year-end-new-year-2026-2027/",
    } : {
      title: "J-Scent · Hands Shinjuku", address: "5-24-2 Sendagaya, Shibuya-ku, Tokyo, Japan · Times Square 2–8F",
      zoneId: "tokyo-shinjuku-nakano", nearestStation: "JR Shinjuku · New South Exit",
      openingHours: "10:00–21:00",
      note: "Distribuidor oficial J-Scent en Hands Shinjuku. Visitar el miércoles 6 durante las compras de Shinjuku, después de Satori. Consultar piso y existencias; probar Roasted Green Tea, Agarwood y Yuzu.",
      url: "https://luzfragrance.com/j-scent/storelist", hoursUrl: "https://info.hands.net/en/list/shinjuku/",
    };
    const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(newInfo.title + " " + newInfo.address)}`;
    const extraNote = activity.note.split("\n").filter(line => line && line !== old.note && line !== newInfo.note).join("\n");
    Object.assign(place, { title: newInfo.title, address: newInfo.address, zoneId: newInfo.zoneId,
      nearestStation: newInfo.nearestStation, openingHours: newInfo.openingHours,
      description: newInfo.note, holidayNote: newInfo.note, officialUrl: newInfo.url, googleMapsUrl: maps,
      suggestedDayId: wednesday, suggestionDayIds: [wednesday], lat: null, lon: null });
    Object.assign(activity, { dayId: wednesday, title: newInfo.title, place: newInfo.address,
      address: newInfo.address, zoneId: newInfo.zoneId, nearestStation: newInfo.nearestStation,
      openingHours: newInfo.openingHours, description: newInfo.note, holidayNote: newInfo.note,
      note: [extraNote, newInfo.note].filter(Boolean).join("\n"), googleMapsUrl: maps, lat: null, lon: null });
    for (const source of draft.sources) {
      if (source.id === `source-perfume-selection-${key}`) Object.assign(source, { handle: newInfo.title, url: newInfo.url, used: [wednesday] });
      if (source.id === `source-perfume-selection-${key}-hours`) Object.assign(source, { handle: newInfo.title, url: newInfo.hoursUrl, used: [wednesday] });
    }
    wed.zoneIds = [...new Set([...(wed.zoneIds ?? []), newInfo.zoneId])];
    if (activity.included) moved.push(activity);
    draft.routeSegments = draft.routeSegments.filter(segment => segment.fromId !== activity.id && segment.toId !== activity.id);
  }
  if (moved.length) {
    // Prioritize the early-closing Roppongi boutique, then the Shinjuku distributor.
    const existing = draft.activities.filter(a => a.dayId === wednesday && a.included && !moved.some(m => m.id === a.id)).sort((a,b) => a.order - b.order);
    const morning = existing.filter(a => protectedVisit(a) && a.start && a.start < "11:00");
    const other = existing.filter(a => !morning.includes(a));
    [...morning, ...moved, ...other].forEach((a,index) => { a.order = index; });
  }

  const fridayKeep = new Set(["v7-8-teamlab", "d3-church", "jan8-hotel-preparation"]);
  // Do not delete optional visits; remove them from this day's active schedule.
  // Never cancel a reservation, paid visit, or fixed/essential activity.
  for (const a of draft.activities) {
    if (a.dayId !== friday || !a.included || fridayKeep.has(a.id) || protectedVisit(a) ||
        ["hotel", "transport", "flight", "rest"].includes(a.category)) continue;
    a.included = false;
    for (const p of draft.zonePlaces) {
      if (p.selected && p.suggestedDayId === friday && findMaterializedActivity(draft, p)?.id === a.id) p.selected = false;
    }
    draft.routeSegments = draft.routeSegments.filter(segment => segment.fromId !== a.id && segment.toId !== a.id);
  }
  const hotel = draft.hotels.find(h => h.id === day.hotelId);
  const hotelName = hotel?.name ?? "Tokyu Stay Shimbashi";
  const address = hotel?.address ?? "4-23-1 Shimbashi, Minato-ku, Tokyo 105-0004, Japan";
  const hotelId = "jan8-hotel-preparation";
  if (!draft.activities.some(a => a.id === hotelId)) {
    draft.activities.push(normalizeActivityV7({
      id: hotelId, dayId: friday, title: "Regreso al hotel · arreglarse para la iglesia",
      order: 0, start: "16:00", end: "18:00", durationMinutes: 120,
      place: hotelName, address, lat: hotel?.lat ?? null, lon: hotel?.lon ?? null,
      googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotelName + " " + address)}`,
      category: "rest", kind: "rest", displayMode: "timed", status: "idea",
      priority: true, priorityRank: "essential", fixed: true, flexible: false, mustKeep: true, included: true,
      description: "Estar en el hotel a las 16:00 para descansar y arreglarse. Salir con margen hacia la iglesia de las 19:00.",
      note: "Objetivo de llegada al hotel: 16:00. El fin de las 18:00 es orientativo; ajustar la salida según el transporte.",
      priceScope: "free", routeStrategy: "ordered",
    }));
  }
  const activeFriday = draft.activities.filter(a => a.dayId === friday && a.included && a.id !== hotelId).sort((a,b) => a.order - b.order);
  const churchIndex = activeFriday.findIndex(a => a.id === "d3-church");
  const hotelActivity = draft.activities.find(a => a.id === hotelId)!;
  if (hotelActivity.included) activeFriday.splice(churchIndex < 0 ? activeFriday.length : churchIndex, 0, hotelActivity);
  activeFriday.forEach((a,index) => { a.order = index; });
  day.title = "teamLab → Hotel 16:00 → Iglesia 19:00";
  day.pace = "Mañana + tarde libre para arreglarse";
  day.summary = "teamLab por la mañana. Almuerzo y regreso directo al hotel antes de las 16:00. Sin compras ni paseos adicionales programados. Iglesia IDMJI a las 19:00.";
  day.why = "Dejar margen para descansar y arreglarse antes de la iglesia. Las visitas flexibles de la tarde se conservan sin seleccionar.";
  day.routeNote = "Hotel → teamLab Planets → almuerzo libre → hotel (16:00 a más tardar) → Iglesia IDMJI Yushima (19:00). Verificar transporte antes de salir.";
  if (day.dayRoute) day.dayRoute.text = day.routeNote;
  day.zoneIds = (day.zoneIds ?? []).filter(id => id !== "tokyo-roppongi-akasaka" && id !== "tokyo-ginza-central");
  draft.notes = { ...draft.notes, [FRIDAY_HOTEL_BUFFER_KEY]:
    "Viernes 8 protegido para teamLab, hotel a las 16:00 e iglesia a las 19:00. Satori y J-Scent pasan al miércoles 6. No modificar otras reservas ni reactivar las visitas descartadas." };
  const cleaned = cleanState(draft);
  cleaned.activityBlackBox = { ...captureActivityBlackBox(cleaned), updatedAt: input.activityBlackBox?.updatedAt ?? "" };
  return cleaned;
}

// Explicit one-time request (28 Dec 2026): put Osaka's saved shoe, bag
// and vintage shops in today's route, without replacing cloud selections.
// Apply only to the accepted state (after the sync/black-box merge), and
// remember completion so a later manual deselection is not undone.
const OSAKA_SHOPPING_DEC28_KEY = "osaka-shopping-dec28-user-selection-v1";
const OSAKA_SHOPPING_DEC28_IDS = [
  "fashion-option-parco-osaka",
  "bag-option-vasic-shinsaibashi",
  "osaka-vintage-option-komehyo-shinsaibashi",
  "osaka-vintage-option-okura-shinsaibashi-hermes",
  "osaka-vintage-option-kindal-minamisenba",
  "fashion-option-yello-osaka",
  "fashion-option-rockfish-shinsaibashi",
  "osaka-vintage-option-okura-osaka-main",
  "osaka-vintage-option-luca-vintage",
  "bag-option-hamano-namba",
  "fashion-option-hanshin",
  "fashion-option-rockfish-umeda",
];

export function applyOsakaShoppingDec28Selection(input: TripState): TripState {
  if (input.notes?.[OSAKA_SHOPPING_DEC28_KEY]) return input;
  const dayId = "2026-12-28";
  if (!input.days.some((day) => day.id === dayId)) return input;
  const draft = structuredClone(input);
  const day = draft.days.find((item) => item.id === dayId)!;
  for (const id of OSAKA_SHOPPING_DEC28_IDS) {
    const place = draft.zonePlaces.find((item) => item.id === id);
    if (!place || draft.removedItems.some((item) => item.id === id || item.id === `zone-activity-${id}`)) continue;
    const existing = findMaterializedActivity(draft, place);
    // Preserve existing active records, order, and user-entered details
    // when this shop is already on the requested day.
    if (existing?.included && existing.dayId === dayId) {
      place.selected = true;
      place.suggestedDayId = dayId;
    } else if (!existing || (!existing.fixed && existing.status !== "completada" && existing.status !== "reservada" && existing.status !== "pagada")) {
      materializeZonePlace(draft, place, dayId, true);
    }
    if (place.selected && place.suggestedDayId === dayId && !day.zoneIds?.includes(place.zoneId)) {
      day.zoneIds = [...(day.zoneIds ?? []), place.zoneId];
    }
  }
  draft.notes = {
    ...draft.notes,
    [OSAKA_SHOPPING_DEC28_KEY]: "Selección solicitada por el usuario: tiendas de calzado, bolsos y vintage de Osaka para el 28 dic. Las selecciones existentes y demás reservas se conservan; las visitas son flexibles.",
  };
  const cleaned = cleanState(draft);
  // Migration is not a newer device edit: keep the accepted revision timestamp.
  cleaned.activityBlackBox = {
    ...captureActivityBlackBox(cleaned),
    updatedAt: input.activityBlackBox?.updatedAt ?? "",
  };
  return cleaned;
}

export function useTripStore() {
  const [loadedFromLocal] = useState(() => {
    try {
      return Boolean(localStorage.getItem(STORAGE_KEY));
    } catch {
      return false;
    }
  });
  const [state, setState] = useState<TripState>(loadInitialState);
  const [dirtySince, setDirtySince] = useState<Date | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    writeLocalActivityBlackBox(state);
    // Mark recovery only after the recovered state is durably saved.
    localStorage.setItem(RECOVERY_BASELINE_STORAGE_KEY, CURRENT_RECOVERY_BASELINE);
  }, [state]);

  const replaceState = useCallback((next: TripState) => {
    const enriched = withRuntimeEnrichment(next);
    // Sync already chose the winning revision. A stale device black box must
    // never resurrect selections over that authoritative remote state.
    const blackBox = next.activityBlackBox;
    const restored = restoreActivityBlackBox(enriched, blackBox);
    restored.activityBlackBox = blackBox ?? captureActivityBlackBox(restored);
    setState(applyOsakaShoppingDec28Selection(finalizeProtectedState(restored, blackBox)));
    setDirtySince(null);
  }, []);

  const mutate = useCallback((recipe: (draft: TripState) => void) => {
    setState((current) => {
      const draft = structuredClone(current);
      recipe(draft);
      setDirtySince(new Date());
      const cleaned = cleanState(draft);
      cleaned.activityBlackBox = captureActivityBlackBox(cleaned);
      return cleaned;
    });
  }, []);

  const updateActivity = useCallback(
    (activity: Activity) =>
      mutate((draft) => {
        const current = draft.activities.find((item) => item.id === activity.id);
        if (!current) return;
        const inclusionChanged = current.included !== activity.included;
        const next = { ...activity };
        next.mealSlot = next.mealSlot ?? inferMealSlot(next);
        if (inclusionChanged && next.included) {
          const active = draft.activities
            .filter((item) => item.dayId === next.dayId && item.included && item.id !== next.id)
            .sort((a, b) => a.order - b.order);
          const insertion = next.mealSlot
            ? mealInsertionIndex(next.mealSlot, active.length)
            : bestGeographicInsertionIndex(active, next.lat, next.lon);
          active.forEach((item, index) => {
            item.order = index >= insertion ? index + 1 : index;
          });
          next.order = insertion;
          if (!next.start && next.mealSlot) next.start = defaultMealStart(next.mealSlot);
        }
        draft.activities = draft.activities.map((item) => (item.id === activity.id ? next : item));
        const place = matchingZonePlace(draft, next);
        if (place && inclusionChanged) place.selected = next.included;
      }),
    [mutate],
  );

  const addActivity = useCallback(
    (dayId: string, activity?: Partial<Activity>) =>
      mutate((draft) => {
        const mealSlot = inferMealSlot(activity ?? {});
        const active = draft.activities
          .filter((item) => item.dayId === dayId && item.included)
          .sort((a, b) => a.order - b.order);
        const order = mealSlot
          ? mealInsertionIndex(mealSlot, active.length)
          : bestGeographicInsertionIndex(active, activity?.lat, activity?.lon);
        active.forEach((item, index) => {
          item.order = index >= order ? index + 1 : index;
        });
        draft.activities.push(normalizeActivityV7({
          ...activity,
          id: activity?.id ?? uid("act"),
          dayId,
          order,
          start: activity?.start || defaultMealStart(mealSlot),
          mealSlot,
          title: activity?.title ?? "Nueva actividad",
        }));
      }),
    [mutate],
  );

  const deleteActivity = useCallback(
    (activityId: string) =>
      mutate((draft) => {
        const activity = draft.activities.find((item) => item.id === activityId);
        if (activity) {
          const place = matchingZonePlace(draft, activity);
          if (place) place.selected = false;
        }
        draft.activities = draft.activities.filter((item) => item.id !== activityId);
        draft.reservations = draft.reservations.map((reservation) =>
          reservation.activityId === activityId ? { ...reservation, activityId: null } : reservation,
        );
        draft.purchases = draft.purchases.map((purchase) =>
          purchase.activityId === activityId ? { ...purchase, activityId: null } : purchase,
        );
      }),
    [mutate],
  );

  const moveActivity = useCallback(
    (activityId: string, dayId: string, order?: number) =>
      mutate((draft) => {
        const activity = draft.activities.find((item) => item.id === activityId);
        if (!activity) return;

        const active = draft.activities
          .filter((item) => item.dayId === dayId && item.included && item.id !== activityId)
          .sort((a, b) => a.order - b.order);
        activity.mealSlot = activity.mealSlot ?? inferMealSlot(activity);
        const insertion =
          order ??
          (activity.mealSlot
            ? mealInsertionIndex(activity.mealSlot, active.length)
            : bestGeographicInsertionIndex(active, activity.lat, activity.lon));

        active.forEach((item, index) => {
          item.order = index >= insertion ? index + 1 : index;
        });
        activity.dayId = dayId;
        activity.order = insertion;
        if (!activity.start && activity.mealSlot) {
          activity.start = defaultMealStart(activity.mealSlot);
        }

        const place = matchingZonePlace(draft, activity);
        if (place) place.suggestedDayId = dayId;
      }),
    [mutate],
  );

  const reorderActivity = useCallback(
    (dayId: string, activeId: string, overId: string) =>
      mutate((draft) => {
        const included = draft.activities
          .filter((activity) => activity.dayId === dayId && activity.included)
          .sort((a, b) => a.order - b.order);
        const activeIndex = included.findIndex((activity) => activity.id === activeId);
        const overIndex = included.findIndex((activity) => activity.id === overId);
        if (activeIndex < 0 || overIndex < 0) return;
        const [active] = included.splice(activeIndex, 1);
        included.splice(overIndex, 0, active);
        included.forEach((activity, index) => {
          const target = draft.activities.find((item) => item.id === activity.id);
          if (target) target.order = index;
        });
      }),
    [mutate],
  );

  const updateHotel = useCallback(
    (hotel: Hotel) =>
      mutate((draft) => {
        draft.hotels = draft.hotels.map((item) => (item.id === hotel.id ? hotel : item));
      }),
    [mutate],
  );

  const updateCategory = useCallback(
    (category: BudgetCategory) =>
      mutate((draft) => {
        draft.budget.categories = draft.budget.categories.map((item) =>
          item.id === category.id ? category : item,
        );
      }),
    [mutate],
  );

  const updateFx = useCallback(
    (currency: "USD" | "JPY", value: number) =>
      mutate((draft) => {
        draft.settings.fx[currency] = value;
        draft.settings.fx.updated = new Date().toISOString().slice(0, 10);
      }),
    [mutate],
  );

  const savePurchase = useCallback(
    (purchase: Purchase) =>
      mutate((draft) => {
        const exists = draft.purchases.some((item) => item.id === purchase.id);
        draft.purchases = exists
          ? draft.purchases.map((item) => (item.id === purchase.id ? purchase : item))
          : [...draft.purchases, purchase];
      }),
    [mutate],
  );

  const deletePurchase = useCallback(
    (purchaseId: string) =>
      mutate((draft) => {
        draft.purchases = draft.purchases.filter((purchase) => purchase.id !== purchaseId);
      }),
    [mutate],
  );

  const saveReservation = useCallback(
    (reservation: Reservation) =>
      mutate((draft) => {
        const exists = draft.reservations.some((item) => item.id === reservation.id);
        draft.reservations = exists
          ? draft.reservations.map((item) => (item.id === reservation.id ? reservation : item))
          : [...draft.reservations, reservation];
      }),
    [mutate],
  );

  const updateLibraryItem = useCallback(
    (item: LibraryItem) =>
      mutate((draft) => {
        draft.library = draft.library.map((entry) => (entry.id === item.id ? item : entry));
      }),
    [mutate],
  );

  const addLibraryToItinerary = useCallback(
    (libraryItemId: string, dayId: string) =>
      mutate((draft) => {
        const item = draft.library.find((entry) => entry.id === libraryItemId);
        if (!item) return;
        const order = draft.activities.filter((activity) => activity.dayId === dayId && activity.included).length;
        draft.activities.push(libraryToActivity(item, dayId, order));
        item.status = "anadido_al_viaje";
      }),
    [mutate],
  );

  const updateZonePlace = useCallback(
    (place: ZonePlace) =>
      mutate((draft) => {
        const dayId = place.suggestedDayId ?? draft.days.find((day) => day.zoneIds?.includes(place.zoneId))?.id;
        if (!dayId) {
          draft.zonePlaces = draft.zonePlaces.map((item) => (item.id === place.id ? place : item));
          return;
        }
        materializeZonePlace(draft, place, dayId, place.selected);
      }),
    [mutate],
  );

  const setZonePlaceForDay = useCallback(
    (place: ZonePlace, dayId: string, selected: boolean) =>
      mutate((draft) => {
        materializeZonePlace(
          draft,
          { ...place, suggestedDayId: dayId, selected },
          dayId,
          selected,
        );
      }),
    [mutate],
  );

  const updateDocument = useCallback(
    (document: TripState["documents"][number]) =>
      mutate((draft) => {
        draft.documents = draft.documents.map((item) => (item.id === document.id ? document : item));
      }),
    [mutate],
  );

  const selectRecommendedZonePlaces = useCallback(
    (dayId: string, zoneIds: string[]) =>
      mutate((draft) => {
        draft.zonePlaces
          .filter((place) => zoneIds.includes(place.zoneId) && place.suggestedDayId === dayId)
          .forEach((place) => {
            const selected = place.priorityRank === "essential" || place.priorityRank === "recommended";
            materializeZonePlace(draft, place, dayId, selected);
          });
      }),
    [mutate],
  );

  const clearZonePlaces = useCallback(
    (dayId: string, zoneIds: string[]) =>
      mutate((draft) => {
        draft.zonePlaces
          .filter((place) => zoneIds.includes(place.zoneId) && place.suggestedDayId === dayId)
          .forEach((place) => materializeZonePlace(draft, place, dayId, false));
      }),
    [mutate],
  );

  const saveSource = useCallback(
    (source: SourceLink) =>
      mutate((draft) => {
        const exists = draft.sources.some((item) => item.id === source.id);
        draft.sources = exists
          ? draft.sources.map((item) => (item.id === source.id ? source : item))
          : [...draft.sources, source];
      }),
    [mutate],
  );

  const importBackup = useCallback((backup: TripState) => {
    replaceState(backup);
    setDirtySince(new Date());
  }, [replaceState]);

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Japan-Trip-2026-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [state]);

  const resetToInitial = useCallback(() => {
    const protectedRecovery = migrateStoredState(
      structuredClone(recoveryTrip as TripState),
    );
    replaceState(
      finalizeProtectedState(
        withRuntimeEnrichment(protectedRecovery),
        protectedRecovery.activityBlackBox,
      ),
    );
    setDirtySince(new Date());
  }, [replaceState]);

  const api = useMemo(
    () => ({
      state,
      loadedFromLocal,
      dirtySince,
      replaceState,
      mutate,
      updateActivity,
      addActivity,
      deleteActivity,
      moveActivity,
      reorderActivity,
      updateHotel,
      updateCategory,
      updateFx,
      savePurchase,
      deletePurchase,
      saveReservation,
      updateLibraryItem,
      addLibraryToItinerary,
      updateZonePlace,
      setZonePlaceForDay,
      updateDocument,
      selectRecommendedZonePlaces,
      clearZonePlaces,
      saveSource,
      importBackup,
      exportBackup,
      resetToInitial,
    }),
    [
      state,
      loadedFromLocal,
      dirtySince,
      replaceState,
      mutate,
      updateActivity,
      addActivity,
      deleteActivity,
      moveActivity,
      reorderActivity,
      updateHotel,
      updateCategory,
      updateFx,
      savePurchase,
      deletePurchase,
      saveReservation,
      updateLibraryItem,
      addLibraryToItinerary,
      updateZonePlace,
      setZonePlaceForDay,
      updateDocument,
      selectRecommendedZonePlaces,
      clearZonePlaces,
      saveSource,
      importBackup,
      exportBackup,
      resetToInitial,
    ],
  );

  return api;
}
