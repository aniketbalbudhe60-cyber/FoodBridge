import React, { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import {
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
  ResetPasswordPage,
  VerifyEmailPage,
} from "./pages/AuthPages";
import LandingPage from "./pages/LandingPage";

const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const DonorDashboard = lazy(() => import("./pages/DonorDashboard"));
const ImpactAnalyticsPage = lazy(() => import("./pages/ImpactAnalyticsPage"));
const MapPage = lazy(() => import("./pages/MapPage"));
const NgoDashboard = lazy(() => import("./pages/NgoDashboard"));
const ReceiverDashboard = lazy(() => import("./pages/ReceiverDashboard"));
const VolunteerDashboard = lazy(() => import("./pages/VolunteerDashboard"));

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<p role="status" className="p-8 text-center">Loading…</p>}>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/map" element={<MapPage />} />
              <Route path="/impact" element={<ImpactAnalyticsPage />} />

              <Route
                path="/dashboard/donor"
                element={
                  <ProtectedRoute allowedRoles={["DONOR", "ADMIN"]}>
                    <DonorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/ngo"
                element={
                  <ProtectedRoute allowedRoles={["NGO", "ADMIN"]}>
                    <NgoDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/volunteer"
                element={
                  <ProtectedRoute allowedRoles={["VOLUNTEER", "ADMIN"]}>
                    <VolunteerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/receiver"
                element={
                  <ProtectedRoute allowedRoles={["RECEIVER", "ADMIN"]}>
                    <ReceiverDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard/admin"
                element={
                  <ProtectedRoute allowedRoles={["ADMIN"]}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
