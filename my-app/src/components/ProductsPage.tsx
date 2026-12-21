import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { productsApi } from "../api/products.api";
import type { Product, PageResponse } from "../types";
import ProductCard from "./ProductCard";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { ChevronDown } from "lucide-react";
import { Spinner } from "./ui/Spinner";
import { EmptyState } from "./ui/EmptyState";
import { ErrorState } from "./ui/ErrorState";

const SORT_OPTIONS = [
  { value: "createdAt,desc", label: "NEWEST TO OLDEST" },
  { value: "createdAt,asc", label: "OLDEST TO NEWEST" },
  { value: "price,desc", label: "PRICE: HIGH TO LOW" },
  { value: "price,asc", label: "PRICE: LOW TO HIGH" },
];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // URL States
  const category = searchParams.get("category") || "all";
  const search = searchParams.get("search") || "";
  const rawPage = searchParams.get("page");
  const parsedPage = rawPage && /^\d+$/.test(rawPage) ? Number(rawPage) : 0;
  const page = Number.isSafeInteger(parsedPage) ? parsedPage : 0;
  const sort = searchParams.get("sort") || "createdAt,desc";

  const [categories, setCategories] = useState<string[]>([]);
  const [productsPage, setProductsPage] =
    useState<PageResponse<Product> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialMount, setIsInitialMount] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);


  // Fetch Categories
  useEffect(() => {
    let mounted = true;
    productsApi
      .getCategories()
      .then((data) => {
        if (mounted) setCategories(data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Fetch Products
  const fetchProducts = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    try {
      let res: PageResponse<Product>;
      const size = 12;

      if (search) {
        res = await productsApi.searchProducts(search, { page, size, sort });
      } else if (category && category !== "all") {
        res = await productsApi.listProductsByCategoryName(category, {
          page,
          size,
          sort,
        });
      } else {
        res = await productsApi.listProducts({ page, size, sort });
      }

      if (mountedRef.current) {
        setProductsPage(res);
        setIsInitialMount(false);
      }
    } catch {
      if (mountedRef.current) {
        setLoadError("Failed to load products.");
        setIsInitialMount(false);
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [category, search, page, sort]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  const updateParams = (updates: Record<string, string | null>) => {
    const nextParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
    });
    setSearchParams(nextParams);
  };


  if (isInitialMount) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-center gap-3 bg-background px-4 md:px-6 py-20">
        <Spinner />
        <div className="font-mono text-sm tracking-widest text-foreground">
          {"> ESTABLISHING ARCHIVE CONNECTION..."}
        </div>
      </div>
    );
  }

  const allCategories = ["all", ...categories];

  return (
    <div className="min-h-screen w-full bg-background px-4 py-8 md:px-6">
      {/* Top-Level Control Board */}
      <div className="w-full mb-12">
        <div className="mb-8">
          <nav className="font-mono text-[10px] uppercase tracking-widest opacity-60 mb-4">
            <Link to="/home" className="hover:opacity-100 transition-opacity">
              HOME
            </Link>{" "}
            / COLLECTION
          </nav>
          <h1 className="heading-page">
            THE ARCHIVE
          </h1>
        </div>

        <div className="flex flex-wrap gap-2 mb-6">
          {allCategories.map((cat) => {
            const isActive = (category === cat) && !search;
            return (
              <button
                key={cat}
                onClick={() => updateParams({ category: cat, search: null, page: "0" })}
                className={`rounded-none text-xs font-semibold tracking-wider uppercase px-4 py-2 border border-border transition-colors ${
                  isActive
                    ? "bg-foreground text-background"
                    : "bg-transparent text-foreground hover:bg-muted"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {search && (
          <div className="flex items-center gap-3 mb-6 p-3 bg-muted/40 border border-border rounded-lg text-sm">
            <span className="text-muted-foreground">Search results for:</span>
            <span className="font-bold text-foreground">"{search}"</span>
            <button
              onClick={() => updateParams({ search: null, category: "all", page: "0" })}
              className="ml-auto text-xs uppercase font-mono tracking-wider underline hover:text-foreground text-muted-foreground cursor-pointer"
            >
              Clear search
            </button>
          </div>
        )}

        <div className="flex items-center gap-4 pb-4 border-b border-border/40">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 bg-transparent border-none text-xs font-mono uppercase focus:ring-0 cursor-pointer outline-none text-foreground/80 hover:text-foreground transition-colors">
              {SORT_OPTIONS.find((opt) => opt.value === sort)?.label || "SORT BY"}
              <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48 rounded-none border border-border shadow-none bg-popover text-popover-foreground">
              {SORT_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.value}
                  onClick={() => updateParams({ sort: opt.value, page: "0" })}
                  className="cursor-pointer rounded-none py-2.5 px-3 text-xs font-mono uppercase tracking-wider"
                >
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Retain and Fade grid container */}
      <div
        className={`w-full transition-opacity duration-300 ${isLoading ? "opacity-40 pointer-events-none" : "opacity-100"}`}
      >
        {loadError && !isLoading ? (
          <ErrorState
            message={loadError}
            onRetry={() => {
              void fetchProducts();
            }}
          />
        ) : isLoading && !productsPage ? (
          <div className="w-full px-4 md:px-6 py-20 flex items-center justify-center">
            <Spinner />
          </div>
        ) : !productsPage || productsPage.content.length === 0 ? (
          <EmptyState title="[ NO DATA FOUND ]" />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
            {productsPage.content.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Minimalist Pagination */}
        {!loadError && productsPage && productsPage.totalPages > 1 && (
          <div className="mt-16 flex items-center justify-center gap-6 font-mono text-sm tracking-wider">
            <button
              disabled={page === 0}
              onClick={() =>
                updateParams({
                  page: Math.min(page - 1, productsPage.totalPages - 1).toString(),
                })
              }
              className="hover:opacity-100 opacity-60 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity uppercase"
            >
              {"< PREV"}
            </button>

            <div className="flex gap-4">
              {Array.from({ length: productsPage.totalPages }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => updateParams({ page: i.toString() })}
                  className={`transition-all ${i === page ? "border-b-2 border-foreground opacity-100" : "opacity-60 hover:opacity-100"}`}
                >
                  {i + 1}
                </button>
              ))}
            </div>

            <button
              disabled={page >= productsPage.totalPages - 1}
              onClick={() => updateParams({ page: (page + 1).toString() })}
              className="hover:opacity-100 opacity-60 disabled:opacity-30 disabled:cursor-not-allowed transition-opacity uppercase"
            >
              {"NEXT >"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
