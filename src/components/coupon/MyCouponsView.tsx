import React, { useEffect, useState } from 'react';
import { ChevronLeft, Ticket } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PurchasedECoupon } from '../../types';
import { CouponDetailModal, formatDate } from './CouponDetailModal';

/** 한국 날짜 기준 남은 일수 (유효기간 당일 = 0, 지났으면 음수). 날짜가 없으면 null */
const daysLeft = (expiresAt: string): number | null => {
  const end = Date.parse(expiresAt.slice(0, 10));
  if (Number.isNaN(end)) return null;
  const today = Date.parse(new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10));
  return Math.round((end - today) / 86400000);
};

const isExpired = (c: PurchasedECoupon) => (daysLeft(c.expiresAt) ?? 0) < 0;

/** 내 쿠폰함: 사용 가능 / 사용 완료·만료로 나눠 보여 주는 별도 화면 */
export const MyCouponsView: React.FC = () => {
  const { purchasedCoupons, refreshPurchasedCoupons, currentUser, openLoginModal, setActiveTab, goBack } = useApp();
  const [tab, setTab] = useState<'usable' | 'done'>('usable');
  const [selected, setSelected] = useState<PurchasedECoupon | null>(null);

  useEffect(() => {
    refreshPurchasedCoupons();
  }, [currentUser.uid]);

  // 사용 가능한 쿠폰은 유효기간이 가까운 순
  const usable = purchasedCoupons
    .filter(c => !c.isUsed && !isExpired(c))
    .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt));
  const done = purchasedCoupons.filter(c => c.isUsed || isExpired(c));
  const list = tab === 'usable' ? usable : done;

  return (
    <div className="flex-1 flex flex-col bg-[#F8F9FA] min-h-full pb-24 select-none">
      <header className="sticky top-0 z-30 bg-white border-b border-gray-100">
        <div className="flex items-center justify-between px-2 py-3">
          <button onClick={goBack} className="p-1.5 text-gray-800" aria-label="뒤로">
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-[17px] font-black text-gray-900">내 쿠폰함</h1>
          <button onClick={() => setActiveTab('coupon')} className="px-2 text-[12px] font-bold text-amber-600">
            상점
          </button>
        </div>
        <div className="px-4 flex">
          {([['usable', '사용 가능', usable.length], ['done', '사용 완료·만료', done.length]] as const).map(([id, label, count]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 py-2.5 text-[13px] font-black border-b-2 transition-colors ${
                tab === id ? 'text-gray-900 border-gray-900' : 'text-gray-400 border-transparent'
              }`}
            >
              {label} {count}
            </button>
          ))}
        </div>
      </header>

      {currentUser.isAnonymous ? (
        <div className="py-20 flex flex-col items-center gap-3">
          <p className="text-[13px] text-gray-400">로그인하면 내 쿠폰을 볼 수 있어요.</p>
          <button onClick={openLoginModal} className="px-5 py-2.5 bg-gray-900 text-white text-[13px] font-bold rounded-xl">
            로그인
          </button>
        </div>
      ) : list.length === 0 ? (
        <div className="py-20 flex flex-col items-center gap-3 text-gray-400">
          <Ticket className="w-9 h-9 text-gray-300" />
          <p className="text-[13px]">{tab === 'usable' ? '사용할 수 있는 쿠폰이 없어요.' : '사용 완료·만료된 쿠폰이 없어요.'}</p>
          {tab === 'usable' && (
            <button onClick={() => setActiveTab('coupon')} className="px-5 py-2.5 bg-gray-900 text-white text-[13px] font-bold rounded-xl">
              e쿠폰 상점 가기
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 p-4">
          {list.map(coupon => {
            const left = daysLeft(coupon.expiresAt);
            const badge = coupon.isUsed ? '사용 완료' : isExpired(coupon) ? '기간 만료' : left === null ? '' : left === 0 ? 'D-DAY' : `D-${left}`;
            return (
              <button
                key={coupon.id}
                onClick={() => setSelected(coupon)}
                className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden text-left flex flex-col"
              >
                <div className="relative aspect-square bg-gray-50">
                  <img
                    src={coupon.imageUrl}
                    alt={coupon.name}
                    className={`w-full h-full object-contain p-3 ${tab === 'done' ? 'grayscale opacity-40' : ''}`}
                  />
                  {badge && (
                    <span className={`absolute top-2 left-2 text-[10px] font-black px-2 py-0.5 rounded-full text-white ${
                      tab === 'done' ? 'bg-gray-500' : left !== null && left <= 7 ? 'bg-rose-500' : 'bg-gray-900'
                    }`}>
                      {badge}
                    </span>
                  )}
                </div>
                <div className="p-3">
                  <div className="text-[11px] text-gray-400 font-bold truncate">{coupon.brand}</div>
                  <div className="text-[13px] font-bold text-gray-900 leading-snug line-clamp-2 mt-0.5">{coupon.name}</div>
                  <div className="text-[10px] text-gray-400 mt-1.5">~ {formatDate(coupon.expiresAt)}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      <CouponDetailModal coupon={selected} onClose={() => setSelected(null)} />
    </div>
  );
};
