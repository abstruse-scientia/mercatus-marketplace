import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import axios from "axios";
import { userApi } from "../api/user.api";
import { getApiErrorMessage } from "../utils/getApiErrorMessage";
import { Input } from "./ui/input";
import { Button } from "./ui/button";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      await userApi.forgotPassword(email.trim());
      setIsSubmitted(true);
    } catch (err: unknown) {
      // For security and privacy, if email not found or general error, show appropriate message
      if (axios.isAxiosError(err) && err.response?.status === 404) {
        setIsSubmitted(true);
      } else {
        setError(
          getApiErrorMessage(
            err,
            "Unable to process request. Please try again later."
          )
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-80px)] w-full flex items-center justify-center p-4 sm:p-8 bg-background transition-colors duration-200">
      {/* Center Elongated Forgot Password Card */}
      <div className="w-full max-w-[400px] sm:max-w-[440px] min-h-[480px] sm:min-h-[520px] rounded-none border border-border bg-card p-8 sm:p-12 flex flex-col justify-between shadow-none transition-all duration-200">
        
        {/* Top Header - Slid Upward on Y-axis */}
        <div className="text-center space-y-2.5 pt-1 sm:pt-2">
          <h1 className="heading-page text-foreground">
            {isSubmitted ? "Check Your Inbox" : "Forgot Password"}
          </h1>
          <p className="text-xs sm:text-[13px] leading-relaxed text-muted-foreground">
            {isSubmitted
              ? `If an account exists for ${email}, a password reset link has been sent.`
              : "Enter your email and we'll send you a link to reset your password."}
          </p>
        </div>

        {/* Form or Submitted State - Separated from Header */}
        <div className="my-auto py-6 sm:py-8">
          {error && (
            <div className="mb-5 p-3 rounded-none border border-destructive text-destructive text-xs text-center font-medium">
              {error}
            </div>
          )}

          {!isSubmitted ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <label
                  htmlFor="email"
                  className="block text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
                >
                  Email Address
                </label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email..."
                  required
                  disabled={isLoading}
                  className="h-11 rounded-none"
                />
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11"
              >
                {isLoading ? "Sending..." : "Send Reset Link"}
              </Button>
            </form>
          ) : (
            <div className="space-y-3">
              <Button
                type="button"
                onClick={() => {
                  setIsSubmitted(false);
                  setEmail("");
                }}
                className="w-full h-11"
              >
                Send Another Link
              </Button>
            </div>
          )}
        </div>

        {/* Return to Sign In Link - Anchored at Bottom */}
        <div className="pt-2 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] text-muted-foreground hover:text-foreground transition-colors font-medium"
          >
            <ArrowLeft className="size-3.5" />
            <span>Return to Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
