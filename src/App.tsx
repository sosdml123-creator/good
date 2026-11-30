import React, { useState, useRef, useEffect, Suspense, lazy } from 'react';
import { useApp } from './context/AppContext';
import { NetworkStatusBar } from './components/common/NetworkStatusBar';
import { ToastContainer } from './components/common/Toast';

// Always-present small components (no lazy loading needed)
import { BottomNav } from './components/common/BottomNav';
import { PushBanner } from './components/common/PushBanner';
import { AuthCallbackBridge } from './components/auth/AuthCallbackBridge';
import { isPcSite } from './pc/isPcSite';

// Lazy-loaded view components (code split per route)
const Header = lazy(() => import('./components/common/Header').then(m => ({ default: m.Header })));
const HomeView = lazy(() => import('./components/home/HomeView').then(m => ({ default: m.HomeView })));
const DiscoverView = lazy(() => import('./components/discover/DiscoverView').then(m => ({ default: m.DiscoverView })));
const CommunityView = lazy(() => import('./components/community/CommunityView').then(m => ({ default: m.CommunityView })));
const MyPageView = lazy(() => import('./components/my/MyPageView').then(m => ({ default: m.MyPageView })));
const WriteReviewModal = lazy(() => import('./components/review/WriteReviewModal').then(m => ({ default: m.WriteReviewModal })));
const CompareModal = lazy(() => import('./components/compare/CompareModal').then(m => ({ default: m.CompareModal })));
const NotificationModal = lazy(() => import('./components/notification/NotificationModal').then(m => ({ default: m.NotificationModal })));
const ProductDetailModal = lazy(() => import('./components/detail/ProductDetailModal').then(m => ({ default: m.ProductDetailModal })));
const SearchModal = lazy(() => import('./components/search/SearchModal').then(m => ({ default: m.SearchModal })));
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const AdminLoginView = lazy(() => import('./components/admin/AdminLoginView').then(m => ({ default: m.AdminLoginView })));
const EventDetailModal = lazy(() => import('./components/event/EventDetailModal').then(m => ({ default: m.EventDetailModal })));
const BrandView = lazy(() => import('./components/brand/BrandView').then(m => ({ default: m.BrandView })));
const SettingsView = lazy(() => import('./components/settings/SettingsView').then(m => ({ default: m.SettingsView })));
const WebPolicyPage = lazy(() => import('./components/settings/WebPolicyPage').then(m => ({ default: m.WebPolicyPage })));
const SaleNewsView = lazy(() => import('./components/sale/SaleNewsView').then(m => ({ default: m.SaleNewsView })));
const RecipeDetailModal = lazy(() => import('./components/recipe/RecipeDetailModal').then(m => ({ default: m.RecipeDetailModal })));
const WriteRecipeModal = lazy(() => import('./components/recipe/WriteRecipeModal').then(m => ({ default: m.WriteRecipeModal })));
const RankingView = lazy(() => import('./components/ranking/RankingView').then(m => ({ default: m.RankingView })));
const AgriView = lazy(() => import('./components/agri/AgriView').then(m => ({ default: m.AgriView })));
const TteokView = lazy(() => import('./components/tteok/TteokView').then(m => ({ default: m.TteokView })));
const DonkiRankingView = lazy(() => import('./components/donki/DonkiRankingView').then(m => ({ default: m.DonkiRankingView })));
const MyCouponsView = lazy(() => import('./components/coupon/MyCouponsView').then(m => ({ default: m.MyCouponsView })));
const CouponShopView = lazy(() => import('./components/coupon/CouponShopView').then(m => ({ default: m.CouponShopView })));
const LoginModal = lazy(() => import('./components/common/LoginModal').then(m => ({ default: m.LoginModal })));
const AuthOnboardingView = lazy(() => import('./components/auth/AuthOnboardingView').then(m => ({ default: m.AuthOnboardingView })));
const NicknameSetupModal = lazy(() => import('./components/auth/NicknameSetupModal').then(m => ({ default: m.NicknameSetupModal })));
const PcApp = lazy(() => import('./pc/PcApp').then(m => ({ default: m.PcApp })));
const AppPermissionModal = lazy(() => import('./components/common/AppPermissionModal').then(m => ({ default: m.AppPermissionModal })));
const SignupOnboarding = lazy(() => import('./components/auth/SignupOnboarding').then(m => ({ default: m.SignupOnboarding })));

import { hideBanner } from './services/admobService';
import { Capacitor } from '@capacitor/core';
import { IS_TOSS } from './utils/toss';

// Minimal fallback spinner shown during lazy load
const TabFallback = () => (
  <div className="flex-1 flex items-center justify-center bg-[#F8F9FA]">
    <div className="w-6 h-6 border-2 border-gray-200 border-t-gray-600 rounded-full animate-spin" />
  </div>
);

export const App: React.FC = () => {
  const { activeTab, setActiveTab, currentUser } = useApp();
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const mainRef = useRef<HTMLElement>(null);

  // 탭 변경 시 main 스크롤 컨테이너 리셋
  useEffect(() => {
    if (mainRef.current) {
      mainRef.current.scrollTop = 0;
    }
    if (typeof window !== 'undefined') {
      window.scrollTo(0, 0);
    }
  }, [activeTab]);

  // 홈 탭이 아닌 다른 탭이나 모달 화면 진입 시 네이티브 배너 숨김
  useEffect(() => {
    if (Capacitor.isNativePlatform() && activeTab !== 'home') {
      hideBanner().catch(() => {});
    }
  }, [activeTab]);

  // Check URL parameters or pathname for public web policy viewer (Store Review Requirement)
  const urlParams = new URLSearchParams(window.location.search);
  const policyParam = urlParams.get('policy') || urlParams.get('page');
  const path = window.location.pathname.replace('/', '').toLowerCase();

  if (policyParam) {
    return (
      <>
        <AuthCallbackBridge />
        <Suspense fallback={<TabFallback />}>
          <WebPolicyPage initialPolicyId={policyParam} />
        </Suspense>
      </>
    );
  }

  if (path === 'privacy' || path === 'terms' || path === 'location' || path === 'delete-account') {
    return (
      <>
        <AuthCallbackBridge />
        <Suspense fallback={<TabFallback />}>
          <WebPolicyPage initialPolicyId={path} />
        </Suspense>
      </>
    );
  }

  // PC Admin Dashboard Layout (Protected by Admin Auth Guard)
  if (activeTab === 'admin') {
    if (!isAdminAuthenticated) {
      return (
        <div className="h-screen w-full bg-slate-950 flex flex-col justify-center items-center overflow-hidden antialiased">
          <AuthCallbackBridge />
          <NetworkStatusBar />
          <ToastContainer />
          <Suspense fallback={<TabFallback />}>
            <AdminLoginView
              onSuccess={() => setIsAdminAuthenticated(true)}
              onCancel={() => setActiveTab('home')}
            />
          </Suspense>
        </div>
      );
    }

    return (
      <div className="h-screen w-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col overflow-hidden antialiased select-text">
        <AuthCallbackBridge />
        <NetworkStatusBar />
        <ToastContainer />
        <PushBanner />
        <Suspense fallback={<TabFallback />}>
          <AdminDashboard onLogout={() => setIsAdminAuthenticated(false)} />
        </Suspense>
      </div>
    );
  }

  // PC 버전 (pc.sinsangpick.kr): 별도 PC 레이아웃
  if (isPcSite()) {
    return (
      <Suspense fallback={<TabFallback />}>
        <PcApp />
      </Suspense>
    );
  }

  // 검색·공유 링크로 들어온 웹 방문자는 로그인 없이 상품 상세를 볼 수 있습니다 (다른 화면은 로그인 후).
  const isWebPublicLanding = !Capacitor.isNativePlatform() && !IS_TOSS && (activeTab === 'home' || activeTab === 'detail');

  // First-time Launch / Unauthenticated Onboarding Auth View
  if (currentUser.isAnonymous && !isWebPublicLanding) {
    return (
      <>
        <AuthCallbackBridge />
        <NetworkStatusBar />
        <ToastContainer />
        <Suspense fallback={<TabFallback />}>
          <AuthOnboardingView />
        </Suspense>
      </>
    );
  }

  return (
    <div className="min-h-screen w-full flex justify-center bg-[#F2F4F7]">
      <AuthCallbackBridge />
      <div className="w-full max-w-[430px] h-[100dvh] bg-white flex flex-col relative overflow-hidden shadow-sm">

        <NetworkStatusBar />
        <ToastContainer />
        {/* Floating Top In-App Push Notification Banner */}
        <PushBanner />

        {/* Scrollable Main Content Area */}
        {/* 자식은 shrink-0: min-h-full 페이지가 화면 높이로 줄어들어 하단 여백(pb)이 사라지고 탭바에 가려지는 것 방지 */}
        <main ref={mainRef} className="flex-1 min-h-0 overflow-y-auto no-scrollbar relative flex flex-col bg-[#F8F9FA] [&>*]:shrink-0">
          {/* Dynamic Route/Tab Display - each tab is independently lazy loaded */}
          <Suspense fallback={<TabFallback />}>
            {(activeTab === 'home' || activeTab === 'market' || activeTab === 'stores' || activeTab === 'releases') && (
              // market·stores·releases 는 PC 전용 화면이라 모바일에서는 홈을 보여줍니다.
              <>
                <Header />
                <HomeView />
              </>
            )}
            {activeTab === 'category' && <DiscoverView />}
            {activeTab === 'brand' && <BrandView />}
            {activeTab === 'write' && <WriteReviewModal />}
            {activeTab === 'community' && <CommunityView />}
            {activeTab === 'my' && <MyPageView />}
            {activeTab === 'detail' && <ProductDetailModal />}
            {activeTab === 'event_detail' && <EventDetailModal />}
            {activeTab === 'compare' && <CompareModal />}
            {activeTab === 'alert_settings' && <NotificationModal />}
            {activeTab === 'settings' && <SettingsView />}
            {activeTab === 'search' && <SearchModal />}
            {activeTab === 'ranking' && <RankingView />}
            {activeTab === 'coupon' && <CouponShopView />}
            {activeTab === 'mycoupons' && <MyCouponsView />}
            {activeTab === 'donki' && <DonkiRankingView />}
            {activeTab === 'tteok' && <TteokView />}
            {activeTab === 'agri' && <AgriView />}
            {(activeTab === 'calendar' || (activeTab as string) === 'sale') && <SaleNewsView />}
          </Suspense>
        </main>

        {/* Modals (Floating Global Modals) - lazy loaded, rendered on demand */}
        <Suspense fallback={null}>
          <RecipeDetailModal />
          <WriteRecipeModal />
          <LoginModal />
          <AppPermissionModal />
          <NicknameSetupModal />
          <SignupOnboarding />
        </Suspense>

        {/* Fixed Bottom Navigation (Always pinned to bottom for mobile app screens) */}
        <BottomNav />
      </div>
    </div>
  );
};

export default App;
