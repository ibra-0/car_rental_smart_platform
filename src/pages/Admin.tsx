import { useCallback, useEffect, useState } from "react";
import {
  CarFront,
  CalendarDays,
  LayoutDashboard,
  MapPin,
  Users,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  Wallet,
  Search,
} from "lucide-react";
import type {
  AdminStats,
  Booking,
  BookingStatus,
  Car,
  LocationItem,
  Role,
  User,
} from "../types";
import { carService } from "../services/carService";
import { bookingService } from "../services/bookingService";
import { authService } from "../services/authService";
import { locationService } from "../services/platformService";
import { useApp } from "../context/AppContext";
import { useI18n } from "../i18n";
import { formatAlmatyDateTime, money, canTransition } from "../utils/rental";
import {
  VehicleEditor,
  type EditingCar,
} from "../components/admin/VehicleEditor";
import {
  LocationEditor,
  type EditingLocation,
} from "../components/admin/LocationEditor";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import {
  EmptyState,
  StatusBadge,
  useLabelHelpers,
} from "../components/Common";

type AdminTab = "overview" | "vehicles" | "bookings" | "locations" | "users";

const blankCar: EditingCar = {
  brand: "",
  model: "",
  year: 2025,
  carClass: "comfort",
  transmission: "automatic",
  seats: 5,
  description: "Comfortable vehicle for city and highway driving in Almaty.",
  imageUrl: "/images/fleet/camry.jpg",
  hourlyPrice: 2500,
  dailyPrice: 25000,
  isActive: true,
};

const blankLocation: EditingLocation = {
  name: "",
  address: "",
  district: "",
  workingHours: "08:00 - 22:00",
  phone: "+7 727 000 0000",
  isActive: true,
};

const ALL_STATUSES: BookingStatus[] = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
];

export default function Admin() {
  const { user: currentUser, refreshLocations } = useApp();
  const { lang, t } = useI18n();
  const { carClassLabel, statusLabel, transmissionLabel } = useLabelHelpers();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [cars, setCars] = useState<Car[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [locations, setLocations] = useState<LocationItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [carQuery, setCarQuery] = useState("");
  const [bookingQuery, setBookingQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<BookingStatus | "">("");

  const [editingCar, setEditingCar] = useState<EditingCar | null>(null);
  const [editingLoc, setEditingLoc] = useState<EditingLocation | null>(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchAdminData = useCallback(async () => {
    const [carsPage, bookingsPage, statsData, locsData, usersPage] =
      await Promise.all([
        carService.adminList(100, 0),
        bookingService.adminList("", 100, 0),
        bookingService.adminStats(),
        locationService.adminList().catch(() => [] as LocationItem[]),
        authService
          .adminListUsers(100, 0)
          .catch(() => ({ items: [] as User[], total: 0, limit: 100, offset: 0 })),
      ]);
    return {
      cars: carsPage.items,
      bookings: bookingsPage.items,
      stats: statsData,
      locations: locsData,
      users: usersPage.items,
    };
  }, []);

  const loadAll = useCallback(async () => {
    try {
      const data = await fetchAdminData();
      setCars(data.cars);
      setBookings(data.bookings);
      setStats(data.stats);
      setLocations(data.locations);
      setUsers(data.users);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setLoading(false);
    }
  }, [fetchAdminData, t]);

  useEffect(() => {
    let active = true;
    fetchAdminData()
      .then((data) => {
        if (!active) return;
        setCars(data.cars);
        setBookings(data.bookings);
        setStats(data.stats);
        setLocations(data.locations);
        setUsers(data.users);
        setError("");
      })
      .catch((err) => {
        if (active)
          setError(err instanceof Error ? err.message : t("error.generic"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAdminData, t]);

  async function handleSaveCar(car: EditingCar) {
    setFormError("");
    setSaving(true);
    try {
      if (car.id) {
        await carService.update(car.id, car);
      } else {
        await carService.create(car);
      }
      setEditingCar(null);
      setNotice(t("admin.vehicleSaved"));
      await loadAll();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCar(id: number) {
    setError("");
    setNotice("");
    try {
      await carService.remove(id);
      setNotice(t("admin.vehicleDeleted"));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  async function handleToggleCar(car: Car) {
    setError("");
    try {
      await carService.update(car.id, { isActive: !car.isActive });
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  async function handleStatusChange(bookingId: number, next: BookingStatus) {
    setError("");
    setNotice("");
    try {
      await bookingService.adminChangeStatus(bookingId, next);
      setNotice(t("admin.statusUpdated"));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  async function handleSaveLocation(loc: EditingLocation) {
    setFormError("");
    setSaving(true);
    try {
      if (loc.id) {
        await locationService.update(loc.id, loc);
      } else {
        await locationService.create(loc);
      }
      setEditingLoc(null);
      setNotice(t("admin.locationSaved"));
      await Promise.all([loadAll(), refreshLocations()]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteLocation(id: number) {
    setError("");
    setNotice("");
    try {
      await locationService.remove(id);
      setNotice(t("admin.locationDeleted"));
      await Promise.all([loadAll(), refreshLocations()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  async function handleRoleChange(userId: number, role: Role) {
    setError("");
    setNotice("");
    try {
      await authService.adminUpdateRole(userId, role);
      setNotice(t("admin.roleUpdated"));
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  const statCards = [
    {
      label: t("admin.statTotalCars"),
      value: String(stats?.totalCars ?? cars.length),
      Icon: CarFront,
    },
    {
      label: t("admin.statActiveCars"),
      value: String(
        stats?.activeCars ?? cars.filter((c) => c.isActive).length,
      ),
      Icon: CheckCircle2,
    },
    {
      label: t("admin.statPending"),
      value: String(stats?.pendingBookings ?? 0),
      Icon: CalendarDays,
    },
    {
      label: t("admin.statCompletedValue"),
      value: money(stats?.completedRentalValue ?? 0),
      Icon: Wallet,
    },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: t("admin.titleOverview"),
    vehicles: t("admin.titleVehicles"),
    bookings: t("admin.titleBookings"),
    locations: t("admin.titleLocations"),
    users: t("admin.titleUsers"),
  };

  const filteredBookings = bookings.filter((b) => {
    if (statusFilter && b.status !== statusFilter) return false;
    if (!bookingQuery.trim()) return true;
    const q = bookingQuery.toLowerCase();
    return (
      String(b.id).includes(q) ||
      `${b.car.brand} ${b.car.model}`.toLowerCase().includes(q) ||
      (b.user?.name || "").toLowerCase().includes(q) ||
      (b.user?.email || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <span className="eyebrow">{t("admin.workspace")}</span>
        <h2>{t("admin.sidebarTitle")}</h2>
        {(
          [
            ["overview", t("admin.tabOverview"), LayoutDashboard],
            ["vehicles", t("admin.tabVehicles"), CarFront],
            ["bookings", t("admin.tabBookings"), CalendarDays],
            ["locations", t("admin.tabLocations"), MapPin],
            ["users", t("admin.tabUsers"), Users],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            className={tab === id ? "active" : ""}
            key={id}
            onClick={() => setTab(id)}
          >
            <Icon size={19} />
            {label}
          </button>
        ))}
      </aside>

      <div className="admin-content">
        <div className="section-heading">
          <div>
            <span className="eyebrow">{t("admin.eyebrow")}</span>
            <h1>{tabTitles[tab]}</h1>
            <p>{t("admin.subtitle")}</p>
          </div>
          {(tab === "overview" || tab === "vehicles") && (
            <Button
              onClick={() => {
                setEditingCar({ ...blankCar });
                setFormError("");
              }}
            >
              <Plus size={17} /> {t("admin.addVehicle")}
            </Button>
          )}
          {tab === "locations" && (
            <Button
              onClick={() => {
                setEditingLoc({ ...blankLocation });
                setFormError("");
              }}
            >
              <Plus size={17} /> {t("admin.addLocation")}
            </Button>
          )}
        </div>

        {notice && (
          <div role="status" className="notice">
            {notice}
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        {loading ? (
          <div className="loading" role="status">
            {t("app.loading")}
          </div>
        ) : (
          <>
            {tab === "overview" && (
              <>
                <div className="stats-grid">
                  {statCards.map(({ label, value, Icon }) => (
                    <div className="stat-card" key={label}>
                      <Icon size={21} />
                      <span>{label}</span>
                      <strong>{value}</strong>
                    </div>
                  ))}
                </div>
                <div className="admin-insights">
                  <div className="form-card">
                    <h3>{t("admin.tabVehicles")}</h3>
                    {(["economy", "comfort", "suv"] as const).map((cls) => {
                      const count = cars.filter((c) => c.carClass === cls).length;
                      return (
                        <div className="bar-row" key={cls}>
                          <span>{carClassLabel(cls)}</span>
                          <div className="bar-track">
                            <div
                              style={{
                                width: `${(count / Math.max(cars.length, 1)) * 100}%`,
                              }}
                            />
                          </div>
                          <strong>{count}</strong>
                        </div>
                      );
                    })}
                  </div>
                  <div className="form-card">
                    <h3>{t("admin.bookingsByStatus")}</h3>
                    {ALL_STATUSES.map((s) => (
                      <div className="row between activity-row" key={s}>
                        <StatusBadge value={s} />
                        <strong>{stats?.bookingsByStatus[s] ?? 0}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {(tab === "overview" || tab === "vehicles") && (
              <section className="table-card">
                <div className="table-heading">
                  <h2>{t("admin.tabVehicles")}</h2>
                  <label className="search-input">
                    <Search size={17} />
                    <input
                      aria-label={t("admin.searchFleet")}
                      placeholder={t("admin.searchFleet")}
                      value={carQuery}
                      onChange={(e) => setCarQuery(e.target.value)}
                    />
                  </label>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>{t("admin.colVehicle")}</th>
                        <th>{t("admin.colClass")}</th>
                        <th>{t("admin.colRates")}</th>
                        <th>{t("admin.colStatus")}</th>
                        <th>{t("admin.colActions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cars
                        .filter((c) =>
                          `${c.brand} ${c.model}`
                            .toLowerCase()
                            .includes(carQuery.toLowerCase()),
                        )
                        .map((c) => (
                          <tr key={c.id}>
                            <td>
                              <div className="table-vehicle">
                                <img src={c.imageUrl || "/images/hero.jpg"} alt="" />
                                <div>
                                  <strong>
                                    {c.brand} {c.model}
                                  </strong>
                                  <small>
                                    {c.year} · {transmissionLabel(c.transmission)}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>{carClassLabel(c.carClass)}</td>
                            <td>
                              {money(c.hourlyPrice)} / {money(c.dailyPrice)}
                            </td>
                            <td>
                              <button
                                className={`status ${c.isActive ? "available" : "inactive"}`}
                                onClick={() => void handleToggleCar(c)}
                                aria-label={`Toggle ${c.brand} ${c.model}`}
                              >
                                {statusLabel(c.isActive ? "available" : "inactive")}
                              </button>
                            </td>
                            <td>
                              <div className="row">
                                <button
                                  className="icon-button"
                                  aria-label={`Edit ${c.brand} ${c.model}`}
                                  onClick={() => {
                                    setEditingCar({ ...c });
                                    setFormError("");
                                  }}
                                >
                                  <Pencil size={17} />
                                </button>
                                <ConfirmDialog
                                  title={t("admin.deleteVehicleTitle", {
                                    name: `${c.brand} ${c.model}`,
                                  })}
                                  description={t("admin.deleteVehicleDesc")}
                                  onConfirm={() => void handleDeleteCar(c.id)}
                                >
                                  <button
                                    className="icon-button"
                                    aria-label={`Delete ${c.brand} ${c.model}`}
                                  >
                                    <Trash2 size={17} />
                                  </button>
                                </ConfirmDialog>
                              </div>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === "bookings" && (
              <section className="table-card">
                <div className="table-heading">
                  <h2>{t("admin.tabBookings")}</h2>
                  <div className="row">
                    <label className="search-input">
                      <Search size={17} />
                      <input
                        aria-label={t("admin.searchBookings")}
                        placeholder={t("admin.searchBookings")}
                        value={bookingQuery}
                        onChange={(e) => setBookingQuery(e.target.value)}
                      />
                    </label>
                    <select
                      aria-label={t("admin.colStatus")}
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as BookingStatus | "")
                      }
                    >
                      <option value="">{t("admin.allStatuses")}</option>
                      {ALL_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {statusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {filteredBookings.length ? (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("admin.colReservation")}</th>
                          <th>{t("admin.colCustomer")}</th>
                          <th>{t("admin.colVehicle")}</th>
                          <th>{t("admin.colPeriod")}</th>
                          <th>{t("admin.colTotal")}</th>
                          <th>{t("admin.colStatus")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBookings.map((b) => (
                          <tr key={b.id}>
                            <td>#{b.id}</td>
                            <td>
                              <strong>{b.user?.name || `User #${b.userId}`}</strong>
                              <br />
                              <small>{b.user?.email}</small>
                            </td>
                            <td>
                              {b.car.brand} {b.car.model}
                            </td>
                            <td>
                              <small>
                                {formatAlmatyDateTime(b.startsAt, lang)}
                                <br />
                                {formatAlmatyDateTime(b.endsAt, lang)}
                              </small>
                            </td>
                            <td>{money(b.totalPrice)}</td>
                            <td>
                              <select
                                aria-label={`Status for booking ${b.id}`}
                                value={b.status}
                                onChange={(e) =>
                                  void handleStatusChange(
                                    b.id,
                                    e.target.value as BookingStatus,
                                  )
                                }
                              >
                                {ALL_STATUSES.map((s) => (
                                  <option
                                    key={s}
                                    value={s}
                                    disabled={
                                      s !== b.status &&
                                      !canTransition(b.status, s)
                                    }
                                  >
                                    {statusLabel(s)}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState />
                )}
              </section>
            )}

            {tab === "locations" && (
              <section className="table-card">
                <div className="table-heading">
                  <h2>{t("admin.tabLocations")}</h2>
                </div>
                {locations.length ? (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("admin.colLocationName")}</th>
                          <th>{t("admin.colAddress")}</th>
                          <th>{t("admin.colHours")}</th>
                          <th>{t("admin.colStatus")}</th>
                          <th>{t("admin.colActions")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {locations.map((loc) => (
                          <tr key={loc.id}>
                            <td>
                              <strong>{loc.name}</strong>
                              <br />
                              <small>{loc.phone}</small>
                            </td>
                            <td>
                              {loc.address}
                              <br />
                              <small>{loc.district}</small>
                            </td>
                            <td>{loc.workingHours}</td>
                            <td>
                              <StatusBadge
                                value={loc.isActive ? "available" : "inactive"}
                              />
                            </td>
                            <td>
                              <div className="row">
                                <button
                                  className="icon-button"
                                  aria-label={`Edit ${loc.name}`}
                                  onClick={() => {
                                    setEditingLoc({ ...loc });
                                    setFormError("");
                                  }}
                                >
                                  <Pencil size={17} />
                                </button>
                                <ConfirmDialog
                                  title={t("admin.deleteLocationTitle", {
                                    name: loc.name,
                                  })}
                                  description={t("admin.deleteLocationDesc")}
                                  onConfirm={() => void handleDeleteLocation(loc.id)}
                                >
                                  <button
                                    className="icon-button"
                                    aria-label={`Delete ${loc.name}`}
                                  >
                                    <Trash2 size={17} />
                                  </button>
                                </ConfirmDialog>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState />
                )}
              </section>
            )}

            {tab === "users" && (
              <section className="table-card">
                <div className="table-heading">
                  <h2>{t("admin.tabUsers")}</h2>
                </div>
                {users.length ? (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("admin.colUser")}</th>
                          <th>{t("admin.colJoined")}</th>
                          <th>{t("admin.colRole")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map((u) => (
                          <tr key={u.id}>
                            <td>
                              <strong>{u.name}</strong>
                              <br />
                              <small>{u.email}</small>
                            </td>
                            <td>
                              <small>
                                {formatAlmatyDateTime(u.createdAt, lang)}
                              </small>
                            </td>
                            <td>
                              <select
                                aria-label={`Role for ${u.email}`}
                                value={u.role}
                                disabled={u.id === currentUser?.id}
                                onChange={(e) =>
                                  void handleRoleChange(
                                    u.id,
                                    e.target.value as Role,
                                  )
                                }
                              >
                                <option value="user">{t("role.user")}</option>
                                <option value="admin">{t("role.admin")}</option>
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <EmptyState />
                )}
              </section>
            )}
          </>
        )}
      </div>

      <VehicleEditor
        editing={editingCar}
        setEditing={setEditingCar}
        error={formError}
        saving={saving}
        onSubmit={handleSaveCar}
      />
      <LocationEditor
        editing={editingLoc}
        setEditing={setEditingLoc}
        error={formError}
        saving={saving}
        onSubmit={handleSaveLocation}
      />
    </div>
  );
}
