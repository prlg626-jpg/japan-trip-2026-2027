import type { TripState, ZonePlace } from "../types";

export const OSAKA_VINTAGE_KEY = "optional-osaka-vintage-2026-12-19-v1";

// Días factibles en Osaka:
// - 2026-12-26 (sáb): día más liviano de Osaka (5 actividades); termina en Nakanoshima Park (~1.9–2.5 km al norte).
// - 2026-12-28 (lun): recorrido directo por Shinsaibashi/Dotonbori (0.1–0.7 km de todas).
// - 2026-12-30 (mié): cierre en Namba/Sennichimae (0.2–1.1 km). KOMEHYO cierra habitualmente los miércoles.
// - 2026-12-31 (jue): bajada por Midosuji -> Amerikamura -> Rikuro (0.4–1.1 km); confirmar horario especial de Nochevieja.
export const OSAKA_VINTAGE_DAYS = [
  "2026-12-26",
  "2026-12-28",
  "2026-12-30",
  "2026-12-31",
];

type VintageShop = {
  id: string;
  title: string;
  address: string;
  lat: number;
  lon: number;
  station: string;
  url: string;
  hours: string;
  note: string;
  regularClosedWeekday?: number; // 0=dom .. 3=mié .. 6=sáb
  regularClosedLabel?: string;
  holiday: string;
};

export const OSAKA_VINTAGE_SHOPS: VintageShop[] = [
  {
    id: "komehyo-shinsaibashi",
    title: "KOMEHYO Shinsaibashi",
    address:
      "1 Chome-5-31 Shinsaibashisuji, Chuo Ward, Osaka, 542-0085, Japón (La Scene Bldg. 1F-3F)",
    lat: 34.6745,
    lon: 135.5015,
    station: "Shinsaibashi",
    url: "https://www.en.komehyo.co.jp/store/shinsaibashi",
    hours: "11:00–20:00 (cierra miércoles salvo festivo)",
    regularClosedWeekday: 3,
    regularClosedLabel: "miércoles",
    note: "Tienda de lujo de segunda mano (bolsos, relojes, joyería y moda) en 3 pisos.",
    holiday:
      "Cierra los miércoles (salvo festivo nacional). Confirmar horario especial de fin de año / Nochevieja antes de ir.",
  },
  {
    id: "okura-osaka-main",
    title: "OKURA Osaka Main Store",
    address:
      "2 Chome-5-3 Shinsaibashisuji, Chuo Ward, Osaka, 542-0085, Japón (1F)",
    lat: 34.6710,
    lon: 135.5013,
    station: "Shinsaibashi / Namba",
    url: "https://ec.wb-ookura.com/",
    hours: "11:00–21:00 (todos los días)",
    note: "Tienda principal de bolsos, relojes y accesorios de lujo de segunda mano en Shinsaibashisuji.",
    holiday:
      "Abre todo el año salvo el 1 de enero. Confirmar posible cierre anticipado el 31 dic.",
  },
  {
    id: "okura-shinsaibashi-hermes",
    title: "OKURA Shinsaibashi Hermes Bag & Gold Store",
    address:
      "1 Chome-5-30 Shinsaibashisuji, Chuo Ward, Osaka, 542-0085, Japón (THE ATRiUM 1F)",
    lat: 34.6746,
    lon: 135.5013,
    station: "Shinsaibashi",
    url: "https://ec.wb-ookura.com/",
    hours: "11:00–21:00 (todos los días)",
    note: "Especializada en bolsos Hermès y oro; justo frente a KOMEHYO Shinsaibashi.",
    holiday:
      "Horario habitual diario; confirmar posible cierre anticipado el 31 dic.",
  },
  {
    id: "kindal-minamisenba",
    title: "kindal minamisenba second hand store",
    address:
      "4 Chome-13-21 Minamisenba, Chuo Ward, Osaka, 542-0081, Japón (Katayama Bldg. 1F-2F)",
    lat: 34.6762,
    lon: 135.4986,
    station: "Shinsaibashi / Yotsubashi",
    url: "https://www.kind.co.jp/minamisenba/",
    hours: "11:00–20:00 (todos los días)",
    note: "Ropa de diseñador, calzado y bolsos de segunda mano en Minamisenba.",
    holiday:
      "Horario habitual diario; confirmar posible horario reducido el 31 dic.",
  },
  {
    id: "luca-vintage",
    title: "LUCA VINTAGE",
    address:
      "5-31 Souemoncho, Chuo Ward, Osaka, 542-0084, Japón (Wako 1F F)",
    lat: 34.6693,
    lon: 135.5037,
    station: "Namba / Nipponbashi",
    url: "https://luca-vintage.com/",
    hours: "13:00–22:00 (todos los días)",
    note: "Boutique vintage junto a Dotonbori/Souemoncho; útil para pasar incluso al final de la tarde o de noche.",
    holiday:
      "Abre desde la 13:00 hasta las 22:00 habitualmente; confirmar horario especial el 31 dic.",
  },
];

export function osakaVintageHolidayNoteForDay(place: ZonePlace, dayId: string): string {
  const shop = OSAKA_VINTAGE_SHOPS.find(
    (item) => place.id === `osaka-vintage-option-${item.id}`,
  );
  if (!shop) return place.holidayNote;
  const weekday = new Date(`${dayId}T12:00:00Z`).getUTCDay();
  const prefixes: string[] = [];
  if (shop.regularClosedWeekday === weekday) {
    prefixes.push(
      `CERRADO el ${dayId.slice(8)}/${dayId.slice(5, 7)} (${shop.regularClosedLabel}). Preferir 26, 28 o 31 dic.`,
    );
  }
  if (dayId === "2026-12-31") {
    prefixes.push(
      "Nochevieja (31 dic): confirmar horario especial / posible cierre anticipado antes de ir.",
    );
  }
  if (dayId === "2026-12-26") {
    prefixes.push(
      "Día más liviano en Osaka (5 actividades): desde Nakanoshima Park son ~10 min en metro / 2 km al sur.",
    );
  }
  if (dayId === "2026-12-30" && shop.regularClosedWeekday !== weekday) {
    prefixes.push(
      "Queda cerca de Namba/Sennichimae (tras Round1 / Takoyaki Wanaka).",
    );
  }
  return prefixes.length ? `${prefixes.join(" ")} ${place.holidayNote}` : place.holidayNote;
}

export function osakaVintageSuggestionPlaces(): ZonePlace[] {
  return OSAKA_VINTAGE_SHOPS.map((shop, index) => ({
    id: `osaka-vintage-option-${shop.id}`,
    zoneId: "osaka-minami",
    title: shop.title,
    description: `${shop.note} Dirección: ${shop.address}`,
    category: "shopping",
    subCategory: "Segunda mano y lujo",
    priorityRank: "niche",
    lat: shop.lat,
    lon: shop.lon,
    address: shop.address,
    nearestStation: shop.station,
    estimatedDurationMinutes: 35,
    priceScope: "variable",
    priceOriginal: null,
    priceLabel: "Compra opcional · precio según pieza · sin gasto registrado",
    reservationRequired: false,
    openingHours: shop.hours,
    holidayNote: `${shop.holiday} Verificado 19 dic 2026.`,
    officialUrl: shop.url,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.title} ${shop.address}`)}`,
    sourceIds: [`source-osaka-vintage-${shop.id}`],
    ratingContext: "Ubicación y horario habitual verificados; inventario rotativo",
    seasonalFit:
      "Opcional en Shinsaibashi/Minamisenba/Dotonbori; sugerida el 26 (día más liviano), 28, 30 y 31 dic.",
    selected: false,
    suggestedDayId: OSAKA_VINTAGE_DAYS[0],
    suggestionDayIds: OSAKA_VINTAGE_DAYS,
    order: 4000 + index,
  }));
}

/** Catalogue only: never select activities, change bookings, or create a purchase. */
export function applyOsakaVintageShopping2026(input: TripState): TripState {
  if (input.notes?.[OSAKA_VINTAGE_KEY]) return input;
  const state = structuredClone(input);
  for (const place of osakaVintageSuggestionPlaces()) {
    if (
      !state.zonePlaces.some((item) => item.id === place.id) &&
      !state.removedItems.some((item) => item.id === place.id)
    ) {
      state.zonePlaces.push(place);
    }
    const shop = OSAKA_VINTAGE_SHOPS.find(
      (item) => place.id === `osaka-vintage-option-${item.id}`,
    )!;
    const sourceId = place.sourceIds[0];
    if (!state.sources.some((source) => source.id === sourceId)) {
      state.sources.push({
        id: sourceId,
        type: "official",
        handle: shop.title,
        url: shop.url,
        note: `Dirección y coordenadas aportadas por el usuario; horario habitual verificado 19 dic 2026. ${shop.note}`,
        used: OSAKA_VINTAGE_DAYS,
        associatedActivityIds: [],
      });
    }
  }
  state.notes = {
    ...state.notes,
    [OSAKA_VINTAGE_KEY]:
      "Cinco tiendas opcionales de segunda mano/lujo en Osaka (Shinsaibashi, Minamisenba, Souemoncho). Sugeridas en los días factibles: 26, 28, 30 y 31 dic; ninguna seleccionada ni comprada. Aviso de cierre miércoles para KOMEHYO y precaución Nochevieja el 31 dic.",
  };
  return state;
}
