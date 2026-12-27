import { useEffect, useMemo, useState } from "react";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  CalendarDays,
  Check,
  Cloud,
  CloudOff,
  Coins,
  Download,
  Edit3,
  ExternalLink,
  GripVertical,
  Home,
  Library,
  LogIn,
  LogOut,
  Map as MapIcon,
  MapPin,
  MoreHorizontal,
  Navigation,
  Plus,
  RefreshCw,
  Route,
  Upload,
} from "lucide-react";
import {
  checkForAppUpdate,
  formatOfflineTimestamp,
  saveOfflineCopy,
} from "./utils/offlineMode";
import {
  deleteQrPass,
  exportQrVaultJson,
  listQrPasses,
  parseQrVaultImport,
  saveQrPass,
  saveQrPassesBatch,
  type QrPass,
} from "./utils/qrVault";
import { QrSection, QrZoomModal } from "./components/QrSection";
import { ActivityEditor } from "./components/ActivityEditor";
import { HotelEditor } from "./components/HotelEditor";
import { PurchaseComparison } from "./components/PurchaseComparison";
import { FASHION_RESEARCH } from "./utils/fashionShopping2027";
import { BookingReview } from "./components/BookingReview";
import { HotelLinkCard } from "./components/HotelLinkCard";
import { ZoneExplorer } from "./components/ZoneExplorer";
import { MealRecommendationCard } from "./components/MealRecommendationCard";
import { mealRecommendationFor } from "./utils/mealRecommendations";
import { RouteSummary } from "./components/RouteSummary";
import { RyokanComparison } from "./components/RyokanComparison";
import { DocumentsScreen } from "./components/DocumentsScreen";
import { MapView } from "./components/MapView";
import { OnTheGoScreen } from "./components/OnTheGoScreen";
import { blankPurchase, PurchaseEditor } from "./components/PurchaseEditor";
import { ReservationEditor } from "./components/ReservationEditor";
import { useFirebaseSync } from "./hooks/useFirebaseSync";
import { useTripStore } from "./hooks/useTripStore";
import type { Activity, Hotel, Purchase, Reservation, TripDay } from "./types";
import { activityEstimate, calculateBudget, formatCOP, formatMoney, hotelExpectedCOP } from "./utils/money";
import {
  candidateZonePlacesForDay,
  estimatedDayMinutes,
  visualGroupForActivity,
  type VisualGroup,
} from "./utils/itineraryIntelligence";
import { mealSlotLabel } from "./utils/mealSlots";
import { selectedBookableReservations } from "./utils/reservations";
import {
  activeActivitiesForDay,
  activitiesForDay,
  cityClass,
  countdownLabel,
  getHotelForDay,
  nextActivityForDay,
  nextTravelDay,
  sortedDays,
  statusLabel,
} from "./utils/trip";
import { buildDayRoute } from "./utils/route";
import { documentSummary } from "./utils/documents";
import { normalizeActivityV7 } from "./utils/migration";
import { BAG_RESEARCH } from "./utils/bagShopping2027";
import { addApprovedPopups, popupPlanPending } from "./utils/approvedPopups2026";
import "./styles.css";

type Tab = "go" | "today" | "trip" | "map" | "money" | "more";

const navItems: Array<{ id: Tab; label: string; icon: typeof Home }> = [
  { id: "today", label: "Hoy", icon: Home },
  { id: "trip", label: "Viaje", icon: CalendarDays },
  { id: "map", label: "Mapa", icon: MapIcon },
  { id: "money", label: "Dinero", icon: Coins },
  { id: "more", label: "Más", icon: MoreHorizontal },
];

function emptyActivity(dayId: string, order: number): Activity {
  return normalizeActivityV7({
    id: `act-${Date.now()}`,
    dayId,
    order,
    title: "Nueva actividad",
    category: "experience",
    displayMode: "flex-list",
    priceScope: "unknown",
  });
}

function SyncPill({
  status,
  configured,
  message,
  verifiedAt,
}: {
  status: string;
  configured: boolean;
  message: string;
  verifiedAt?: string | null;
}) {
  const Icon = configured ? (status === "offline" ? CloudOff : Cloud) : CloudOff;
  const label = !configured
    ? "Local"
    : status === "syncing"
      ? "Guardando…"
      : status === "verified"
        ? "Nube verificada"
        : status === "online"
          ? "Online"
          : status === "offline"
            ? "Sin conexión"
            : "Revisar sync";
  return (
    <span className={`syncPill ${status}`}>
      <Icon size={15} />
      {label}
      {message ? <small>{message}</small> : null}
      {status === "verified" && verifiedAt ? (
        <small>
          Verificado {new Date(verifiedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
        </small>
      ) : null}
    </span>
  );
}

function StatCard({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className={`statCard ${tone ?? ""}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function reservationDurationMinutes(activity?: Activity) {
  if (!activity) return 0;
  const known =
    activity.estimatedDurationMinutes ??
    activity.recommendedVisitMinutes ??
    activity.durationMinutes;
  if (known && known > 0) return known;

  if (/^\d{2}:\d{2}$/.test(activity.start) && /^\d{2}:\d{2}$/.test(activity.end)) {
    const [startHour, startMinute] = activity.start.split(":").map(Number);
    const [endHour, endMinute] = activity.end.split(":").map(Number);
    const minutes = endHour * 60 + endMinute - (startHour * 60 + startMinute);
    if (minutes > 0) return minutes;
  }

  return 0;
}

function compactDuration(minutes: number) {
  if (!minutes) return "";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `≈ ${rest} min`;
  return rest ? `≈ ${hours} h ${rest} min` : `≈ ${hours} h`;
}

function bookingCountdown(date?: string) {
  if (!date) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  const diff = Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
  if (diff < 0) return "Ya deberías revisarlo";
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  return `Faltan ${diff} días`;
}

function bookingUrgencyClass(date?: string, confidence?: Reservation["bookingConfidence"]) {
  if (confidence === "available") return "available";
  if (!date) return "unknown";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  const diff = Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
  if (diff <= 0) return "available";
  if (diff <= 7) return "soon";
  return "future";
}

const visualGroupLabels: Record<VisualGroup, string> = {
  activity: "Actividad",
  shopping: "Compras",
  culture: "Cultura / paseo",
  food: "Comida",
  travel: "Viaje",
};

function dayLoadLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (!hours) return `≈ ${remainder} min`;
  if (!remainder) return `≈ ${hours} h`;
  return `≈ ${hours} h ${remainder} min`;
}

function SortableActivityCard({
  activity,
  day,
  days,
  dayActivities,
  estimate,
  onEdit,
  onToggle,
  onComplete,
  onMove,
  onReorder,
  ordinal,
  qrPasses,
  onAddQr,
  onDeleteQr,
  onZoomQr,
}: {
  activity: Activity;
  day: TripDay;
  days: TripDay[];
  dayActivities: Activity[];
  estimate: number;
  onEdit: (activity: Activity) => void;
  onToggle: (activity: Activity) => void;
  onComplete: (activity: Activity) => void;
  onMove: (activityId: string, dayId: string) => void;
  onReorder: (activityId: string, overId: string) => void;
  ordinal?: number;
  qrPasses: QrPass[];
  onAddQr: (pass: QrPass) => void;
  onDeleteQr: (id: string) => void;
  onZoomQr: (pass: QrPass) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: activity.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  const mapsUrl = activity.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.place)}`;
  const recommendation = mealRecommendationFor(activity);
  const hasDetails = Boolean(
    qrPasses.length ||
    activity.description ||
    recommendation ||
    activity.priceLabel ||
    activity.holidayNote ||
    (activity.note && activity.note !== activity.description),
  );

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`activityCard category-${activity.category} visual-${visualGroupForActivity(activity)} ${activity.included ? "" : "inactive"} ${isDragging ? "dragging" : ""}`}
    >
      <button className="dragHandle" type="button" {...attributes} {...listeners} aria-label="Arrastrar">
        <GripVertical size={18} />
      </button>
      {activity.included && ordinal ? <span className="activityOrdinal">{ordinal}</span> : null}
      <div className="activityTime">
        <strong>{activity.start || (activity.displayMode === "flex-list" ? "Flexible" : "--:--")}</strong>
        <span>{activity.end || ""}</span>
      </div>
      <div className="activityMain">
        <div className="activityTitleRow">
          <div>
            <h4>{activity.title}</h4>
            <p className="activityPlaceLine">{activity.place}</p>
          </div>
          <button className="iconButton" type="button" onClick={() => onEdit(activity)} aria-label="Editar">
            <Edit3 size={17} />
          </button>
        </div>
        <div className="badgeRow">
          <span className={`statusBadge ${activity.status}`}>{statusLabel(activity.status)}</span>
          <span>{visualGroupLabels[visualGroupForActivity(activity)]}</span>
          {activity.mealSlot ? <span className="mealBadge">{mealSlotLabel(activity.mealSlot)}</span> : null}
          {activity.priority ? <span className="warm">prioridad</span> : null}
          {activity.fixed ? <span className="cool">fija</span> : null}
          {estimate > 0 ? <span>{formatCOP(estimate)}</span> : null}
          {activity.holidayNote ? <span className="warm">⚠ Aviso</span> : null}
          {recommendation ? <span className="mealBadge">🍽 Sugerencia</span> : null}
          {qrPasses.length ? <span className="cool">QR ({qrPasses.length})</span> : null}
        </div>
        <div className="actionRow">
          <a className="chipButton" href={mapsUrl} target="_blank" rel="noreferrer">
            <MapPin size={15} />
            Maps
          </a>
          {activity.bookingUrl ? (
            <a className="chipButton" href={activity.bookingUrl} target="_blank" rel="noreferrer">
              <ExternalLink size={15} />
              Reserva
            </a>
          ) : null}
          <button className="chipButton" type="button" onClick={() => onComplete(activity)}>
            <Check size={15} />
            Completar
          </button>
        </div>
        <details className="cardDetails">
          <summary>{qrPasses.length ? `Ver detalles y QR (${qrPasses.length})` : hasDetails ? "Ver detalles y mover" : "Opciones y mover"}</summary>
          <div className="cardDetailsBody">
            <QrSection
              activityId={activity.id}
              activityTitle={activity.title}
              passes={qrPasses}
              onAdd={onAddQr}
              onDelete={onDeleteQr}
              onZoom={onZoomQr}
            />
            {activity.description ? <p className="activityDescription">{activity.description}</p> : null}
            <MealRecommendationCard recommendation={recommendation} />
            {activity.priceLabel ? <p className="priceScopeText">{activity.priceLabel}{activity.priceDynamic ? " · precio dinámico" : ""}</p> : null}
            {activity.holidayNote ? <p className="warningText">⚠ {activity.holidayNote}</p> : null}
            {activity.note && activity.note !== activity.description ? <p className="noteText">{activity.note}</p> : null}
            <div className="actionRow">
              <button className="chipButton" type="button" onClick={() => onToggle(activity)}>
                {activity.included ? "Desactivar" : "Activar"}
              </button>
            </div>
            <div className="moveControls">
              <select value={activity.dayId} onChange={(event) => onMove(activity.id, event.target.value)}>
                {days.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.label} · {item.city}
                  </option>
                ))}
              </select>
              <select onChange={(event) => event.target.value && onReorder(activity.id, event.target.value)} value="">
                <option value="">Orden en {day.label}</option>
                {dayActivities
                  .filter((item) => item.id !== activity.id)
                  .map((item) => (
                  <option value={item.id} key={item.id}>
                    Antes de {item.start || item.title}
                  </option>
                  ))}
              </select>
            </div>
          </div>
        </details>
      </div>
    </article>
  );
}

function ActivityCard({
  activity,
  estimate,
  onEdit,
}: {
  activity: Activity;
  estimate: number;
  onEdit: (activity: Activity) => void;
}) {
  const mapsUrl = activity.googleMapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activity.place)}`;
  return (
    <article className={`miniActivity visual-${visualGroupForActivity(activity)} ${activity.included ? "" : "inactive"}`}>
      <div>
        <time>{activity.start || "--:--"}</time>
        <h4>{activity.title}</h4>
        <p>{activity.place}</p>
      </div>
      <div className="miniActions">
        {estimate > 0 ? <span>{formatCOP(estimate)}</span> : null}
        <a href={mapsUrl} target="_blank" rel="noreferrer" aria-label="Maps">
          <MapPin size={16} />
        </a>
        <button type="button" onClick={() => onEdit(activity)} aria-label="Editar">
          <Edit3 size={16} />
        </button>
      </div>
    </article>
  );
}

function App() {
  const store = useTripStore();
  const { state } = store;
  const sync = useFirebaseSync(state, store.replaceState, store.loadedFromLocal);
  const days = useMemo(() => sortedDays(state), [state]);
  const initialDay = useMemo(() => nextTravelDay(state), [state]);
  const [tab, setTab] = useState<Tab>("trip");
  const [selectedDayId, setSelectedDayId] = useState(initialDay.id);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  const [editingPurchase, setEditingPurchase] = useState<Purchase | null>(null);
  const [editingReservation, setEditingReservation] = useState<Reservation | null>(null);
  const [moreView, setMoreView] = useState<"home" | "documents" | "readiness">("home");
  const [offlineBusy, setOfflineBusy] = useState(false);
  const [offlineFeedback, setOfflineFeedback] = useState("");
  const [updateReady, setUpdateReady] = useState(false);
  const [qrPasses, setQrPasses] = useState<QrPass[]>([]);
  const [zoomQr, setZoomQr] = useState<QrPass | null>(null);
  const [qrFeedback, setQrFeedback] = useState("");

  useEffect(() => {
    void listQrPasses().then(setQrPasses);
  }, []);

  async function handleAddQr(pass: QrPass) {
    await saveQrPass(pass);
    setQrPasses(await listQrPasses());
  }

  async function handleDeleteQr(id: string) {
    await deleteQrPass(id);
    setQrPasses(await listQrPasses());
  }

  async function handleImportQrFile(file: File) {
    try {
      const text = await file.text();
      const imported = parseQrVaultImport(text);
      await saveQrPassesBatch(imported);
      const all = await listQrPasses();
      setQrPasses(all);
      setQrFeedback(`Importados ${imported.length} QR privados en este dispositivo (${all.length} en total).`);
    } catch (error) {
      setQrFeedback(error instanceof Error ? error.message : "No se pudo importar el paquete QR.");
    }
  }

  async function handleSaveOffline() {
    setOfflineBusy(true);
    setOfflineFeedback("Guardando copia offline en este celular…");
    const result = await saveOfflineCopy();
    sync.refreshOfflineAccess();
    setOfflineFeedback(result.message);
    setOfflineBusy(false);
  }

  async function handleCheckUpdate() {
    setOfflineBusy(true);
    setOfflineFeedback("Buscando actualizaciones…");
    const result = await checkForAppUpdate();
    setUpdateReady(result.updateReady);
    setOfflineFeedback(result.message);
    setOfflineBusy(false);
  }

  useEffect(() => {
    if (selectedDayId !== "all" && !state.days.some((day) => day.id === selectedDayId)) {
      setSelectedDayId(days[0]?.id ?? "");
    }
  }, [days, selectedDayId, state.days]);

  const selectedDay = state.days.find((day) => day.id === selectedDayId) ?? days[0];
  const selectedActivities = selectedDay ? activitiesForDay(state, selectedDay.id) : [];
  const selectedActiveActivities = selectedActivities.filter((activity) => activity.included);
  const selectedHotel = selectedDay ? getHotelForDay(state, selectedDay.id) : null;
  const candidatePlaces = useMemo(
    () => (selectedDay ? candidateZonePlacesForDay(state, selectedDay.id) : []),
    [state, selectedDay],
  );
  const candidateZoneIds = new Set(candidatePlaces.map((place) => place.zoneId));
  const candidateZones = state.zones.filter((zone) => candidateZoneIds.has(zone.id));
  const selectedMapActivities = selectedActiveActivities;
  const dynamicRoute = selectedDay
    ? buildDayRoute(selectedDay.id, selectedHotel, selectedActiveActivities, [], state.routeSegments)
    : { points: [], segments: [] };
  const selectedDayLoad = selectedDay ? estimatedDayMinutes(state, selectedDay.id) : 0;
  const docSummary = documentSummary(state.documents);
  const dayDocuments = selectedDay ? state.documents.filter((doc) => doc.tripSegments.includes(selectedDay.id)) : [];
  const budget = useMemo(() => calculateBudget(state), [state]);
  const bookableReservations = useMemo(() => selectedBookableReservations(state), [state]);
  const reservationGroups = useMemo(() => {
    const grouped = new Map<string, Reservation[]>();
    bookableReservations.forEach((reservation) => {
      const list = grouped.get(reservation.travelDate) ?? [];
      list.push(reservation);
      grouped.set(reservation.travelDate, list);
    });

    return [...grouped.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([date, reservations]) => {
        const day = state.days.find((item) => item.id === date || item.date === date);
        const minutes = reservations.reduce((sum, reservation) => {
          const activity = state.activities.find((item) => item.id === reservation.activityId);
          return sum + reservationDurationMinutes(activity);
        }, 0);
        return { date, day, reservations, minutes };
      });
  }, [bookableReservations, state.activities, state.days]);
  const allMapActivities = state.activities.filter((activity) => activity.included);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 10 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id || !selectedDay) return;
    const current = activitiesForDay(state, selectedDay.id);
    const oldIndex = current.findIndex((activity) => activity.id === active.id);
    const newIndex = current.findIndex((activity) => activity.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    const moved = arrayMove(current, oldIndex, newIndex);
    store.mutate((draft) => {
      moved.forEach((activity, index) => {
        const target = draft.activities.find((item) => item.id === activity.id);
        if (target) target.order = index;
      });
    });
  };

  const saveActivity = (activity: Activity, source?: Parameters<typeof store.saveSource>[0]) => {
    const isNew = !state.activities.some((item) => item.id === activity.id);
    if (source) store.saveSource(source);
    if (isNew) store.addActivity(activity.dayId, activity);
    else store.updateActivity(activity);
  };

  const importBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = JSON.parse(String(reader.result));
      store.importBackup(parsed);
    };
    reader.readAsText(file);
  };

  const todayDay = selectedDay ?? initialDay;
  const todayNext = nextActivityForDay(state, todayDay.id);
  const todayRemaining = activeActivitiesForDay(state, todayDay.id).filter((activity) =>
    todayNext ? activity.order >= todayNext.order : true,
  );
  const todayHotel = getHotelForDay(state, todayDay.id);

  if (sync.configured && !sync.user && !sync.canUseOffline) {
    if (!sync.authResolved) {
      return (
        <main className="authGate">
          <section>
            <span>Japan Trip 2026–2027</span>
            <h1>Abriendo tu viaje…</h1>
            <p>Verificando tu sesión guardada en este dispositivo.</p>
          </section>
        </main>
      );
    }
    return (
      <main className="authGate">
        <section>
          <span>Japan Trip 2026–2027</span>
          <h1>Entra con Google para abrir el viaje.</h1>
          <p>
            El itinerario se sincroniza con Firestore y solo los usuarios autorizados pueden
            modificarlo. Una vez entres aquí, podrás guardarlo y abrirlo sin internet.
          </p>
          <button className="primaryAction" type="button" onClick={sync.signIn}>
            <LogIn size={17} />
            Sign in with Google
          </button>
          <SyncPill status={sync.status} configured={sync.configured} message={sync.message} verifiedAt={sync.verifiedAt} />
        </section>
      </main>
    );
  }

  return (
    <div className="appShell">
      <aside className="sideNav">
        <div className="brandBlock">
          <span>JP</span>
          <strong>{state.trip.displayName}</strong>
        </div>
        <nav>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button className={tab === item.id ? "active" : ""} type="button" key={item.id} onClick={() => setTab(item.id)}>
                <Icon size={19} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <SyncPill status={sync.status} configured={sync.configured} message={sync.message} verifiedAt={sync.verifiedAt} />
      </aside>

      <main className="mainPane">
        <header className="topBar">
          <div>
            <p>{state.trip.route.join(" · ")}</p>
            <h1>{state.trip.displayName}</h1>
          </div>
          <div className="topActions">
            <SyncPill status={sync.status} configured={sync.configured} message={sync.message} verifiedAt={sync.verifiedAt} />
            {tab === "go" ? (
              <button className="ghost" type="button" onClick={() => setTab("trip")}>
                <CalendarDays size={16} />
                Volver a planificación
              </button>
            ) : (
              <button className="primaryAction" type="button" onClick={() => setTab("go")}>
                <Navigation size={16} />
                Activar modo viaje
              </button>
            )}
            {sync.configured ? (
              sync.user || sync.canUseOffline ? (
                <button className="ghost" type="button" onClick={sync.signOut}>
                  <LogOut size={16} />
                  Salir
                </button>
              ) : (
                <button className="primaryAction" type="button" onClick={sync.signIn}>
                  <LogIn size={16} />
                  Google
                </button>
              )
            ) : null}
          </div>
        </header>

        {tab === "go" ? <OnTheGoScreen state={state} onUpdate={store.updateActivity} onOpenPlan={(dayId) => { setSelectedDayId(dayId); setTab("trip"); }} onToday={(dayId) => { setSelectedDayId(dayId); setTab("today"); }} /> : null}

        {tab === "today" ? (
          <section className="screen todayScreen">
            <div className={`todayHero ${cityClass(todayDay.city)}`}>
              <div>
                <span>{todayDay.label}</span>
                <h2>{todayDay.city}</h2>
                <p>{todayDay.title}</p>
              </div>
              <select value={todayDay.id} onChange={(event) => setSelectedDayId(event.target.value)}>
                {days.map((day) => (
                  <option value={day.id} key={day.id}>
                    {day.label} · {day.city}
                  </option>
                ))}
              </select>
            </div>

            <div className="todayGrid">
              <article className="focusPanel category-hotel">
                <span>Hotel actual</span>
                <h3>{todayHotel?.name ?? "Sin hotel"}</h3>
                <p>{todayHotel?.address ?? "Pendiente por definir"}</p>
                {todayHotel?.quoteWarning ? <small className="warningText">⚠ {todayHotel.quoteWarning}</small> : null}
                {todayHotel ? (
                  <div className="actionRow">
                    {(todayHotel.klookUrl || todayHotel.link) ? <a href={todayHotel.klookUrl || todayHotel.link} target="_blank" rel="noreferrer" className="chipButton"><ExternalLink size={15} />Ver habitaciones y fotos</a> : null}
                    <button className="chipButton" type="button" onClick={() => setEditingHotel(todayHotel)}>Editar</button>
                  </div>
                ) : null}
              </article>

              <article className="focusPanel next">
                <span>Próxima actividad</span>
                <h3>{todayNext?.title ?? "Sin actividad"}</h3>
                <p>
                  {todayNext ? `${todayNext.start} · ${countdownLabel(todayNext.dayId, todayNext.start)}` : "Día libre"}
                </p>
                {todayNext ? (
                  <div className="actionRow">
                    <a className="chipButton" href={todayNext.googleMapsUrl} target="_blank" rel="noreferrer">
                      <MapPin size={15} />
                      Maps
                    </a>
                    {todayNext.bookingUrl ? (
                      <a className="chipButton" href={todayNext.bookingUrl} target="_blank" rel="noreferrer">
                        <ExternalLink size={15} />
                        Reserva
                      </a>
                    ) : null}
                    <button className="chipButton" type="button" onClick={() => setEditingActivity(todayNext)}>
                      <Edit3 size={15} />
                      Editar
                    </button>
                    <button
                      className="chipButton"
                      type="button"
                      onClick={() => store.updateActivity({ ...todayNext, status: "completada" })}
                    >
                      <Check size={15} />
                      Completar
                    </button>
                  </div>
                ) : null}
              </article>
            </div>

            <button className="documentSummaryCard" type="button" onClick={() => { setTab("more"); setMoreView("documents"); }}>
              <span>📄 Documentos de viaje</span><strong>{docSummary.ready} listos · {docSummary.pending} pendientes</strong><small>eTA, Visit Japan Web, pasaportes y seguro</small>
            </button>

            <div className="sectionTitle">
              <h3>Restante del día</h3>
              <button
                className="primaryAction"
                type="button"
                onClick={() => setEditingActivity(emptyActivity(todayDay.id, selectedActivities.length))}
              >
                <Plus size={16} />
                Añadir
              </button>
            </div>
            <div className="stack">
              {todayRemaining.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  estimate={activityEstimate(activity, state)}
                  onEdit={setEditingActivity}
                />
              ))}
            </div>
          </section>
        ) : null}

        {tab === "trip" ? (
          <section className="screen tripScreen">
            {popupPlanPending(state) ? (
              <div className="zoneWhy">
                <strong>Pop-ups del viaje · 3 visitas acordadas</strong>
                <p>29 dic · Apothecary Diaries (Umeda) · 3 ene · BT21 Solamachi · 5 ene · BT21 LINE FRIENDS Shibuya (prioridad máxima).</p>
                <button className="primaryAction" type="button" disabled={!sync.user || !sync.isOnline || sync.status !== "verified"} onClick={() => store.mutate(addApprovedPopups)}>
                  <Plus size={16} /> Agregar las 3 visitas al itinerario
                </button>
                {sync.status !== "verified" ? <small>Disponible cuando la nube esté verificada.</small> : null}
              </div>
            ) : null}
            <div className="dayRail">
              {days.map((day) => (
                <button
                  key={day.id}
                  type="button"
                  className={`dayTile ${selectedDayId === day.id ? "active" : ""} ${cityClass(day.city)}`}
                  onClick={() => setSelectedDayId(day.id)}
                >
                  <span>{day.label}</span>
                  <strong>{day.city}</strong>
                  <small>
                    {activeActivitiesForDay(state, day.id).length} actividades · {dayLoadLabel(estimatedDayMinutes(state, day.id))}
                  </small>
                </button>
              ))}
            </div>

            {selectedDay ? (
              <div className="dayDetailGrid">
                <section className="timelinePanel">
                  <div className="dayHeader">
                    <div>
                      <span>{selectedDay.label}</span>
                      <h2>{selectedDay.title}</h2>
                      <p>{selectedDay.summary}</p>
                      <small className="dayLoadSummary">
                        Carga estimada: {dayLoadLabel(selectedDayLoad)}
                      </small>
                    </div>
                    <button
                      className="primaryAction"
                      type="button"
                      onClick={() => setEditingActivity(emptyActivity(selectedDay.id, selectedActivities.length))}
                    >
                      <Plus size={16} />
                      Actividad
                    </button>
                  </div>
                  {selectedHotel && !selectedHotel.archived ? <HotelLinkCard hotel={selectedHotel} onEdit={setEditingHotel} /> : null}
                  {dayDocuments.length ? <div className="dayDocuments">{dayDocuments.map((doc) => <span key={doc.id}>{["Aprobado","Completado"].includes(doc.status) ? "✅" : "⏳"} {doc.title} · {doc.travelerLabel}</span>)}</div> : null}
                  {selectedDay.why ? <div className="zoneWhy"><strong>Por qué esta zona</strong><p>{selectedDay.why}</p></div> : null}
                  <div className="visualLegend" aria-label="Leyenda de tipos">
                    <span className="visual-activity">Actividad</span>
                    <span className="visual-shopping">Compras</span>
                    <span className="visual-culture">Cultura / paseo</span>
                    <span className="visual-food">Comida</span>
                    <span className="visual-travel">Viaje</span>
                  </div>

                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={selectedActiveActivities.map((activity) => activity.id)} strategy={verticalListSortingStrategy}>
                      <div className="timelineStack">
                        {selectedActiveActivities.map((activity) => (
                          <SortableActivityCard
                            key={activity.id}
                            activity={activity}
                            day={selectedDay}
                            days={days}
                            dayActivities={selectedActiveActivities}
                            estimate={activityEstimate(activity, state)}
                            onEdit={setEditingActivity}
                            onToggle={(item) => store.updateActivity({ ...item, included: !item.included })}
                            onComplete={(item) => store.updateActivity({ ...item, status: "completada" })}
                            onMove={(activityId, dayId) => store.moveActivity(activityId, dayId)}
                            onReorder={(activityId, overId) => store.reorderActivity(selectedDay.id, activityId, overId)}
                            ordinal={activity.included ? selectedMapActivities.findIndex((item) => item.id === activity.id) + 1 : undefined}
                            qrPasses={qrPasses.filter((pass) => pass.activityId === activity.id)}
                            onAddQr={(pass) => void handleAddQr(pass)}
                            onDeleteQr={(id) => void handleDeleteQr(id)}
                            onZoomQr={setZoomQr}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>

                  <RouteSummary
                    segments={dynamicRoute.segments}
                    nameForId={(id) => state.activities.find((a) => a.id === id)?.title ?? state.zonePlaces.find((z) => z.id === id)?.title ?? state.hotels.find((h) => h.id === id)?.name ?? id}
                  />
                  <ZoneExplorer
                    zones={candidateZones}
                    places={candidatePlaces}
                    dayLabel={selectedDay.label}
                    dayId={selectedDay.id}
                    onAdd={(place) => store.setZonePlaceForDay(place, selectedDay.id, true)}
                  />
                  {selectedDay.id === "2027-01-01" ? <RyokanComparison candidates={state.ryokanCandidates} /> : null}
                </section>
                <aside className="mapPanel">
                  <MapView
                    day={selectedDay}
                    activities={selectedMapActivities}
                    hotels={selectedHotel && !selectedHotel.archived ? [selectedHotel] : []}
                    zonePlaces={candidatePlaces}
                    routeSegments={dynamicRoute.segments}
                    height="100%"
                  />
                </aside>
              </div>
            ) : null}
          </section>
        ) : null}

        {tab === "map" ? (
          <section className="screen">
            <div className="sectionTitle">
              <div>
                <h2>Mapa general</h2>
                <p>Hoteles, actividades activas y recorridos por día.</p>
              </div>
              <select value={selectedDayId} onChange={(event) => setSelectedDayId(event.target.value)}>
                <option value="all">Todo el viaje</option>
                {days.map((day) => (
                  <option value={day.id} key={day.id}>
                    {day.label} · {day.city}
                  </option>
                ))}
              </select>
            </div>
            <MapView
              day={selectedDayId === "all" ? null : selectedDay}
              activities={selectedDayId === "all" ? allMapActivities : selectedActiveActivities}
              hotels={selectedDayId === "all" ? state.hotels.filter((hotel) => !hotel.archived) : selectedHotel && !selectedHotel.archived ? [selectedHotel] : []}
              zonePlaces={selectedDayId === "all" ? state.zonePlaces.filter((place) => place.selected) : candidatePlaces}
              routeSegments={selectedDayId === "all" ? [] : dynamicRoute.segments}
              height="70vh"
            />
          </section>
        ) : null}

        {tab === "money" ? (
          <section className="screen moneyScreen">
            <div className="kpiGrid">
              <StatCard label="Presupuesto total" value={formatCOP(budget.totalBudget)} />
              <StatCard label="Ya gastado" value={formatCOP(budget.paid)} tone="spent" />
              <StatCard label="Reservado no pagado" value={formatCOP(budget.committed)} tone="reserved" />
              <StatCard label="Pendiente estimado" value={formatCOP(budget.pending)} tone="pending" />
              <StatCard label="Disponible hoy" value={formatCOP(budget.availableToday)} tone="available" />
              <StatCard label="Saldo final" value={formatCOP(budget.afterPlanned)} tone={budget.afterPlanned < 0 ? "danger" : "available"} />
            </div>

            <div className="moneyGrid">
              <section className="panelCard">
                <div className="sectionTitle">
                  <h3>Límites</h3>
                  <div className="fxInputs">
                    <label>
                      USD
                      <input
                        type="number"
                        value={state.settings.fx.USD}
                        onChange={(event) => store.updateFx("USD", Number(event.target.value) || 0)}
                      />
                    </label>
                    <label>
                      JPY
                      <input
                        type="number"
                        value={state.settings.fx.JPY}
                        onChange={(event) => store.updateFx("JPY", Number(event.target.value) || 0)}
                      />
                    </label>
                  </div>
                </div>
                <div className="categoryList">
                  {state.budget.categories.map((category) => {
                    const id = category.id.toLowerCase();
                    const name = category.name.toLowerCase();
                    const isActivities = id.includes("activ") || name.includes("activ");
                    const isHotels = id.includes("hotel") || name.includes("hotel");
                    const calculated = isActivities || isHotels;
                    return (
                      <label key={category.id} className={calculated ? "calculatedBudget" : ""}>
                        <span>
                          {category.name}
                          {isActivities ? (
                            <small>Se actualiza con lo seleccionado en Viaje</small>
                          ) : isHotels ? (
                            <small>Se actualiza con los hoteles Pagados/Reservados en Compras y reservas</small>
                          ) : null}
                        </span>
                        <input
                          type="number"
                          step="10000"
                          value={category.limitCOP}
                          readOnly={calculated}
                          onChange={(event) => {
                            if (!calculated) {
                              store.updateCategory({ ...category, limitCOP: Number(event.target.value) || 0 });
                            }
                          }}
                        />
                      </label>
                    );
                  })}
                </div>
              </section>

              <div className="moneyHotelColumn">
              <section className="panelCard">
                <div className="sectionTitle">
                  <h3>Hoteles</h3>
                </div>
                <div className="cardList">
                  {state.hotels.filter((hotel) => !hotel.archived).map((hotel) => (
                    <article className="hotelCard" key={hotel.id}>
                      <div>
                        <span>{hotel.city} · {hotel.nights} noches</span>
                        <h4>{hotel.name}</h4>
                        <p>{hotel.status}</p>
                      </div>
                      <strong>{formatMoney(hotel.price.amount, hotel.price.currency)}</strong>
                      <small>{formatCOP(hotelExpectedCOP(hotel, state))}</small>
                      <button className="chipButton" type="button" onClick={() => setEditingHotel(hotel)}>
                        Editar
                      </button>
                    </article>
                  ))}
                </div>
              </section>
              <PurchaseComparison purchases={state.purchases} />
              </div>
            </div>

            <div className="sectionTitle">
              <h3>Compras y reservas</h3>
              <button className="primaryAction" type="button" onClick={() => setEditingPurchase(blankPurchase())}>
                <Plus size={16} />
                Compra
              </button>
            </div>
            <div className="purchaseGrid">
              {state.purchases.map((purchase) => (
                <article className={`purchaseCard ${purchase.status.toLowerCase()}`} key={purchase.id}>
                  <div>
                    <span>{purchase.category} · {purchase.city}</span>
                    <h4>{purchase.name}</h4>
                    <p>{purchase.provider}</p>
                  </div>
                  <strong>{formatCOP(purchase.amountCOP)}</strong>
                  <small>{purchase.status} · {purchase.date || "sin fecha"}</small>
                  {purchase.paymentMethodLabel ? (
                    <small className="paymentMethodBadge">{purchase.paymentMethodLabel}</small>
                  ) : null}
                  <div className="actionRow">
                    {purchase.link ? (
                      <a className="chipButton" href={purchase.link} target="_blank" rel="noreferrer">
                        Link
                      </a>
                    ) : null}
                    {purchase.receipt.url || purchase.receipt.driveUrl ? (
                      <a className="chipButton" href={purchase.receipt.url || purchase.receipt.driveUrl} target="_blank" rel="noreferrer">
                        Comprobante
                      </a>
                    ) : null}
                    <button className="chipButton" type="button" onClick={() => setEditingPurchase(purchase)}>
                      Editar
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <BookingReview reservations={bookableReservations} />
            <div className="sectionTitle reservationSectionTitle">
              <div>
                <h3>Qué tengo que reservar</h3>
                <p>Solo aparecen actividades que siguen seleccionadas en Viaje.</p>
              </div>
            </div>
            <div className="reservationDayList">
              {reservationGroups.length ? reservationGroups.map((group) => (
                <section className="reservationDayGroup" key={group.date}>
                  <header className="reservationDayHeader">
                    <div>
                      <span>{group.day?.label ?? group.date}</span>
                      <strong>{group.day?.city ?? ""}</strong>
                    </div>
                    <div className="reservationLoad">
                      <b>{group.reservations.length} {group.reservations.length === 1 ? "reserva" : "reservas"}</b>
                      {group.minutes > 0 ? <small>{compactDuration(group.minutes)} de actividades</small> : null}
                      {group.reservations.length >= 3 || group.minutes >= 360 ? (
                        <em>Carga alta</em>
                      ) : null}
                    </div>
                  </header>
                  <div className="reservationDayItems">
                    {group.reservations.map((reservation, index) => {
                      const activity = state.activities.find((item) => item.id === reservation.activityId);
                      const duration = reservationDurationMinutes(activity);
                      return (
                        <article className="reservationListCard" key={reservation.id}>
                          <div className="reservationOrdinal">{index + 1}</div>
                          <div className="reservationListMain">
                            <div className="reservationTitleRow">
                              <div>
                                <h4>{reservation.name}</h4>
                                {activity?.description ? <p>{activity.description}</p> : null}
                              </div>
                              <strong>
                                {reservation.estimatedPriceCOP > 0
                                  ? formatCOP(reservation.estimatedPriceCOP)
                                  : "Precio por confirmar"}
                              </strong>
                            </div>
                            {reservation.bookingCheckLabel ? (
                              <div className={`bookingRelease ${bookingUrgencyClass(reservation.bookingCheckDate, reservation.bookingConfidence)}`}>
                                <span>
                                  {reservation.bookingConfidence === "official"
                                    ? "Fecha oficial"
                                    : reservation.bookingConfidence === "estimated"
                                      ? "Fecha para empezar a mirar"
                                      : "Ya disponible"}
                                </span>
                                <b>{reservation.bookingCheckLabel}</b>
                                {reservation.bookingCheckDate ? (
                                  <small>{bookingCountdown(reservation.bookingCheckDate)}</small>
                                ) : null}
                              </div>
                            ) : null}
                            <div className="reservationMeta">
                              <span>{reservation.currentStatus}</span>
                              {!reservation.bookingCheckLabel && reservation.opens ? <span>📅 {reservation.opens}</span> : null}
                              {duration > 0 ? <span>⏱ {compactDuration(duration)}</span> : null}
                            </div>
                            {reservation.reminderNotes ? (
                              <small className="reservationNote">{reservation.reminderNotes}</small>
                            ) : null}
                            <div className="actionRow">
                              {reservation.link ? (
                                <a className="chipButton" href={reservation.link} target="_blank" rel="noreferrer">
                                  Abrir reserva
                                </a>
                              ) : null}
                              <button className="chipButton" type="button" onClick={() => setEditingReservation(reservation)}>
                                Editar
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </section>
              )) : (
                <div className="emptyReservationState">
                  No hay actividades seleccionadas pendientes de reservar.
                </div>
              )}
            </div>
          </section>
        ) : null}

        {tab === "more" ? (
          <section className="screen moreScreen">
            <div className="moreNav">
              <button className={moreView === "home" ? "active" : ""} type="button" onClick={() => setMoreView("home")}>Más</button>
              <button className={moreView === "documents" ? "active" : ""} type="button" onClick={() => setMoreView("documents")}>📄 Documentos · {docSummary.ready}/{docSummary.total}</button>
              <button className={moreView === "readiness" ? "active" : ""} type="button" onClick={() => setMoreView("readiness")}>Antes de viajar</button>
            </div>

            {moreView === "documents" ? (
              <DocumentsScreen documents={state.documents} hotels={state.hotels} reservations={bookableReservations} onSave={store.updateDocument} />
            ) : moreView === "readiness" ? (
              <DocumentsScreen mode="readiness" documents={state.documents} hotels={state.hotels} reservations={bookableReservations} onSave={store.updateDocument} />
            ) : (
              <>
                <div className="moreQuickGrid">
                  <button className="quickPanel" type="button" onClick={() => setMoreView("documents")}><span>📄 Documentos</span><strong>{docSummary.ready} listos · {docSummary.pending} pendientes</strong><small>eTA, Visit Japan Web, seguro y pasaportes</small></button>
                  <button className="quickPanel" type="button" onClick={() => setMoreView("readiness")}><span>✅ Antes de viajar</span><strong>Checklist automático</strong><small>Documentos, hoteles, actividades y transporte</small></button>
                </div>
                <section className="panelCard offlinePanel">
                  <div className="sectionTitle">
                    <h3>Acceso offline en este celular</h3>
                    <div className="actionRow">
                      <button className="primaryAction" type="button" disabled={offlineBusy} onClick={handleSaveOffline}>
                        <Download size={16} />
                        {offlineBusy ? "Guardando…" : "Guardar copia offline"}
                      </button>
                      <button className="ghost" type="button" disabled={offlineBusy} onClick={handleCheckUpdate}>
                        <RefreshCw size={16} />
                        Buscar actualización
                      </button>
                      {updateReady ? (
                        <button className="primaryAction" type="button" onClick={() => window.location.reload()}>
                          Actualizar ahora
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p>
                    {sync.isOnline ? "Con internet · sincronizado" : "Sin internet · abriendo tu copia local"} ·{" "}
                    Última copia offline: <strong>{formatOfflineTimestamp(sync.offlineAccess?.offlineSavedAt)}</strong>
                  </p>
                  <p>
                    Una vez inicias sesión con Google en este iPhone, la app guarda la copia local y no te
                    vuelve a pedir sesión cuando estés sin señal. Al recuperar internet, se sincroniza y
                    actualiza sola. Si pulsas <strong>Salir</strong>, se borra el acceso offline para proteger
                    tu privacidad.
                  </p>
                  {offlineFeedback ? <p className="offlineFeedback">{offlineFeedback}</p> : null}
                </section>
                <section className="panelCard offlinePanel">
                  <div className="sectionTitle">
                    <h3>Códigos QR (privados y offline)</h3>
                    <div className="actionRow">
                      <label className="primaryAction fileButton">
                        <Upload size={16} />
                        Importar paquete QR (.json)
                        <input
                          type="file"
                          accept=".json,application/json"
                          hidden
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            if (file) void handleImportQrFile(file);
                            event.currentTarget.value = "";
                          }}
                        />
                      </label>
                      {qrPasses.length ? (
                        <button className="ghost" type="button" onClick={() => exportQrVaultJson(qrPasses)}>
                          <Download size={16} />
                          Exportar QRs
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p>
                    Guardados localmente en este celular: <strong>{qrPasses.length}</strong>. No se suben a
                    GitHub ni quedan públicos; cada QR aparece dentro de <strong>Ver detalles</strong> de su
                    vuelo o actividad y aquí abajo para acceso rápido.
                  </p>
                  {qrFeedback ? <p className="offlineFeedback">{qrFeedback}</p> : null}
                  {qrPasses.length ? (
                    <div className="qrQuickList">
                      {qrPasses.map((pass) => (
                        <button type="button" key={pass.id} className="chipButton" onClick={() => setZoomQr(pass)}>
                          {pass.label}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </section>
                <div className="moreGrid">
                  <section className="panelCard">
                    <div className="sectionTitle"><h3>Tiendas por localizar</h3></div>
                    {state.research.filter(item => [...BAG_RESEARCH, ...FASHION_RESEARCH].some(pending => pending.title === item.title)).map(item => (
                      <article className="sourceCard" key={item.title}>
                        <h4>{item.title}</h4><p>{item.why}</p>
                        {item.url ? <a className="chipButton" href={item.url} target="_blank" rel="noreferrer">Ver referencia</a> : null}
                      </article>
                    ))}
                  </section>
                  <section className="panelCard optionsMovedCard">
                    <div className="sectionTitle">
                      <h3>Opciones del itinerario</h3>
                    </div>
                    <p>
                      Las actividades opcionales ya no se administran desde una biblioteca separada.
                      Ahora aparecen directamente debajo de cada día en <strong>También encaja aquí</strong>,
                      según zona y cercanía.
                    </p>
                    <button className="primaryAction" type="button" onClick={() => setTab("trip")}>
                      Ver opciones por día
                    </button>
                  </section>
                  <section className="panelCard">
                    <div className="sectionTitle"><h3>Inspiración</h3></div>
                    <div className="sourceGrid">
                      {state.sources.map((source) => (
                        <article className="sourceCard" key={source.id}><span>{source.type}</span><h4>{source.handle || "Fuente"}</h4><p>{source.note}</p><div className="usedList">{source.associatedActivityIds.map((activityId) => { const activity = state.activities.find((item) => item.id === activityId); return activity ? <small key={activityId}>{activity.title}</small> : null; })}</div><a className="chipButton" href={source.url} target="_blank" rel="noreferrer">Abrir publicación</a></article>
                      ))}
                    </div>
                  </section>
                </div>
                <section className="panelCard">
                  <div className="sectionTitle"><h3>Respaldo</h3><div className="actionRow">
                    <button className="primaryAction" type="button" onClick={store.exportBackup}><Download size={16}/>Exportar respaldo</button>
                    <label className="primaryAction fileButton"><Upload size={16}/>Importar respaldo<input type="file" accept=".json,application/json" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) importBackup(file); event.currentTarget.value = ""; }}/></label>
                    <button className="ghost danger" type="button" onClick={() => { if (window.confirm("¿Restaurar el JSON base migrado y borrar cambios locales?")) store.resetToInitial(); }}>Restaurar base</button>
                  </div></div>
                  <div className="backupGrid"><StatCard label="Días" value={String(state.days.length)}/><StatCard label="Actividades" value={String(state.activities.length)}/><StatCard label="Zonas" value={String(state.zones.length)}/><StatCard label="Opciones por zona" value={String(state.zonePlaces.length)}/></div>
                  <details className="migrationNotes"><summary>Notas de migración V7</summary>{state.migrationReport.knownIssues.map((issue) => <p key={issue}>{issue}</p>)}</details>
                </section>
              </>
            )}
          </section>
        ) : null}
      </main>

      <nav className="bottomNav">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button className={tab === item.id ? "active" : ""} type="button" key={item.id} onClick={() => setTab(item.id)}>
              <Icon size={20} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <ActivityEditor
        open={Boolean(editingActivity)}
        activity={editingActivity}
        days={days}
        sources={state.sources}
        zones={state.zones}
        onClose={() => setEditingActivity(null)}
        onSave={saveActivity}
        onDelete={(activityId) => {
          store.deleteActivity(activityId);
          setEditingActivity(null);
        }}
      />
      <HotelEditor
        open={Boolean(editingHotel)}
        hotel={editingHotel}
        onClose={() => setEditingHotel(null)}
        onSave={store.updateHotel}
      />
      <PurchaseEditor
        open={Boolean(editingPurchase)}
        purchase={editingPurchase}
        activities={state.activities}
        onClose={() => setEditingPurchase(null)}
        onSave={store.savePurchase}
        onDelete={(purchaseId) => {
          store.deletePurchase(purchaseId);
          setEditingPurchase(null);
        }}
      />
      <ReservationEditor
        open={Boolean(editingReservation)}
        reservation={editingReservation}
        onClose={() => setEditingReservation(null)}
        onSave={store.saveReservation}
      />
      <QrZoomModal pass={zoomQr} onClose={() => setZoomQr(null)} />
    </div>
  );
}

export default App;
