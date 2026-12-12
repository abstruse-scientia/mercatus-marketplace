import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { useAuthStore } from "../store/authStore";
import { userApi } from "../api/user.api";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

const UserProfile = () => {
  const user = useAuthStore((state) => state.user);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentPassword) {
      toast.error("Please enter your current password");
      return;
    }

    if (!newPassword) {
      toast.error("Please enter a new password");
      return;
    }

    if (newPassword.length < 8) {
      toast.error("Password must be at least 8 characters long");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }

    try {
      setIsUpdating(true);
      await userApi.changePassword({ currentPassword, newPassword });
      toast.success("Password updated successfully!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      const message = getApiErrorMessage(
        err,
        "Failed to update password. Please try again.",
      );
      toast.error(message);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="w-full divide-y divide-border">
      {/* Row 1: Identity */}
      <div className="py-6 sm:py-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {/* Left Column (1/3) */}
        <div className="space-y-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Identity
          </h2>
          <p className="text-xs text-muted-foreground">
            Your personal account details on file.
          </p>
        </div>

        {/* Right Column (2/3) */}
        <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground block font-bold">
              Username
            </span>
            <p className="text-sm font-semibold text-foreground">
              {user?.username || "—"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] uppercase tracking-widest text-muted-foreground block font-bold">
              Email Address
            </span>
            <p className="text-sm font-semibold text-foreground">
              {user?.email || "—"}
            </p>
          </div>
        </div>
      </div>

      {/* Row 2: Security */}
      <div className="py-6 sm:py-8 grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
        {/* Left Column (1/3) */}
        <div className="space-y-1">
          <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">
            Security
          </h2>
          <p className="text-xs text-muted-foreground">
            Ensure your account is using a long, random password to stay secure.
          </p>
        </div>

        {/* Right Column (2/3) */}
        <div className="md:col-span-2">
          <form onSubmit={handleChangePassword} className="space-y-5 max-w-md">
            {/* Current Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="currentPassword"
                className="block text-xs font-bold uppercase tracking-wider text-foreground"
              >
                Current Password
              </label>
              <div className="relative">
                <input
                  id="currentPassword"
                  type={showCurrentPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  disabled={isUpdating}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground disabled:opacity-50"
                />
                <button
                  type="button"
                  aria-label={
                    showCurrentPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowCurrentPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showCurrentPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="newPassword"
                className="block text-xs font-bold uppercase tracking-wider text-foreground"
              >
                New Password
              </label>
              <div className="relative">
                <input
                  id="newPassword"
                  type={showNewPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  disabled={isUpdating}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground disabled:opacity-50"
                />
                <button
                  type="button"
                  aria-label={
                    showNewPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showNewPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label
                htmlFor="confirmPassword"
                className="block text-xs font-bold uppercase tracking-wider text-foreground"
              >
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  disabled={isUpdating}
                  className="w-full px-3.5 py-2.5 pr-10 rounded-none border border-border bg-background text-foreground text-xs sm:text-sm focus:outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground disabled:opacity-50"
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 px-3 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isUpdating || !currentPassword || !newPassword}
                className="inline-flex items-center justify-center px-6 py-2.5 border border-foreground bg-foreground text-background hover:bg-background hover:text-foreground text-xs font-bold uppercase tracking-widest rounded-none shadow-none transition-colors disabled:opacity-50 cursor-pointer"
              >
                {isUpdating ? "Updating..." : "Update Password"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UserProfile;
