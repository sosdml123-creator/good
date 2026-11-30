import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { Settings, ChevronRight, Camera, Loader2, Pencil } from 'lucide-react';
import { MyBookmarksModal } from './MyBookmarksModal';
import { MyReviewsModal } from './MyReviewsModal';
import { PointHistoryModal } from './PointHistoryModal';
import { EditNicknameModal } from './EditNicknameModal';
import { DEFAULT_AVATAR, compressImageFile } from '../../utils/avatars';
import { useT } from '../../i18n';
import { IS_TOSS } from '../../utils/toss';
import { MyCouponBox } from '../coupon/MyCouponBox';

export const MyPageView: React.FC = () => {
  const { 
    bookmarkedIds, 
    comparedIds, 
    userPoints, 
    reviews, 
    currentUser,
    savedSaleIds,
    purchasedCoupons,
    setActiveTab,
    openPermissionModal,
    openNotificationCenter,
    updateUserProfile,
    pendingNotificationRoute,
    clearPendingNotificationRoute
  } = useApp();
  const t = useT();

  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isReviewsOpen, setIsReviewsOpen] = useState(false);
  const [isPointHistoryOpen, setIsPointHistoryOpen] = useState(false);
  const [isCouponBoxOpen, setIsCouponBoxOpen] = useState(false);

  // 포인트 적립 알림을 눌러 들어오면 포인트 내역을 바로 엽니다
  useEffect(() => {
    if (pendingNotificationRoute?.targetType === 'points') {
      setIsPointHistoryOpen(true);
      clearPendingNotificationRoute();
    }
  }, [pendingNotificationRoute]);
  const [isEditNicknameOpen, setIsEditNicknameOpen] = useState(false);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const myReviewsCount = reviews.filter(r => r.userId ? r.userId === currentUser.uid : r.userName === currentUser.displayName).length;

  const handleOpenAlbum = () => {
    if (isProcessingImage) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('이미지 파일만 선택할 수 있습니다.');
      return;
    }

    try {
      setIsProcessingImage(true);
      const compressedDataUrl = await compressImageFile(file, 360, 0.85);
      await updateUserProfile({ photoURL: compressedDataUrl });
    } catch (err) {
      console.error('Profile photo upload error:', err);
      alert('이미지를 불러오는데 실패했습니다.');
    } finally {
      setIsProcessingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const unusedCouponCount = purchasedCoupons.filter(c => !c.isUsed).length;

  const menuItems = [
    { label: '내가 쓴 리뷰', sub: t('{n}개', { n: myReviewsCount }), action: () => setIsReviewsOpen(true) },
    { label: '찜한 제품', sub: t('{n}개', { n: bookmarkedIds.length }), action: () => setIsBookmarksOpen(true) },
    { label: '비교함', sub: t('{n}개', { n: comparedIds.length }), action: () => setActiveTab('compare') },
    { label: '🏷️ 편의점·마트 행사소식', sub: t('{n}개 찜', { n: savedSaleIds.length }), hi: true, action: () => setActiveTab('calendar') },
    { label: '🔔 알림 설정', sub: t('푸시·댓글·좋아요·신제품'), action: () => openNotificationCenter('settings') },
    { label: '🛡️ 앱 알림 & 권한 안내', sub: t('마케팅·신제품·위치'), action: () => openPermissionModal() },
    { label: '포인트 적립 · 사용 내역', sub: `${userPoints.toLocaleString()}P`, hi: true, action: () => setIsPointHistoryOpen(true) },
    ...(IS_TOSS ? [] : [
      { label: '🎟️ 내 쿠폰함', sub: t('{n}개 보유', { n: unusedCouponCount }), hi: true, action: () => setIsCouponBoxOpen(true) },
      { label: '🎁 e쿠폰 상점', sub: t('포인트로 교환하기'), hi: true, action: () => setActiveTab('coupon') },
    ]),
    { label: '✏️ 닉네임 수정', sub: currentUser.displayName, action: () => setIsEditNicknameOpen(true) },
    { label: '설정', sub: t('알림·약관·계정관리'), action: () => setActiveTab('settings') },
  ];

  const getProviderBadge = () => {
    if (currentUser.provider === 'apple') {
      return (
        <span className="text-[11px] bg-black/30 text-white px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
          🍎 {t('Apple 연동')}
        </span>
      );
    }
    if (currentUser.provider === 'kakao') {
      return (
        <span className="text-[11px] bg-[#FEE500]/30 text-amber-200 px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
          💬 {t('카카오 연동')}
        </span>
      );
    }
    if (currentUser.provider === 'google') {
      return (
        <span className="text-[11px] bg-white/20 text-white px-2 py-0.5 rounded-full font-semibold flex items-center gap-1">
          🌐 Google 연동
        </span>
      );
    }
    return (
      <span className="text-[11px] bg-white/20 text-white/90 px-2 py-0.5 rounded-full font-medium">
        {t('신상픽 회원')}
      </span>
    );
  };

  return (
    <div className="bg-[#F5F5F5] min-h-full pb-20">
      
      {/* Hidden File Input for Direct Album Opening */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* 1. Profile header */}
      <div className="bg-gradient-to-b from-gray-900 via-slate-900 to-gray-900 px-5 pt-6 pb-16 text-white relative shadow-sm">
        <div className="flex items-center gap-3.5">
          {/* Avatar with Camera Overlay (Clicking opens album) */}
          <div 
            onClick={handleOpenAlbum}
            className="relative cursor-pointer group shrink-0"
            title="프로필 사진 변경 (앨범에서 선택)"
          >
            <img
              src={currentUser.photoURL || DEFAULT_AVATAR}
              alt="profile"
              className="w-14 h-14 rounded-full border-2 border-white/30 object-cover bg-slate-950 shrink-0 shadow-md transition-transform group-hover:scale-105"
            />
            {isProcessingImage ? (
              <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                <Loader2 className="w-5 h-5 text-white animate-spin" />
              </div>
            ) : (
              <div className="absolute -bottom-0.5 -right-0.5 p-1 bg-gray-900 text-white rounded-full border border-white/40 shadow-sm group-hover:bg-amber-500 transition-colors">
                <Camera className="w-3 h-3" />
              </div>
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span 
                onClick={() => setIsEditNicknameOpen(true)}
                className="text-[17px] font-extrabold truncate cursor-pointer hover:underline"
                title="닉네임 변경"
              >
                {currentUser.displayName}
              </span>
              <button
                onClick={() => setIsEditNicknameOpen(true)}
                className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded-full transition-colors shrink-0 cursor-pointer"
                title="닉네임 수정"
                aria-label="닉네임 수정"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={handleOpenAlbum}
                className="p-1 text-white/70 hover:text-white hover:bg-white/10 rounded-full transition-colors shrink-0 cursor-pointer"
                title="프로필 사진 변경 (앨범)"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
            
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {getProviderBadge()}
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => setActiveTab('settings')}
              className="p-1.5 text-white/80 hover:text-white"
              title={t('설정')}
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* 2. Stats card */}
      <div className="px-4 -mt-10 relative z-10">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 grid grid-cols-3 divide-x divide-gray-100 py-3.5 text-center">
          <div 
            onClick={() => setIsReviewsOpen(true)}
            className="cursor-pointer hover:bg-gray-50 rounded-l-xl transition-colors py-0.5"
            title="내가 쓴 리뷰 보기"
          >
            <div className="text-[20px] font-black text-gray-900">{myReviewsCount}</div>
            <div className="text-[11px] text-gray-500 font-semibold mt-0.5">{t('내가 쓴 리뷰')}</div>
          </div>
          <div 
            onClick={() => setIsPointHistoryOpen(true)}
            className="cursor-pointer hover:bg-gray-50 transition-colors py-0.5"
            title="포인트 적립 및 사용 내역 보기"
          >
            <div className="text-[20px] font-black text-amber-500">{userPoints.toLocaleString()}P</div>
            <div className="text-[11px] text-gray-500 font-semibold mt-0.5 flex items-center justify-center gap-0.5">
              <span>{t('보유 포인트')}</span>
              <ChevronRight className="w-3 h-3 text-gray-400" />
            </div>
          </div>
          <div 
            onClick={() => setIsBookmarksOpen(true)}
            className="cursor-pointer hover:bg-gray-50 rounded-r-xl transition-colors py-0.5"
            title="찜한 제품 목록 보기"
          >
            <div className="text-[20px] font-black text-gray-900">{bookmarkedIds.length}</div>
            <div className="text-[11px] text-gray-500 font-semibold mt-0.5">{t('찜한 제품')}</div>
          </div>
        </div>
      </div>

      {/* 3. Menu list */}
      <div className="mt-4 bg-white divide-y divide-gray-100 rounded-2xl mx-4 overflow-hidden border border-gray-100 shadow-sm">
        {menuItems.map((m) => (
          <div
            key={m.label}
            onClick={m.action}
            className="flex items-center justify-between px-4 py-3.5 cursor-pointer active:bg-gray-50 hover:bg-gray-50/60 transition-colors"
          >
            <span className="text-[14px] font-semibold text-gray-800">
              {t(m.label)}
            </span>
            <div className="flex items-center gap-2">
              {m.sub && (
                <span className={`text-[13px] ${m.hi ? 'text-gray-900 font-bold' : 'text-gray-400'}`}>
                  {m.sub}
                </span>
              )}
              <ChevronRight className="w-4 h-4 text-gray-300" />
            </div>
          </div>
        ))}
      </div>

      {/* My Bookmarks & My Reviews Modals */}
      <MyBookmarksModal
        isOpen={isBookmarksOpen}
        onClose={() => setIsBookmarksOpen(false)}
      />

      <MyReviewsModal
        isOpen={isReviewsOpen}
        onClose={() => setIsReviewsOpen(false)}
      />

      <MyCouponBox isOpen={isCouponBoxOpen} onClose={() => setIsCouponBoxOpen(false)} />

      {/* Point History Modal */}
      <PointHistoryModal
        isOpen={isPointHistoryOpen}
        onClose={() => setIsPointHistoryOpen(false)}
      />

      {/* Edit Nickname Modal */}
      <EditNicknameModal
        isOpen={isEditNicknameOpen}
        onClose={() => setIsEditNicknameOpen(false)}
      />

    </div>
  );
};

