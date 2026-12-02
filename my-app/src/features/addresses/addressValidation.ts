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

export const ADDRESS_FIELD_MAX_LENGTHS = {
  fullName: 100,
  flatHouse: 255,
  area: 255,
  landmark: 255,
  city: 50,
  state: 50,
  country: 50,
  pincode: 10,
} as const;

export const ADDRESS_REQUIRED_FIELDS: Array<keyof AddressFormData> = [
  "fullName",
  "phoneDigits",
  "flatHouse",
  "area",
  "pincode",
  "city",
  "state",
  "country",
];

const HAS_LETTER_REGEX = /\p{L}/u;
const CITY_OR_STATE_REGEX = /^[\p{L}\p{M} '\u2019.-]+$/u;
const INDIA_PINCODE_REGEX = /^\d{6}$/;
const INTL_PINCODE_REGEX = /^[a-zA-Z0-9]{3,10}$/;

const validatePlaceName = (
  label: string,
  trimmed: string,
  maxLength: number
): string => {
  if (!trimmed) return `${label} is required`;
  if (!CITY_OR_STATE_REGEX.test(trimmed)) {
    return `${label} can only contain letters, spaces, hyphens, apostrophes, and periods`;
  }
  if (!HAS_LETTER_REGEX.test(trimmed)) {
    return `${label} must contain at least one letter`;
  }
  if (trimmed.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters`;
  }
  return "";
};

/**
 * Validates an individual address form field.
 */
export const validateAddressField = (
  name: keyof AddressFormData,
  value: string,
  formData?: Pick<AddressFormData, "countryCode" | "country">
): string => {
  const trimmed = value.trim();

  switch (name) {
    case "fullName":
      if (!trimmed) return "Full name is required";
      if (trimmed.length < 2) return "Full name must be at least 2 characters";
      if (!HAS_LETTER_REGEX.test(trimmed)) {
        return "Full name must contain at least one letter";
      }
      if (trimmed.length > ADDRESS_FIELD_MAX_LENGTHS.fullName) {
        return `Full name cannot exceed ${ADDRESS_FIELD_MAX_LENGTHS.fullName} characters`;
      }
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
      if (!trimmed) return "Flat / House number is required";
      if (trimmed.length > ADDRESS_FIELD_MAX_LENGTHS.flatHouse) {
        return `Flat / House number cannot exceed ${ADDRESS_FIELD_MAX_LENGTHS.flatHouse} characters`;
      }
      return "";
    case "area":
      if (!trimmed) return "Area / Street is required";
      if (!HAS_LETTER_REGEX.test(trimmed)) {
        return "Area / Street must contain at least one letter";
      }
      if (trimmed.length > ADDRESS_FIELD_MAX_LENGTHS.area) {
        return `Area / Street cannot exceed ${ADDRESS_FIELD_MAX_LENGTHS.area} characters`;
      }
      return "";
    case "landmark":
      if (trimmed.length > ADDRESS_FIELD_MAX_LENGTHS.landmark) {
        return `Landmark cannot exceed ${ADDRESS_FIELD_MAX_LENGTHS.landmark} characters`;
      }
      return "";
    case "pincode": {
      if (!trimmed) return "Pincode is required";
      const isIndia = (formData?.country ?? "India").trim().toLowerCase() === "india";
      if (isIndia) {
        if (!INDIA_PINCODE_REGEX.test(trimmed)) {
          return "Pincode must be exactly 6 digits";
        }
      } else if (!INTL_PINCODE_REGEX.test(trimmed)) {
        return "Postal code must be 3-10 letters or digits";
      }
      return "";
    }
    case "city":
      return validatePlaceName("City", trimmed, ADDRESS_FIELD_MAX_LENGTHS.city);
    case "state":
      return validatePlaceName("State", trimmed, ADDRESS_FIELD_MAX_LENGTHS.state);
    case "country":
      if (!trimmed) return "Country is required";
      if (trimmed.length > ADDRESS_FIELD_MAX_LENGTHS.country) {
        return `Country cannot exceed ${ADDRESS_FIELD_MAX_LENGTHS.country} characters`;
      }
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

  ADDRESS_REQUIRED_FIELDS.forEach((field) => {
    const val = typeof data[field] === "string" ? (data[field] as string) : "";
    const error = validateAddressField(field, val, data);
    if (error) {
      errors[field] = error;
    }
  });

  return errors;
};
