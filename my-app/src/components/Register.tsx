import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import loginPagePic from "../assets/login-page-pic.jpg";
import { useAuthStore } from "../store/authStore";
import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

export default function Register() {
  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);
  const isLoading = useAuthStore((state) => state.isLoading);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    userName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (data: typeof formData) => {
    const newErrors: Record<string, string> = {};
    if (!data.userName || data.userName.length < 2 || data.userName.length > 100) {
      newErrors.userName = "Username must be between 2 and 100 characters.";
    }
    if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
      newErrors.email = "Please enter a valid email address.";
    }
    if (
      !data.password ||
      !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}/.test(data.password)
    ) {
      newErrors.password =
        "Password must be at least 8 characters long and contain uppercase, lowercase, number, and special character.";
    }
    if (data.password !== data.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match.";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for field on change
    if (errors[name] || (name === "password" && errors.confirmPassword)) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
        ...(name === "password" ? { confirmPassword: "" } : {}),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submitData = {
      ...formData,
      userName: formData.userName.trim(),
      email: formData.email.trim(),
    };
    if (!validate(submitData)) {
      toast.error("Please fix the validation errors.");
      return;
    }

    try {
      await register(submitData);
      toast.success("Successfully registered!");
      navigate("/home");
    } catch (err: unknown) {
      const message = getApiErrorMessage(
        err,
        "Registration failed. Please try again.",
      );
      toast.error(message);
    }
  };

  return (
    <main className="w-full min-h-[calc(100vh-3.5rem)] grid grid-cols-1 md:grid-cols-2">
      <div className="hidden md:block relative bg-muted">
        <img
          src={loginPagePic}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      </div>

      <div className="flex items-center justify-center px-4 sm:px-8 py-12">
        <div className="w-full max-w-sm flex flex-col gap-6 sm:gap-8">
          <div className="space-y-1">
            <h1 className="heading-page">
              Create an account
            </h1>
            <p className="text-sm text-foreground/70">
              Sign up to start shopping for vintage cameras
            </p>
          </div>

          <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2">
              <label htmlFor="userName" className="text-sm font-medium">
                Username
              </label>
              <Input
                id="userName"
                name="userName"
                type="text"
                placeholder="Enter your username"
                autoComplete="username"
                className="h-11"
                value={formData.userName}
                onChange={handleChange}
                aria-invalid={Boolean(errors.userName)}
                aria-describedby={errors.userName ? "userName-error" : undefined}
              />
              {errors.userName && (
                <span id="userName-error" className="text-xs text-destructive">
                  {errors.userName}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email"
                autoComplete="email"
                className="h-11"
                value={formData.email}
                onChange={handleChange}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? "email-error" : undefined}
              />
              {errors.email && (
                <span id="email-error" className="text-xs text-destructive">
                  {errors.email}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="password" className="text-sm font-medium">
                Password
              </label>
              <div className="relative">
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="h-11 pr-11"
                  value={formData.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 my-auto mr-2 inline-flex size-9 items-center justify-center rounded-none hover:bg-muted transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <span id="password-error" className="text-xs text-destructive">
                  {errors.password}
                </span>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <label htmlFor="confirmPassword" className="text-sm font-medium">
                Confirm Password
              </label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  className="h-11 pr-11"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "confirmPassword-error" : undefined
                  }
                />
                <button
                  type="button"
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  onClick={() => setShowConfirmPassword((s) => !s)}
                  className="absolute inset-y-0 right-0 my-auto mr-2 inline-flex size-9 items-center justify-center rounded-none hover:bg-muted transition-colors"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <span id="confirmPassword-error" className="text-xs text-destructive">
                  {errors.confirmPassword}
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="mt-2 h-11 rounded-none bg-foreground text-background hover:bg-foreground/90 disabled:opacity-50"
            >
              {isLoading ? "Signing up..." : "Sign up"}
            </Button>

            <p className="text-sm text-foreground/70 text-center">
              Already have an account?{" "}
              <Link to="/login" className="font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}
