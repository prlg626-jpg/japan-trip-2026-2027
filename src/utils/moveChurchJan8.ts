import type { TripState } from "../types";

export const CHURCH_MOVED_JAN8_KEY = "church-moved-jan8-1900-2026-12-21-v1";

/** Moves the fixed IDMJI church visit from Sun Jan 3 11:00 to Fri Jan 8 19:00. */
export function applyChurchMoveJan8(input: TripState): { state: TripState; migrated: boolean } {
  const state = structuredClone(input);
  const church = state.activities.find((activity) => activity.id === "d3-church");
  const alreadyMoved =
    Boolean(input.notes?.[CHURCH_MOVED_JAN8_KEY]) &&
    (!church || (church.dayId === "2027-01-08" && church.start === "19:00"));

  if (alreadyMoved) {
    return { state: input, migrated: false };
  }

  if (church) {
    const jan8MaxOrder = state.activities
      .filter((activity) => activity.dayId === "2027-01-08" && activity.id !== "d3-church")
      .reduce((max, activity) => Math.max(max, activity.order ?? 0), -1);

    church.dayId = "2027-01-08";
    church.start = "19:00";
    church.end = "20:30";
    church.durationMinutes = 90;
    church.estimatedDurationMinutes = 90;
    church.recommendedVisitMinutes = 90;
    church.order = jan8MaxOrder + 1;
    church.fixed = true;
    church.priority = true;
    church.legacyStatus = "FIJO - Viernes 19:00";
    church.description =
      "Servicio IDMJI en Yushima el viernes 8 de enero a las 19:00. La hora de finalización 20:30 es solo estimada y editable.";
    church.note =
      "Cambio indicado: ya no es el domingo 3 sino el viernes 8 de enero a las 19:00. El fin 20:30 es solo un bloque de agenda estimado.";
  }

  for (const reservation of state.reservations) {
    if (reservation.activityId === "d3-church") {
      reservation.travelDate = "2027-01-08";
    }
  }

  const jan3 = state.days.find((day) => day.id === "2027-01-03");
  if (jan3) {
    jan3.activityIds = jan3.activityIds.filter((id) => id !== "d3-church");
    jan3.title = "Yushima / Ueno / Asakusa";
    jan3.summary =
      "Día libre y flexible por Ueno, Ameyoko, Kappabashi y Asakusa (la iglesia se movió al viernes 8 a las 19:00).";
    jan3.routeNote =
      "Tokyu Stay Shimbashi → Ueno / Ameyoko → Kappabashi → Asakusa.";
    jan3.why =
      "Día cómodo para explorar Ueno y Asakusa sin la parada fija del domingo.";
    if (jan3.dayRoute) {
      jan3.dayRoute.text =
        "Tokyu Stay Shimbashi → Ueno / Ameyoko → Kappabashi → Asakusa.";
    }
  }

  const jan8 = state.days.find((day) => day.id === "2027-01-08");
  if (jan8) {
    if (!jan8.activityIds.includes("d3-church")) {
      jan8.activityIds = [...jan8.activityIds, "d3-church"];
    }
    jan8.title = "Toyosu → Ginza → Iglesia (19:00)";
    jan8.summary =
      "teamLab en Toyosu, paseo flexible por Ginza/Nihonbashi y cierre en la Iglesia IDMJI en Yushima a las 19:00.";
    jan8.routeNote =
      "Toyosu → Ginza / Nihonbashi → Yushima (Iglesia 19:00, ~10 min en línea Ginza desde Nihonbashi).";
    jan8.why =
      "Después de Toyosu y Ginza, subir hacia Yushima en la línea Ginza deja margen cómodo antes de las 19:00.";
    if (jan8.dayRoute) {
      jan8.dayRoute.text =
        "Shimbashi → teamLab Planets en Toyosu → Ginza / Nihonbashi → Iglesia IDMJI Yushima (19:00).";
    }
  }

  state.notes = {
    ...state.notes,
    [CHURCH_MOVED_JAN8_KEY]:
      "Iglesia IDMJI movida del domingo 3 ene 11:00 al viernes 8 ene 19:00 (20:30 estimado).",
  };

  return { state, migrated: true };
}
