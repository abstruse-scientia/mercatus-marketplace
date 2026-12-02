export interface AddressFormData {
  fullName: string;
  countryCode: string;
  phoneDigits: string;
  flatHouse: string;
  area: string;
  landmark?: string;
  pincode: string;
  city: string;
  state: string;
  country: string;
  isDefault: boolean;
}

export type AddressFormErrors = Partial<Record<keyof AddressFormData, string>>;

export const COUNTRY_CODES = [
  { code: "+91", label: "IN (+91)" },
  { code: "+1", label: "US (+1)" },
  { code: "+44", label: "UK (+44)" },
  { code: "+61", label: "AU (+61)" },
  { code: "+49", label: "DE (+49)" },
  { code: "+33", label: "FR (+33)" },
  { code: "+81", label: "JP (+81)" },
  { code: "+971", label: "AE (+971)" },
  { code: "+65", label: "SG (+65)" },
] as const;

/**
 * Splits a  phone string into a country code and numeric digits.
 * Correctly handles numbers with or without spaces, e.g.:
 * "+919876543210" -> { countryCode: "+91", phoneDigits: "9876543210" }
 * "+91 9876543210" -> { countryCode: "+91", phoneDigits: "9876543210" }
 * "9876543210" -> { countryCode: "+91", phoneDigits: "9876543210" }
 */
export const parsePhoneNumber = (
  fullPhone?: string
): { countryCode: string; phoneDigits: string } => {
  if (!fullPhone) {
    return { countryCode: "+91", phoneDigits: "" };
  }

  const trimmed = fullPhone.trim();

  if (trimmed.startsWith("+")) {
    // Sort known codes by descending length to match longest prefix first (e.g. +971 before +9)
    const sortedCodes = [...COUNTRY_CODES]
      .map((c) => c.code)
      .sort((a, b) => b.length - a.length);

    const matchedCode = sortedCodes.find((code) => trimmed.startsWith(code));

    if (matchedCode) {
      const remainingDigits = trimmed
        .slice(matchedCode.length)
        .replace(/[^0-9]/g, "");
      return { countryCode: matchedCode, phoneDigits: remainingDigits };
    }

    // Generic fallback for any other +country code
    const genericMatch = trimmed.match(/^(\+\d{1,4})\s*(.*)$/);
    if (genericMatch) {
      return {
        countryCode: genericMatch[1],
        phoneDigits: genericMatch[2].replace(/[^0-9]/g, ""),
      };
    }
  }

  return {
    countryCode: "+91",
    phoneDigits: trimmed.replace(/[^0-9]/g, ""),
  };
};

/**
 * Combines country code and phone digits into a single phone string.
 */
export const buildFullPhoneNumber = (
  countryCode: string,
  phoneDigits: string
): string => {
  const cleanDigits = phoneDigits.replace(/[^0-9]/g, "");
  if (!cleanDigits) return "";
  const code = countryCode.trim() || "+91";
  return `${code} ${cleanDigits}`.trim();
};

export const MAX_MOBILE_NUMBER_LENGTH = 15;

/**
 * Validates an individual address form field.
 */
export const validateAddressField = (
  name: keyof AddressFormData,
  value: string,
  formData?: Pick<AddressFormData, "countryCode">
): string => {
  switch (name) {
    case "fullName":
      if (!value.trim()) return "Full name is required";
      if (value.trim().length < 2) return "Full name must be at least 2 characters";
      return "";
    case "phoneDigits": {
      const cleaned = value.replace(/[^0-9]/g, "");
      if (!cleaned) return "Phone number is required";
      if (cleaned.length < 7) {
        return "Enter a valid phone number (at least 7 digits)";
      }
      const fullPhone = buildFullPhoneNumber(
        formData?.countryCode ?? "+91",
        cleaned
      );
      if (fullPhone.length > MAX_MOBILE_NUMBER_LENGTH) {
        return `Phone number with country code cannot exceed ${MAX_MOBILE_NUMBER_LENGTH} characters`;
      }
      return "";
    }
    case "flatHouse":
      if (!value.trim()) return "Flat / House number is required";
      return "";
    case "area":
      if (!value.trim()) return "Area / Street is required";
      return "";
    case "pincode":
      if (!value.trim()) return "Pincode is required";
      if (value.trim().length < 3) return "Enter a valid pincode";
      return "";
    case "city":
      if (!value.trim()) return "City is required";
      return "";
    case "state":
      if (!value.trim()) return "State is required";
      return "";
    case "country":
      if (!value.trim()) return "Country is required";
      return "";
    default:
      return "";
  }
};

/**
 * Validates the entire address form and returns an errors object.
 */
export const validateAddressForm = (
  data: AddressFormData
): AddressFormErrors => {
  const errors: AddressFormErrors = {};

  const fieldsToValidate: Array<keyof AddressFormData> = [
    "fullName",
    "phoneDigits",
    "flatHouse",
    "area",
    "pincode",
    "city",
    "state",
    "country",
  ];

  fieldsToValidate.forEach((field) => {
    const val = typeof data[field] === "string" ? (data[field] as string) : "";
    const error = validateAddressField(field, val, data);
    if (error) {
      errors[field] = error;
    }
  });

  return errors;
};
