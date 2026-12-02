import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { addressesApi } from "@/api/addresses.api";
import AddressCard from "@/features/addresses/components/AddressCard";
import AddressForm from "@/features/addresses/components/AddressForm";
import type { Address, AddressRequest } from "@/types";
import toast from "react-hot-toast";

const AddressBook = () => {
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [settingDefaultId, setSettingDefaultId] = useState<number | null>(null);

  const fetchAddresses = async () => {
    try {
      setIsLoading(true);
      const data = await addressesApi.getAddresses();
      // Sort so default is at the top
      setAddresses(
        data.sort((a, b) => (b.isDefault ? 1 : 0) - (a.isDefault ? 1 : 0)),
      );
    } catch {
      toast.error("Failed to load addresses");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleOpenForm = (address?: Address) => {
    setEditingAddress(address || null);
    setIsFormOpen(true);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    setEditingAddress(null);
  };

  const handleSaveAddress = async (data: AddressRequest) => {
    try {
      setIsSaving(true);
      if (editingAddress) {
        await addressesApi.updateAddress(editingAddress.addressId, data);
        toast.success("Address updated successfully");
      } else {
        await addressesApi.addAddress(data);
        toast.success("Address added successfully");
      }
      handleCloseForm();
      fetchAddresses();
    } catch {
      toast.error(
        editingAddress ? "Failed to update address" : "Failed to add address",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAddress = async (addressId: number) => {
    try {
      setDeletingId(addressId);
      await addressesApi.deleteAddress(addressId);
      toast.success("Address deleted");
      fetchAddresses();
    } catch {
      toast.error("Failed to delete address");
    } finally {
      setDeletingId(null);
    }
  };

  const handleSetDefault = async (
    addressId: number,
    currentIsDefault: boolean,
  ) => {
    if (currentIsDefault) return;
    try {
      setSettingDefaultId(addressId);
      const addressToUpdate = addresses.find((a) => a.addressId === addressId);
      if (!addressToUpdate) return;

      const requestPayload: AddressRequest = {
        fullName: addressToUpdate.fullName,
        mobileNumber: addressToUpdate.mobileNumber,
        flatHouse: addressToUpdate.flatHouse,
        area: addressToUpdate.area,
        landmark: addressToUpdate.landmark,
        pincode: addressToUpdate.pincode,
        city: addressToUpdate.city,
        state: addressToUpdate.state,
        country: addressToUpdate.country,
        isDefault: true,
      };

      await addressesApi.updateAddress(addressId, requestPayload);
      toast.success("Default address updated");
      fetchAddresses();
    } catch {
      toast.error("Failed to set default address");
    } finally {
      setSettingDefaultId(null);
    }
  };

  if (isLoading && addresses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <span className="text-xs uppercase tracking-wider text-muted-foreground">
          Loading addresses...
        </span>
      </div>
    );
  }

  return (
    <div className="w-full">
      {!isFormOpen ? (
        /* Default View: Address Book */
        <div className="w-full space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-border pb-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-foreground">
                Address Book
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Manage your saved addresses for a faster checkout experience.
              </p>
            </div>

            {addresses.length > 0 && (
              <button
                type="button"
                onClick={() => handleOpenForm()}
                className="inline-flex items-center gap-1.5 px-4 py-2 border border-foreground bg-foreground text-background text-xs font-bold tracking-widest uppercase hover:bg-background hover:text-foreground transition-colors rounded-none shadow-none"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Address
              </button>
            )}
          </div>

          {/* Empty State or Vertical Address List */}
          {addresses.length === 0 ? (
            <div className="py-16 sm:py-24 text-center">
              <p className="text-xs uppercase tracking-wider font-bold text-foreground mb-1.5">
                No addresses saved
              </p>
              <p className="text-xs text-muted-foreground mb-6 max-w-sm mx-auto">
                You haven't saved any addresses yet. Add one now to make your
                next checkout perfectly smooth.
              </p>
              <button
                type="button"
                onClick={() => handleOpenForm()}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 border border-foreground bg-foreground text-background text-xs font-bold tracking-widest uppercase hover:bg-background hover:text-foreground transition-colors rounded-none shadow-none"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Address
              </button>
            </div>
          ) : (
            <div className="divide-y divide-border/20 border border-border bg-card">
              {addresses.map((address) => (
                <AddressCard
                  key={address.addressId}
                  address={address}
                  onEdit={handleOpenForm}
                  onDelete={handleDeleteAddress}
                  onSetDefault={handleSetDefault}
                  isDeleting={deletingId === address.addressId}
                  isSettingDefault={settingDefaultId === address.addressId}
                />
              ))}
            </div>
          )}

          {addresses.length > 0 && (
            <div className="text-xs text-muted-foreground pt-1">
              Showing {addresses.length}{" "}
              {addresses.length === 1 ? "address" : "addresses"}
            </div>
          )}
        </div>
      ) : (
        /* Adding View: Add New Address (or Edit Address) Form */
        <div className="w-full">
          <div className="border-b border-border pb-4 mb-6">
            <button
              type="button"
              onClick={handleCloseForm}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors mb-2 cursor-pointer"
            >
              ← Back to Addresses
            </button>
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-foreground">
              {editingAddress ? "Edit Address" : "Add New Address"}
            </h2>
          </div>
          <AddressForm
            key={editingAddress ? `edit-${editingAddress.addressId}` : "new-address"}
            initialData={editingAddress}
            onCancel={handleCloseForm}
            onSave={handleSaveAddress}
            isSaving={isSaving}
          />
        </div>
      )}
    </div>
  );
};

export default AddressBook;
