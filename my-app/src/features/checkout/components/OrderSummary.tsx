import { useState } from "react";
import toast from "react-hot-toast";
import type { CartItem } from "@/types";

export interface OrderSummaryProps {
  items: CartItem[];
  subtotal: number;
  shippingCost?: number;
  estimatedTaxes?: number;
  currentStep: "shipping" | "payment";
  isContinueDisabled: boolean;
  continueLabel: string;
  isSubmitting: boolean;
  onContinueToPayment: () => void;
  onPay: () => void;
}

const formatItemTitle = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { brand: parts[0] || "", model: "" };
  }
  return { brand: parts[0], model: parts.slice(1).join(" ") };
};

const formatCurrency = (amount: number) =>
  amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export default function OrderSummary({
  items,
  subtotal,
  shippingCost = 9.0,
  estimatedTaxes = 5.0,
  currentStep,
  isContinueDisabled,
  continueLabel,
  isSubmitting,
  onContinueToPayment,
  onPay,
}: OrderSummaryProps) {
  // for promo code content (can be ignored)
  const [showPromo, setShowPromo] = useState(false);
  const [promoCode, setPromoCode] = useState("");

  const total = subtotal + shippingCost + estimatedTaxes;

  return (
    <div className="w-full min-[960px]:w-[400px] shrink-0">
      <div className="sticky top-[80px] space-y-6">
        {/* Order summary heading with 1px black rule */}
        <div className="border-b border-black dark:border-white pb-3">
          <h2 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-foreground">
            Order summary
          </h2>
        </div>

        {/* Line items with 3:4 image, uppercase brand, product name, quantity and price */}
        <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
          {items.map((item) => {
            const { brand, model } = formatItemTitle(item.name);
            return (
              <div
                key={item.productId}
                className="flex gap-4 items-start pb-4 border-b border-neutral-200 dark:border-neutral-800 last:border-b-0 last:pb-0"
              >
                {/* 3:4 portrait thumbnail */}
                <div className="w-16 aspect-[3/4] bg-neutral-100 dark:bg-neutral-900 shrink-0 overflow-hidden rounded-none border border-neutral-200 dark:border-neutral-800 flex items-center justify-center">
                  {item.primaryImageUrl ? (
                    <img
                      src={item.primaryImageUrl}
                      alt={item.name}
                      className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-muted-foreground/40 text-[9px] uppercase tracking-widest">
                      IMG
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-0.5">
                  <div className="space-y-0.5">
                    {brand && (
                      <span className="text-[11px] font-bold uppercase tracking-wider text-foreground block">
                        {brand}
                      </span>
                    )}
                    <span className="text-xs text-foreground block truncate">
                      {model || item.name}
                    </span>
                    <span className="text-xs text-muted-foreground block mt-1">
                      Qty: {item.quantity}
                    </span>
                  </div>

                  <span className="text-xs font-bold text-foreground block mt-2">
                    ${formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Promo Code section */}
        <div className="border-t border-neutral-200 dark:border-neutral-800 pt-4">
          {!showPromo ? (
            <button
              type="button"
              onClick={() => setShowPromo(true)}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4 tracking-normal transition-colors cursor-pointer"
            >
              Use a promo code
            </button>
          ) : (
            <div className="space-y-2 animate-in fade-in duration-150">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  Promo Code
                </span>
                <button
                  type="button"
                  onClick={() => setShowPromo(false)}
                  className="text-[11px] text-muted-foreground hover:text-foreground underline cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="flex w-full">
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code"
                  className="flex-1 h-[40px] px-3 text-xs border border-r-0 border-neutral-300 dark:border-neutral-700 bg-background text-foreground rounded-none uppercase placeholder:text-muted-foreground focus:outline-none focus:border-black dark:focus:border-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (promoCode.trim()) {
                      toast.error("Invalid promo code");
                    }
                  }}
                  className="h-[40px] px-4 text-xs font-bold uppercase tracking-widest border border-black dark:border-white bg-background text-foreground hover:bg-foreground hover:text-background transition-colors rounded-none shrink-0 cursor-pointer"
                >
                  Apply
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Subtotal, shipping and taxes rows */}
        <div className="space-y-3 text-xs text-muted-foreground border-t border-neutral-200 dark:border-neutral-800 pt-6">
          <div className="flex justify-between items-center">
            <span>Subtotal</span>
            <span className="font-medium text-foreground">
              ${formatCurrency(subtotal)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span>Shipping</span>
            <span className="font-medium text-foreground">
              ${formatCurrency(shippingCost)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span>Taxes</span>
            <span className="font-medium text-foreground">
              ${formatCurrency(estimatedTaxes)}
            </span>
          </div>
        </div>

        {/* Total row under a black rule */}
        <div className="border-t border-black dark:border-white pt-4 flex justify-between items-baseline">
          <span className="text-xs font-bold uppercase tracking-widest text-foreground">
            TOTAL
          </span>
          <span className="text-base sm:text-lg font-bold text-foreground">
            ${formatCurrency(total)}
          </span>
        </div>

        {/* Full-width square black button */}
        {currentStep === "shipping" ? (
          <button
            type="button"
            onClick={onContinueToPayment}
            disabled={isContinueDisabled}
            className="w-full h-[48px] bg-foreground text-background text-xs font-bold uppercase tracking-widest rounded-none hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center border border-foreground shadow-none cursor-pointer"
          >
            {continueLabel}
          </button>
        ) : (
          <button
            type="button"
            onClick={onPay}
            disabled={isSubmitting}
            className="w-full h-[48px] bg-foreground text-background text-xs font-bold uppercase tracking-widest rounded-none hover:bg-foreground/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center border border-foreground shadow-none cursor-pointer"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-background border-t-transparent rounded-full animate-spin" />
                <span>Opening Payment Gateway...</span>
              </div>
            ) : (
              `Pay $${formatCurrency(total)}`
            )}
          </button>
        )}
      </div>
    </div>
  );
}
