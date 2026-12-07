"use client";
import { useShallow } from "zustand/react/shallow";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Activity,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  Dumbbell,
  Heart,
  House,
  Library,
  Settings,
  ShieldCheck,
  UserRound,
  WifiOff,
  X,
  CalendarDays,
  History,
  Leaf,
  Wind,
  TriangleAlert,
} from "lucide-react";
import { useApp } from "@/stores/app";
import { Button } from "@/components/ui";
import { RestTimer } from "@/components/timer/rest-timer";
const main = [
  { href: "/", label: "Home", icon: House },
  { href: "/workout", label: "Workout", icon: Dumbbell },
  { href: "/exercises", label: "Exercises", icon: Library },
  { href: "/progress", label: "Progress", icon: ChartNoAxesCombined },
  { href: "/profile", label: "Profile", icon: UserRound },
];
const other = [
  { href: "/routines", label: "My routines", icon: Activity },
  { href: "/history", label: "History", icon: History },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/mobility", label: "Mobility", icon: Leaf },
  { href: "/recovery", label: "Recovery", icon: Heart },
  { href: "/pelvic-floor", label: "Pelvic floor", icon: Wind },
];
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { ready, error, message, theme, name, load } = useApp(
    useShallow((s) => ({
      ready: s.ready,
      error: s.error,
      message: s.message,
      theme: s.settings.theme,
      name: s.profile?.name,
      load: s.load,
    })),
  );
  const [online, setOnline] = useState(true);
  useEffect(() => {
    void load();
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, [load]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => useApp.setState({ message: null }), 4500);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    const offlineNavigation = (event: MouseEvent) => {
      if (
        navigator.onLine ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const link = (event.target as Element).closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const url = new URL(link.href, location.href);
      if (
        url.origin === location.origin &&
        url.pathname !== location.pathname
      ) {
        event.preventDefault();
        window.location.assign(url.href);
      }
    };
    document.addEventListener("click", offlineNavigation, true);
    return () => document.removeEventListener("click", offlineNavigation, true);
  }, []);
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  const label =
    [...main, ...other, { href: "/settings", label: "Settings" }].find(
      (item) => (item.href === "/" ? path === "/" : path.startsWith(item.href)),
    )?.label ?? "FitTrack";
  const isActive = (href: string) =>
    href === "/"
      ? path === "/"
      : path.startsWith(href) ||
        (href === "/workout" && path.startsWith("/routines"));
  return (
    <>
      <a href="#main-content" className="sr-only focus:not-sr-only">
        Skip to content
      </a>
      <aside className="app-sidebar">
        <Link href="/" className="brand" aria-label="FitTrack home">
          <span className="brand-icon">
            <Dumbbell size={24} />
          </span>
          <span>
            fittrack<em>.</em>
          </span>
        </Link>
        <p className="nav-caption">Your training space</p>
        <nav className="side-nav" aria-label="Main navigation">
          {main.slice(0, 4).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive(item.href) ? "active" : ""}`}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon size={20} />
              {item.label}
            </Link>
          ))}
        </nav>
        <p className="nav-caption" style={{ marginTop: 28 }}>
          Keep moving
        </p>
        <nav className="side-nav" aria-label="More pages">
          {other.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-link ${isActive(item.href) ? "active" : ""}`}
              aria-current={isActive(item.href) ? "page" : undefined}
            >
              <item.icon size={19} />
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="device-privacy">
            <ShieldCheck size={17} />
            <span>
              Your progress.
              <br />
              Private on your device.
            </span>
          </div>
          <Link href="/profile" className="sidebar-user">
            <span className="avatar">
              {name?.slice(0, 1).toUpperCase() || "FT"}
            </span>
            <div>
              <strong>{name || "Your profile"}</strong>
              <small>Make it personal</small>
            </div>
            <Settings size={16} className="text-muted" />
          </Link>
        </div>
      </aside>
      <div className="app-main">
        <div className="page-container">
          <div className="app-topbar">
            <div className="topbar-breadcrumb">
              <span>Your space</span>
              <ChevronRight size={13} />
              <span>{label}</span>
            </div>
            <div className="topbar-actions">
              <span className="connection-pill">
                {online ? <ShieldCheck size={14} /> : <WifiOff size={14} />}
                <span>
                  {online ? "Stored on this device" : "Offline · local storage"}
                </span>
              </span>
              <Button
                asChild
                size="icon"
                variant="outline"
                aria-label="Settings"
              >
                <Link href="/settings">
                  <Settings size={18} />
                </Link>
              </Button>
            </div>
          </div>
          <div className="mobile-header">
            <Link href="/" className="brand">
              <span className="brand-icon">
                <Dumbbell size={21} />
              </span>
              <span>
                fittrack<em>.</em>
              </span>
            </Link>
            <div className="inline">
              <span className="connection-pill">
                {online ? <ShieldCheck size={14} /> : <WifiOff size={14} />}
                <span>{online ? "On-device" : "Offline"}</span>
              </span>
              <Button asChild variant="ghost" size="icon" aria-label="Settings">
                <Link href="/settings">
                  <Settings size={20} />
                </Link>
              </Button>
            </div>
          </div>
          <main id="main-content">
            {ready ? (
              children
            ) : error ? (
              <div className="card">
                <TriangleAlert className="text-lime" />
                <h1 style={{ fontSize: 24, marginTop: 20 }}>
                  Local storage needs attention
                </h1>
                <p className="text-muted" style={{ margin: "16px 0" }}>
                  Your browser could not open the local fitness database. Allow
                  site storage and try again.
                </p>
                <Button onClick={() => void load()}>Try again</Button>
              </div>
            ) : (
              <div className="loading-page" aria-label="Loading FitTrack">
                <div className="loading-title skeleton" />
                <div className="loading-grid">
                  <div className="skeleton" />
                  <div className="skeleton" />
                </div>
              </div>
            )}
          </main>
        </div>
      </div>
      <RestTimer />
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {main.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={isActive(item.href) ? "active" : ""}
            aria-current={isActive(item.href) ? "page" : undefined}
          >
            <span className="nav-icon">
              <item.icon size={22} />
            </span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      {message && (
        <div className="toast" role="status">
          <Check size={18} />
          {message}
        </div>
      )}
      {error && ready && (
        <div className="error-banner" role="alert">
          <TriangleAlert size={20} />
          <span style={{ flex: 1 }}>{error}</span>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Dismiss error"
            onClick={() => useApp.setState({ error: null })}
          >
            <X size={18} />
          </Button>
        </div>
      )}
    </>
  );
}
