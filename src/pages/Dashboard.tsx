import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  UserRound,
  MapPin,
  Bell,
  RefreshCw,
  CheckCheck,
} from "lucide-react";
import type { Booking, NotificationItem } from "../types";
import { useApp } from "../context/AppContext";
import { bookingService } from "../services/bookingService";
import { notificationService } from "../services/platformService";
import { useI18n } from "../i18n";
import { PageHeading, EmptyState, StatusBadge } from "../components/Common";
import { Button } from "../components/ui/Button";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import {
  canCustomerCancel,
  formatAlmatyDateTime,
  money,
} from "../utils/rental";

type SectionTab = "bookings" | "notifications" | "profile";

export default function Dashboard() {
  const { user, updateProfile, refreshUnreadCount } = useApp();
  const { lang, t } = useI18n();

  const [section, setSection] = useState<SectionTab>("bookings");
  const [filter, setFilter] = useState("all");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileNotice, setProfileNotice] = useState("");
  const [profileError, setProfileError] = useState("");

  const loadData = useCallback(async () => {
    try {
      const [bookingsPage, notifData] = await Promise.all([
        bookingService.list(50, 0),
        notificationService
          .list()
          .catch(() => ({ items: [] as NotificationItem[], unreadCount: 0 })),
      ]);
      setBookings(bookingsPage.items);
      setNotifications(notifData.items);
      setError("");
      void refreshUnreadCount();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount, t]);

  useEffect(() => {
    let active = true;
    Promise.all([
      bookingService.list(50, 0),
      notificationService
        .list()
        .catch(() => ({ items: [] as NotificationItem[], unreadCount: 0 })),
    ])
      .then(([bookingsPage, notifData]) => {
        if (!active) return;
        setBookings(bookingsPage.items);
        setNotifications(notifData.items);
        setError("");
        void refreshUnreadCount();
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
  }, [refreshUnreadCount, t]);

  async function handleCancel(bookingId: number) {
    setError("");
    try {
      const updated = await bookingService.cancel(bookingId);
      setBookings((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b)),
      );
      void loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("error.generic"));
    }
  }

  async function handleMarkRead(id: number) {
    try {
      const updated = await notificationService.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? updated : n)),
      );
      void refreshUnreadCount();
    } catch {
      // Ignore transient errors.
    }
  }

  async function handleMarkAllRead() {
    try {
      await notificationService.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      void refreshUnreadCount();
    } catch {
      // Ignore transient errors.
    }
  }

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    setProfileError("");
    setProfileNotice("");
    setProfileSaving(true);
    try {
      await updateProfile(name, phone);
      setProfileNotice(t("dashboard.profileSaved"));
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : t("error.generic"));
    } finally {
      setProfileSaving(false);
    }
  }

  const shown = bookings.filter(
    (b) =>
      filter === "all" ||
      (filter === "previous" &&
        ["completed", "cancelled", "rejected"].includes(b.status)) ||
      filter === b.status,
  );

  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="container page">
      <PageHeading
        eyebrow={t("dashboard.eyebrow")}
        title={t("dashboard.greeting", {
          name: user?.name.split(" ")[0] || "",
        })}
        text={t("dashboard.subtitle")}
      />
      <div className="dashboard-layout">
        <aside className="profile-card">
          <div className="avatar">
            <UserRound size={30} />
          </div>
          <h3>{user?.name}</h3>
          <p>{user?.email}</p>
          {user?.phone && <p>{user.phone}</p>}
          <span className="status available">
            {user?.role === "admin" ? t("role.admin") : t("role.user")}
          </span>
          <hr />
          <div className="row">
            <CalendarDays size={19} />
            {t("dashboard.reservationsCount", { count: bookings.length })}
          </div>
          <div className="dashboard-nav">
            <Button
              variant={section === "bookings" ? "dark" : "outline"}
              onClick={() => setSection("bookings")}
            >
              <CalendarDays size={16} /> {t("dashboard.bookingsTab")}
            </Button>
            <Button
              variant={section === "notifications" ? "dark" : "outline"}
              onClick={() => setSection("notifications")}
            >
              <Bell size={16} /> {t("dashboard.notificationsTab")}
              {unread > 0 && <span className="tiny-badge">{unread}</span>}
            </Button>
            <Button
              variant={section === "profile" ? "dark" : "outline"}
              onClick={() => setSection("profile")}
            >
              <UserRound size={16} /> {t("dashboard.profileTab")}
            </Button>
          </div>
        </aside>

        <section>
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}

          {section === "bookings" && (
            <>
              <div className="row between" style={{ marginBottom: 16 }}>
                <div
                  className="tabs"
                  role="group"
                  aria-label="Booking status filter"
                >
                  {[
                    ["all", t("dashboard.filterAll")],
                    ["pending", t("dashboard.filterPending")],
                    ["confirmed", t("dashboard.filterConfirmed")],
                    ["previous", t("dashboard.filterPrevious")],
                  ].map(([key, label]) => (
                    <button
                      className={filter === key ? "selected" : ""}
                      key={key}
                      onClick={() => setFilter(key)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <Button
                  variant="outline"
                  onClick={() => void loadData()}
                  disabled={loading}
                >
                  <RefreshCw size={15} /> {t("dashboard.refresh")}
                </Button>
              </div>
              {loading ? (
                <div className="loading" role="status">
                  {t("app.loading")}
                </div>
              ) : shown.length ? (
                shown.map((b) => (
                  <article className="booking-card" key={b.id}>
                    <img
                      src={b.car.imageUrl || "/images/hero.jpg"}
                      alt={`${b.car.brand} ${b.car.model}`}
                    />
                    <div className="booking-card-body">
                      <div className="row between">
                        <span className="eyebrow">
                          {t("booking.reservationId", { id: b.id })}
                        </span>
                        <StatusBadge value={b.status} />
                      </div>
                      <h3>
                        {b.car.brand} {b.car.model}
                      </h3>
                      <p>
                        <CalendarDays size={15} />{" "}
                        {formatAlmatyDateTime(b.startsAt, lang)} —{" "}
                        {formatAlmatyDateTime(b.endsAt, lang)}
                      </p>
                      {b.location && (
                        <p>
                          <MapPin size={15} /> {b.location.name}
                        </p>
                      )}
                      <div className="row between">
                        <strong>{money(b.totalPrice)}</strong>
                        {canCustomerCancel(b.status) && (
                          <ConfirmDialog
                            title={t("dashboard.cancelTitle")}
                            description={t("dashboard.cancelDesc")}
                            onConfirm={() => void handleCancel(b.id)}
                          >
                            <Button variant="outline">
                              {t("dashboard.cancelBooking")}
                            </Button>
                          </ConfirmDialog>
                        )}
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <EmptyState
                  title={t("dashboard.noBookingsTitle")}
                  text={t("dashboard.noBookingsText")}
                >
                  <Button asChild>
                    <Link to="/cars">{t("nav.cars")}</Link>
                  </Button>
                </EmptyState>
              )}
            </>
          )}

          {section === "notifications" && (
            <div className="form-card">
              <div className="row between">
                <h2>{t("dashboard.notificationsTitle")}</h2>
                {unread > 0 && (
                  <Button variant="outline" onClick={() => void handleMarkAllRead()}>
                    <CheckCheck size={16} /> {t("dashboard.markAllRead")}
                  </Button>
                )}
              </div>
              {notifications.length ? (
                <div className="notifications-list">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`notification-item ${n.isRead ? "read" : "unread"}`}
                    >
                      <div>
                        <strong>{n.title}</strong>
                        <p>{n.message}</p>
                        <small>{formatAlmatyDateTime(n.createdAt, lang)}</small>
                      </div>
                      {!n.isRead && (
                        <Button
                          variant="outline"
                          onClick={() => void handleMarkRead(n.id)}
                        >
                          {t("dashboard.markRead")}
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">{t("dashboard.noNotifications")}</p>
              )}
            </div>
          )}

          {section === "profile" && (
            <form className="form-card" onSubmit={handleProfileSave}>
              <h2>{t("dashboard.profileTitle")}</h2>
              <label>
                {t("auth.fullName")}
                <input
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label>
                {t("auth.email")}
                <input value={user?.email ?? ""} readOnly />
              </label>
              <label>
                {t("dashboard.phone")}
                <input
                  type="tel"
                  placeholder={t("dashboard.phonePlaceholder")}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              {profileError && (
                <p className="error" role="alert">
                  {profileError}
                </p>
              )}
              {profileNotice && (
                <div className="notice" role="status">
                  {profileNotice}
                </div>
              )}
              <Button type="submit" disabled={profileSaving}>
                {t("dashboard.saveProfile")}
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
