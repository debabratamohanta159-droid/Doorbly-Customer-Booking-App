/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LocationProvider } from './context/LocationContext';
import { CartProvider, useCart } from './context/CartContext';
import { AndroidFrame } from './components/AndroidFrame';
import { Navigation, NavTab } from './components/Navigation';
import { SplashScreen } from './components/SplashScreen';
import { ProcessingAnimation } from './components/ProcessingAnimation';
import { HomeView } from './views/HomeView';
import { AllCategoriesView } from './views/AllCategoriesView';
import { ServicesView } from './views/ServicesView';
import { BookingsView } from './views/BookingsView';
import { CartView } from './views/CartView';
import { WalletView } from './views/WalletView';
import { ProfileView } from './views/ProfileView';
import { AndroidLocationDialog } from './components/AndroidLocationDialog';
import { NotificationBanner } from './components/NotificationBanner';
import { CatalogService, CategoryType } from './types/supabase';
import {
  fetchCustomerBookings,
  getEffectiveCustomerId,
  getInstantBookingsSnapshot
} from './services/bookingService';
import { CategoryGroup, fetchCustomerCatalog } from './services/catalogService';
import {
  fetchAvailableCoupons,
  fetchCustomerLocations,
  fetchCustomerWallet
} from './services/profileService';
import {
  fetchCustomerNotifications,
  initFCM,
  requestFCMToken
} from './services/fcmService';
import { subscribeTurboCache } from './services/supabaseTurboEngine';
import { isDeviceAdminAuthenticated, subscribeAdminAuth } from './services/adminAuthService';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { WifiOff } from 'lucide-react';

// Preloadable secondary view & modals so every screen/modal opens in <16ms
const loadAdminView = () => import('./views/AdminView').then((m) => ({ default: m.AdminView }));
const loadBookingFlowModal = () =>
  import('./components/BookingFlowModal').then((m) => ({ default: m.BookingFlowModal }));
const loadAuthModal = () =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }));
const loadAdminLoginModal = () =>
  import('./components/AdminLoginModal').then((m) => ({ default: m.AdminLoginModal }));
const loadAndroidInstallModal = () =>
  import('./components/AndroidInstallModal').then((m) => ({ default: m.AndroidInstallModal }));
const loadNotificationCenterModal = () =>
  import('./components/NotificationCenterModal').then((m) => ({ default: m.NotificationCenterModal }));
const loadHelpSafetyModal = () =>
  import('./components/HelpSafetyModal').then((m) => ({ default: m.HelpSafetyModal }));

const AdminView = lazy(loadAdminView);
const BookingFlowModal = lazy(loadBookingFlowModal);
const AuthModal = lazy(loadAuthModal);
const AdminLoginModal = lazy(loadAdminLoginModal);
const AndroidInstallModal = lazy(loadAndroidInstallModal);
const NotificationCenterModal = lazy(loadNotificationCenterModal);
const HelpSafetyModal = lazy(loadHelpSafetyModal);

function ViewFallback() {
  return <ProcessingAnimation variant="page" label="Loading view..." />;
}

function MainApp() {
  const { user, loading: authLoading } = useAuth();
  const { totalItemsCount } = useCart();
  const isOnline = useNetworkStatus();

  const [showSplash, setShowSplash] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [previousTab, setPreviousTab] = useState<NavTab>('home');
  const pushedCategoriesHistoryRef = useRef(false);
  const [isLeftMenuOpen, setIsLeftMenuOpen] = useState<boolean>(false);
  const [servicesInitialType, setServicesInitialType] = useState<CategoryType | 'ALL'>('ALL');
  const [servicesInitialCategory, setServicesInitialCategory] = useState<string>('ALL');
  const [selectedServiceForBooking, setSelectedServiceForBooking] = useState<CatalogService | null>(null);
  const [bookingScheduleMode, setBookingScheduleMode] = useState<boolean>(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [helpSafetyState, setHelpSafetyState] = useState<{ open: boolean; tab: 'support' | 'safety' }>({
    open: false,
    tab: 'support'
  });
  const [activeBookingsCount, setActiveBookingsCount] = useState(() => {
    const initial = getInstantBookingsSnapshot(getEffectiveCustomerId(user?.id));
    if (!initial) return 0;
    return initial.filter(
      (b) => !['completed', 'cancelled', 'cancelled_by_customer', 'service_completed'].includes(b.status.toLowerCase())
    ).length;
  });
  const [isDeviceAdmin, setIsDeviceAdmin] = useState<boolean>(() => isDeviceAdminAuthenticated());
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);

  // Subscribe to device admin status changes
  useEffect(() => {
    const unsub = subscribeAdminAuth((admin) => {
      setIsDeviceAdmin(admin);
      if (!admin && activeTab === 'admin') {
        setActiveTab('home');
      }
    });
    return unsub;
  }, [activeTab]);

  // Preload lazy modal & admin chunks + fire parallel Supabase Turbo Engine prefetch on mount
  useEffect(() => {
    void Promise.allSettled([
      loadBookingFlowModal(),
      loadAuthModal(),
      loadNotificationCenterModal(),
      loadHelpSafetyModal(),
      loadAndroidInstallModal(),
      loadAdminLoginModal(),
      loadAdminView()
    ]);
  }, []);

  // Initialize FCM Messaging and warm entire Supabase Turbo Cache in parallel on launch
  useEffect(() => {
    const effectiveId = getEffectiveCustomerId(user?.id);

    void Promise.allSettled([
      fetchCustomerCatalog(),
      fetchCustomerBookings(effectiveId),
      fetchAvailableCoupons(),
      fetchCustomerNotifications(user?.id || 'local'),
      user?.id ? fetchCustomerLocations(user.id) : Promise.resolve([]),
      user?.id ? fetchCustomerWallet(user.id) : Promise.resolve({ balance: 0, transactions: [] })
    ]);

    initFCM();
    if (user?.id && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        requestFCMToken(user.id);
      }
    }
  }, [user]);

  // Monitor active bookings count instantaneously via Turbo Cache + periodic sync
  useEffect(() => {
    const effectiveId = getEffectiveCustomerId(user?.id);

    const countFromList = (bookings: { status: string }[]) =>
      bookings.filter(
        (b) => !['completed', 'cancelled', 'cancelled_by_customer', 'service_completed'].includes(b.status.toLowerCase())
      ).length;

    const checkActiveCount = async () => {
      try {
        const bookings = await fetchCustomerBookings(effectiveId);
        setActiveBookingsCount(countFromList(bookings));
      } catch (err) {
        console.warn('Error counting active bookings:', err);
      }
    };

    const unsubCache = subscribeTurboCache((key, data) => {
      if (key === `bookings_${effectiveId}` && Array.isArray(data)) {
        setActiveBookingsCount(countFromList(data));
      }
    });

    checkActiveCount();
    const interval = setInterval(checkActiveCount, 20000);
    return () => {
      unsubCache();
      clearInterval(interval);
    };
  }, [user]);

  const handleBookingSuccess = () => {
    setActiveTab('bookings');
    setActiveBookingsCount((prev) => prev + 1);
  };

  // Handle browser / Android hardware back navigation when viewing All Service Categories
  useEffect(() => {
    const handlePopState = () => {
      if (pushedCategoriesHistoryRef.current) {
        pushedCategoriesHistoryRef.current = false;
        setActiveTab((current) =>
          current === 'categories' ? (previousTab === 'categories' ? 'home' : previousTab) : current
        );
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [previousTab]);

  const handleNavigateWithFilter = (tab: NavTab, type?: CategoryType | 'ALL', categoryCode?: string) => {
    if (tab === 'categories') {
      if (activeTab !== 'categories') {
        setPreviousTab(activeTab);
        try {
          window.history.pushState({ doorblyView: 'categories' }, '');
          pushedCategoriesHistoryRef.current = true;
        } catch {
          // Ignore history API restrictions in embedded frames
        }
      }
      setActiveTab('categories');
      return;
    }

    if (tab === 'services') {
      setServicesInitialType(type ?? 'ALL');
      setServicesInitialCategory(categoryCode ?? 'ALL');
    }

    pushedCategoriesHistoryRef.current = false;
    setActiveTab(tab);
  };

  const handleOpenAllCategories = () => {
    handleNavigateWithFilter('categories');
  };

  const handleBackFromCategories = () => {
    const fallbackTab: NavTab = previousTab === 'categories' ? 'home' : previousTab;
    if (pushedCategoriesHistoryRef.current && window.history.state?.doorblyView === 'categories') {
      pushedCategoriesHistoryRef.current = false;
      window.history.back();
      // Ensure state updates cleanly even if history navigation is suppressed
      setActiveTab(fallbackTab);
      return;
    }
    pushedCategoriesHistoryRef.current = false;
    setActiveTab(fallbackTab);
  };

  const handleSelectCategoryFromDirectory = (cat: CategoryGroup) => {
    pushedCategoriesHistoryRef.current = false;
    setServicesInitialType('ALL');
    setServicesInitialCategory(cat.code);
    setActiveTab('services');
  };

  // Auto-open install sheet when launched from QR code scan (?install=1)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('install') === '1') {
        setIsInstallModalOpen(true);
      }
    }
  }, []);

  return (
    <>
      {showSplash && (
        <SplashScreen
          onComplete={() => setShowSplash(false)}
          statusText={authLoading ? 'Verifying Session...' : 'Ready'}
        />
      )}

      {activeTab === 'categories' ? (
        <div className="min-h-[100dvh] w-full bg-white flex flex-col">
          <NotificationBanner onOpenBooking={() => setActiveTab('bookings')} />
          {!isOnline && (
            <div className="bg-rose-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-center space-x-2 z-40 shrink-0">
              <WifiOff className="w-4 h-4" />
              <span>You are offline. Please check your internet connection.</span>
            </div>
          )}
          <AllCategoriesView
            onBack={handleBackFromCategories}
            onSelectCategory={handleSelectCategoryFromDirectory}
          />
          <AndroidLocationDialog />
        </div>
      ) : (
        <AndroidFrame onOpenInstallModal={() => setIsInstallModalOpen(true)}>
          {/* Floating Realtime / FCM Push Notification Toast */}
          <NotificationBanner onOpenBooking={() => setActiveTab('bookings')} />

          {/* Offline Warning Banner */}
          {!isOnline && (
            <div className="bg-rose-600 text-white px-4 py-2 text-xs font-semibold flex items-center justify-center space-x-2 z-40 shrink-0">
              <WifiOff className="w-4 h-4" />
              <span>You are offline. Please check your internet connection.</span>
            </div>
          )}

          {/* Rapido-Style Left-Hand Side Navigation Drawer & Top Sub-Header */}
          <Navigation
            activeTab={activeTab}
            onTabChange={(tab) => handleNavigateWithFilter(tab)}
            isOpen={isLeftMenuOpen}
            onOpenChange={setIsLeftMenuOpen}
            activeBookingsCount={activeBookingsCount}
            cartItemsCount={totalItemsCount}
            isAdmin={isDeviceAdmin}
            onOpenAuth={() => setIsAuthOpen(true)}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onOpenNotifications={() => setIsNotifOpen(true)}
            onOpenHelpSafety={(tab) => setHelpSafetyState({ open: true, tab })}
            onOpenAdminModal={() => setIsAdminModalOpen(true)}
          />

          {/* Active Tab Screen */}
          <div className="flex-1 flex flex-col overflow-hidden relative">
            <Suspense fallback={<ViewFallback />}>
              {activeTab === 'home' && (
                <HomeView
                  onNavigateTab={(tab, type, code) => handleNavigateWithFilter(tab, type, code)}
                  onSelectService={(service, scheduleMode) => {
                    setSelectedServiceForBooking(service);
                    setBookingScheduleMode(!!scheduleMode);
                  }}
                  onOpenAuth={() => setIsAuthOpen(true)}
                  onOpenInstallModal={() => setIsInstallModalOpen(true)}
                  onOpenNotifications={() => setIsNotifOpen(true)}
                  onOpenMenu={() => setIsLeftMenuOpen(true)}
                />
              )}

              {activeTab === 'services' && (
                <ServicesView
                  onSelectService={(service, scheduleMode) => {
                    setSelectedServiceForBooking(service);
                    setBookingScheduleMode(!!scheduleMode);
                  }}
                  initialType={servicesInitialType}
                  initialCategoryCode={servicesInitialCategory}
                  onOpenAllCategories={handleOpenAllCategories}
                />
              )}

            {activeTab === 'bookings' && (
              <BookingsView
                onNavigateTab={setActiveTab}
                onOpenAuth={() => setIsAuthOpen(true)}
              />
            )}

            {activeTab === 'cart' && (
              <CartView
                onNavigateTab={setActiveTab}
                onOpenAuth={() => setIsAuthOpen(true)}
                onBookingCreated={handleBookingSuccess}
              />
            )}

            {activeTab === 'wallet' && (
              <WalletView
                onNavigateTab={setActiveTab}
                onOpenAuth={() => setIsAuthOpen(true)}
              />
            )}

            {activeTab === 'profile' && (
              <ProfileView
                onNavigateTab={setActiveTab}
                onOpenAuth={() => setIsAuthOpen(true)}
                onOpenAdminModal={() => setIsAdminModalOpen(true)}
                onOpenInstallModal={() => setIsInstallModalOpen(true)}
                isAdmin={isDeviceAdmin}
              />
            )}

            {activeTab === 'admin' && (
              isDeviceAdmin ? (
                <AdminView
                  onLockAdmin={() => {
                    setIsDeviceAdmin(false);
                    setActiveTab('home');
                  }}
                  onNavigateTab={setActiveTab}
                />
              ) : (
                <ProfileView
                  onNavigateTab={setActiveTab}
                  onOpenAuth={() => setIsAuthOpen(true)}
                  onOpenAdminModal={() => setIsAdminModalOpen(true)}
                  onOpenInstallModal={() => setIsInstallModalOpen(true)}
                  isAdmin={false}
                />
              )
            )}
          </Suspense>
        </div>

        {/* Lazy-Loaded Modals */}
        <Suspense fallback={null}>
          {selectedServiceForBooking && (
            <BookingFlowModal
              service={selectedServiceForBooking}
              initialScheduleMode={bookingScheduleMode}
              isOpen={!!selectedServiceForBooking}
              onClose={() => {
                setSelectedServiceForBooking(null);
                setBookingScheduleMode(false);
              }}
              onBookingSuccess={handleBookingSuccess}
              onOpenAuth={() => setIsAuthOpen(true)}
            />
          )}

          {isAuthOpen && (
            <AuthModal
              isOpen={isAuthOpen}
              onClose={() => setIsAuthOpen(false)}
              onAdminSuccess={() => {
                setIsDeviceAdmin(true);
                setActiveTab('admin');
              }}
            />
          )}

          {isNotifOpen && (
            <NotificationCenterModal
              isOpen={isNotifOpen}
              onClose={() => setIsNotifOpen(false)}
              onSelectBooking={() => setActiveTab('bookings')}
            />
          )}

          {helpSafetyState.open && (
            <HelpSafetyModal
              isOpen={helpSafetyState.open}
              initialTab={helpSafetyState.tab}
              onClose={() => setHelpSafetyState((prev) => ({ ...prev, open: false }))}
            />
          )}

          {isAdminModalOpen && (
            <AdminLoginModal
              isOpen={isAdminModalOpen}
              onClose={() => setIsAdminModalOpen(false)}
              onSuccess={() => {
                setIsDeviceAdmin(true);
                setActiveTab('admin');
              }}
            />
          )}

          {isInstallModalOpen && (
            <AndroidInstallModal
              isOpen={isInstallModalOpen}
              onClose={() => setIsInstallModalOpen(false)}
            />
          )}
        </Suspense>

        {/* Android System Location Permission Dialog */}
        <AndroidLocationDialog />
      </AndroidFrame>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <MainApp />
        </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
