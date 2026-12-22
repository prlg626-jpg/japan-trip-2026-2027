import type { TripState, ZonePlace } from "../types";

export const TOKYO_VINTAGE_KEY = "optional-tokyo-vintage-2026-12-19-v1";

type TokyoVintageShop = {
  id: string;
  title: string;
  zoneId: string;
  days: string[];
  address: string;
  lat: number;
  lon: number;
  station: string;
  url: string;
  hours: string;
  note: string;
  holiday: string;
  confirmAppointment?: boolean;
};

const GINZA_DAYS = ["2027-01-02", "2027-01-07", "2027-01-08"];
const SHIBUYA_DAYS = ["2027-01-05", "2027-01-07"];
const KOENJI_DAYS = ["2027-01-06"];
const UENO_DAYS = ["2027-01-03", "2027-01-06", "2027-01-08"];

export const TOKYO_VINTAGE_SHOPS: TokyoVintageShop[] = [
  {
    id: "daikokuya-ginza",
    title: "Daikokuya Ginza",
    zoneId: "tokyo-ginza-central",
    days: GINZA_DAYS,
    address: "5 Chome-4-15 Ginza, Chuo City, Tokyo 104-0061, Japón",
    lat: 35.6725,
    lon: 139.7634,
    station: "Ginza",
    url: "https://www.daikokuya-hannou.com/ginza/",
    hours: "11:00–19:00 (todos los días)",
    note: "Segunda mano de lujo (bolsos, relojes y accesorios). Muy cerca de Onitsuka Tiger Red (2 ene) y Ginza Sony Park (8 ene).",
    holiday:
      "Abre todo el año salvo cierres ocasionales de inventario o festivos de Año Nuevo; confirmar antes de ir.",
  },
  {
    id: "kindal-ginza",
    title: "kindal ginza second hand store",
    zoneId: "tokyo-ginza-central",
    days: GINZA_DAYS,
    address:
      "5 Chome-9-15 Ginza, Chuo City, Tokyo 104-0061, Japón (Ginza Seigetsudo Bldg. 1F-3F)",
    lat: 35.6708,
    lon: 139.7647,
    station: "Ginza / Higashi-ginza",
    url: "https://www.kind.co.jp/en/",
    hours: "10:00–20:00 (todos los días)",
    note: "Tres pisos de moda de diseñador, bolsos y accesorios de segunda mano. A pasos de Ginza Kagari (2 ene) y Ginza Sony Park (8 ene).",
    holiday:
      "Horario habitual diario; confirmar posible horario especial de Año Nuevo en la web oficial.",
  },
  {
    id: "okura-shibuya-center-gai",
    title: "OKURA Shibuya Center-gai",
    zoneId: "tokyo-shibuya-aoyama",
    days: SHIBUYA_DAYS,
    address:
      "24-4 Udagawacho, Shibuya, Tokyo 150-0042, Japón (1～4F)",
    lat: 35.6606,
    lon: 139.6992,
    station: "Shibuya",
    url: "https://www.wb-ookura.com/",
    hours: "12:00–21:00 (cierra 1 ene)",
    note: "Cuatro pisos de bolsos, relojes y lujo de segunda mano en Center-gai. A ~160 m de Shibuya PARCO y del cruce de Shibuya.",
    holiday: "Cierra solo el 1 de enero. Abierta en horario habitual salvo aviso especial.",
  },
  {
    id: "atlantis-vintage-tokyo",
    title: "Atlantis Vintage Tokyo",
    zoneId: "tokyo-shinjuku-nakano",
    days: KOENJI_DAYS,
    address:
      "4 Chome-25-3 Koenjiminami, Suginami City, Tokyo 166-0003, Japón (Konan Bldg. 1F)",
    lat: 35.7048,
    lon: 139.6497,
    station: "Koenji (1 parada desde Nakano)",
    url: "https://atlantisvintagetokyo.com/",
    hours: "11:00–19:00 (todos los días)",
    note: "Boutique vintage de lujo en Koenji. A 1 parada en JR Chuo-Sobu desde Nakano Broadway (~1,5 km).",
    holiday:
      "Horario habitual 11:00–19:00; confirmar horario especial de principios de enero antes de ir.",
  },
  {
    id: "japan-luxury-christian-carlos",
    title: "Japan Luxury by Christian Carlos",
    zoneId: "tokyo-ueno-asakusa",
    days: UENO_DAYS,
    address:
      "1 Chome-20-1 Ueno, Taito City, Tokyo 110-0005, Japón (Ueno 1-chome Bldg. 4F)",
    lat: 35.7077,
    lon: 139.7725,
    station: "Ueno / Ueno-hirokoji",
    url: "https://japanluxurybycc.com/",
    hours: "Lun 10:30–15:30 · Mar–Sáb 11:00–19:00 · Dom 11:00–17:30",
    note: "Showroom en piso 4 de artículos de lujo de segunda mano en Ueno. A ~270 m de Ameyoko (3 ene) y ~320 m de la Iglesia IDMJI (ahora viernes 8 ene 19:00). Conviene escribir antes para confirmar atención sin cita.",
    holiday:
      "Confirmar apertura pos-Año Nuevo y si requieren cita previa antes de subir al showroom (jlcctokyooffice@gmail.com).",
    confirmAppointment: true,
  },
];

export function tokyoVintageHolidayNoteForDay(place: ZonePlace, dayId: string): string {
  const shop = TOKYO_VINTAGE_SHOPS.find(
    (item) => place.id === `tokyo-vintage-option-${item.id}`,
  );
  if (!shop) return place.holidayNote;
  const notes: string[] = [];
  if (dayId === "2027-01-02") {
    notes.push(
      "2 ene (Año Nuevo): confirmar apertura especial de esta tienda antes de ir.",
    );
  }
  if (dayId === "2027-01-03" && shop.id === "japan-luxury-christian-carlos") {
    notes.push(
      "Domingo: cierra más temprano (11:00–17:30). Confirmar apertura del 3 ene y atención sin cita.",
    );
  }
  if (dayId === "2027-01-06" && shop.id === "japan-luxury-christian-carlos") {
    notes.push(
      "Día con 11 actividades: desvío opcional desde Asakusa (2,2 km) si prefieren pasar camino a Shinjuku.",
    );
  }
  if (dayId === "2027-01-06" && shop.id === "atlantis-vintage-tokyo") {
    notes.push(
      "Fácil al final del día desde Nakano Broadway (1 parada en JR Chuo-Sobu hasta Koenji); ojo cierra 19:00.",
    );
  }
  if (dayId === "2027-01-07") {
    notes.push(
      shop.zoneId === "tokyo-ginza-central"
        ? "Alternativa opcional de regalo en Ginza (implica traslado); conservar citas de jeans, spa y cena."
        : "Alternativa opcional de regalo cerca de Omotesando/Shibuya (~1,2 km del spa); conservar citas confirmadas.",
    );
  }
  if (dayId === "2027-01-08" && shop.id === "japan-luxury-christian-carlos") {
    notes.push(
      "Día más despejado (7 actividades): a 2 paradas en línea Ginza desde Nihonbashi Nishikawa.",
    );
  }
  if (dayId === "2027-01-08" && shop.zoneId === "tokyo-ginza-central") {
    notes.push(
      "Día más despejado en Ginza (7 actividades): queda junto a Ginza Sony Park y Ginza Itoya.",
    );
  }
  return notes.length ? `${notes.join(" ")} ${place.holidayNote}` : place.holidayNote;
}

export function tokyoVintageSuggestionPlaces(): ZonePlace[] {
  return TOKYO_VINTAGE_SHOPS.map((shop, index) => ({
    id: `tokyo-vintage-option-${shop.id}`,
    zoneId: shop.zoneId,
    title: shop.title,
    description: `${shop.note} Dirección: ${shop.address}`,
    category: "shopping",
    subCategory: "Segunda mano y lujo",
    priorityRank: "niche",
    lat: shop.lat,
    lon: shop.lon,
    address: shop.address,
    nearestStation: shop.station,
    estimatedDurationMinutes: 40,
    priceScope: "variable",
    priceOriginal: null,
    priceLabel: "Compra opcional · precio según pieza · sin gasto registrado",
    reservationRequired: Boolean(shop.confirmAppointment),
    openingHours: shop.hours,
    holidayNote: `${shop.holiday} Verificado 19 dic 2026.`,
    officialUrl: shop.url,
    googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${shop.title} ${shop.address}`)}`,
    sourceIds: [`source-tokyo-vintage-${shop.id}`],
    ratingContext: "Ubicación y horario habitual verificados; inventario rotativo",
    seasonalFit:
      "Opcional en los días compatibles de Tokio; sin alterar reservas ni citas confirmadas.",
    selected: false,
    suggestedDayId: shop.days[0],
    suggestionDayIds: shop.days,
    order: 4100 + index,
  }));
}

/** Catalogue only: never select activities, change bookings, or create a purchase. */
export function applyTokyoVintageShopping2027(input: TripState): TripState {
  if (input.notes?.[TOKYO_VINTAGE_KEY]) return input;
  const state = structuredClone(input);
  for (const place of tokyoVintageSuggestionPlaces()) {
    if (
      !state.zonePlaces.some((item) => item.id === place.id) &&
      !state.removedItems.some((item) => item.id === place.id)
    ) {
      state.zonePlaces.push(place);
    }
    const shop = TOKYO_VINTAGE_SHOPS.find(
      (item) => place.id === `tokyo-vintage-option-${item.id}`,
    )!;
    const sourceId = place.sourceIds[0];
    if (!state.sources.some((source) => source.id === sourceId)) {
      state.sources.push({
        id: sourceId,
        type: "official",
        handle: shop.title,
        url: shop.url,
        note: `Dirección y coordenadas aportadas por el usuario; horario habitual verificado 19 dic 2026. ${shop.note}`,
        used: shop.days,
        associatedActivityIds: [],
      });
    }
  }
  state.notes = {
    ...state.notes,
    [TOKYO_VINTAGE_KEY]:
      "Cinco tiendas opcionales de segunda mano/lujo en Tokio (Ginza, Shibuya, Koenji, Ueno). Ninguna seleccionada ni comprada. Confirmar horarios de Año Nuevo y cita previa para el showroom de Ueno.",
  };
  return state;
}
