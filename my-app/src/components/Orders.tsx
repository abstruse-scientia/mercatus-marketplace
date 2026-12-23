import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ordersApi } from "../api/orders.api";
import type { OrderSummary } from "../types";
import toast from "react-hot-toast";
import { Package, AlertTriangle, Loader2 } from "lucide-react";
import { Spinner } from "./ui/Spinner";
import { EmptyState } from "./ui/EmptyState";
import { ErrorState } from "./ui/ErrorState";
import { ProductImage } from "./ui/ProductImage";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";
import { formatPrice } from "../utils/formatPrice";

const RED_BADGE = "text-red-700 dark:text-red-400 border-current";
const GREEN_BADGE = "text-green-700 dark:text-green-400 border-current";
const NEUTRAL_BADGE = "border-foreground/30 text-foreground";

function getOrderBadgeDisplay(order: OrderSummary): {
  label: string;
  colorClass: string;
} {
  if (order.orderStatus === "CANCELLED") {
    return { label: "CANCELLED", colorClass: RED_BADGE };
  }
  if (order.orderStatus === "CREATED") {
    switch (order.orderPaymentStatus) {
      case "PENDING":
        return { label: "PENDING PAYMENT", colorClass: NEUTRAL_BADGE };
      case "FAILED":
        return { label: "PAYMENT FAILED", colorClass: RED_BADGE };
      case "CANCELLED":
        return { label: "PAYMENT CANCELLED", colorClass: RED_BADGE };
      case "REFUNDED":
        return { label: "REFUNDED", colorClass: NEUTRAL_BADGE };
      case "SUCCESS":
        return { label: "CONFIRMED", colorClass: GREEN_BADGE };
    }
  }
  switch (order.orderStatus) {
    case "SHIPPED":
      return { label: "IN TRANSIT", colorClass: NEUTRAL_BADGE };
    case "DELIVERED":
      return { label: "DELIVERED", colorClass: GREEN_BADGE };
    case "RETURNED":
      return { label: "RETURNED", colorClass: NEUTRAL_BADGE };
    case "CONFIRMED":
      return { label: "CONFIRMED", colorClass: GREEN_BADGE };
  }
  return { label: order.orderStatus, colorClass: NEUTRAL_BADGE };
}

export default function Orders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [activeTab, setActiveTab] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [tabCounts, setTabCounts] = useState<
    Record<"ALL" | "CONFIRMED" | "CANCELLED", number | null>
  >({
    ALL: null,
    CONFIRMED: null,
    CANCELLED: null,
  });
  const [orderToCancel, setOrderToCancel] = useState<OrderSummary | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const hasFetchedAllCountsRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchOrders = useCallback(
    async (
      pageNumber: number,
      status: "ALL" | "CONFIRMED" | "CANCELLED",
      refreshOtherCounts = false,
    ) => {
      const currentRequestId = ++requestIdRef.current;
      setIsLoading(true);
      setLoadError(null);
      try {
        const statusParam = status === "ALL" ? undefined : status;
        const shouldFetchCounts =
          refreshOtherCounts || !hasFetchedAllCountsRef.current;
        const otherTabs = (
          ["ALL", "CONFIRMED", "CANCELLED"] as const
        ).filter((t) => t !== status);

        const [response, otherCountResults] = await Promise.all([
          ordersApi.getOrders({
            page: pageNumber,
            size: 10,
            status: statusParam,
          }),
          shouldFetchCounts
            ? Promise.allSettled(
                otherTabs.map((tab) =>
                  ordersApi
                    .getOrders({
                      page: 0,
                      size: 1,
                      status: tab === "ALL" ? undefined : tab,
                    })
                    .then((res) => ({ tab, total: res.totalElements })),
                ),
              )
            : Promise.resolve(null),
        ]);

        if (currentRequestId !== requestIdRef.current) return;

        setOrders(response.content);
        setTotalPages(response.totalPages);
        setTabCounts((prev) => {
          const next = { ...prev, [status]: response.totalElements };
          if (otherCountResults) {
            for (const result of otherCountResults) {
              if (result.status === "fulfilled") {
                next[result.value.tab] = result.value.total;
              }
            }
            if (otherCountResults.every((r) => r.status === "fulfilled")) {
              hasFetchedAllCountsRef.current = true;
            }
          }
          return next;
        });
      } catch (err: unknown) {
        if (currentRequestId !== requestIdRef.current) return;
        const message = getApiErrorMessage(err, "Failed to load orders history.");
        setLoadError(message);
        toast.error(message);
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;
    try {
      setIsCancelling(true);
      await ordersApi.cancelOrder(orderToCancel.id);
      toast.success("Order cancelled successfully");
      setOrderToCancel(null);
      await fetchOrders(page, activeTab, true);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to cancel order"));
    } finally {
      setIsCancelling(false);
    }
  };

  useEffect(() => {
    void fetchOrders(page, activeTab);
  }, [page, activeTab, fetchOrders]);

  const handleTabChange = (tab: "ALL" | "CONFIRMED" | "CANCELLED") => {
    setActiveTab(tab);
    setPage(0);
  };

  const renderBadge = (order: OrderSummary) => {
    const { label, colorClass } = getOrderBadgeDisplay(order);

    return (
      <span
        className={`inline-flex items-center justify-center h-8 min-w-[88px] px-3 rounded-none border text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap shrink-0 ${colorClass}`}
      >
        {label}
      </span>
    );
  };

  const lifetimeTotal = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5">
        
        {/* Page Header (Title + Description) */}
        <div className="w-full mb-4">
          <div className="flex flex-col gap-1 mb-4">
            <h1 className="heading-page text-foreground">
              My Orders
            </h1>
            <p className="text-xs text-muted-foreground">
              View and track all your pending, delivered, and past orders here.
            </p>
          </div>

          {/* Option B Tabs: Integrated Counts & Lifetime Spend */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
            <div className="flex gap-6 md:gap-8 text-xs font-bold tracking-wider uppercase overflow-x-auto">
              <button
                onClick={() => handleTabChange("ALL")}
                className={`pb-3 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === "ALL"
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                All Orders{" "}
                {tabCounts.ALL !== null && (
                  <span className="ml-1 text-[11px] opacity-70">
                    ({tabCounts.ALL})
                  </span>
                )}
              </button>
              <button
                onClick={() => handleTabChange("CONFIRMED")}
                className={`pb-3 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === "CONFIRMED"
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Confirmed{" "}
                {tabCounts.CONFIRMED !== null && (
                  <span className="ml-1 text-[11px] opacity-70">
                    ({tabCounts.CONFIRMED})
                  </span>
                )}
              </button>
              <button
                onClick={() => handleTabChange("CANCELLED")}
                className={`pb-3 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === "CANCELLED"
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Cancelled{" "}
                {tabCounts.CANCELLED !== null && (
                  <span className="ml-1 text-[11px] opacity-70">
                    ({tabCounts.CANCELLED})
                  </span>
                )}
              </button>
            </div>

            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-2 sm:pb-0">
              Lifetime Spend:{" "}
              <span className="font-extrabold tabular-nums text-foreground ml-1">
                {formatPrice(lifetimeTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Orders Stream (Single Column - Card Architecture) */}
        <div className="w-full">
          {isLoading ? (
            <div className="w-full px-4 md:px-6 py-20 flex items-center justify-center">
              <Spinner />
            </div>
          ) : loadError ? (
            <ErrorState
              message={loadError}
              onRetry={() => {
                void fetchOrders(page, activeTab);
              }}
              className="bg-card border border-border"
            />
          ) : orders.length === 0 ? (
            <EmptyState
              title="No orders found"
              text="You haven't placed any orders in this category yet."
              action={{ label: "Browse Collection →", href: "/products" }}
              className="bg-card border border-border"
            />
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const realItems = order.orderSummaryList || [];
                const d = new Date(order.createdAt);
                const formattedDate = `${d.toLocaleDateString("en-US", { weekday: "short" })} ${d.toLocaleDateString("en-US", { month: "short" })} ${d.getDate()}, ${d.getFullYear()}`;
                const canCancel =
                  order.orderStatus === "CREATED" &&
                  (order.orderPaymentStatus === "PENDING" ||
                    order.orderPaymentStatus === "FAILED");

                return (
                  <div
                    key={order.id}
                    className="bg-card border border-border rounded-none shadow-none"
                  >
                    {/* Card Header */}
                    <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-border bg-muted/5">
                      {/* Phone layout (< sm): 3 rows */}
                      <div className="flex flex-col gap-1.5 sm:hidden text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold uppercase tracking-wider tabular-nums text-foreground truncate">
                            Order #{order.orderReference.toUpperCase()}
                          </span>
                          {renderBadge(order)}
                        </div>
                        <div className="text-muted-foreground">
                          Placed {formattedDate}
                        </div>
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="font-bold tabular-nums text-foreground">
                            Total {formatPrice(order.totalAmount)}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {canCancel && (
                              <button
                                type="button"
                                onClick={() => setOrderToCancel(order)}
                                className="inline-flex items-center justify-center h-8 min-w-[88px] px-3 rounded-none border border-current text-red-700 dark:text-red-400 text-[10px] font-semibold uppercase tracking-wide hover:opacity-75 transition-opacity shrink-0 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                            <Link
                              to={`/orders/${order.id}`}
                              className="inline-flex items-center justify-center h-8 min-w-[88px] px-3 rounded-none border border-foreground bg-foreground text-background text-[10px] font-semibold uppercase tracking-wide hover:bg-background hover:text-foreground transition-colors shrink-0"
                            >
                              View →
                            </Link>
                          </div>
                        </div>
                      </div>

                      {/* Desktop layout (sm+) */}
                      <div className="hidden sm:flex sm:items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                          <span className="sm:w-[220px] shrink-0 font-bold uppercase tracking-wider tabular-nums text-foreground">
                            Order #{order.orderReference.toUpperCase()}
                          </span>
                          <span className="text-border">|</span>
                          <span className="sm:w-[160px] shrink-0 text-muted-foreground">
                            Placed {formattedDate}
                          </span>
                          <span className="text-border">|</span>
                          <span className="sm:w-[130px] shrink-0 font-bold tabular-nums text-foreground">
                            Total {formatPrice(order.totalAmount)}
                          </span>
                        </div>

                        <div className="flex items-center justify-end gap-2 shrink-0">
                          {renderBadge(order)}
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => setOrderToCancel(order)}
                              className="inline-flex items-center justify-center h-8 min-w-[88px] px-3 rounded-none border border-current text-red-700 dark:text-red-400 text-[10px] font-semibold uppercase tracking-wide hover:opacity-75 transition-opacity shrink-0 cursor-pointer"
                            >
                              Cancel
                            </button>
                          )}

                          <Link
                            to={`/orders/${order.id}`}
                            className="inline-flex items-center justify-center h-8 min-w-[88px] px-3 rounded-none border border-foreground bg-foreground text-background text-[10px] font-semibold uppercase tracking-wide hover:bg-background hover:text-foreground transition-colors shrink-0"
                          >
                            View →
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Card Body (Item-by-Item Horizontal Rows) */}
                    <div className="divide-y divide-border/20">
                      {realItems.length > 0 ? (
                        realItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="py-3.5 px-4 sm:py-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6"
                          >
                            {/* Col 1 & 2: Thumbnail & Details */}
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
                                  className="text-sm font-semibold text-foreground hover:underline line-clamp-2 block"
                                >
                                  {item.productName}
                                </Link>
                                <p className="text-xs font-medium text-muted-foreground">
                                  Qty: 1
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="py-3.5 px-4 sm:py-4 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-6">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-secondary shrink-0 flex items-center justify-center">
                              <Package className="w-6 h-6 text-muted-foreground/40" />
                            </div>
                            <div>
                              <h4 className="text-sm font-semibold text-foreground">Order Items</h4>
                              <p className="text-xs text-muted-foreground">
                                Details available on the order page.
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>


                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          {!isLoading && !loadError && totalPages > 1 && (
            <div className="mt-8 flex justify-between items-center text-sm">
              <span className="text-muted-foreground font-medium text-xs sm:text-sm">
                Showing page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-4 items-center">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  ←
                </button>
                <div className="flex gap-3 font-bold tabular-nums">
                  {Array.from({ length: totalPages }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setPage(i)}
                      className={`px-2 py-0.5 rounded-none transition-colors ${
                        page === i
                          ? "bg-foreground text-background"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  disabled={page >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  →
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cancel Order Confirmation Modal */}
        {orderToCancel && (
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
                  #{orderToCancel.orderReference.toUpperCase()}
                </strong>
                ? This will release all reserved items and cancel pending payment.
              </p>
              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOrderToCancel(null)}
                  disabled={isCancelling}
                  className="px-4 py-2 text-sm font-medium border border-border rounded-none hover:bg-muted text-foreground transition-colors disabled:opacity-50"
                >
                  Keep Order
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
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
