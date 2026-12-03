import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { HeartHandshake, KeyRound, MailCheck } from "lucide-react";
import Navbar from "../components/common/Navbar";
import { getDashboardPathForRole, useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi, extractErrorMessage } from "../services/api";

function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      <Navbar />
      <div className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-sm p-7 space-y-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#166534] text-white grid place-items-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1E293B]">{title}</h1>
              {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const user = await login(email, password);
      addToast(`Welcome back, ${user.name}!`, "success");
      navigate(getDashboardPathForRole(user.role), { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, "Login failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Sign In to FoodBridge" subtitle="Access your role-based dashboard">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@organization.org"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-[#166534]/30 focus:border-[#166534]"
          />
        </div>

        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d] disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign In"}
        </button>
      </form>

      <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
        <Link to="/forgot-password" className="text-[#166534] font-semibold hover:underline">
          Forgot password?
        </Link>
        <Link to="/verify-email" className="text-[#166534] font-semibold hover:underline">
          Verify email OTP
        </Link>
      </div>

      <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-200">
        Don&apos;t have an account?{" "}
        <Link to="/register" className="text-[#166534] font-semibold hover:underline">
          Register here
        </Link>
      </div>
    </AuthShell>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get("role") || "DONOR";
  const { register } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: ["DONOR", "NGO", "VOLUNTEER", "RECEIVER"].includes(initialRole)
      ? initialRole
      : "DONOR",
    phone: "",
    organizationName: "",
    address: "MG Road, Bengaluru",
    latitude: 12.9716,
    longitude: 77.5946,
    capacityKg: 150,
    vehicleType: "VAN",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await register({
        ...form,
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        capacityKg: Number(form.capacityKg),
      });
      addToast(
        res.devOtp
          ? `Registered! Verification OTP (dev preview): ${res.devOtp}`
          : "Registered! Check your email for the verification OTP.",
        "success"
      );
      navigate(`/verify-email?email=${encodeURIComponent(form.email)}`, {
        state: { devOtp: res.devOtp, message: res.message },
      });
    } catch (err) {
      setError(extractErrorMessage(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create FoodBridge Account"
      subtitle="Join as a Donor, NGO, Volunteer, or Receiver"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Account Type</label>
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="DONOR">Food Donor (Restaurant / Hotel / Hostel / Individual)</option>
            <option value="NGO">NGO / Charitable Organization (Requires Admin Approval)</option>
            <option value="VOLUNTEER">Volunteer Courier (Requires Admin Approval)</option>
            <option value="RECEIVER">Food Receiver</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        {(form.role === "DONOR" || form.role === "NGO") && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Organization / Kitchen Name
            </label>
            <input
              value={form.organizationName}
              onChange={(e) => setForm({ ...form, organizationName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
          <input
            type="password"
            minLength={6}
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
          <input
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        {form.role === "VOLUNTEER" && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Vehicle Type</label>
            <select
              value={form.vehicleType}
              onChange={(e) => setForm({ ...form, vehicleType: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
            >
              <option value="BIKE">Two-Wheeler</option>
              <option value="CAR">Car</option>
              <option value="VAN">Delivery Van</option>
              <option value="REFRIGERATED_VAN">Refrigerated Van</option>
            </select>
          </div>
        )}

        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d] disabled:opacity-60"
        >
          {submitting ? "Creating account..." : "Create Account"}
        </button>
      </form>

      <div className="text-center text-xs text-slate-600 pt-2 border-t border-slate-200">
        Already registered?{" "}
        <Link to="/login" className="text-[#166534] font-semibold hover:underline">
          Sign in
        </Link>
      </div>
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await authApi.verifyEmail({ email, otp });
      addToast(res.message || "Email verified!", "success");
      navigate("/login");
    } catch (err) {
      setError(extractErrorMessage(err, "Verification failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Verify Your Email" subtitle="Enter the 6-digit OTP sent to your email">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">6-Digit OTP</label>
          <input
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-widest font-mono"
          />
        </div>
        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d] inline-flex items-center justify-center gap-2"
        >
          <MailCheck className="w-4 h-4" />
          {submitting ? "Verifying..." : "Verify Email"}
        </button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ email });
      addToast(
        res.devOtp
          ? `Reset OTP (dev preview): ${res.devOtp}`
          : "If the email exists, a reset OTP has been sent.",
        "info"
      );
      navigate(`/reset-password?email=${encodeURIComponent(email)}`);
    } catch (err) {
      setError(extractErrorMessage(err, "Request failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Forgot Password" subtitle="Request a password reset OTP">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Account Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d]"
        >
          {submitting ? "Sending OTP..." : "Send Reset OTP"}
        </button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [email, setEmail] = useState(searchParams.get("email") || "");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await authApi.resetPassword({ email, otp, newPassword });
      addToast("Password updated. Please sign in.", "success");
      navigate("/login");
    } catch (err) {
      setError(extractErrorMessage(err, "Could not reset password"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell title="Reset Password" subtitle="Set a new password using your reset OTP">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Reset OTP</label>
          <input
            required
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">New Password</label>
          <input
            type="password"
            minLength={6}
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        {error && (
          <div className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-xl bg-[#166534] text-white font-semibold text-sm hover:bg-[#14532d] inline-flex items-center justify-center gap-2"
        >
          <KeyRound className="w-4 h-4" />
          {submitting ? "Updating..." : "Reset Password"}
        </button>
      </form>
    </AuthShell>
  );
}
