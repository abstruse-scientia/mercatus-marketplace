import React, { useState, useEffect } from "react";
import type { AddressRequest, Address } from "@/types";

interface AddressFormProps {
  initialData?: Address | null;
  onClose: () => void;
  onSave: (data: AddressRequest) => Promise<void>;
  isSaving: boolean;
}

const AddressForm = ({
  initialData,
  onClose,
  onSave,
  isSaving,
}: AddressFormProps) => {
  const [formData, setFormData] = useState<AddressRequest>({
    fullName: "",
    mobileNumber: "",
    flatHouse: "",
    area: "",
    landmark: "",
    pincode: "",
    city: "",
    state: "",
    country: "India",
    isDefault: false,
  });

  useEffect(() => {
    if (initialData) {
      setFormData({
        fullName: initialData.fullName,
        mobileNumber: initialData.mobileNumber,
        flatHouse: initialData.flatHouse,
        area: initialData.area,
        landmark: initialData.landmark || "",
        pincode: initialData.pincode,
        city: initialData.city,
        state: initialData.state,
        country: initialData.country,
        isDefault: initialData.isDefault,
      });
    }
  }, [initialData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSave(formData);
  };

  return (
    <div className="w-full bg-card text-card-foreground">
      {/* Top Header */}
      <div className="border-b border-border pb-4 mb-6">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors mb-2"
        >
          ← Back to Addresses
        </button>
        <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-foreground">
          {initialData ? "Edit Address" : "Add New Address"}
        </h2>
      </div>

      {/* Full-Width Form Grid */}
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Full Name
            </label>
            <input
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder="Enter full name"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Mobile Number
            </label>
            <input
              type="tel"
              name="mobileNumber"
              required
              value={formData.mobileNumber}
              onChange={handleChange}
              placeholder="Enter mobile number"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Flat / House No.
            </label>
            <input
              type="text"
              name="flatHouse"
              required
              value={formData.flatHouse}
              onChange={handleChange}
              placeholder="Enter flat, house no."
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Area / Street
            </label>
            <input
              type="text"
              name="area"
              required
              value={formData.area}
              onChange={handleChange}
              placeholder="Enter area or street"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Landmark{" "}
              <span className="text-muted-foreground font-normal lowercase">
                (optional)
              </span>
            </label>
            <input
              type="text"
              name="landmark"
              value={formData.landmark}
              onChange={handleChange}
              placeholder="Enter landmark"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              Pincode
            </label>
            <input
              type="text"
              name="pincode"
              required
              value={formData.pincode}
              onChange={handleChange}
              placeholder="Enter pincode"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              City
            </label>
            <input
              type="text"
              name="city"
              required
              value={formData.city}
              onChange={handleChange}
              placeholder="Enter city"
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
              State
            </label>
            <select
              name="state"
              required
              value={formData.state}
              onChange={handleChange}
              className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors cursor-pointer"
            >
              <option value="" disabled>
                Select state
              </option>
              <option value="Andhra Pradesh">Andhra Pradesh</option>
              <option value="Arunachal Pradesh">Arunachal Pradesh</option>
              <option value="Assam">Assam</option>
              <option value="Bihar">Bihar</option>
              <option value="Chhattisgarh">Chhattisgarh</option>
              <option value="Goa">Goa</option>
              <option value="Gujarat">Gujarat</option>
              <option value="Haryana">Haryana</option>
              <option value="Himachal Pradesh">Himachal Pradesh</option>
              <option value="Jharkhand">Jharkhand</option>
              <option value="Karnataka">Karnataka</option>
              <option value="Kerala">Kerala</option>
              <option value="Madhya Pradesh">Madhya Pradesh</option>
              <option value="Maharashtra">Maharashtra</option>
              <option value="Manipur">Manipur</option>
              <option value="Meghalaya">Meghalaya</option>
              <option value="Mizoram">Mizoram</option>
              <option value="Nagaland">Nagaland</option>
              <option value="Odisha">Odisha</option>
              <option value="Punjab">Punjab</option>
              <option value="Rajasthan">Rajasthan</option>
              <option value="Sikkim">Sikkim</option>
              <option value="Tamil Nadu">Tamil Nadu</option>
              <option value="Telangana">Telangana</option>
              <option value="Tripura">Tripura</option>
              <option value="Uttar Pradesh">Uttar Pradesh</option>
              <option value="Uttarakhand">Uttarakhand</option>
              <option value="West Bengal">West Bengal</option>
              <option value="Andaman and Nicobar Islands">
                Andaman and Nicobar Islands
              </option>
              <option value="Chandigarh">Chandigarh</option>
              <option value="Dadra and Nagar Haveli and Daman and Diu">
                Dadra and Nagar Haveli and Daman and Diu
              </option>
              <option value="Delhi">Delhi</option>
              <option value="Jammu and Kashmir">Jammu and Kashmir</option>
              <option value="Ladakh">Ladakh</option>
              <option value="Lakshadweep">Lakshadweep</option>
              <option value="Puducherry">Puducherry</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5 max-w-md">
          <label className="block text-xs font-bold uppercase tracking-wider text-foreground">
            Country
          </label>
          <select
            name="country"
            required
            value={formData.country}
            onChange={handleChange}
            className="w-full px-3.5 py-2.5 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors cursor-pointer"
          >
            <option value="India">India</option>
          </select>
        </div>

        <div className="pt-2">
          <label className="inline-flex items-center gap-3 cursor-pointer group select-none">
            <input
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

        {/* Actions Bottom Bar */}
        <div className="pt-6 border-t border-border flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-5 py-2 border border-border bg-card text-foreground text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors rounded-none disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2 border border-foreground bg-foreground text-background text-xs font-bold uppercase tracking-wider hover:bg-background hover:text-foreground transition-colors rounded-none disabled:opacity-50"
          >
            {isSaving ? "Saving..." : "Save Address"}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddressForm;
