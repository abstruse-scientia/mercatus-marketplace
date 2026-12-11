import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import toast from "react-hot-toast";
import { ordersApi } from "@/api/orders.api";
import { useAuthStore } from "@/store/authStore";
import { useCartStore } from "@/store/cartStore";
import type { PaymentResponse } from "@/types";
import {
  loadRazorpayScript,
  type RazorpayOptions,
  type RazorpayPrefill,
} from "@/features/checkout/utils/razorpay";

export interface PayParams {
  addressId: number;
  prefill: RazorpayPrefill;
}

interface PendingOrder {
  orderId: number;
  paymentInfo?: PaymentResponse;
  addressId: number;
  cartSignature: string;
  createdAt: number;
}

const PENDING_ORDER_KEY = "pendingOrder";
const PENDING_ORDER_TTL_MS = 8 * 60 * 1000;

const loadPendingOrder = (): PendingOrder | null => {
  try {
    const raw = sessionStorage.getItem(PENDING_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingOrder>;
    if (
      !parsed ||
      typeof parsed !== "object" ||
      typeof parsed.orderId !== "number" ||
      typeof parsed.addressId !== "number" ||
      typeof parsed.cartSignature !== "string" ||
      typeof parsed.createdAt !== "number" ||
      !Number.isFinite(parsed.createdAt)
    ) {
      sessionStorage.removeItem(PENDING_ORDER_KEY);
      return null;
    }
    return parsed as PendingOrder;
  } catch {
    try {
      sessionStorage.removeItem(PENDING_ORDER_KEY);
    } catch {
      // Ignore storage access errors
    }
    return null;
  }
};

const savePendingOrder = (order: PendingOrder) => {
  try {
    sessionStorage.setItem(PENDING_ORDER_KEY, JSON.stringify(order));
  } catch {
    // Ignore storage write errors
  }
};

const clearPendingOrder = () => {
  try {
    sessionStorage.removeItem(PENDING_ORDER_KEY);
  } catch {
    // Ignore storage remove errors
  }
};

const isApiError = (error: unknown): boolean => {
  if (axios.isAxiosError(error)) {
    return Boolean(error.response);
  }
  return (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    Boolean((error as { response?: unknown }).response)
  );
};

useAuthStore.subscribe((state, prevState) => {
  if (
    (prevState.isAuthenticated && !state.isAuthenticated) ||
    (prevState.jwtToken !== null && state.jwtToken === null)
  ) {
    clearPendingOrder();
  }
});

const getCartSignature = () => {
  const cart = useCartStore.getState().cart;
  if (!cart) return "";
  const itemsKey = [...cart.items]
    .sort((a, b) => a.productId - b.productId)
    .map((item) => `${item.productId}:${item.quantity}:${item.unitPrice}`)
    .join("|");
  return `${cart.subtotal}:${cart.itemCount}:${itemsKey}`;
};

const createPendingOrder = async (
  addressId: number,
  cartSignature: string,
): Promise<PendingOrder & { paymentInfo: PaymentResponse }> => {
  // 2. Place Order Skeleton
  const orderReference = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const orderResponse = await ordersApi.placeOrder({
    orderReference,
    addressId,
  });
  const newOrder: PendingOrder = {
    orderId: orderResponse.orderId,
    addressId,
    cartSignature,
    createdAt: Date.now(),
  };
  savePendingOrder(newOrder);

  // 3. Initiate Razorpay Payment
  const paymentInfo = await ordersApi.initiatePayment(newOrder.orderId);
  const readyOrder = { ...newOrder, paymentInfo };
  savePendingOrder(readyOrder);
  return readyOrder;
};

const resolvePendingOrder = async (
  addressId: number,
  cartSignature: string,
): Promise<PendingOrder & { paymentInfo: PaymentResponse }> => {
  const stored = loadPendingOrder();

  if (
    stored &&
    (stored.addressId !== addressId ||
      stored.cartSignature !== cartSignature ||
      Date.now() - stored.createdAt > PENDING_ORDER_TTL_MS)
  ) {
    clearPendingOrder();
  } else if (stored) {
    if (stored.paymentInfo) {
      return { ...stored, paymentInfo: stored.paymentInfo };
    }
    try {
      const paymentInfo = await ordersApi.initiatePayment(stored.orderId);
      const readyOrder = { ...stored, paymentInfo };
      savePendingOrder(readyOrder);
      return readyOrder;
    } catch (error: unknown) {
      if (!isApiError(error)) {
        throw error;
      }
      clearPendingOrder();
    }
  }

  return createPendingOrder(addressId, cartSignature);
};


//Written in order to better understand how to read code base 
export const usePayment = () => {

  // what the export holds
  const [isPaying, setIsPaying] = useState(false);
  const navigate = useNavigate();

  // what it accepts
  const pay = async ({ addressId, prefill }: PayParams) => {
    if (isPaying) return;

    try {
      setIsPaying(true);

      const cartSignature = getCartSignature();
      const { orderId: createdOrderId, paymentInfo } =
        await resolvePendingOrder(addressId, cartSignature);

      const isLoaded = await loadRazorpayScript();
      const RazorpayClient = window.Razorpay;
      if (!isLoaded || !RazorpayClient) {
        toast.error(
          "Failed to load Razorpay SDK. Please check your connection."
        );
        setIsPaying(false);
        return;
      }

      const options: RazorpayOptions = {
        key: import.meta.env.VITE_API_RAZORPAY_KEY_ID,
        amount: paymentInfo.amount,
        currency: paymentInfo.currency,
        name: "MERCATUS",
        description: "Order Payment",
        order_id: paymentInfo.orderId,
        handler: async function () {
          clearPendingOrder();
          useCartStore.setState({ cart: null, hasFetched: false });
          toast.success("Payment Successful! Order Confirmed.");
          navigate(`/orders/${createdOrderId}`, { replace: true });
          try {
            await useCartStore.getState().fetchCart();
          } catch {
            // Ignore background cart refresh errors
          }
        },
        modal: {
          ondismiss: function () {
            setIsPaying(false);
            toast("Payment window closed. Your items are safe in your cart.", {
              icon: "ℹ️",
            });
          },
        },
        prefill,
        theme: {
          color: "#000000",
        },
      };

      const rzp = new RazorpayClient(options);
      rzp.on("payment.failed", function (response) {
        setIsPaying(false);
        toast.error(
          `Payment Failed: ${response.error?.description || "Transaction declined"}`
        );
      });
      rzp.open();
    } catch (error: unknown) {
      const responseData = (
        error as { response?: { data?: { errorMessage?: unknown } } }
      )?.response?.data;
      const errMessage =
        typeof responseData?.errorMessage === "string"
          ? responseData.errorMessage
          : undefined;
      toast.error(errMessage || "Failed to initiate payment");
      setIsPaying(false);
    }
  };

  // what it exposes
  return { pay, isPaying };
};
