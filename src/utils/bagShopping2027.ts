import type { TripState, ZonePlace } from "../types";

export const BAG_SHOPPING_KEY = "optional-bag-shops-2026-12-07-v1";
const GINZA = ["2027-01-02", "2027-01-07", "2027-01-08"];
const AOYAMA = ["2027-01-07", "2027-01-05"];
const MINAMI = ["2026-12-28", "2026-12-30", "2026-12-31"];
const VASIC = "https://www.vasic-newyork.jp/pages/stockists";
const HAMANO = "https://shop.hamanobag.com/column/shoplist/";
const HIROKO = "https://store.world.co.jp/real-store-search?br=BR709&page=1&pcf=1&pref=&qDisp=customtest&so=1%2C3";
const MATSUYA = "https://www.matsuyaginza.com/jp/ginza/floor";
const KYOTO = "https://salon.kyotoleather.com/";

type BagShop = {
  id: string; title: string; city: string; zoneId: string; days: string[];
  address: string; station: string; url: string; note: string; hours?: string;
  holiday?: string; closedDays?: string[]; holidayUrl?: string;
  reservation?: boolean; exactAddressPending?: boolean;
};

// Primary-source addresses checked 7 Dec 2026. No shop coordinates are guessed.
// Dates are suggestions only, never confirmed visits or opening guarantees.
export const BAG_SHOPS: BagShop[] = [
  { id: "vasic-shinsaibashi", title: "VASIC · Shinsaibashi PARCO 3F", city: "Osaka", zoneId: "osaka-minami", days: MINAMI, address: "1-8-3 Shinsaibashisuji, Chuo-ku, Osaka · Shinsaibashi PARCO 3F", station: "Shinsaibashi", url: VASIC, hours: "Habitual de PARCO: 10:00–20:00", note: "Bolsos VASIC. Combinar con PARCO y Pokémon Café; no requiere una visita independiente al barrio.", holiday: "Confirmar horario especial del 31 dic; no aplicar el horario habitual de PARCO a Nochevieja." },
  { id: "hamano-namba", title: "HAMANO · MARUSOU Namba", city: "Osaka", zoneId: "osaka-minami", days: MINAMI, address: "1-9-14 Namba, Chuo-ku, Osaka · Ebisubashisuji", station: "Namba", url: HAMANO, note: "Distribuidor MARUSOU / 丸宗: algunos productos HAMANO, no necesariamente toda la colección. Tercer miércoles cerrado; confirmar horario y existencias.", holiday: "Apertura del 31 dic y cierres de Año Nuevo pendientes de confirmar." },
  { id: "anteprima-ginza", title: "ANTEPRIMA · Ginza Mitsukoshi 3F", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "4-6-16 Ginza, Chuo-ku, Tokyo · Ginza Mitsukoshi 3F", station: "Ginza / Higashi-ginza", url: "https://en.anteprima.com/shop_list/detail/134", note: "ANTEPRIMA WIREBAG, en el mismo centro comercial de ART AQUARIUM. Surtido sujeto a existencias.", holiday: "Mitsukoshi anuncia venta de Año Nuevo desde el 2 ene 2027; confirmar horario especial y posibles filas antes de ir.", holidayUrl: "https://www.mistore.jp/shopping/feature/shops_f3/clearance_sp" },
  { id: "hiroko-ginza", title: "HIROKO HAYASHI · boutique Ginza", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "4-2-15 Ginza, Chuo-ku, Tokyo · Shimaya Mizuno Building 1F", station: "Ginza", url: HIROKO, hours: "Habitual publicado: 11:00–20:00", note: "Boutique de bolsos y carteras; alternativa a su punto de Matsuya.", holiday: "Apertura del 2 ene sin confirmar. El cierre de Matsuya no confirma el horario de esta boutique independiente." },
  { id: "hiroko-matsuya", title: "HIROKO HAYASHI · Matsuya Ginza 3F", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "3-6-1 Ginza, Chuo-ku, Tokyo · Matsuya Ginza 3F", station: "Ginza", url: HIROKO, note: "Segundo punto de la misma marca: elegir boutique o Matsuya según productos; no hace falta visitar ambos.", hours: "Habitual de Matsuya: 11:00–20:00; domingos / último festivo hasta 19:30", closedDays: ["2027-01-01", "2027-01-02"], holiday: "Matsuya cierra 1 y 2 ene 2027; reabre 3 ene 10:00–19:00. Alternativa para el regalo el 7 o el recorrido de Ginza el 8.", holidayUrl: MATSUYA },
  { id: "admj-matsuya", title: "A.D.M.J. · Matsuya Ginza 3F", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "3-6-1 Ginza, Chuo-ku, Tokyo · Matsuya Ginza 3F", station: "Ginza", url: "https://www.admj.co.jp/f/shoplist", note: "Bolsos y marroquinería A.D.M.J.; se puede combinar con HIROKO HAYASHI en la misma planta.", hours: "Habitual de Matsuya: 11:00–20:00; domingos / último festivo hasta 19:30", closedDays: ["2027-01-01", "2027-01-02"], holiday: "Matsuya cierra 1 y 2 ene 2027; reabre 3 ene 10:00–19:00. Preferir 7 u 8 ene.", holidayUrl: MATSUYA },
  { id: "yuhaku-ginza", title: "yuhaku Ginza · antes Ginza Gallery", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "3-10-7 Ginza, Chuo-ku, Tokyo · Ginza Kyoya Building 1F", station: "Higashi-ginza A8", url: "https://yuhaku.co.jp/pages/store", note: "Tienda de cuero teñido a mano. La ficha actual la llama Ginza Honten. Solo tarjetas / pagos sin efectivo.", hours: "11:00–19:00; laborables cierra 13:00–14:00", holiday: "Publica cierre de Año Nuevo sin fechas concretas verificadas para 2027. No asumir apertura el 2 ene; confirmar antes. El 7 evitar 13:00–14:00." },
  { id: "hamano-ginza", title: "HAMANO · Ginza Yamatoya · Ginza Nine 2", city: "Tokyo", zoneId: "tokyo-ginza-central", days: GINZA, address: "8-7 Ginza, Chuo-ku, Tokyo · Ginza Nine edificio 2, 1F", station: "Shimbashi / Ginza", url: HAMANO, note: "Distribuidor Ginza Yamatoya: confirmar modelos HAMANO disponibles. Cerca del sector Shimbashi al sur de Ginza.", holiday: "La ficha de Ginza publica cierre anual del 31 dic al 3 ene: el 2 ene no contar con esta visita; reconfirmar calendario 2027 con la tienda. Alternativa 7 u 8 ene.", closedDays: ["2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"], holidayUrl: "https://www.ginza.jp/shop/page/21" },
  { id: "kyoto-leather-aoyama", title: "KYOTO Leather Salon · Minami-Aoyama", city: "Tokyo", zoneId: "tokyo-shibuya-aoyama", days: AOYAMA, address: "Minami-Aoyama, Minato-ku, Tokyo · dirección exacta por confirmar con el salón", station: "Aoyama / Omotesando · acceso exacto por confirmar", url: KYOTO, reservation: true, exactAddressPending: true, note: "Showroom inaugurado el 1 nov 2026. La web pide consultar los detalles de dirección. Coordinar visita, dirección y disponibilidad antes de ir; no se ha hecho reserva. Opción de regalo el 7, sin mover jeans ni spa.", hours: "Consultar cita y horario con el salón", holiday: "Apertura del 5 / 7 ene y condiciones de visita pendientes de confirmar." },
  { id: "motherhouse-ginza", title: "MOTHERHOUSE · Ginza", city: "Tokyo", zoneId: "tokyo-ginza-central", days: ["2027-01-07", "2027-01-08", "2027-01-02"], address: "3-8-10 Ginza, Chuo-ku, Tokyo · Ginza Asahi Building 1F", station: "Higashi-ginza A8", url: "https://motherhouse.pro/blogs/shop-list/ginza", hours: "10:30–20:00; domingo hasta 19:00", note: "Bolsos y accesorios para el regalo. Publica envoltura especial y grabado de etiquetas de cuero de pago; consultar existencias y precio.", closedDays: ["2026-12-31", "2027-01-01", "2027-01-02"], holiday: "Cierre anunciado 31 dic 2026 y 1–2 ene 2027. Para el cumpleaños, opción el 7 ene.", holidayUrl: "https://motherhouse.pro/blogs/shop-list/ginza" },
  { id: "vasic-aoyama", title: "VASIC · Aoyama flagship", city: "Tokyo", zoneId: "tokyo-shibuya-aoyama", days: AOYAMA, address: "5-2-15 Minami-Aoyama, Minato-ku, Tokyo · B1F", station: "Omotesando", url: VASIC, hours: "Lun–vie 12:00–20:00; sáb 11:00–20:00; dom/festivos 11:00–19:00", note: "Boutique VASIC Aoyama; combinar con Omotesando y el spa, siempre respetando las citas confirmadas.", holiday: "Calendario 2026–2027 pendiente de confirmar; no extrapolar el anuncio del Año Nuevo anterior. El 5 y el 7 son días laborables: horario habitual desde las 12:00." },
];

export const BAG_RESEARCH = [
  { title: "ACAMAL · tienda física pendiente", why: "Marca seleccionada para bolsos y marroquinería. No se confirmó una tienda física vigente: sin dirección, pin ni día asignado. El dato histórico de tiendas en Omotesando no acredita una sucursal actual.", url: "https://acamal.com/pages/about" },
];

export function bagHolidayNoteForDay(place: ZonePlace, dayId: string): string {
  const shop = BAG_SHOPS.find(s => place.id === `bag-option-${s.id}`);
  const closed = shop?.closedDays?.includes(dayId);
  return (closed ? `CERRADO el ${dayId.slice(8)}/${dayId.slice(5,7)}. No planear una compra ese día. ` : "") + place.holidayNote;
}

export function bagSuggestionPlaces(): ZonePlace[] {
  return BAG_SHOPS.map((shop, index) => ({
    id: `bag-option-${shop.id}`, zoneId: shop.zoneId, title: shop.title,
    description: `${shop.note} Dirección: ${shop.address}`, category: "shopping", subCategory: "Bolsos y marroquinería",
    priorityRank: "niche", lat: null, lon: null, address: shop.address, nearestStation: shop.station,
    estimatedDurationMinutes: 30, priceScope: "variable", priceOriginal: null,
    priceLabel: "Compra opcional · precio según producto · sin gasto registrado",
    reservationRequired: Boolean(shop.reservation), openingHours: shop.hours ?? "Consultar horario oficial",
    holidayNote: `${shop.holiday ?? "Confirmar horario especial de Año Nuevo y existencias."} Verificado 7 dic 2026.`,
    officialUrl: shop.url,
    googleMapsUrl: shop.exactAddressPending ? "" : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(shop.title + " " + shop.address)}`,
    sourceIds: [`source-bags-${shop.id}`, ...(shop.holidayUrl ? [`source-bags-holiday-${shop.id}`] : [])],
    ratingContext: "Ubicación / distribuidor verificados en fuente oficial",
    seasonalFit: "Opcional; solo si queda tiempo. El 7 ene, alternativa de regalo sin cambiar jeans, spa ni cena.",
    selected: false, suggestedDayId: shop.days[0] ?? null, suggestionDayIds: shop.days, order: 2000 + index,
  }));
}

/** Catalogue only: never select activities, change bookings, or create a purchase. */
export function applyBagShopping2027(input: TripState): TripState {
  if (input.notes?.[BAG_SHOPPING_KEY]) return input;
  const state = structuredClone(input);
  for (const place of bagSuggestionPlaces()) {
    if (!state.zonePlaces.some(p => p.id === place.id) && !state.removedItems.some(r => r.id === place.id)) state.zonePlaces.push(place);
    const shop = BAG_SHOPS.find(s => place.id === `bag-option-${s.id}`)!;
    const sources = [{ id: place.sourceIds[0], type: "official", handle: shop.title, url: shop.url, note: "Ubicación y condición de distribuidor consultadas 7 dic 2026. " + shop.note, used: shop.days, associatedActivityIds: [] as string[] }];
    if (shop.holidayUrl) sources.push({ id: `source-bags-holiday-${shop.id}`, type: "official", handle: `${shop.title} · apertura de Año Nuevo`, url: shop.holidayUrl, note: shop.holiday ?? "Confirmar horario especial", used: shop.days, associatedActivityIds: [] });
    for (const source of sources) if (!state.sources.some(s => s.id === source.id)) state.sources.push(source);
  }
  for (const item of BAG_RESEARCH) if (!state.research.some(r => r.title === item.title)) state.research.push(item);
  state.notes = { ...state.notes, [BAG_SHOPPING_KEY]: "Tiendas de bolsos opcionales. Ninguna seleccionada ni comprada. Cierres de Año Nuevo visibles; Kioto descartado por el usuario. KYOTO Leather se ofrece en Minami-Aoyama, Tokio; ACAMAL sin local físico confirmado." };
  return state;
}
