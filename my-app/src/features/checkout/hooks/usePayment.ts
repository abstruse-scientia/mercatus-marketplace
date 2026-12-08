import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { ordersApi } from "@/api/orders.api";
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
}

const getCartSignature = () => {
  const cart = useCartStore.getState().cart;
  if (!cart) return "";
  const itemsKey = [...cart.items]
    .sort((a, b) => a.productId - b.productId)
    .map((item) => `${item.productId}:${item.quantity}:${item.unitPrice}`)
    .join("|");
  return `${cart.subtotal}:${cart.itemCount}:${itemsKey}`;
};

export const usePayment = () => {
  const [isPaying, setIsPaying] = useState(false);
  const pendingOrderRef = useRef<PendingOrder | null>(null);
  const navigate = useNavigate();

  const pay = async ({ addressId, prefill }: PayParams) => {
    if (isPaying) return;

    try {
      setIsPaying(true);

      const cartSignature = getCartSignature();
      let pendingOrder = pendingOrderRef.current;

      if (
        pendingOrder &&
        (pendingOrder.addressId !== addressId ||
          pendingOrder.cartSignature !== cartSignature)
      ) {
        pendingOrderRef.current = null;
        pendingOrder = null;
      }

      if (!pendingOrder) {
        // 2. Place Order Skeleton
        const orderReference = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
        const orderResponse = await ordersApi.placeOrder({
          orderReference,
          addressId,
        });
        pendingOrder = {
          orderId: orderResponse.orderId,
          addressId,
          cartSignature,
        };
        pendingOrderRef.current = pendingOrder;
      }

      if (!pendingOrder.paymentInfo) {
        // 3. Initiate Razorpay Payment
        pendingOrder.paymentInfo = await ordersApi.initiatePayment(
          pendingOrder.orderId
        );
      }

      const { orderId: createdOrderId, paymentInfo } = pendingOrder;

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
          pendingOrderRef.current = null;
          toast.success("Payment Successful! Order Confirmed.");
          await useCartStore.getState().fetchCart();
          navigate(`/orders/${createdOrderId}`, { replace: true });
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

  return { pay, isPaying };
};
