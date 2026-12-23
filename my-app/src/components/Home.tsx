import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { productsApi } from "../api/products.api";
import type { CategorySummary, Product } from "../types";
import ProductCard from "./ProductCard";
import { ProductImage } from "./ui/ProductImage";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";

export default function Home() {
  const [categories, setCategories] = useState<CategorySummary[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchHomeData = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const [prods, catSummaries] = await Promise.all([
          productsApi.listProducts({
            page: 0,
            size: 20,
            sort: "createdAt,desc",
          }),
          productsApi.getCategorySummaries(),
        ]);

        if (isMounted) {
          setAllProducts(prods.content);
          setFeaturedProducts(prods.content.slice(0, 3));
          setCategories(catSummaries.slice(-3));
        }
      } catch (err: unknown) {
        if (isMounted) {
          setError(getApiErrorMessage(err, "Failed to load home data."));
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };
    fetchHomeData();
    return () => {
      isMounted = false;
    };
  }, []);

  const renderGridFallback = (
    isEmpty: boolean,
    loadingText: string,
    emptyText: string,
  ) => {
    if (isLoading) {
      return (
        <div className="col-span-full text-foreground opacity-50 text-sm">
          {loadingText}
        </div>
      );
    }
    if (error) {
      return <div className="col-span-full text-destructive text-sm">{error}</div>;
    }
    if (isEmpty) {
      return (
        <div className="col-span-full text-foreground opacity-50 text-sm">
          {emptyText}
        </div>
      );
    }
    return null;
  };

  return (
    <main>
      {/* SECTION 1 — HERO */}
      <section className="flex flex-col items-center justify-center min-h-[88vh] border-b border-border px-6">
        <h1 className="font-wordmark text-[clamp(3.6rem,8vw,7.5rem)] font-light tracking-[-0.035em] leading-[0.95] text-center m-0">
          Mer<em className="italic">ca</em>tus
        </h1>

        <p className="text-[clamp(14px,1.4vw,16px)] text-foreground opacity-50 max-w-[44ch] text-center leading-[1.7] mb-[48px] mt-[24px]">
          Curated antique and vintage cameras from the golden age of
          photography. Discover 20th‑century film cameras, classic lenses, and
          accessories.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link
            to="/products"
            className="bg-foreground text-background border-none px-[28px] py-[13px] text-[13px] font-medium transition-opacity hover:opacity-90"
          >
            Shop the collection
          </Link>
          <Link
            to="/about"
            className="bg-transparent text-foreground border border-border px-[28px] py-[13px] text-[13px] transition-colors hover:bg-[var(--muted)]"
          >
            Learn more
          </Link>
        </div>
      </section>

      {/* SECTION 2 — CATEGORIES */}
      <section className="px-4 md:px-6 pt-12 md:pt-20 pb-12 md:pb-24">
        <div className="flex justify-between items-baseline">
          <div>
            <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-foreground opacity-40 mb-[8px]">
              Explore
            </div>
            <h2 className="text-[clamp(1.6rem,2.5vw,2.2rem)] font-normal tracking-[-0.02em] m-0">
              Shop by category
            </h2>
          </div>
          <Link
            to="/products"
            className="text-[12px] font-medium tracking-[0.08em] uppercase text-foreground opacity-40 border-b border-border pb-[2px] transition-opacity hover:opacity-100"
          >
            View all categories →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8 md:mt-16">
          {categories.map((cat, idx) => {
            const categoryImage = allProducts.find(
              (p) =>
                p.categoryName?.toLowerCase() ===
                cat.categoryName?.toLowerCase(),
            )?.primaryImageUrl;
            return (
              <Link
                to={`/products?category=${encodeURIComponent(cat.categoryName)}`}
                key={idx}
                className="group block"
              >
                <div className="aspect-[3/4] w-full overflow-hidden bg-[var(--muted)] m-0 p-0 border-0 shadow-none rounded-none">
                  <ProductImage
                    src={categoryImage}
                    alt={cat.categoryName}
                    className="origin-center transition-transform duration-[600ms] ease-[cubic-bezier(0.25,0.46,0.45,0.94)] group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex justify-between items-baseline pt-[20px]">
                  <span className="text-[12px] font-medium tracking-[0.12em] uppercase">
                    {cat.categoryName}
                  </span>
                  <span className="text-[11px] text-foreground opacity-35">
                    {cat.productCount}
                  </span>
                </div>
              </Link>
            );
          })}
          {renderGridFallback(
            categories.length === 0,
            "Loading categories...",
            "No categories found.",
          )}
        </div>
      </section>

      {/* SECTION 3 — FEATURED PICKS */}
      <section className="px-4 md:px-6 pt-12 md:pt-20 pb-12 md:pb-24">
        <div className="flex justify-between items-baseline">
          <div>
            <div className="text-[11px] font-medium tracking-[0.14em] uppercase text-foreground opacity-40 mb-[8px]">
              Editor's selection
            </div>
            <h2 className="text-[clamp(1.6rem,2.5vw,2.2rem)] font-normal tracking-[-0.02em] m-0">
              Recently arrived
            </h2>
          </div>
          <Link
            to="/products"
            className="text-[12px] font-medium tracking-[0.08em] uppercase text-foreground opacity-40 border-b border-border pb-[2px] transition-opacity hover:opacity-100"
          >
            View all products →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-8 md:mt-12">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {renderGridFallback(
            featuredProducts.length === 0,
            "Loading products...",
            "No products found.",
          )}
        </div>
      </section>
    </main>
  );
}
