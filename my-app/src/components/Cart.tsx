import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import { useCartStore } from "../store/cartStore";
import { Button } from "./ui/button";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";

export default function Cart() {
  const {
    cart,
    isLoading,
    error,
    fetchCart,
    updateQuantity,
    removeItem,
  } = useCartStore();

  const [promoCode, setPromoCode] = useState("");

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const items = cart?.items || [];
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const formatItemTitle = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length <= 1) {
      return { brand: parts[0] || "", model: "" };
    }
    return { brand: parts[0], model: parts.slice(1).join(" ") };
  };

  const handleQuantityChange = async (productId: number, quantity: number) => {
    try {
      await updateQuantity(productId, quantity);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to update quantity"));
    }
  };

  const handleRemoveItem = async (productId: number) => {
    try {
      await removeItem(productId);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to remove item"));
    }
  };

  if (isLoading && !cart) {
    return (
      <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
        <div className="w-full px-4 md:px-6 py-4 sm:py-5 space-y-6">
          <div className="flex items-center justify-between pb-2">
            <div className="h-5 w-44 bg-muted/30 rounded-none animate-pulse"></div>
            <div className="h-4 w-32 bg-muted/30 rounded-none animate-pulse"></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 xl:gap-12">
            <div className="lg:col-span-2 divide-y divide-border border-t border-b border-border">
              {[1, 2].map((i) => (
                <div key={i} className="animate-pulse flex gap-4 sm:gap-6 py-6 sm:py-8">
                  <div className="w-44 sm:w-52 md:w-60 aspect-square bg-muted/30 rounded-none shrink-0"></div>
                  <div className="flex-1 space-y-3 py-1">
                    <div className="h-4 bg-muted/30 rounded-none w-1/4"></div>
                    <div className="h-3 bg-muted/30 rounded-none w-1/3"></div>
                    <div className="h-3 bg-muted/30 rounded-none w-1/5"></div>
                    <div className="h-4 bg-muted/30 rounded-none w-1/5 mt-16"></div>
                  </div>
                </div>
              ))}
            </div>
            <div className="lg:col-span-1 space-y-4">
              <div className="h-4 bg-muted/30 rounded-none w-1/2"></div>
              <div className="h-24 bg-muted/30 rounded-none w-full"></div>
              <div className="h-10 bg-muted/30 rounded-none w-full"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !cart) {
    return (
      <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
        <div className="w-full px-4 md:px-6 py-16 sm:py-24 max-w-md mx-auto text-center space-y-4">
          <div className="bg-destructive/10 text-destructive p-4 border border-destructive/20 rounded-none text-xs font-medium">
            {error}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void fetchCart();
            }}
            className="rounded-none"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
        <div className="w-full px-4 md:px-6 py-16 sm:py-24 text-center">
          <h1 className="text-base sm:text-lg font-bold uppercase tracking-wider text-foreground mb-2">
            Cart (0)
          </h1>
          <p className="text-xs text-muted-foreground mb-6 max-w-sm mx-auto">
            Your cart is currently empty.
          </p>
          <Link
            to="/products"
            className="inline-flex items-center justify-center px-6 py-3 border border-foreground bg-foreground text-background hover:bg-background hover:text-foreground text-xs font-bold uppercase tracking-widest rounded-none shadow-none transition-colors"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5 space-y-6">
        
        {/* Top Header Row */}
        <div className="flex items-center justify-between pb-2">
          <h1 className="text-sm sm:text-base font-bold uppercase tracking-wider text-foreground">
            CART ({totalItems})
          </h1>
          <Link
            to="/products"
            className="text-xs sm:text-sm text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors"
          >
            Continue shopping
          </Link>
        </div>

        {error && (
          <div className="bg-destructive/10 text-destructive p-3.5 border border-destructive/20 rounded-none text-xs font-medium">
            {error}
          </div>
        )}

        {/* 2-Column Desktop Layout (Items 2/3, Order Summary 1/3) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 xl:gap-12">
          
          {/* Left Column - Cart Items List */}
          <div className="lg:col-span-2 divide-y divide-border border-t border-b border-border">
            {items.map((item) => {
              const { brand, model } = formatItemTitle(item.name);

              return (
                <div
                  key={item.id}
                  className="py-6 sm:py-8 flex gap-4 sm:gap-6"
                >
                  {/* Large Square Product Thumbnail (aspect-square, sharp 0px corners) */}
                  <div className="w-44 sm:w-52 md:w-60 aspect-square bg-neutral-100 dark:bg-neutral-900 shrink-0 overflow-hidden rounded-none flex items-center justify-center">
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.name}
                        className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-neutral-400 dark:text-neutral-600">
                        <svg
                          className="w-16 h-16 sm:w-20 sm:h-20"
                          viewBox="0 0 64 64"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.25"
                        >
                          <circle cx="32" cy="32" r="22" />
                          <circle cx="32" cy="32" r="14" />
                          <circle cx="32" cy="32" r="7" />
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Details Container (flex-col justify-between) */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    {/* Top Row: Brand + Model + Category on Left, Formatted Line Total + Unit Price on Right */}
                    <div className="flex items-start justify-between gap-4">
                      {/* Top-Left */}
                      <div className="min-w-0 pr-2 space-y-0.5">
                        {brand && (
                          <h3 className="font-bold text-xs sm:text-sm uppercase tracking-wider text-foreground">
                            <Link
                              to={`/products/${item.productId}`}
                              className="hover:underline"
                            >
                              {brand}
                            </Link>
                          </h3>
                        )}
                        {model && (
                          <p className="text-xs sm:text-sm text-foreground">
                            <Link
                              to={`/products/${item.productId}`}
                              className="hover:underline"
                            >
                              {model}
                            </Link>
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          {item.categoryName || "Standard"}
                        </p>
                      </div>

                      {/* Top-Right */}
                      <div className="text-right shrink-0 space-y-0.5">
                        <span className="font-bold text-xs sm:text-sm text-foreground block">
                          ${(item.unitPrice * item.quantity).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <span className="text-xs text-muted-foreground block">
                          ${item.unitPrice.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          each
                        </span>
                      </div>
                    </div>

                    {/* Bottom-Left: Qty dropdown & underlined Remove button */}
                    <div className="flex items-center gap-4 pt-4 mt-auto">
                      <div className="inline-flex items-center gap-2">
                        <label
                          htmlFor={`qty-${item.productId}`}
                          className="text-xs text-muted-foreground"
                        >
                          Qty
                        </label>
                        <div className="relative inline-flex items-center">
                          <select
                            id={`qty-${item.productId}`}
                            value={item.quantity}
                            disabled={isLoading}
                            onChange={(e) => {
                              void handleQuantityChange(
                                item.productId,
                                Number(e.target.value),
                              );
                            }}
                            className="appearance-none pl-3 pr-7 py-1 text-xs bg-background text-foreground border border-neutral-300 dark:border-neutral-700 rounded-none focus:outline-none focus:border-foreground cursor-pointer transition-colors"
                          >
                            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                            {item.quantity > 10 && (
                              <option value={item.quantity}>{item.quantity}</option>
                            )}
                          </select>
                          <ChevronDown className="w-3 h-3 text-muted-foreground absolute right-2 pointer-events-none" />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          void handleRemoveItem(item.productId);
                        }}
                        disabled={isLoading}
                        className="text-xs text-foreground hover:text-muted-foreground underline underline-offset-4 transition-colors disabled:opacity-50 ml-2"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column - Borderless Order Summary */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-20 space-y-6">
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
                ORDER SUMMARY
              </h2>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="font-semibold text-foreground">
                    ${(cart?.subtotal || 0).toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Delivery</span>
                  <span className="text-muted-foreground">Calculated at checkout</span>
                </div>
              </div>

              {/* Crisp solid black divider directly above TOTAL */}
              <div className="border-t border-black dark:border-white pt-4 flex justify-between items-baseline">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  TOTAL
                </span>
                <span className="text-sm sm:text-base font-bold text-foreground">
                  ${(cart?.subtotal || 0).toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </div>

              {/* Solid Black Sharp CHECKOUT Button */}
              <Link
                to="/checkout"
                className="w-full inline-flex items-center justify-center py-3.5 border border-foreground bg-foreground text-background hover:bg-background hover:text-foreground text-xs font-bold uppercase tracking-widest rounded-none shadow-none transition-colors"
              >
                CHECKOUT
              </Link>

              {/* Promo Code Section */}
              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-6 space-y-3">
                <p className="text-xs text-muted-foreground underline underline-offset-4 tracking-normal">
                  Use a promo code
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                  }}
                  className="flex w-full"
                >
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Promo code"
                    className="flex-1 px-3 py-2 text-xs border border-r-0 border-neutral-300 dark:border-neutral-700 bg-background text-foreground rounded-none placeholder:text-muted-foreground focus:outline-none focus:border-foreground"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2 text-xs font-bold uppercase tracking-widest border border-black dark:border-white bg-background text-foreground hover:bg-foreground hover:text-background transition-colors rounded-none shrink-0"
                  >
                    APPLY
                  </button>
                </form>
              </div>

              {/* Information Lines */}
              <div className="border-t border-neutral-200 dark:border-neutral-800 pt-6 space-y-1.5 text-xs text-muted-foreground">
                <p>Complimentary returns within 14 days.</p>
                <p>Every item is inspected before it ships.</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
