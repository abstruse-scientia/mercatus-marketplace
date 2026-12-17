import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ordersApi } from "../api/orders.api";
import type { OrderSummary } from "../types";
import toast from "react-hot-toast";
import { Package, AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";

export default function Orders() {
  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [activeTab, setActiveTab] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [orderToCancel, setOrderToCancel] = useState<OrderSummary | null>(null);
  const [isCancelling, setIsCancelling] = useState(false);

  const handleConfirmCancel = async () => {
    if (!orderToCancel) return;
    try {
      setIsCancelling(true);
      await ordersApi.cancelOrder(orderToCancel.id);
      toast.success("Order cancelled successfully");
      setOrderToCancel(null);
      await fetchOrders(page, activeTab);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, "Failed to cancel order"));
    } finally {
      setIsCancelling(false);
    }
  };

  const fetchOrders = async (pageNumber: number, status: string) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const statusParam = status === "ALL" ? undefined : status;
      const response = await ordersApi.getOrders({ page: pageNumber, size: 10, status: statusParam });
      setOrders(response.content);
      setTotalPages(response.totalPages);
      setTotalElements(response.totalElements);
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, "Failed to load orders history.");
      setLoadError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders(page, activeTab);
  }, [page, activeTab]);

  const handleTabChange = (tab: "ALL" | "CONFIRMED" | "CANCELLED") => {
    setActiveTab(tab);
    setPage(0);
  };

  const renderBadge = (order: OrderSummary) => {
    const isCancelled = order.orderStatus === "CANCELLED";
    if (isCancelled) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-destructive/20 bg-destructive/5 text-destructive text-[10px] font-medium tracking-wide">
          <span className="w-1 h-1 rounded-full bg-destructive"></span>
          CANCELLED
        </span>
      );
    }
    if (order.orderStatus === "CREATED") {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-500/20 bg-amber-500/5 text-amber-600 dark:text-amber-400 text-[10px] font-medium tracking-wide">
          <span className="w-1 h-1 rounded-full bg-amber-500"></span>
          PENDING PAYMENT
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-[10px] font-medium tracking-wide">
        <span className="w-1 h-1 rounded-full bg-emerald-500"></span>
        {order.orderStatus === "SHIPPED"
          ? "DISPATCHED"
          : order.orderStatus === "DELIVERED"
            ? "DELIVERED"
            : "CONFIRMED"}
      </span>
    );
  };

  const confirmedCount =
    activeTab === "CONFIRMED"
      ? totalElements
      : orders.filter((o) => o.orderStatus !== "CANCELLED").length;
  const cancelledCount =
    activeTab === "CANCELLED"
      ? totalElements
      : orders.filter((o) => o.orderStatus === "CANCELLED").length;
  const lifetimeTotal = orders.reduce((sum, o) => sum + o.totalAmount, 0);

  return (
    <div className="w-full min-h-[calc(100vh-3.5rem)] bg-background">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5">
        
        {/* Page Header (Title + Description) */}
        <div className="w-full mb-4">
          <div className="flex flex-col gap-1 mb-4">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-foreground">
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
                All Orders <span className="ml-1 text-[11px] opacity-70">({totalElements})</span>
              </button>
              <button
                onClick={() => handleTabChange("CONFIRMED")}
                className={`pb-3 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === "CONFIRMED"
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Confirmed <span className="ml-1 text-[11px] opacity-70">({confirmedCount})</span>
              </button>
              <button
                onClick={() => handleTabChange("CANCELLED")}
                className={`pb-3 border-b-2 whitespace-nowrap transition-colors ${
                  activeTab === "CANCELLED"
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Cancelled <span className="ml-1 text-[11px] opacity-70">({cancelledCount})</span>
              </button>
            </div>

            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground pb-2 sm:pb-0">
              Lifetime Spend:{" "}
              <span className="font-extrabold text-foreground ml-1">
                ${lifetimeTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>

        {/* Orders Stream (Single Column - Card Architecture) */}
        <div className="w-full">
          {isLoading ? (
            <div className="space-y-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="animate-pulse h-44 bg-muted/20 rounded-none border border-border"></div>
              ))}
            </div>
          ) : loadError ? (
            <div className="text-center py-20 bg-card border border-border rounded-none p-8 space-y-4">
              <p className="text-sm font-medium text-destructive">{loadError}</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void fetchOrders(page, activeTab);
                }}
                className="rounded-none"
              >
                Retry
              </Button>
            </div>
          ) : orders.length === 0 ? (
            <div className="text-center py-20 bg-card border border-border rounded-none p-8">
              <Package className="w-12 h-12 text-muted-foreground/40 mx-auto mb-4" />
              <p className="text-foreground text-lg font-bold mb-2">No orders found</p>
              <p className="text-muted-foreground text-sm font-medium mb-6">
                You haven't placed any orders in this category yet.
              </p>
              <Link
                to="/products"
                className="inline-flex items-center justify-center bg-foreground text-background px-6 py-3 rounded-none text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-opacity"
              >
                Browse Collection →
              </Link>
            </div>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => {
                const realItems = order.orderSummaryList || [];
                const d = new Date(order.createdAt);
                const formattedDate = `${d.toLocaleDateString("en-US", { weekday: "short" })} ${d.toLocaleDateString("en-US", { month: "short" })} ${d.getDate()}, ${d.getFullYear()}`;

                return (
                  <div
                    key={order.id}
                    className="bg-card border border-border rounded-none shadow-none"
                  >
                    {/* Card Header (Grouped Order Meta | Placed | Total on Left, Button on Right) */}
                    <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-muted/5">
                      <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-1 text-xs">
                        <span className="sm:w-[220px] shrink-0 font-mono font-bold uppercase tracking-wider text-foreground">
                          Order #{order.orderReference.toUpperCase()}
                        </span>
                        <span className="text-border hidden sm:inline">|</span>
                        <span className="sm:w-[160px] shrink-0 text-muted-foreground">
                          Placed {formattedDate}
                        </span>
                        <span className="text-border hidden sm:inline">|</span>
                        <span className="sm:w-[130px] shrink-0 font-bold text-foreground">
                          Total ${order.totalAmount.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 self-start sm:self-auto">
                        {order.orderStatus === "CREATED" &&
                        order.orderPaymentStatus === "PENDING" && (
                          <button
                            type="button"
                            onClick={() => setOrderToCancel(order)}
                            className="px-3 py-1.5 border border-destructive/30 text-destructive rounded-none text-xs font-bold uppercase tracking-wider hover:bg-destructive/10 transition-colors"
                          >
                            Cancel
                          </button>
                        )}

                        <Link
                          to={`/orders/${order.id}`}
                          className="inline-flex items-center justify-center px-4 py-2 border border-foreground bg-foreground text-background rounded-none text-xs font-bold tracking-widest uppercase hover:bg-background hover:text-foreground transition-colors"
                        >
                          View →
                        </Link>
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
                                  className="text-sm font-semibold text-foreground hover:underline line-clamp-2 block"
                                >
                                  {item.productName}
                                </Link>
                                <p className="text-xs font-medium text-muted-foreground">
                                  Qty: 1
                                </p>
                              </div>
                            </div>

                            {/* Status */}
                            <div className="shrink-0 flex flex-col gap-1 items-start md:min-w-[130px]">
                              <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">
                                Status
                              </span>
                              {renderBadge(order)}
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

                          <div className="shrink-0 flex flex-col gap-1 items-start md:min-w-[130px]">
                            <span className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground">
                              Status
                            </span>
                            {renderBadge(order)}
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
          {totalPages > 1 && (
            <div className="mt-8 flex justify-between items-center text-sm">
              <span className="text-muted-foreground font-medium text-xs sm:text-sm">
                Showing page {page + 1} of {totalPages}
              </span>
              <div className="flex gap-4 items-center">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-mono"
                >
                  ←
                </button>
                <div className="flex gap-3 font-mono font-bold">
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
                  className="text-muted-foreground hover:text-foreground disabled:opacity-30 disabled:cursor-not-allowed transition-colors font-mono"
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
