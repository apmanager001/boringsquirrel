"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronRight,
  CircleUserRound,
  Gamepad2,
  House,
  LogOut,
  Mail,
  Menu,
  NotebookText,
  ShieldUser,
  Trophy,
  UserRoundPlus,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useEffectEvent, useState, useTransition } from "react";
import { useStableAuthSession } from "./auth/use-stable-auth-session";
import { ThemeToggle } from "./theme-toggle";
import { authClient, type AuthSession } from "@/lib/auth-client";

type NavLink = {
  label: string;
  href: string;
};

type MobileSiteDockProps = {
  siteName: string;
  logoPath: string;
  authEnabled: boolean;
  dockItems: readonly NavLink[];
  menuItems: readonly NavLink[];
};

type MobileSiteDockFrameProps = MobileSiteDockProps & {
  session?: AuthSession | null;
  sessionPending?: boolean;
};

function isActivePath(pathname: string, href: string) {
  if (href === "/") {
    return pathname === "/";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

function isAccountPath(pathname: string) {
  return ["/login", "/register", "/settings", "/profile", "/verify-email"].some(
    (href) => pathname === href || pathname.startsWith(`${href}/`),
  );
}

function getNavIcon(href: string): LucideIcon {
  if (href === "/contact") {
    return Mail;
  }

  if (href === "/games") {
    return Gamepad2;
  }

  if (href === "/leaderboard") {
    return Trophy;
  }

  if (href === "/blog" || href === "/blog/recent") {
    return NotebookText;
  }

  if (href === "/register") {
    return UserRoundPlus;
  }

  return House;
}

function DockLink({
  href,
  label,
  active,
  icon: Icon,
  onClick,
}: {
  href: string;
  label: string;
  active: boolean;
  icon: LucideIcon;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={dockItemClass(active)}
    >
      <Icon className="size-5 shrink-0" />
      <span className="truncate">{label}</span>
    </Link>
  );
}

function dockItemClass(active: boolean) {
  return `flex min-w-0 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[0.68rem] font-medium ${
    active
      ? "text-primary"
      : "text-base-content/60 hover:text-base-content"
  }`;
}

const drawerRowClass =
  "flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium transition";
const drawerRowIdle =
  "border-base-content/8 bg-base-100 text-base-content/80 hover:border-base-content/15 hover:text-base-content";

function AuthenticatedMobileSiteDock(props: MobileSiteDockProps) {
  const { session, isPending } = useStableAuthSession();

  return (
    <MobileSiteDockFrame
      {...props}
      session={session}
      sessionPending={isPending}
    />
  );
}

function MobileSiteDockFrame({
  siteName,
  logoPath,
  authEnabled,
  dockItems,
  menuItems,
  session,
  sessionPending = false,
}: MobileSiteDockFrameProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signOutPending, startSignOutTransition] = useTransition();
  const closeDrawer = useEffectEvent(() => {
    setDrawerOpen(false);
  });

  useEffect(() => {
    closeDrawer();
  }, [pathname]);

  useEffect(() => {
    if (!drawerOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDrawerOpen(false);
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen]);

  const userLabel =
    session?.user && "displayUsername" in session.user
      ? String(session.user.displayUsername || session.user.name || "Account")
      : session?.user?.name || "Account";

  const accountLabel = session?.user ? "Account" : "Login";
  const accountHref = session?.user ? "/settings" : "/login";
  const profileHref =
    typeof session?.user?.id === "string" && session.user.id.length > 0
      ? `/profile/${session.user.id}`
      : null;

  async function handleSignOut() {
    startSignOutTransition(async () => {
      await authClient.signOut();
      setDrawerOpen(false);
      router.push("/");
      router.refresh();
    });
  }
  const identity = session?.user;

  return (
    <>
      {drawerOpen ? (
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="fixed inset-0 z-40 bg-neutral/40 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden"
          aria-label="Close menu"
        />
      ) : null}

      <div className="fixed inset-x-0 bottom-0 z-50 lg:hidden">
        <div className="page-shell pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {drawerOpen ? (
            <div className="card-surface mb-2 max-h-[70vh] overflow-y-auto rounded-2xl p-4 shadow-xl">
              <div className="flex items-center justify-between gap-4">
                <p className="font-semibold tracking-tight">{siteName}</p>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className="btn btn-ghost btn-sm btn-square"
                  aria-label="Close menu"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="mt-4 grid gap-2">
                {menuItems.map((item) => {
                  const Icon = getNavIcon(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`${drawerRowClass} ${
                        isActivePath(pathname, item.href)
                          ? "border-primary/30 bg-primary/8 text-base-content"
                          : drawerRowIdle
                      }`}
                    >
                      <span className="inline-flex items-center gap-3">
                        <Icon className="size-4" />
                        {item.label}
                      </span>
                      <ChevronRight className="size-4 text-base-content/35" />
                    </Link>
                  );
                })}
                {identity?.role === "admin" && (
                  <Link
                    key="admin"
                    href="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className={`${drawerRowClass} ${drawerRowIdle}`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <ShieldUser className="size-4" />
                      Admin
                    </span>
                    <ChevronRight className="size-4 text-base-content/35" />
                  </Link>
                )}
                <ThemeToggle
                  showLabel
                  className={`${drawerRowClass} ${drawerRowIdle} justify-start gap-3`}
                />
              </div>

              <div className="mt-4 border-t border-base-content/8 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-base-content/50">
                  Account
                </p>
                <p className="mt-1.5 text-sm text-base-content/70">
                  {session?.user
                    ? `Signed in as ${userLabel}.`
                    : authEnabled
                      ? "Create an account to save scores and react to posts."
                      : "Accounts are not available yet."}
                </p>

                {session?.user ? (
                  <div className="mt-3 grid gap-2">
                    {profileHref ? (
                      <Link
                        href={profileHref}
                        onClick={() => setDrawerOpen(false)}
                        className={`${drawerRowClass} ${drawerRowIdle} justify-start gap-3`}
                      >
                        <CircleUserRound className="size-4" />
                        Your Profile
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleSignOut}
                      disabled={signOutPending}
                      className={`${drawerRowClass} ${drawerRowIdle} justify-start gap-3 text-left disabled:cursor-not-allowed disabled:opacity-60`}
                    >
                      <LogOut className="size-4" />
                      {signOutPending ? "Signing out..." : "Sign out"}
                    </button>
                  </div>
                ) : (
                  <div className="mt-3 grid gap-2">
                    <Link
                      href="/register"
                      onClick={() => setDrawerOpen(false)}
                      className="btn btn-primary"
                    >
                      <UserRoundPlus className="size-4" />
                      Create an account
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          <nav
            aria-label="Main"
            className="grid grid-cols-[1fr_1fr_auto_1fr_1fr] items-center gap-1 rounded-2xl border border-base-content/10 bg-surface/90 p-1.5 shadow-lg shadow-black/5 backdrop-blur-xl"
          >
            {dockItems.map((item) => (
              <DockLink
                key={item.href}
                href={item.href}
                label={item.label}
                active={isActivePath(pathname, item.href)}
                icon={getNavIcon(item.href)}
              />
            ))}

            <Link
              href="/"
              className="flex flex-col items-center px-2"
              aria-label={`${siteName} home`}
              aria-current={isActivePath(pathname, "/") ? "page" : undefined}
            >
              <span
                className={`relative flex size-11 items-center justify-center overflow-hidden rounded-xl ring-1 transition ${
                  isActivePath(pathname, "/")
                    ? "ring-2 ring-primary"
                    : "ring-base-content/10"
                }`}
              >
                <Image
                  src={logoPath}
                  alt=""
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </span>
            </Link>

            <DockLink
              href={accountHref}
              label={sessionPending ? "Account" : accountLabel}
              active={isAccountPath(pathname)}
              icon={CircleUserRound}
            />

            <button
              type="button"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-expanded={drawerOpen}
              aria-label="Open menu"
              className={dockItemClass(drawerOpen)}
            >
              <Menu className="size-5 shrink-0" />
              <span className="truncate">Menu</span>
            </button>
          </nav>
        </div>
      </div>
    </>
  );
}

export function MobileSiteDock(props: MobileSiteDockProps) {
  if (!props.authEnabled) {
    return <MobileSiteDockFrame {...props} />;
  }

  return <AuthenticatedMobileSiteDock {...props} />;
}
