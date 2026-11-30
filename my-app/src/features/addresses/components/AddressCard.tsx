import type { Address } from "@/types";

interface AddressCardProps {
  address: Address;
  onEdit: (address: Address) => void;
  onDelete: (addressId: number) => void;
  onSetDefault: (addressId: number, currentIsDefault: boolean) => void;
  isSettingDefault?: boolean;
  isDeleting?: boolean;
}

const AddressCard = ({
  address,
  onEdit,
  onDelete,
  onSetDefault,
  isSettingDefault,
  isDeleting,
}: AddressCardProps) => {
  return (
    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-card">
      {/* Left: Address Metadata */}
      <div className="space-y-1.5 flex-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h3 className="font-bold text-sm text-foreground uppercase tracking-wide">
            {address.fullName}
          </h3>
          {address.isDefault && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              DEFAULT
            </span>
          )}
        </div>

        <p className="text-xs text-muted-foreground font-medium">
          Ph: {address.mobileNumber}
        </p>

        <div className="text-xs text-muted-foreground leading-relaxed pt-1 space-y-0.5">
          <p>
            {address.flatHouse}, {address.area}
          </p>
          {address.landmark && <p>Near: {address.landmark}</p>}
          <p>
            {address.city}, {address.state} — {address.pincode}
          </p>
          <p>{address.country}</p>
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0 pt-2 sm:pt-0">
        {!address.isDefault && (
          <button
            type="button"
            onClick={() => onSetDefault(address.addressId, address.isDefault)}
            disabled={isSettingDefault}
            className="px-3 py-1.5 border border-border text-foreground text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors rounded-none disabled:opacity-50"
          >
            {isSettingDefault ? "Updating..." : "Set as Default"}
          </button>
        )}
        <button
          type="button"
          onClick={() => onEdit(address)}
          className="px-3 py-1.5 border border-border text-foreground text-xs font-bold uppercase tracking-wider hover:bg-muted transition-colors rounded-none"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={() => onDelete(address.addressId)}
          disabled={isDeleting}
          className="px-3 py-1.5 border border-destructive/30 text-destructive text-xs font-bold uppercase tracking-wider hover:bg-destructive/10 transition-colors rounded-none disabled:opacity-50"
        >
          {isDeleting ? "Removing..." : "Remove"}
        </button>
      </div>
    </div>
  );
};

export default AddressCard;
