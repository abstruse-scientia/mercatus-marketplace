import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import axios from "axios";
import { ordersApi } from "../api/orders.api";
import type { OrderResponse } from "../types";
import toast from "react-hot-toast";
import { AlertTriangle, Loader2, Package } from "lucide-react";
import { Button } from "./ui/button";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";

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
    try {
      setIsCancelling(true);
      await ordersApi.cancelOrder(Number(orderId));
      toast.success("Order cancelled successfully");
      setShowCancelModal(false);
      const updatedOrder = await ordersApi.getOrderById(Number(orderId));
      setOrder(updatedOrder);
    } catch (err: any) {
      toast.error(err?.response?.data?.errorMessage || "Failed to cancel order");
    } finally {
      setIsCancelling(false);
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
      <div className="min-h-[calc(100vh-3.5rem)] bg-background text-foreground flex items-center justify-center py-20">
        <div className="animate-pulse space-y-4 text-center">
          <div className="h-8 w-64 bg-muted/30 rounded-none mx-auto"></div>
          <div className="h-4 w-48 bg-muted/30 rounded-none mx-auto"></div>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-background text-foreground flex items-center justify-center px-4 py-20">
        <div className="max-w-md w-full text-center space-y-4">
          <div className="bg-destructive/10 text-destructive p-4 border border-destructive/20 rounded-none text-xs font-medium">
            {loadError}
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void fetchOrder();
            }}
            className="rounded-none"
          >
            Retry
          </Button>
        </div>
      </div>
    );
  }

  if (!order) return null;

  const subtotal = order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
  const shipping = 9.0;
  const tax = 5.0;
  const total = subtotal + shipping + tax;
  const isCancelled = order.orderStatus === "CANCELLED";
  const isPending = order.orderStatus === "CREATED" && order.orderPaymentStatus === "PENDING";

  const orderDate = new Date(order.placedAt || Date.now());
  const formattedDate = `${orderDate.getDate()} ${orderDate.toLocaleDateString("en-US", { month: "long" })} ${orderDate.getFullYear()}`;
  const shortDate = `${orderDate.getDate()} ${orderDate.toLocaleDateString("en-US", { month: "short" })} ${orderDate.getFullYear()}`;
  const orderRef = order.orderReference ? order.orderReference.toUpperCase() : String(order.orderId);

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

          <h1 className="text-xl md:text-2xl font-bold tracking-tight uppercase text-foreground mb-2">
            Order Details
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-muted-foreground">
              <span>
                Ordered on <strong className="text-foreground font-semibold">{formattedDate}</strong>
              </span>
              <span className="text-border">|</span>
              <span className="font-mono font-bold uppercase tracking-wider text-foreground">
                Order #{orderRef}
              </span>
            </div>

            <div className="flex items-center gap-3 self-start sm:self-auto">
              {isPending && (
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
              <h3 className="font-bold uppercase tracking-wider text-muted-foreground text-[11px] mb-3">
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
              <h3 className="font-bold uppercase tracking-wider text-muted-foreground text-[11px] mb-3">
                Payment Method
              </h3>
              <div className="space-y-2 text-foreground">
                <p className="font-bold text-sm text-foreground">
                  {order.orderPaymentStatus === "SUCCESS"
                    ? "Razorpay / Online Payment"
                    : "Standard Payment"}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="text-muted-foreground">Status:</span>
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium tracking-wide ${
                      order.orderPaymentStatus === "SUCCESS"
                        ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400"
                        : order.orderPaymentStatus === "FAILED"
                          ? "border-destructive/20 bg-destructive/5 text-destructive"
                          : "border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    <span
                      className={`w-1 h-1 rounded-full ${
                        order.orderPaymentStatus === "SUCCESS"
                          ? "bg-emerald-500"
                          : order.orderPaymentStatus === "FAILED"
                            ? "bg-destructive"
                            : "bg-amber-500"
                      }`}
                    ></span>
                    {order.orderPaymentStatus}
                  </span>
                </div>
              </div>
            </div>

            {/* Column 3: Order Summary */}
            <div className="p-5 md:p-6 space-y-2.5">
              <h3 className="font-bold uppercase tracking-wider text-muted-foreground text-[11px] mb-3">
                Order Summary
              </h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Item(s) Subtotal:</span>
                  <span className="text-foreground font-medium">
                    ${subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Shipping:</span>
                  <span className="text-foreground font-medium">
                    ${shipping.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-muted-foreground">
                  <span>Tax:</span>
                  <span className="text-foreground font-medium">
                    ${tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="border-t border-border/40 pt-2.5 mt-2 flex justify-between items-baseline">
                  <span className="font-bold uppercase tracking-wider text-foreground text-xs">
                    Grand Total:
                  </span>
                  <span className="text-base font-black tracking-tight text-foreground">
                    ${total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
            {isCancelled ? (
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-destructive/20 bg-destructive/5 text-destructive text-[10px] font-bold tracking-wider mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-destructive"></span>
                  CANCELLED
                </span>
                <p className="text-xs text-muted-foreground">
                  Your order was cancelled on {shortDate}.
                </p>
              </div>
            ) : isPending ? (
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400 text-[10px] font-bold tracking-wider mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  PENDING PAYMENT
                </span>
                <p className="text-xs text-muted-foreground">
                  Payment is pending for this order.
                </p>
              </div>
            ) : (
              <div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold tracking-wider mb-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  {order.orderStatus === "SHIPPED"
                    ? "IN TRANSIT"
                    : order.orderStatus === "DELIVERED"
                      ? "DELIVERED"
                      : "CONFIRMED"}
                </span>
                <p className="text-xs text-muted-foreground">
                  Your order was confirmed on {shortDate}.
                </p>
              </div>
            )}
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
                    {item.primaryImageUrl ? (
                      <img
                        src={item.primaryImageUrl}
                        alt={item.productName || "Product"}
                        className="w-full h-full object-cover mix-blend-multiply dark:mix-blend-normal"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-muted-foreground/40" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <Link
                      to={`/products/${item.productId}`}
                      className="font-semibold text-sm sm:text-base text-foreground hover:underline line-clamp-1 block"
                    >
                      {item.productName}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Qty: {item.quantity} <span className="mx-1.5 text-border">|</span> ${item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-card border border-border rounded-none p-6 max-w-md w-full shadow-xl">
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
