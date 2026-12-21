import { useEffect, useRef, useState } from "react";
import {
  NavLink,
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
  createSearchParams,
} from "react-router-dom";
import { Menu, Search } from "lucide-react";
import { useAuthStore } from "../store/authStore";
import { useCartStore } from "../store/cartStore";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "./ui/sheet";

export default function Header() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved == "dark";
    return window.matchMedia("prefered-color-scheme: dark").matches;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSearchOpen, setDesktopSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("search") || "");
  const navigate = useNavigate();
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  // Sync query state if URL changes externally
  useEffect(() => {
    setQuery(searchParams.get("search") || "");
  }, [searchParams]);

  // Close search panel on any route change
  useEffect(() => {
    setDesktopSearchOpen(false);
  }, [location.pathname, location.search, location.hash]);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Focus input when search panel opens and close on Escape
  useEffect(() => {
    if (!desktopSearchOpen) return;
    searchInputRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDesktopSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [desktopSearchOpen]);

  useEffect(() => {
    localStorage.setItem("theme", dark ? "dark" : "light");
    // dark: boolean value, adds dark class to root if its present or removes it.
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const itemCount = useCartStore((state) => state.getItemCount());
  const fetchCart = useCartStore((state) => state.fetchCart);

  useEffect(() => {
    fetchCart();
  }, [fetchCart, isAuthenticated]);

  useEffect(() => {
    if (dark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [dark]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const trimmed = query.trim();

    if (!trimmed) {
      return;
    }

    setDesktopSearchOpen(false);
    navigate({
      pathname: "/products",
      search: `?${createSearchParams({ search: trimmed })}`,
    });
  };

  const isAdmin = Array.isArray(user?.roles)
    ? user?.roles.includes("ROLE_ADMIN")
    : typeof user?.roles === "string" &&
      (user?.roles as string).includes("ROLE_ADMIN");

  const isDesktopSearchOpen = !isAdminRoute && desktopSearchOpen;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background rounded-none shadow-none transition-colors">
      <div className="mx-auto grid h-14 w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center px-4 md:px-6">
        {/* Left: Desktop nav links / Mobile menu trigger */}
        <div className="flex min-w-0 items-center">
          <div className="md:hidden">
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-none border border-border text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
                  aria-label="Open mobile navigation menu"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>

              <SheetContent
                side="right"
                className="w-[300px] sm:w-[350px] p-0 flex flex-col justify-between overflow-y-auto border-border bg-background rounded-none shadow-none"
              >
                <div className="flex flex-col">
                  {/* Mobile Drawer Header */}
                  <SheetHeader className="p-4 border-b border-border text-left">
                    <div className="flex items-center">
                      <SheetTitle className="text-sm font-semibold uppercase tracking-[0.3em] text-foreground">
                        MERCATUS
                      </SheetTitle>
                    </div>
                    <SheetDescription className="sr-only">
                      Mobile navigation options
                    </SheetDescription>
                  </SheetHeader>

                  {/* Top Drawer Theme Switch */}
                  <div className="px-5 py-3 border-b border-border flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Theme
                    </span>
                    <button
                      type="button"
                      onClick={() => setDark(!dark)}
                      className="text-xs font-semibold uppercase tracking-wide text-foreground hover:text-muted-foreground transition-colors cursor-pointer"
                      aria-label="Toggle theme"
                    >
                      {dark ? "Light" : "Dark"}
                    </button>
                  </div>

                  {/* Mobile Search (Storefront only) */}
                  {!isAdminRoute && (
                    <div className="p-4 border-b border-border">
                      <form
                        onSubmit={(e) => {
                          handleSearchSubmit(e);
                          setMobileMenuOpen(false);
                        }}
                        role="search"
                        className="relative flex items-center"
                      >
                        <Search className="absolute left-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          value={query}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuery(val);
                            if (val.trim() === "" && searchParams.get("search")) {
                              navigate("/products");
                            }
                          }}
                          placeholder="SEARCH PRODUCTS..."
                          aria-label="Search products"
                          className="h-9 w-full rounded-none border border-border bg-background pl-9 pr-3 text-xs font-medium text-foreground placeholder:text-[10px] placeholder:font-semibold placeholder:uppercase placeholder:tracking-wide placeholder:text-muted-foreground focus:outline-none focus:border-foreground"
                        />
                      </form>
                    </div>
                  )}

                  {/* Mobile Navigation Links */}
                  <div className="flex flex-col py-2">
                    {isAdminRoute ? (
                      <>
                        <div className="px-5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Admin Management
                        </div>
                        <Link
                          to="/admin/products"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Products
                        </Link>
                        <Link
                          to="/admin/categories"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Categories
                        </Link>
                        <Link
                          to="/admin/orders"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Orders
                        </Link>
                        <Link
                          to="/admin/users"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Users
                        </Link>
                        <div className="border-t border-border my-1" />
                        <Link
                          to="/home"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          ← Back to Store
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/home"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Home
                        </Link>
                        <Link
                          to="/products"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Collection
                        </Link>
                        <Link
                          to="/products?sort=createdAt,desc"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          New Arrivals
                        </Link>

                        {/* Integrated Mobile Cart Link */}
                        <Link
                          to="/cart"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Cart ({itemCount})
                        </Link>

                        <Link
                          to="/about"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          About
                        </Link>
                      </>
                    )}
                  </div>

                  {/* Account / User Section */}
                  <div className="border-t border-border mt-2 pt-2 flex flex-col">
                    <div className="px-5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      Account
                    </div>
                    {isAuthenticated ? (
                      <>
                        <div className="px-5 py-2">
                          <p className="text-xs font-semibold text-foreground">
                            {user?.username}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {user?.email}
                          </p>
                        </div>
                        <Link
                          to="/account"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Account Details
                        </Link>
                        <Link
                          to="/orders"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          My Orders
                        </Link>
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setMobileMenuOpen(false)}
                            className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground hover:bg-muted transition-colors"
                          >
                            Admin Dashboard
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            handleLogout();
                          }}
                          className="text-left px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
                        >
                          Log out
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          to="/login"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Login
                        </Link>
                        <Link
                          to="/register"
                          onClick={() => setMobileMenuOpen(false)}
                          className="px-5 py-2.5 text-xs font-semibold uppercase tracking-wide text-foreground/80 hover:text-foreground hover:bg-muted transition-colors"
                        >
                          Register
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {isAdminRoute ? (
            <nav className="hidden md:flex items-center gap-4">
              <Link
                to="/home"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
              >
                ← Back to Store
              </Link>
              <span className="inline-flex items-center px-2 py-0.5 rounded-none border border-border text-[10px] font-semibold uppercase tracking-wide bg-primary text-primary-foreground">
                Admin
              </span>
            </nav>
          ) : (
            <nav className="hidden md:flex items-center gap-4 lg:gap-6">
              <NavLink
                to="/products"
                className={({ isActive }) =>
                  `text-xs font-semibold uppercase tracking-wide whitespace-nowrap transition-colors ${
                    isActive
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                Collection
              </NavLink>

              <NavLink
                to="/products?sort=createdAt,desc"
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
              >
                New Arrivals
              </NavLink>
            </nav>
          )}
        </div>

        {/* Centre: Wordmark */}
        <Link
          to="/"
          className="justify-self-center text-sm md:text-base font-semibold uppercase tracking-[0.3em] text-foreground hover:opacity-80 transition-opacity whitespace-nowrap"
        >
          MERCATUS
        </Link>

        {/* Right: Desktop text actions / Mobile Cart */}
        <div className="flex min-w-0 items-center justify-end md:pl-4">
          <div className="hidden md:flex w-full min-w-0 items-center justify-end gap-4 lg:gap-6">
            {isDesktopSearchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                role="search"
                className="flex min-w-0 items-center"
              >
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => {
                    const value = e.target.value;
                    setQuery(value);
                    // Auto-clear search if input is completely emptied
                    if (value.trim() === "" && searchParams.get("search")) {
                      navigate("/products");
                    }
                  }}
                  placeholder="SEARCH PRODUCTS"
                  aria-label="Search products"
                  spellCheck={false}
                  className="w-36 lg:w-56 max-w-full min-w-0 border-0 border-b border-foreground bg-transparent px-0 py-0.5 text-xs uppercase tracking-wide text-foreground placeholder:text-xs placeholder:font-semibold placeholder:uppercase placeholder:tracking-wide placeholder:text-muted-foreground focus:outline-none focus:ring-0 transition-[width,opacity] duration-150 starting:w-0 starting:opacity-0"
                />
              </form>
            )}
            {!isAdminRoute && (
              <button
                type="button"
                onClick={() => setDesktopSearchOpen((prev) => !prev)}
                className={`shrink-0 text-xs font-semibold uppercase tracking-wide transition-colors whitespace-nowrap cursor-pointer ${
                  isDesktopSearchOpen
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {isDesktopSearchOpen ? "Close" : "Search"}
              </button>
            )}

              {/* UNIFIED PROFILE DROPDOWN */}
              <DropdownMenu>
                <DropdownMenuTrigger className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap cursor-pointer outline-none focus:outline-none">
                  Account
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="w-56 rounded-none border border-border bg-popover text-popover-foreground shadow-none"
                >
                  {isAuthenticated ? (
                    <>
                      <DropdownMenuLabel className="p-3 font-normal">
                        <div className="flex flex-col space-y-1">
                          <p className="text-sm font-medium leading-none">
                            {user?.username}
                          </p>
                          <p className="text-xs leading-none text-muted-foreground">
                            {user?.email}
                          </p>
                        </div>
                      </DropdownMenuLabel>
                      <DropdownMenuSeparator className="bg-border" />

                      <DropdownMenuItem
                        className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        onClick={() => navigate("/account")}
                      >
                        Account
                      </DropdownMenuItem>
                      {user?.roles?.includes("ROLE_ADMIN") && (
                        <DropdownMenuItem
                          asChild
                          className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        >
                          <Link to="/admin">Admin Dashboard</Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        onClick={() => navigate("/orders")}
                      >
                        Orders
                      </DropdownMenuItem>
                      <DropdownMenuSeparator className="bg-border" />
                      <DropdownMenuItem
                        className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        onClick={handleLogout}
                      >
                        Log out
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <>
                      <DropdownMenuItem
                        className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        onClick={() => navigate("/login")}
                      >
                        Login
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer rounded-none py-2.5 text-xs font-semibold uppercase tracking-wide"
                        onClick={() => navigate("/register")}
                      >
                        Register
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              {!isAdminRoute && (
                <Link
                  to="/cart"
                  className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap"
                >
                  Cart ({itemCount})
                </Link>
              )}

              <button
                type="button"
                onClick={() => setDark(!dark)}
                className="text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground transition-colors whitespace-nowrap cursor-pointer"
                aria-label="Toggle theme"
              >
                {dark ? "Light" : "Dark"}
              </button>
            </div>

          <div className="md:hidden">
            {!isAdminRoute && (
              <Link
                to="/cart"
                className="text-xs font-semibold uppercase tracking-wide text-foreground hover:text-muted-foreground transition-colors whitespace-nowrap"
              >
                Cart ({itemCount})
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
