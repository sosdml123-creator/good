import React, { useState } from 'react';
import { Check, CheckCircle2, Copy } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PurchasedECoupon } from '../../types';
import { couponImageSrc } from '../../services/couponApi';

export const formatDate = (value?: string) => (value ? value.slice(0, 10).replace(/-/g, '.') : '');

/** 교환한 쿠폰 상세 (바코드 이미지 / 쿠폰번호 / 사용 완료 표시) */
export const CouponDetailModal: React.FC<{ coupon: PurchasedECoupon | null; onClose: () => void }> = ({ coupon, onClose }) => {
  const { purchasedCoupons, useCoupon } = useApp();
  const [copied, setCopied] = useState(false);
  if (!coupon) return null;
  // 사용 상태가 바뀌면 목록의 최신 값을 보여 줌
  const current = purchasedCoupons.find(c => c.id === coupon.id) || coupon;

  const handleCopy = () => {
    navigator.clipboard.writeText(current.barcodeNumber.replace(/-/g, ''));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="w-full max-w-[380px] max-h-[90vh] bg-white rounded-3xl overflow-y-auto no-scrollbar shadow-2xl flex flex-col relative">
        <button
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center font-bold text-sm hover:bg-gray-200 transition-colors z-10"
        >
          ✕
        </button>

        <div className="bg-gradient-to-r from-gray-900 to-slate-800 p-5 text-white text-center pt-7">
          <span className="text-[11px] font-extrabold bg-white/20 px-2.5 py-0.5 rounded-full">{current.brand}</span>
          <h3 className="text-[16px] font-black mt-2">{current.name}</h3>
          <p className="text-[11px] text-gray-300 mt-0.5">유효기간: ~ {formatDate(current.expiresAt)}</p>
        </div>

        <div className="p-6 text-center space-y-4">
          {current.isUsed && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 rounded-xl py-2 px-3 text-[12px] font-black flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>사용 완료로 표시한 쿠폰 ({formatDate(current.usedAt) || '사용완료'})</span>
            </div>
          )}

          <div className={`bg-[#F8F9FA] p-4 rounded-2xl border border-gray-200 flex flex-col items-center justify-center ${
            current.isUsed ? 'grayscale opacity-40' : ''
          }`}>
            {current.couponImgUrl && (
              <img src={couponImageSrc(current.couponImgUrl)} alt="쿠폰 바코드" className="w-full rounded-xl bg-white" />
            )}

            {current.barcodeNumber && (
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="font-mono text-[16px] font-black tracking-widest text-gray-900 select-text">
                  {current.barcodeNumber}
                </span>
                <button onClick={handleCopy} className="p-1 text-gray-400 hover:text-gray-700 transition-colors" title="쿠폰번호 복사">
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] text-gray-500">매장 결제 시 위 바코드를 직원에게 제시하거나 키오스크에 스캔하세요.</p>

          <button
            onClick={() => useCoupon(current.id)}
            className={`w-full py-3 rounded-xl font-bold text-[13px] transition-all flex items-center justify-center gap-1.5 ${
              current.isUsed
                ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{current.isUsed ? '미사용으로 되돌리기' : '사용 완료로 표시하기'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
