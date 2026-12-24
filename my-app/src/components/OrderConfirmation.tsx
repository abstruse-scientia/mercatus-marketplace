import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import axios from "axios";
import { ordersApi } from "../api/orders.api";
import type { OrderResponse } from "../types";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2 } from "lucide-react";
import { Spinner } from "./ui/Spinner";
import { ErrorState } from "./ui/ErrorState";
import { ProductImage } from "./ui/ProductImage";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";
import { formatPrice } from "../utils/formatPrice";

interface OrderStatusDisplay {
  label: string;
  colorClass: string;
  description: string;
}

const RED_BADGE = "text-red-700 dark:text-red-400 border-current";
const GREEN_BADGE = "text-green-700 dark:text-green-400 border-current";
const NEUTRAL_BADGE = "border-foreground/30 text-foreground";

function getOrderStatusDisplay(
  order: OrderResponse,
  shortDate: string,
): OrderStatusDisplay {
  if (order.orderStatus === "CANCELLED") {
    return {
      label: "CANCELLED",
      colorClass: RED_BADGE,
      description: `Your order was cancelled on ${shortDate}.`,
    };
  }
  if (order.orderStatus === "CREATED") {
    switch (order.orderPaymentStatus) {
      case "PENDING":
        return {
          label: "PENDING PAYMENT",
          colorClass: NEUTRAL_BADGE,
          description: "Payment is pending for this order.",
        };
      case "FAILED":
        return {
          label: "PAYMENT FAILED",
          colorClass: RED_BADGE,
          description: "Payment failed for this order.",
        };
      case "CANCELLED":
        return {
          label: "PAYMENT CANCELLED",
          colorClass: RED_BADGE,
          description: "Payment was cancelled for this order.",
        };
      case "REFUNDED":
        return {
          label: "REFUNDED",
          colorClass: NEUTRAL_BADGE,
          description: "Payment for this order was refunded.",
        };
      case "SUCCESS":
        return {
          label: "CONFIRMED",
          colorClass: GREEN_BADGE,
          description: `Your order was confirmed on ${shortDate}.`,
        };
    }
  }
  switch (order.orderStatus) {
    case "SHIPPED":
      return {
        label: "IN TRANSIT",
        colorClass: NEUTRAL_BADGE,
        description: `Your order was confirmed on ${shortDate}.`,
      };
    case "DELIVERED":
      return {
        label: "DELIVERED",
        colorClass: GREEN_BADGE,
        description: `Your order was confirmed on ${shortDate}.`,
      };
    case "RETURNED":
      return {
        label: "RETURNED",
        colorClass: NEUTRAL_BADGE,
        description: "This order was returned.",
      };
    case "CONFIRMED":
      return {
        label: "CONFIRMED",
        colorClass: GREEN_BADGE,
        description: `Your order was confirmed on ${shortDate}.`,
      };
  }
  return {
    label: order.orderStatus,
    colorClass: NEUTRAL_BADGE,
    description: `Order status: ${order.orderStatus}.`,
  };
}

export default function OrderConfirmation() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState<OrderResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const mountedRef = useRef(true);
  const retryTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleCancelOrder = async () => {
    if (!orderId) return;
    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }
    try {
      setIsCancelling(true);
      await ordersApi.cancelOrder(Number(orderId));
      toast.success("Order cancelled successfully");
      setShowCancelModal(false);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to cancel order"));
      if (mountedRef.current) setIsCancelling(false);
      return;
    }

    try {
      const updatedOrder = await ordersApi.getOrderById(Number(orderId));
      if (mountedRef.current) setOrder(updatedOrder);
    } catch (err: unknown) {
      toast.error(
        getApiErrorMessage(
          err,
          "Order cancelled, but failed to refresh order details.",
        ),
      );
    } finally {
      if (mountedRef.current) setIsCancelling(false);
    }
  };

  const address = order?.addressSnapshot || null;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const fetchOrder = useCallback(async () => {
    const numericOrderId = Number(orderId);
    if (!orderId || orderId.trim() === "" || !Number.isFinite(numericOrderId)) {
      navigate("/orders");
      return;
    }

    if (retryTimeoutRef.current) {
      clearTimeout(retryTimeoutRef.current);
      retryTimeoutRef.current = null;
    }

    try {
      setIsLoading(true);
      setLoadError(null);
      const fetchedOrder = await ordersApi.getOrderById(numericOrderId);
      if (!mountedRef.current) return;
      setOrder(fetchedOrder);
      // If still CREATED right after checkout, retry once after 1.5s to catch webhook update
      if (fetchedOrder.orderStatus === "CREATED") {
        retryTimeoutRef.current = setTimeout(async () => {
          if (!mountedRef.current) return;
          try {
            const refreshed = await ordersApi.getOrderById(numericOrderId);
            if (mountedRef.current) setOrder(refreshed);
          } catch {}
        }, 1500);
      }
    } catch (err: unknown) {
      if (!mountedRef.current) return;
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        toast.error("Order not found");
        navigate("/orders");
        return;
      }
      setLoadError(getApiErrorMessage(err, "Failed to load order details"));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [orderId, navigate]);

  useEffect(() => {
    void fetchOrder();
  }, [fetchOrder]);

  if (isLoading) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-background text-foreground w-full px-4 md:px-6 py-20 flex items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-background text-foreground w-full">
        <ErrorState
          message={loadError}
          onRetry={() => {
            void fetchOrder();
          }}
        />
      </div>
    );
  }

  if (!order) return null;

  const subtotal = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const total = order.orderTotal ?? subtotal;
  const canCancel =
    order.orderStatus === "CREATED" &&
    (order.orderPaymentStatus === "PENDING" ||
      order.orderPaymentStatus === "FAILED");

  const orderDate = new Date(order.placedAt || Date.now());
  const formattedDate = `${orderDate.getDate()} ${orderDate.toLocaleDateString("en-US", { month: "long" })} ${orderDate.getFullYear()}`;
  const shortDate = `${orderDate.getDate()} ${orderDate.toLocaleDateString("en-US", { month: "short" })} ${orderDate.getFullYear()}`;
  const orderRef = order.orderReference ? order.orderReference.toUpperCase() : String(order.orderId);
  const statusDisplay = getOrderStatusDisplay(order, shortDate);

  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background text-foreground">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5">
        
        {/* Section 1: Top Meta Bar */}
        <div className="w-full mb-6">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors mb-4"
          >
            ← Back to Orders
          </Link>

          <h1 className="heading-page text-foreground mb-2">
            Order Details
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-muted-foreground">
              <span>
                Ordered on <strong className="text-foreground font-semibold">{formattedDate}</strong>
              </span>
              <span className="text-border">|</span>
              <span className="font-bold uppercase tracking-wider tabular-nums text-foreground">
                Order #{orderRef}
              </span>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              {canCancel && (
                <button
                  type="button"
                  onClick={() => setShowCancelModal(true)}
                  disabled={isCancelling}
                  className="px-3 py-1.5 border border-destructive/30 text-destructive text-xs font-bold uppercase tracking-wider hover:bg-destructive/10 transition-colors"
                >
                  Cancel Order
                </button>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="px-3.5 py-1.5 border border-border bg-card text-foreground text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors"
              >
                Download Invoice
              </button>
            </div>
          </div>
        </div>

        {/* Section 2: Metadata Summary Strip (3-Column Grid Inside One Full-Width Box) */}
        <div className="w-full bg-card border border-border rounded-none mb-6 overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-border text-xs">
            
            {/* Column 1: Shipping Address */}
            <div className="p-5 md:p-6 space-y-2">
              <h3 className="heading-section mb-3">
                Shipping Address
              </h3>
              {address ? (
                <div className="space-y-1 text-foreground">
                  <p className="font-bold text-sm text-foreground">{address.fullName}</p>
                  <p className="text-muted-foreground">{address.flatHouse}</p>
                  {address.area && address.area !== "N/A" && (
                    <p className="text-muted-foreground">{address.area}</p>
                  )}
                  <p className="text-muted-foreground">
                    {address.city}, {address.pincode}
                  </p>
                  <p className="text-muted-foreground">{address.country}</p>
                  {address.mobileNumber && (
                    <p className="text-muted-foreground pt-1">Ph: {address.mobileNumber}</p>
                  )}
                </div>
              ) : (
                <p className="text-muted-foreground">No shipping address recorded.</p>
              )}
            </div>

            {/* Column 2: Payment Method */}
            <div className="p-5 md:p-6 space-y-3">
              <h3 className="heading-section mb-3">
                Payment Method
              </h3>
              <div className="space-y-2 text-foreground">
                <p className="font-bold text-sm text-foreground">
                  {order.orderPaymentStatus === "SUCCESS"
                    ? "Razorpay / Online Payment"
                    : "Standard Payment"}
                </p>
              </div>
            </div>

            {/* Column 3: Order Summary */}
            <div className="p-5 md:p-6 space-y-2.5">
              <h3 className="heading-section mb-3">
                Order Summary
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Item(s) Subtotal:</span>
                  <span className="text-foreground font-medium tabular-nums">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="border-t border-border/40 pt-2.5 mt-2 flex justify-between items-baseline">
                  <span className="font-bold uppercase tracking-wider text-foreground text-xs">
                    Grand Total:
                  </span>
                  <span className="text-base font-black tracking-tight tabular-nums text-foreground">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* Section 3: Shipment / Items Box (Full-Width Below) */}
        <div className="w-full bg-card border border-border rounded-none mb-8 overflow-hidden">
          
          {/* Status Banner at the top of the box */}
          <div className="p-4 sm:p-5 border-b border-border bg-muted/10">
            <div>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-none border text-[10px] font-semibold uppercase tracking-wide shrink-0 mb-1 ${statusDisplay.colorClass}`}
              >
                {statusDisplay.label}
              </span>
              <p className="text-xs text-muted-foreground">
                {statusDisplay.description}
              </p>
            </div>
          </div>

          {/* Vertical List of Purchased Items */}
          <div className="divide-y divide-border/20">
            {order.items.map((item, idx) => (
              <div
                key={idx}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                {/* Thumbnail & Item Specs */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-secondary shrink-0 overflow-hidden flex items-center justify-center">
                    <ProductImage
                      src={item.primaryImageUrl}
                      alt={item.productName || "Product"}
                      className="mix-blend-multiply dark:mix-blend-normal"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <Link
                      to={`/products/${item.productId}`}
                      className="font-semibold text-sm sm:text-base text-foreground hover:underline line-clamp-1 block"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs tabular-nums text-muted-foreground">
                      Qty: {item.quantity} <span className="mx-1.5 text-border">|</span> {formatPrice(item.unitPrice)}
                    </p>
                  </div>
                </div>

                {/* Right: Item Action Button */}
                <div className="shrink-0 self-start sm:self-auto">
                  <Link
                    to={`/products/${item.productId}`}
                    className="inline-flex items-center justify-center px-4 py-2 border border-foreground bg-foreground text-background text-xs font-bold tracking-widest uppercase hover:bg-background hover:text-foreground transition-colors"
                  >
                    Buy it again
                  </Link>
                </div>
              </div>
            ))}
          </div>

        </div>

        {/* Cancel Order Confirmation Modal */}
        {showCancelModal && order && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
            <div className="bg-card border border-border rounded-none p-6 max-w-md w-full">
              <div className="flex items-center gap-3 text-destructive mb-4">
                <div className="p-2 bg-destructive/10">
                  <AlertTriangle className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-foreground">Cancel Order</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Are you sure you want to cancel order{" "}
                <strong className="text-foreground">
                  #{orderRef}
                </strong>
                ? This will release reserved inventory and cancel this order.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCancelModal(false)}
                  disabled={isCancelling}
                  className="px-4 py-2 text-sm font-medium border border-border rounded-none hover:bg-muted text-foreground transition-colors disabled:opacity-50"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={handleCancelOrder}
                  disabled={isCancelling}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-destructive text-destructive-foreground rounded-none hover:bg-destructive/90 transition-colors disabled:opacity-50"
                >
                  {isCancelling && <Loader2 className="w-4 h-4 animate-spin" />}
                  Confirm Cancellation
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
