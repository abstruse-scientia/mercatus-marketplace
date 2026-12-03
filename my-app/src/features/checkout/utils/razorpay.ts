export interface RazorpayPrefill {
  name: string;
  contact: string;
  email?: string;
}

export interface RazorpayFailureResponse {
  error?: {
    description?: string;
  };
}

export interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: () => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
  prefill?: RazorpayPrefill;
  theme?: {
    color?: string;
  };
}

export interface RazorpayInstance {
  on: (
    event: "payment.failed",
    callback: (response: RazorpayFailureResponse) => void
  ) => void;
  open: () => void;
}

export type RazorpayConstructor = new (
  options: RazorpayOptions
) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

export const loadRazorpayScript = (): Promise<boolean> =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
