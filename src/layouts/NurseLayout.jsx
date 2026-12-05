import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Bell,
  Check,
  ChevronRight,
  LayoutGrid,
  LogOut,
  Menu,
  Pill,
  User,
  Users,
  X,
} from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useOpenAlertCount } from "../components/alerts/useAlerts";
import Logo from "../components/brand/Logo";

// ---- Top navbar items (to لازم يطابق path في NurseRoutes.jsx) ----
const navItems = [
  { label: "Dashboard", to: "/nurse/dashboard", icon: LayoutGrid },
  { label: "Patients", to: "/nurse/patients", icon: Users },
  { label: "Alerts", to: "/nurse/alerts", icon: Bell, showDot: true },
  { label: "Check-ins", to: "/nurse/check-ins", icon: Check },
  { label: "Medications", to: "/nurse/medications", icon: Pill },
];

const getInitials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("") || "NU";

const linkClass = ({ isActive }) =>
  `relative flex items-center gap-3 rounded-2xl border-b-[3px] px-5 py-3 text-[15px] font-medium transition ${
    isActive
      ? "border-nav-indicator bg-nav-active text-on-nav-active"
      : "border-transparent text-ink-soft hover:bg-nav-hover hover:text-ink"
  }`;

const NurseLayout = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  // Open alerts from the backend (GET /Alerts openCount) drive the indicator dot.
  const hasOpenAlerts = useOpenAlertCount() > 0;

  const [mobileOpen, setMobileOpen] = useState(false);

  const displayName = user?.name || "Nurse";
  const displayRole = user?.shift
    ? `Nurse · ${user.shift}`
    : "Nurse · Morning shift";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  // Esc يقفل القائمة على الموبايل
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div data-theme="nurse" className="min-h-screen bg-page text-ink">
      {/* ================= Top navbar ================= */}
      <header className="sticky top-0 z-30 border-b border-line bg-gradient-to-r from-white to-header-tint">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-theme-strip"
        />
        <div className="flex h-[92px] items-center justify-between gap-4 px-6 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:px-12">
          {/* Brand */}
          <div className="flex items-center gap-4">
            <NavLink to="/nurse/dashboard" className="flex items-center gap-4">
              <Logo className="h-10 sm:h-11" />
              <div className="hidden whitespace-nowrap border-l border-line pl-4 sm:block lg:hidden xl:block">
                <h2 className="text-base font-bold tracking-[0.15em] text-ink">
                  RAQEEB
                </h2>
                <p className="text-xs text-muted">Nursing station</p>
              </div>
            </NavLink>

            <span className="hidden rounded-full bg-avatar px-3 py-1 text-[10px] font-bold tracking-[0.1em] text-on-avatar whitespace-nowrap min-[1440px]:inline">
              ON SHIFT
            </span>
          </div>

          {/* Desktop nav (center) */}
          <nav className="hidden items-center gap-2 lg:flex">
            {navItems.map(({ label, to, icon: Icon, showDot }) => (
              <NavLink key={to} to={to} className={linkClass}>
                <Icon size={20} strokeWidth={1.6} />
                {label}
                {showDot && hasOpenAlerts && (
                  <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-highlight" />
                )}
              </NavLink>
            ))}
          </nav>

          {/* Right side */}
          <div className="flex items-center justify-end gap-4">
            {/* Bell */}
            <button
              type="button"
              onClick={() => navigate("/nurse/alerts")}
              className="relative rounded-lg p-2 text-muted-strong transition hover:bg-nav-hover"
              aria-label="Open alerts"
            >
              <Bell size={22} strokeWidth={1.6} />
              {hasOpenAlerts && (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-highlight ring-2 ring-white" />
              )}
            </button>

            <div className="hidden h-10 w-px bg-line sm:block" />

            {/* Profile */}
            <button
              type="button"
              onClick={() => navigate("/nurse/account")}
              className="flex items-center gap-3 rounded-xl p-1 text-left transition hover:bg-nav-hover"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-avatar text-xs font-semibold text-on-avatar">
                {getInitials(displayName)}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-ink">
                  {displayName}
                </p>
                <p className="text-xs text-muted">{displayRole}</p>
              </div>
              <ChevronRight
                size={16}
                className="hidden text-muted sm:block"
              />
            </button>

            {/* Sign out */}
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg p-2 text-muted-strong transition hover:bg-nav-hover hover:text-danger-text"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={20} strokeWidth={1.6} />
            </button>

            {/* Mobile menu button */}
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="rounded-lg p-2 text-ink-soft hover:bg-surface-muted lg:hidden"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <nav className="space-y-1 border-t border-line-soft px-4 py-3 lg:hidden">
            {navItems.map(({ label, to, icon: Icon, showDot }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={linkClass}
              >
                <Icon size={20} strokeWidth={1.6} />
                {label}
                {showDot && hasOpenAlerts && (
                  <span className="ml-auto h-2 w-2 rounded-full bg-highlight" />
                )}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      {/* ================= Page content ================= */}
      <main className="mx-auto w-full max-w-[1400px] px-6 py-10 lg:px-12">
        <Outlet />
      </main>
    </div>
  );
};

export default NurseLayout;
