import React, { useCallback, useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import ImpactOverview from "./components/ImpactOverview";
import RescueMap from "./components/RescueMap";
import DonationCard from "./components/DonationCard";
import DonorDashboard from "./components/DonorDashboard";
import NgoDashboard from "./components/NgoDashboard";
import VolunteerDashboard from "./components/VolunteerDashboard";
import SmartMatchModal from "./components/SmartMatchModal";
import AuthModal from "./components/AuthModal";
import NotificationDrawer from "./components/NotificationDrawer";
import {
  authApi,
  donationApi,
  getAuthToken,
  impactApi,
  mediaApi,
  notificationApi,
  previewSpoilageAi,
  setAuthToken,
  userApi,
} from "./services/api";
import {
  computeLocalImpact,
  DEMO_DONATIONS,
  DEMO_NOTIFICATIONS,
  DEMO_USERS,
  haversineKm,
} from "./services/mockData";
import { connectRescueSocket } from "./services/websocket";

function localSpoilageEstimate(payload) {
  const hrs = Math.max(0.5, Number(payload.hoursUntilExpiry || 6));
  const qty = Math.max(1, Number(payload.quantityKg || 10));
  const catWeight = payload.category === "COOKED_MEALS" ? 1.35 : payload.category === "DAIRY" ? 1.25 : 0.9;
  const storWeight = payload.storageCondition === "AMBIENT" ? 1.3 : payload.storageCondition === "FROZEN" ? 0.45 : 0.85;
  const safeHours = hrs / (catWeight * storWeight);
  const score = Math.round(Math.min(98, Math.max(10, 100 * Math.exp(-0.065 * safeHours))) * 10) / 10;
  const riskLevel = score >= 80 ? "CRITICAL" : score >= 60 ? "HIGH" : score >= 35 ? "MEDIUM" : "LOW";
  const priorityAction =
    riskLevel === "CRITICAL"
      ? "Immediate express dispatch (< 90 mins)"
      : riskLevel === "HIGH"
        ? "Prioritize nearby NGO & volunteer assignment"
        : "Schedule same-day redistribution window";
  return {
    urgencyScore: score,
    riskLevel,
    priorityAction,
    effectiveSafeHours: Math.round(safeHours * 10) / 10,
    mealsEquivalent: Math.max(1, Math.round(qty / 0.45)),
    co2SavedKg: Math.round(qty * 2.5 * 10) / 10,
  };
}

export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState(null);
  const [demoMode, setDemoMode] = useState(false);
  const [wsConnected, setWsConnected] = useState(false);

  const [donations, setDonations] = useState([]);
  const [ngos, setNgos] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [impact, setImpact] = useState(null);
  const [notifications, setNotifications] = useState([]);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [matchTarget, setMatchTarget] = useState(null);
  const [matchResult, setMatchResult] = useState(null);
  const [matchLoading, setMatchLoading] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [donList, impactData, ngoList, volList] = await Promise.all([
        donationApi.list(),
        impactApi.summary(),
        userApi.ngos(),
        userApi.volunteers(),
      ]);
      setDonations(donList);
      setImpact(impactData);
      setNgos(ngoList);
      setVolunteers(volList);
      setDemoMode(false);

      if (getAuthToken()) {
        try {
          const me = await authApi.me();
          setUser(me);
          const notifs = await notificationApi.list();
          setNotifications(notifs);
        } catch {
          setAuthToken(null);
          setUser(null);
        }
      }
    } catch {
      // Backend not reachable: activate local interactive demo mode
      setDemoMode(true);
      setDonations((prev) => (prev.length ? prev : DEMO_DONATIONS));
      setNgos(DEMO_USERS.filter((u) => u.role === "NGO"));
      setVolunteers(DEMO_USERS.filter((u) => u.role === "VOLUNTEER"));
      setNotifications((prev) => (prev.length ? prev : DEMO_NOTIFICATIONS));
      setUser((prev) => prev || DEMO_USERS[0]);
      setImpact((prev) => prev || computeLocalImpact(DEMO_DONATIONS));
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (demoMode) {
      setImpact(computeLocalImpact(donations));
    }
  }, [demoMode, donations]);

  useEffect(() => {
    if (demoMode) return undefined;
    const disconnect = connectRescueSocket({
      onStatusChange: setWsConnected,
      onNotification: (notif) => {
        setNotifications((prev) => [notif, ...prev]);
      },
      onDonationUpdate: (updated) => {
        setDonations((prev) => {
          const exists = prev.some((d) => d.id === updated.id);
          const next = exists
            ? prev.map((d) => (d.id === updated.id ? updated : d))
            : [updated, ...prev];
          return [...next].sort((a, b) => (b.urgencyScore || 0) - (a.urgencyScore || 0));
        });
        impactApi.summary().then(setImpact).catch(() => {});
      },
    });
    return disconnect;
  }, [demoMode]);

  const handleLogin = async (email, password) => {
    if (demoMode) {
      const found = DEMO_USERS.find((u) => u.email === email) || DEMO_USERS[0];
      setUser(found);
      return;
    }
    const res = await authApi.login(email, password);
    setAuthToken(res.token);
    setUser(res.user);
    const notifs = await notificationApi.list();
    setNotifications(notifs);
  };

  const handleRegister = async (payload) => {
    if (demoMode) {
      setUser({ id: `demo-${Date.now()}`, ...payload });
      return;
    }
    const res = await authApi.register(payload);
    setAuthToken(res.token);
    setUser(res.user);
  };

  const handleQuickDemo = async (email) => {
    try {
      const res = await authApi.login(email, "FoodBridge@123");
      setAuthToken(res.token);
      setUser(res.user);
      setDemoMode(false);
      const notifs = await notificationApi.list();
      setNotifications(notifs);
    } catch {
      const found = DEMO_USERS.find((u) => u.email === email) || DEMO_USERS[0];
      setDemoMode(true);
      setUser(found);
    }
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const handleUploadImage = async (file) => {
    if (!demoMode) {
      try {
        const res = await mediaApi.uploadImage(file);
        return res.url;
      } catch {
        // fall through to local DataURL preview
      }
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsDataURL(file);
    });
  };

  const handlePreviewAi = async (payload) => {
    try {
      return await previewSpoilageAi(payload);
    } catch {
      return localSpoilageEstimate(payload);
    }
  };

  const handleCreateDonation = async (payload) => {
    if (demoMode) {
      const ai = localSpoilageEstimate(payload);
      const newDonation = {
        id: `don-${Date.now()}`,
        donorId: user?.id || "demo-donor-1",
        donorName: user?.organizationName || user?.name || "Partner Donor",
        ...payload,
        servingsEstimate: ai.mealsEquivalent,
        urgencyScore: ai.urgencyScore,
        riskLevel: ai.riskLevel,
        priorityAction: ai.priorityAction,
        co2SavedKg: ai.co2SavedKg,
        expiresAt: new Date(Date.now() + payload.hoursUntilExpiry * 3600 * 1000).toISOString(),
        status: "AVAILABLE",
      };
      setDonations((prev) =>
        [newDonation, ...prev].sort((a, b) => (b.urgencyScore || 0) - (a.urgencyScore || 0))
      );
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: `${ai.riskLevel} Surplus Posted: ${payload.title}`,
          message: `${payload.quantityKg} kg (${ai.mealsEquivalent} meals). ${ai.priorityAction}`,
          read: false,
        },
        ...prev,
      ]);
      return;
    }

    const created = await donationApi.create(payload);
    setDonations((prev) =>
      [created, ...prev.filter((d) => d.id !== created.id)].sort(
        (a, b) => (b.urgencyScore || 0) - (a.urgencyScore || 0)
      )
    );
    impactApi.summary().then(setImpact).catch(() => {});
  };

  const handleViewMatches = async (donation) => {
    setMatchTarget(donation);
    setMatchLoading(true);
    try {
      if (!demoMode) {
        const res = await donationApi.getMatches(donation.id);
        setMatchResult(res);
      } else {
        throw new Error("demo");
      }
    } catch {
      const recommendedNgos = ngos
        .map((n) => {
          const dist = haversineKm(donation.latitude, donation.longitude, n.latitude, n.longitude);
          const free = Math.max(0, (n.capacityKg || 150) - (n.currentLoadKg || 0));
          const score = Math.round(Math.max(30, 95 - dist * 5) * 10) / 10;
          return {
            ngoId: n.id,
            ngoName: n.organizationName || n.name,
            matchScore: score,
            distanceKm: dist,
            estimatedPickupMinutes: Math.max(8, Math.round((dist / 26) * 60 + 8)),
            availableCapacityKg: free,
            reasons: [`Distance ${dist} km`, `${free} kg free capacity`],
          };
        })
        .sort((a, b) => b.matchScore - a.matchScore);

      const recommendedVolunteers = volunteers.map((v) => {
        const dist = haversineKm(v.latitude, v.longitude, donation.latitude, donation.longitude);
        return {
          volunteerId: v.id,
          volunteerName: v.name,
          vehicleType: v.vehicleType || "VAN",
          distanceToDonorKm: dist,
          etaMinutes: Math.max(6, Math.round((dist / 28) * 60 + 5)),
          dispatchScore: Math.round(Math.max(20, 96 - dist * 4) * 10) / 10,
        };
      });

      setMatchResult({
        spoilageAssessment: {
          urgencyScore: donation.urgencyScore,
          riskLevel: donation.riskLevel,
          priorityAction: donation.priorityAction,
        },
        recommendedNgos,
        recommendedVolunteers,
      });
    } finally {
      setMatchLoading(false);
    }
  };

  const handleClaim = async (id) => {
    if (demoMode) {
      setDonations((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                status: "CLAIMED",
                claimedByNgoId: user?.id || "demo-ngo-1",
                claimedByNgoName: user?.organizationName || "Hope Kitchen Shelter",
              }
            : d
        )
      );
      return;
    }
    const updated = await donationApi.claim(id);
    setDonations((prev) => prev.map((d) => (d.id === id ? updated : d)));
  };

  const handleDispatch = async (id, volunteerId) => {
    if (demoMode) {
      const vol = volunteers.find((v) => v.id === volunteerId) || volunteers[0];
      setDonations((prev) =>
        prev.map((d) =>
          d.id === id
            ? {
                ...d,
                status: "DISPATCHED",
                assignedVolunteerId: vol?.id,
                assignedVolunteerName: vol?.name || "Aarav Sharma",
              }
            : d
        )
      );
      setMatchTarget(null);
      return;
    }
    const updated = await donationApi.dispatch(id, volunteerId);
    setDonations((prev) => prev.map((d) => (d.id === id ? updated : d)));
    setMatchTarget(null);
  };

  const handleUpdateStatus = async (id, status) => {
    if (demoMode) {
      setDonations((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
      return;
    }
    const updated = await donationApi.updateStatus(id, status);
    setDonations((prev) => prev.map((d) => (d.id === id ? updated : d)));
    impactApi.summary().then(setImpact).catch(() => {});
  };

  const handleMarkNotifRead = async (id) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    if (!demoMode) {
      notificationApi.markRead(id).catch(() => {});
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="app-shell">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        demoMode={demoMode}
        wsConnected={wsConnected}
        unreadCount={unreadCount}
        onOpenNotifications={() => setNotifDrawerOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={handleLogout}
      />

      <main className="main-content">
        <section className="hero-banner">
          <div>
            <h1>Zero Edible Food Wasted. Every Urgent Meal Matched in Minutes.</h1>
            <p>
              FoodBridge combines AI spoilage-risk scoring, geospatial donor-to-NGO matching,
              real-time WebSocket dispatch alerts, and verified impact analytics.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn"
              style={{ background: "#fff", color: "#0b3b36" }}
              onClick={() => setActiveTab("donor")}
            >
              Donate Surplus
            </button>
            <button
              type="button"
              className="btn"
              style={{ background: "rgba(255,255,255,0.16)", color: "#fff", borderColor: "rgba(255,255,255,0.35)" }}
              onClick={() => setAuthModalOpen(true)}
            >
              Switch Role / Login
            </button>
          </div>
        </section>

        {activeTab === "overview" && (
          <>
            <ImpactOverview impact={impact} />
            <div className="two-col">
              <div>
                <div className="panel-title">
                  <h2>Highest Urgency Rescue Queue</h2>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                  {donations.slice(0, 4).map((d) => (
                    <DonationCard
                      key={d.id}
                      donation={d}
                      userRole={user?.role}
                      onViewMatches={handleViewMatches}
                      onClaim={handleClaim}
                      onDispatch={handleDispatch}
                      onUpdateStatus={handleUpdateStatus}
                    />
                  ))}
                </div>
              </div>
              <RescueMap
                donations={donations}
                ngos={ngos}
                volunteers={volunteers}
                onSelectDonation={handleViewMatches}
              />
            </div>
          </>
        )}

        {activeTab === "donor" && (
          <DonorDashboard
            user={user}
            donations={donations}
            onCreateDonation={handleCreateDonation}
            onUploadImage={handleUploadImage}
            onPreviewAi={handlePreviewAi}
            onViewMatches={handleViewMatches}
          />
        )}

        {activeTab === "ngo" && (
          <NgoDashboard
            user={user}
            donations={donations}
            onViewMatches={handleViewMatches}
            onClaim={handleClaim}
            onDispatch={handleDispatch}
            onUpdateStatus={handleUpdateStatus}
          />
        )}

        {activeTab === "volunteer" && (
          <VolunteerDashboard
            user={user}
            donations={donations}
            onViewMatches={handleViewMatches}
            onDispatch={handleDispatch}
            onUpdateStatus={handleUpdateStatus}
          />
        )}

        {activeTab === "map" && (
          <RescueMap
            donations={donations}
            ngos={ngos}
            volunteers={volunteers}
            onSelectDonation={handleViewMatches}
          />
        )}
      </main>

      {authModalOpen && (
        <AuthModal
          onClose={() => setAuthModalOpen(false)}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onQuickDemo={handleQuickDemo}
        />
      )}

      <SmartMatchModal
        donation={matchTarget}
        matches={matchResult}
        loading={matchLoading}
        onClose={() => setMatchTarget(null)}
        onDispatchVolunteer={handleDispatch}
      />

      <NotificationDrawer
        open={notifDrawerOpen}
        notifications={notifications}
        onClose={() => setNotifDrawerOpen(false)}
        onMarkRead={handleMarkNotifRead}
      />
    </div>
  );
}
