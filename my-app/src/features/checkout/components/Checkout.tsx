import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCartStore } from "@/store/cartStore"
import { useAuthStore } from "@/store/authStore";
import { addressesApi } from "@/api/addresses.api";
import AddressForm from "@/features/addresses/components/AddressForm";
import OrderSummary from "@/features/checkout/components/OrderSummary";
import { usePayment } from "@/features/checkout/hooks/usePayment";
import type { AddressRequest } from "@/types";
import toast from "react-hot-toast";

interface SavedAddress {
  id: number;
  name: string;
  line: string;
  city: string;
  state: string;
  zip: string;
  phone: string;
  isDefault: boolean;
}

type CheckoutStep = "shipping" | "payment";

export default function Checkout() {
  const { cart, isLoading: cartLoading } = useCartStore(); // load the whole cart context from the store, and boolean flag if the cart is loaded or not
  const userEmail = useAuthStore((state) => state.user?.email);
  const navigate = useNavigate();

  // To discern the step at which the user is at. Has two value default start value being "shipping"
  const [currentStep, setCurrentStep] = useState<CheckoutStep>("shipping"); 

  // boolean flag to check if the form is being submitted or not
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);

  // Address array (of SavedAddress type) any new address will become part of this address array
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  // dont know which Id it is for.
  const [selectedId, setSelectedId] = useState<number | null>(null);

  // boolean flag to expand the address list
  const [isAddressListExpanded, setIsAddressListExpanded] = useState(false);

  // boolean flag to decide if to show adress form or not
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);

  // Redirect if cart is empty
  useEffect(() => {
    if (!cartLoading && (!cart || cart.itemCount === 0)) {
      navigate("/cart");
    }
  }, [cart, cartLoading, navigate]);

  // Load addresses from user's account
  useEffect(() => {
    const fetchAddress = async () => {
      try {
        const addrList = await addressesApi.getAddresses();
        if (addrList && addrList.length > 0) {
          const mapped: SavedAddress[] = addrList.map((a) => ({
            id: a.addressId,
            name: a.fullName,
            line: `${a.flatHouse}${a.area && a.area !== "N/A" ? `, ${a.area}` : ""}`,
            city: a.city,
            state: a.state,
            zip: a.pincode,
            phone: a.mobileNumber,
            isDefault: a.isDefault,
          }));
          setAddresses(mapped);
          const defaultAddr = mapped.find((a) => a.isDefault) || mapped[0];
          setSelectedId(defaultAddr.id);
          setShowNewAddressForm(false);
        } else {
          // If user has no saved addresses, skip card view and open on form
          setAddresses([]);
          setSelectedId(null);
          setShowNewAddressForm(true);
        }
      } catch {
        setAddresses([]);
        setSelectedId(null);
        setShowNewAddressForm(true);
      }
    };
    fetchAddress();
  }, []);

  const handleSaveNewAddress = async (data: AddressRequest) => {
    if (isSavingAddress) return;
    const isFirstAddress = addresses.length === 0;

    try {
      setIsSavingAddress(true);
      const addressPayload: AddressRequest = {
        ...data,
        isDefault: isFirstAddress,
      };
      const res = await addressesApi.addAddress(addressPayload);

      if (!res?.addressId) {
        toast.error("Failed to save address");
        return;
      }

      const newSavedAddress: SavedAddress = {
        id: res.addressId,
        name: data.fullName,
        line: `${data.flatHouse}, ${data.area}`,
        city: data.city,
        state: data.state,
        zip: data.pincode,
        phone: data.mobileNumber,
        isDefault: isFirstAddress,
      };

      setAddresses((prev) => [newSavedAddress, ...prev]);
      setSelectedId(newSavedAddress.id);
      setShowNewAddressForm(false);
      setIsAddressListExpanded(false);
      toast.success("Address added");
    } catch (error: unknown) {
      const responseData = (
        error as { response?: { data?: { errorMessage?: unknown } } }
      )?.response?.data;
      const errMessage =
        typeof responseData?.errorMessage === "string"
          ? responseData.errorMessage
          : undefined;
      toast.error(errMessage || "Failed to save address");
    } finally {
      setIsSavingAddress(false);
    }
  };

  const handleContinueToPayment = () => {
    if (showNewAddressForm || isSavingAddress) {
      return;
    }

    if (!selectedId && addresses.length > 0) {
      toast.error("Please select a delivery address");
      return;
    }

    // Default view works immediately and needs no form validation
    setCurrentStep("payment");
  };

  const handleFinalPayment = async () => {
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);

      const chosenAddress = addresses.find((a) => a.id === selectedId) || addresses[0];

      if (!chosenAddress) {
        toast.error("Please select a shipping address");
        setIsSubmitting(false);
        return;
      }

      // Ensure address is synced to backend for order placement
      let finalAddressId = chosenAddress.id;

      // 2. Place Order Skeleton
      const orderReference = `ORD-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
      const orderResponse = await ordersApi.placeOrder({
        orderReference,
        addressId: finalAddressId,
      });

      // 3. Initiate Razorpay Payment
      const paymentInfo = await ordersApi.initiatePayment(orderResponse.orderId);

      const loadRazorpayScript = () =>
        new Promise<boolean>((resolve) => {
          if ((window as any).Razorpay) {
            resolve(true);
            return;
          }
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        });

      const isLoaded = await loadRazorpayScript();
      if (!isLoaded) {
        toast.error("Failed to load Razorpay SDK. Please check your connection.");
        setIsSubmitting(false);
        return;
      }

      const options = {
        key: import.meta.env.VITE_API_RAZORPAY_KEY_ID,
        amount: paymentInfo.amount,
        currency: paymentInfo.currency,
        name: "MERCATUS",
        description: "Order Payment",
        order_id: paymentInfo.orderId,
        handler: async function () {
          toast.success("Payment Successful! Order Confirmed.");
          await useCartStore.getState().fetchCart();
          navigate(`/orders/${orderResponse.orderId}`, { replace: true });
        },
        modal: {
          ondismiss: function () {
            setIsSubmitting(false);
            toast("Payment window closed. Your items are safe in your cart.", {
              icon: "ℹ️",
            });
          },
        },
        prefill: {
          name: chosenAddress.name,
          contact: chosenAddress.phone,
          email: userEmail || undefined,
        },
        theme: {
          color: "#000000",
        },
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        setIsSubmitting(false);
        toast.error(
          `Payment Failed: ${response.error?.description || "Transaction declined"}`
        );
      });
      rzp.open();
    } catch (error: unknown) {
      const err = error as any;
      toast.error(
        err?.response?.data?.errorMessage || "Failed to initiate payment"
      );
      setIsSubmitting(false);
    }
  };

  if (!cart) return null;

  const selectedAddress =
    addresses.find((a) => a.id === selectedId) || addresses[0] || null;

  return (
    <div className="w-full bg-background text-foreground min-h-[calc(100vh-3.5rem)]">
      <div className="w-full px-4 md:px-6 py-4 sm:py-5 space-y-6">
        {/* Breadcrumb: plain text separated by "/", current step in bold and others muted */}
        <nav className="flex items-center text-xs tracking-wider text-muted-foreground mb-6 space-x-2.5">
          <Link
            to="/cart"
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            Cart
          </Link>
          <span className="text-muted-foreground/60">/</span>
          {currentStep === "payment" ? (
            <button
              type="button"
              onClick={() => {
                setCurrentStep("shipping");
                setIsAddressListExpanded(true);
              }}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              Shipping
            </button>
          ) : (
            <span className="font-bold text-foreground">Shipping</span>
          )}
          <span className="text-muted-foreground/60">/</span>
          <span
            className={
              currentStep === "payment"
                ? "font-bold text-foreground"
                : "text-muted-foreground"
            }
          >
            Payment
          </span>
        </nav>

        {/* 2-Column Layout: flexible left column and fixed 400px right column, stacks below 960px */}
        <div className="flex flex-col min-[960px]:flex-row gap-8 xl:gap-12 items-start">
          {/* Left Column */}
          <div className="flex-1 min-w-0 w-full space-y-8">
            {/* STEP 1: SHIPPING STEP */}
            {currentStep === "shipping" && (
              <div className="space-y-6">
                {/* Section Header with 1px black rule and Change/Done link */}
                <div className="flex items-center justify-between border-b border-black dark:border-white pb-3">
                  <h1 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-foreground">
                    Shipping address
                  </h1>
                  {addresses.length > 0 && !showNewAddressForm && (
                    <button
                      type="button"
                      onClick={() => setIsAddressListExpanded((prev) => !prev)}
                      className="text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors font-medium cursor-pointer"
                    >
                      {isAddressListExpanded ? "Done" : "Change"}
                    </button>
                  )}
                </div>

                {/* Default View: show only selected address as bordered card */}
                {!showNewAddressForm && addresses.length > 0 && !isAddressListExpanded && (
                  <div className="border border-neutral-300 dark:border-neutral-700 p-5 rounded-none space-y-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-xs sm:text-sm text-foreground">
                        {selectedAddress?.name}
                      </span>
                      {selectedAddress?.isDefault && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-black dark:border-white bg-foreground text-background">
                          Default
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>{selectedAddress?.line}</p>
                      <p>
                        {selectedAddress?.city}, {selectedAddress?.state}{" "}
                        {selectedAddress?.zip}
                      </p>
                      <p className="pt-1">{selectedAddress?.phone}</p>
                    </div>
                  </div>
                )}

                {/* Change View: expanded list of addresses as radio cards */}
                {!showNewAddressForm && addresses.length > 0 && isAddressListExpanded && (
                  <div className="space-y-3 animate-in fade-in duration-200">
                    <div className="space-y-2.5">
                      {addresses.map((addr) => {
                        const isSelected = selectedId === addr.id;
                        return (
                          <div
                            key={addr.id}
                            onClick={() => {
                              setSelectedId(addr.id);
                              setIsAddressListExpanded(false); // sets selectedId and collapses list
                            }}
                            className={`border p-4 rounded-none cursor-pointer flex items-start gap-3 transition-colors ${
                              isSelected
                                ? "border-black dark:border-white bg-neutral-50 dark:bg-neutral-900/50"
                                : "border-neutral-200 dark:border-neutral-800 hover:border-neutral-400"
                            }`}
                          >
                            {/* Circular Radio Indicator */}
                            <div className="pt-0.5 shrink-0">
                              <div
                                className={`w-4 h-4 rounded-full border flex items-center justify-center transition-colors ${
                                  isSelected
                                    ? "border-black dark:border-white"
                                    : "border-neutral-400 dark:border-neutral-600"
                                }`}
                              >
                                {isSelected && (
                                  <div className="w-2 h-2 rounded-full bg-black dark:bg-white" />
                                )}
                              </div>
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="font-semibold text-xs text-foreground">
                                  {addr.name}
                                </span>
                                {addr.isDefault && (
                                  <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.2 border border-black dark:border-white bg-foreground text-background">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground">{addr.line}</p>
                              <p className="text-xs text-muted-foreground">
                                {addr.city}, {addr.state} {addr.zip}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {addr.phone}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add a new address link under the list */}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setShowNewAddressForm(true);
                          setIsAddressListExpanded(false);
                        }}
                        className="text-xs font-bold uppercase tracking-wider text-foreground hover:text-muted-foreground underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        + Add a new address
                      </button>
                    </div>
                  </div>
                )}

                {/* Add New Address Form (or Empty state if no saved addresses) */}
                {showNewAddressForm && (
                  <div className="space-y-6 animate-in fade-in duration-200">
                    {addresses.length > 0 && (
                      <div className="pb-2">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                          New address
                        </span>
                      </div>
                    )}

                    <AddressForm
                      key={`checkout-new-address-${addresses.length}`}
                      onCancel={
                        addresses.length > 0
                          ? () => setShowNewAddressForm(false)
                          : undefined
                      }
                      onSave={handleSaveNewAddress}
                      isSaving={isSavingAddress}
                      showDefaultCheckbox={false}
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 2: PAYMENT STEP */}
            {currentStep === "payment" && (
              <div className="space-y-8 animate-in fade-in duration-200">
                {/* Chosen Address Summary Card with "Change" Link */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-black dark:border-white pb-3">
                    <h2 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-foreground">
                      Shipping to
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setCurrentStep("shipping");
                        setIsAddressListExpanded(true); // returns to the list
                      }}
                      className="text-xs uppercase tracking-wider text-muted-foreground hover:text-foreground underline underline-offset-4 transition-colors font-medium cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div className="border border-neutral-300 dark:border-neutral-700 p-5 rounded-none space-y-2">
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-xs sm:text-sm text-foreground">
                        {selectedAddress?.name}
                      </span>
                      {selectedAddress?.isDefault && (
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-black dark:border-white bg-foreground text-background">
                          Default
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>{selectedAddress?.line}</p>
                      <p>
                        {selectedAddress?.city}, {selectedAddress?.state}{" "}
                        {selectedAddress?.zip}
                      </p>
                      <p className="pt-0.5">{selectedAddress?.phone}</p>
                    </div>
                  </div>
                </div>

                {/* Payment Method Block */}
                <div className="space-y-4">
                  <div className="border-b border-black dark:border-white pb-3">
                    <h2 className="text-xs sm:text-sm font-bold uppercase tracking-widest text-foreground">
                      Payment method
                    </h2>
                  </div>

                  <div className="border border-black dark:border-white p-5 rounded-none bg-neutral-50 dark:bg-neutral-900/50 space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-4 h-4 rounded-full border border-black dark:border-white flex items-center justify-center shrink-0">
                        <div className="w-2 h-2 rounded-full bg-black dark:bg-white" />
                      </div>
                      <span className="font-semibold text-xs sm:text-sm text-foreground uppercase tracking-wider">
                        Razorpay Secure Checkout
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-7 leading-relaxed">
                      All standard cards (Visa, MasterCard, RuPay), UPI (Google Pay, PhonePe, Paytm), and NetBanking are accepted through an encrypted 256-bit payment gateway.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Order Summary (sticky, top: 24px) */}
          <OrderSummary
            items={cart.items}
            subtotal={cart.subtotal}
            currentStep={currentStep}
            isContinueDisabled={showNewAddressForm || isSavingAddress}
            continueLabel={
              showNewAddressForm
                ? "Save address to continue"
                : "Continue to payment"
            }
            isSubmitting={isSubmitting}
            onContinueToPayment={handleContinueToPayment}
            onPay={handleFinalPayment}
          />
        </div>
      </div>
    </div>
  );
}
