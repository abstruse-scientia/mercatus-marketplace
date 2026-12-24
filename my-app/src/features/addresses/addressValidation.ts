export interface AddressFormData {
  fullName: string;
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

export const DEFAULT_COUNTRY_CODE = "+91";
export const PHONE_DIGIT_LENGTH = 10;

/**
 * Extracts Indian phone digits from a stored phone string.
 * Returns "" for numbers carrying a non-+91 country prefix so foreign
 * numbers are never silently converted to +91 on edit.
 */
export const parsePhoneNumber = (fullPhone?: string): string => {
  if (!fullPhone) return "";

  const trimmed = fullPhone.trim();
  if (trimmed.startsWith("+")) {
    if (!trimmed.startsWith(DEFAULT_COUNTRY_CODE)) {
      return "";
    }
    return trimmed
      .slice(DEFAULT_COUNTRY_CODE.length)
      .replace(/[^0-9]/g, "");
  }

  return trimmed.replace(/[^0-9]/g, "");
};

/**
 * Combines the +91 country code and phone digits into a single phone string.
 */
export const buildFullPhoneNumber = (phoneDigits: string): string => {
  const cleanDigits = phoneDigits.replace(/[^0-9]/g, "");
  if (!cleanDigits) return "";
  return `${DEFAULT_COUNTRY_CODE} ${cleanDigits}`;
};

/**
 * Strips whitespace, a leading "+91" prefix, and non-digit characters,
 * clamping the result to 10 digits for typing and paste handling.
 */
export const normalizePhoneDigits = (raw: string): string => {
  const compact = raw.replace(/\s+/g, "");
  const withoutPrefix = compact.startsWith(DEFAULT_COUNTRY_CODE)
    ? compact.slice(DEFAULT_COUNTRY_CODE.length)
    : compact;
  return withoutPrefix.replace(/[^0-9]/g, "").slice(0, PHONE_DIGIT_LENGTH);
};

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
  formData?: Pick<AddressFormData, "country">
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
      if (cleaned.length !== PHONE_DIGIT_LENGTH) {
        return `Phone number must be ${PHONE_DIGIT_LENGTH} digits`;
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
