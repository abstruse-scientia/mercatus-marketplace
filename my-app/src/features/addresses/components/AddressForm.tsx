import React, { useRef, useState } from "react";
import type { AddressRequest, Address } from "@/types";
import { FormField } from "./FormField";
import {
  ADDRESS_FIELD_MAX_LENGTHS,
  ADDRESS_REQUIRED_FIELDS,
  COUNTRY_CODES,
  parsePhoneNumber,
  buildFullPhoneNumber,
  validateAddressField,
  validateAddressForm,
  type AddressFormData,
} from "@/features/addresses/addressValidation";

export interface AddressFormProps {
  initialData?: Address | null;
  onCancel?: () => void;
  onSave: (data: AddressRequest) => Promise<void>;
  isSaving: boolean;
  submitLabel?: string;
  cancelLabel?: string;
  showDefaultCheckbox?: boolean;
}

const getInitialFormData = (initialData?: Address | null): AddressFormData => {
  if (!initialData) {
    return {
      fullName: "",
      countryCode: "+91",
      phoneDigits: "",
      flatHouse: "",
      area: "",
      landmark: "",
      pincode: "",
      city: "",
      state: "",
      country: "India",
      isDefault: false,
    };
  }

  const parsedPhone = parsePhoneNumber(initialData.mobileNumber);

  return {
    fullName: initialData.fullName || "",
    countryCode: parsedPhone.countryCode,
    phoneDigits: parsedPhone.phoneDigits,
    flatHouse: initialData.flatHouse || "",
    area: initialData.area && initialData.area !== "N/A" ? initialData.area : "",
    landmark: initialData.landmark || "",
    pincode: initialData.pincode || "",
    city: initialData.city || "",
    state: initialData.state || "",
    country: initialData.country || "India",
    isDefault: Boolean(initialData.isDefault),
  };
};

const AddressForm = ({
  initialData,
  onCancel,
  onSave,
  isSaving,
  submitLabel = "Save Address",
  cancelLabel = "Cancel",
  showDefaultCheckbox = true,
}: AddressFormProps) => {
  const formRef = useRef<HTMLFormElement>(null);

  const [formData, setFormData] = useState<AddressFormData>(() =>
    getInitialFormData(initialData)
  );

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const nextValue =
      name === "phoneDigits" ? value.replace(/[^0-9]/g, "") : value;

    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : nextValue,
    }));
  };

  const handleBlur = (field: keyof AddressFormData) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const getFieldError = (field: keyof AddressFormData): string | undefined => {
    if (!touched[field]) return undefined;
    const value = typeof formData[field] === "string" ? (formData[field] as string) : "";
    return validateAddressField(field, value, formData) || undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark all fields as touched on submit
    const allTouched: Record<string, boolean> = {
      fullName: true,
      phoneDigits: true,
      flatHouse: true,
      area: true,
      pincode: true,
      city: true,
      state: true,
      country: true,
    };
    setTouched(allTouched);

    const validationErrors = validateAddressForm(formData);
    const firstInvalidField = ADDRESS_REQUIRED_FIELDS.find((field) =>
      Boolean(validationErrors[field])
    );

    if (firstInvalidField) {
      setHasAttemptedSubmit(true);
      formRef.current
        ?.querySelector<HTMLInputElement>(`#address-${firstInvalidField}`)
        ?.focus();
      return;
    }

    setHasAttemptedSubmit(false);

    const fullMobile = buildFullPhoneNumber(
      formData.countryCode,
      formData.phoneDigits
    );

    const payload: AddressRequest = {
      fullName: formData.fullName.trim(),
      mobileNumber: fullMobile,
      flatHouse: formData.flatHouse.trim(),
      area: formData.area.trim(),
      landmark: formData.landmark?.trim() || "",
      pincode: formData.pincode.trim(),
      city: formData.city.trim(),
      state: formData.state.trim(),
      country: formData.country.trim(),
      isDefault: formData.isDefault,
    };

    await onSave(payload);
  };

  const showSubmitError =
    hasAttemptedSubmit && Object.values(validateAddressForm(formData)).some(Boolean);

  return (
    <div className="w-full bg-card text-card-foreground">
      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-6">
        {/* Full Name & Phone Number */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <FormField
            id="address-fullName"
            label="Full Name"
            required
            error={getFieldError("fullName")}
          >
            <input
              id="address-fullName"
              type="text"
              name="fullName"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.fullName}
              value={formData.fullName}
              onChange={handleChange}
              onBlur={() => handleBlur("fullName")}
              placeholder="Enter full name"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("fullName")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>

          <FormField
            id="address-phoneDigits"
            label="Mobile Number"
            required
            error={getFieldError("phoneDigits")}
          >
            <div className="flex gap-2">
              <select
                id="address-countryCode"
                name="countryCode"
                value={formData.countryCode}
                onChange={handleChange}
                aria-label="Country Code"
                className="w-28 px-2 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors cursor-pointer shrink-0"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                id="address-phoneDigits"
                type="tel"
                inputMode="numeric"
                name="phoneDigits"
                value={formData.phoneDigits}
                onChange={handleChange}
                onBlur={() => handleBlur("phoneDigits")}
                placeholder="Enter mobile number"
                className={`flex-1 min-w-0 px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                  getFieldError("phoneDigits")
                    ? "border-destructive focus:border-destructive"
                    : "border-border focus:border-foreground"
                }`}
              />
            </div>
          </FormField>
        </div>

        {/* Flat / House No. & Area */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <FormField
            id="address-flatHouse"
            label="Flat / House No."
            required
            error={getFieldError("flatHouse")}
          >
            <input
              id="address-flatHouse"
              type="text"
              name="flatHouse"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.flatHouse}
              value={formData.flatHouse}
              onChange={handleChange}
              onBlur={() => handleBlur("flatHouse")}
              placeholder="Enter flat, house no."
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("flatHouse")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>

          <FormField
            id="address-area"
            label="Area / Street"
            required
            error={getFieldError("area")}
          >
            <input
              id="address-area"
              type="text"
              name="area"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.area}
              value={formData.area}
              onChange={handleChange}
              onBlur={() => handleBlur("area")}
              placeholder="Enter area or street"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("area")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>
        </div>

        {/* Landmark & Pincode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <FormField
            id="address-landmark"
            label="Landmark"
            optional
          >
            <input
              id="address-landmark"
              type="text"
              name="landmark"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.landmark}
              value={formData.landmark || ""}
              onChange={handleChange}
              placeholder="Enter landmark"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </FormField>

          <FormField
            id="address-pincode"
            label="Pincode / Postal Code"
            required
            error={getFieldError("pincode")}
          >
            <input
              id="address-pincode"
              type="text"
              name="pincode"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.pincode}
              value={formData.pincode}
              onChange={handleChange}
              onBlur={() => handleBlur("pincode")}
              placeholder="Enter pincode"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("pincode")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>
        </div>

        {/* City & State (Free-text input) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <FormField
            id="address-city"
            label="City"
            required
            error={getFieldError("city")}
          >
            <input
              id="address-city"
              type="text"
              name="city"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.city}
              value={formData.city}
              onChange={handleChange}
              onBlur={() => handleBlur("city")}
              placeholder="Enter city"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("city")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>

          <FormField
            id="address-state"
            label="State"
            required
            error={getFieldError("state")}
          >
            <input
              id="address-state"
              type="text"
              name="state"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.state}
              value={formData.state}
              onChange={handleChange}
              onBlur={() => handleBlur("state")}
              placeholder="Enter state"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("state")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>
        </div>

        {/* Country */}
        <div className="space-y-1.5 max-w-md">
          <FormField
            id="address-country"
            label="Country"
            required
            error={getFieldError("country")}
          >
            <input
              id="address-country"
              type="text"
              name="country"
              maxLength={ADDRESS_FIELD_MAX_LENGTHS.country}
              value={formData.country}
              onChange={handleChange}
              onBlur={() => handleBlur("country")}
              placeholder="Enter country"
              className={`w-full px-3.5 py-2.5 rounded-none border bg-background text-foreground text-xs sm:text-sm focus:outline-none transition-colors placeholder:text-muted-foreground ${
                getFieldError("country")
                  ? "border-destructive focus:border-destructive"
                  : "border-border focus:border-foreground"
              }`}
            />
          </FormField>
        </div>

        {/* Default Checkbox */}
        {showDefaultCheckbox && (
          <div className="pt-2">
            <label
              htmlFor="address-isDefault"
              className="inline-flex items-center gap-3 cursor-pointer group select-none"
            >
              <input
                id="address-isDefault"
                type="checkbox"
                name="isDefault"
                checked={formData.isDefault}
                onChange={handleChange}
                className="w-4 h-4 rounded-none border border-border accent-foreground cursor-pointer"
              />
              <div className="flex flex-col">
                <span className="text-xs font-bold uppercase tracking-wider text-foreground">
                  Set as Default Address
                </span>
                <span className="text-[11px] text-muted-foreground">
                  This will be used as your primary shipping address.
                </span>
              </div>
            </label>
          </div>
        )}

        {/* Actions Bottom Bar */}
        <div className="pt-6 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {showSubmitError ? (
            <p role="alert" className="text-xs text-destructive font-medium">
              Please fix the highlighted fields
            </p>
          ) : (
            <span />
          )}
          <div className="flex items-center justify-end gap-3">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isSaving}
                className="px-5 py-2 border border-border bg-card text-foreground text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors rounded-none disabled:opacity-50 cursor-pointer"
              >
                {cancelLabel}
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2 border border-foreground bg-foreground text-background text-xs font-bold uppercase tracking-wider hover:bg-background hover:text-foreground transition-colors rounded-none disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? "Saving..." : submitLabel}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddressForm;
