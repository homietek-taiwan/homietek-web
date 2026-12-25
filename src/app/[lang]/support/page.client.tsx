'use client';

import { useState } from 'react';

interface RepairFormData {
  name: string;
  phone: string;
  email: string;
  city: string;
  productModel: string;
  serialNumber: string;
  purchaseDate: string;
  purchaseProof: string;
  deliveryMethod: string;
  shippingAddress: string;
  message: string;
  agreePolicy: boolean;
}

const INITIAL_FORM: RepairFormData = {
  name: '',
  phone: '',
  email: '',
  city: '',
  productModel: '',
  serialNumber: '',
  purchaseDate: '',
  purchaseProof: '',
  deliveryMethod: '',
  shippingAddress: '',
  message: '',
  agreePolicy: false,
};

const TW_CITIES = [
  '台北市', '新北市', '基隆市', '桃園市', '新竹市', '新竹縣',
  '苗栗縣', '台中市', '彰化縣', '南投縣', '雲林縣', '嘉義市',
  '嘉義縣', '台南市', '高雄市', '屏東縣', '宜蘭縣', '花蓮縣',
  '台東縣', '澎湖縣', '金門縣', '連江縣',
];

const DELIVERY_SHIPPING = '自費寄送檢測（保固不含來回運費）';
const DELIVERY_STORE = '預約親送門市更換／檢測';
const DELIVERY_OPTIONS = [DELIVERY_SHIPPING, DELIVERY_STORE];

function validateForm(form: RepairFormData): Partial<Record<keyof RepairFormData, string>> {
  const errs: Partial<Record<keyof RepairFormData, string>> = {};
  if (!form.name.trim() || form.name.trim().length < 2) {
    errs.name = '請填寫聯絡人姓名（至少 2 個字）';
  }
  const phoneDigits = form.phone.replace(/[\s\-()+]/g, '');
  if (!/^\d{8,12}$/.test(phoneDigits)) {
    errs.phone = '請填寫有效的聯絡電話（例：0912-345-678 或市話）';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    errs.email = '請填寫有效的電子郵件信箱';
  }
  if (!form.city) {
    errs.city = '請選擇居住縣市';
  }
  if (!form.productModel.trim()) {
    errs.productModel = '請填寫報修產品名稱或型號（例：智慧開關／電動窗簾馬達）';
  }
  if (!form.purchaseDate) {
    errs.purchaseDate = '請選擇購買日期（用於核對 1 年保固）';
  }
  if (!form.purchaseProof.trim()) {
    errs.purchaseProof = '請填寫發票號碼、訂單編號或購買通路／門市名稱';
  }
  if (!form.deliveryMethod) {
    errs.deliveryMethod = '請選擇送修方式（自費寄送或預約親送門市）';
  }
  if (form.deliveryMethod === DELIVERY_SHIPPING && form.shippingAddress.trim().length < 6) {
    errs.shippingAddress = '選擇寄送方式時，請填寫完整回寄收件地址（至少 6 個字）';
  }
  if (form.message.trim().length < 10) {
    errs.message = '請詳細描述故障現象（至少 10 個字，例如燈號狀態或無法連線情況）';
  }
  if (!form.agreePolicy) {
    errs.agreePolicy = '送出前請先勾選確認保固與運費說明';
  }
  return errs;
}

export default function SupportPageClient() {
  const [form, setForm] = useState<RepairFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof RepairFormData, string>>>({});
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const nextVal = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setForm(prev => ({ ...prev, [name]: nextVal }));
    if (errors[name as keyof RepairFormData]) {
      setErrors(prev => {
        const copy = { ...prev };
        delete copy[name as keyof RepairFormData];
        return copy;
      });
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstKey = Object.keys(validationErrors)[0];
      const el = document.querySelector(`[name="${firstKey}"]`) as HTMLElement | null;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
      return;
    }

    setStatus('sending');

    const needsShippingAddress = form.deliveryMethod === DELIVERY_SHIPPING;
    const cleaned = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      city: form.city,
      productModel: form.productModel.trim(),
      serialNumber: form.serialNumber.trim() || '未填寫',
      purchaseDate: form.purchaseDate,
      purchaseProof: form.purchaseProof.trim(),
      deliveryMethod: form.deliveryMethod,
      shippingAddress: needsShippingAddress ? form.shippingAddress.trim() : '親送門市（免填回寄地址）',
      message: form.message.trim(),
    };

    const formSummary = [
      '📋 【線上報修申請單】',
      `• 姓名：${cleaned.name}`,
      `• 電話：${cleaned.phone}`,
      `• Email：${cleaned.email}`,
      `• 縣市：${cleaned.city}`,
      `• 產品型號：${cleaned.productModel}`,
      `• 產品序號 (S/N)：${cleaned.serialNumber}`,
      `• 購買日期：${cleaned.purchaseDate}`,
      `• 購買憑證／通路：${cleaned.purchaseProof}`,
      `• 送修方式：${cleaned.deliveryMethod}`,
      ...(needsShippingAddress ? [`• 回寄地址：${cleaned.shippingAddress}`] : []),
      `• 故障描述：${cleaned.message}`,
    ].join('\n');

    // 透過右下角 AI 客服統一送出並立即彈窗顯示制式收單回覆
    window.dispatchEvent(
      new CustomEvent('homietek:submit-support-form', {
        detail: {
          formSummary,
          payload: {
            event: 'support_form',
            ...cleaned,
            timestamp: new Date().toISOString(),
          },
        },
      })
    );

    setStatus('sent');
    setForm(INITIAL_FORM);
    setErrors({});
    setTimeout(() => setStatus('idle'), 4000);
  };

  const inputClass = (field: keyof RepairFormData) =>
    `w-full rounded-xl border ${
      errors[field]
        ? 'border-rose-500 ring-2 ring-rose-500/20'
        : 'border-slate-200 dark:border-slate-700 focus:border-primary'
    } bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm outline-none transition-colors text-slate-900 dark:text-slate-100`;

  const hasAllRequired = Object.keys(validateForm(form)).length === 0;

  return (
    <>
      {/* Header */}
      <div className="bg-slate-900 py-24 text-center text-white px-4">
        <h1 className="text-4xl lg:text-6xl font-black mb-4">服務支援與線上報修</h1>
        <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto font-light">
          全天候 24 小時開放線上登記報修；客服專員將於上班日（週一至週五 09:00–18:00）第一時間依序聯繫處理。
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* 線上報修表單 */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-3xl p-8 sm:p-10 shadow-xl border border-slate-100 dark:border-slate-800">
            <h2 className="text-2xl font-bold mb-2 text-slate-900 dark:text-white">線上報修登記表單</h2>
            <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm leading-relaxed">
              全天候 24 小時開放線上登記，送出後將同步透過<strong>右下角 AI 客服系統</strong>建檔；專員將於<strong>上班日（週一至週五 09:00–18:00）</strong>第一時間與您聯繫。標記 <span className="text-rose-500 font-bold">*</span> 為必填欄位。
            </p>

            {/* 保固與運費說明框（比照 Aqara 台灣代理保固規範） */}
            <div className="mb-8 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-5 text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1.5 leading-relaxed">
              <p className="font-bold flex items-center gap-1.5">
                <span className="material-symbols-outlined text-base">verified_user</span>
                保固與送修說明（請先閱讀）
              </p>
              <ul className="list-disc list-inside space-y-1 text-amber-800 dark:text-amber-200/90">
                <li>硬體設備自購買日起享 <strong>1 年原廠非人為保固</strong>（請備妥發票／訂單編號或購買憑證；換修汰除舊品歸本公司所有，停產得以同等級或後繼機種替換；水貨、無憑證或人為拆裝恕不保固）。</li>
                <li>智慧設備多含專屬配對碼，商品一經拆封恕不適用七天猶豫期退貨；收到包裹建議全程錄影保障權益。</li>
                <li>保固服務<strong>不含來回運輸費用，亦不提供到府收送</strong>；選擇<strong>自費寄送檢測</strong>請填寫回寄地址（回程運費採運費到付或由專員確認通知），亦可選擇<strong>預約親送門市更換</strong>。</li>
                <li>若需補充故障照片或影片，送出表單後可私訊官方 IG（<strong>@homietek</strong>）並告知姓名電話，有助於加速檢測判定。</li>
              </ul>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* 基本資料 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    姓名 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    className={inputClass('name')}
                    placeholder="請輸入您的真實姓名"
                  />
                  {errors.name && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.name}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    聯絡電話 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    className={inputClass('phone')}
                    placeholder="例：0912-345-678"
                  />
                  {errors.phone && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.phone}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    電子郵件 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    className={inputClass('email')}
                    placeholder="your@email.com"
                  />
                  {errors.email && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.email}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    居住縣市 <span className="text-rose-500">*</span>
                  </label>
                  <select
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className={inputClass('city')}
                  >
                    <option value="">請選擇縣市</option>
                    {TW_CITIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {errors.city && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.city}</p>}
                </div>
              </div>

              {/* 產品與保固資訊 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    產品名稱／型號 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="productModel"
                    type="text"
                    value={form.productModel}
                    onChange={handleChange}
                    className={inputClass('productModel')}
                    placeholder="例：Aqara 智慧開關 D1 / 電動窗簾電機"
                  />
                  {errors.productModel && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.productModel}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    產品序號 (S/N) 或外盒條碼 <span className="text-slate-400 text-xs font-normal">(選填，填寫可加速核對)</span>
                  </label>
                  <input
                    name="serialNumber"
                    type="text"
                    value={form.serialNumber}
                    onChange={handleChange}
                    className={inputClass('serialNumber')}
                    placeholder="位於產品背面或原廠外盒條碼"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    購買日期 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="purchaseDate"
                    type="date"
                    value={form.purchaseDate}
                    onChange={handleChange}
                    className={inputClass('purchaseDate')}
                  />
                  {errors.purchaseDate && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.purchaseDate}</p>}
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    購買憑證（發票號碼／訂單編號／購買通路） <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="purchaseProof"
                    type="text"
                    value={form.purchaseProof}
                    onChange={handleChange}
                    className={inputClass('purchaseProof')}
                    placeholder="例：發票 AB-12345678 / 訂單號 / 合米門市"
                  />
                  {errors.purchaseProof && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.purchaseProof}</p>}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  預計送修方式 <span className="text-rose-500">*</span>
                </label>
                <select
                  name="deliveryMethod"
                  value={form.deliveryMethod}
                  onChange={handleChange}
                  className={inputClass('deliveryMethod')}
                >
                  <option value="">請選擇送修／更換方式</option>
                  {DELIVERY_OPTIONS.map(opt => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
                {errors.deliveryMethod && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.deliveryMethod}</p>}
              </div>

              {form.deliveryMethod === DELIVERY_SHIPPING && (
                <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-primary/30 p-5">
                  <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    回寄收件地址 <span className="text-rose-500">*</span>
                  </label>
                  <input
                    name="shippingAddress"
                    type="text"
                    value={form.shippingAddress}
                    onChange={handleChange}
                    className={inputClass('shippingAddress')}
                    placeholder="請填寫完整郵遞區號、路名、門牌與樓層（檢測／換修完成後寄回使用）"
                  />
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    ※ 檢測或換修完成後將寄回此地址；回程運費將採宅配「運費到付」或由專員先行通知確認。
                  </p>
                  {errors.shippingAddress && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.shippingAddress}</p>}
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                  故障狀況描述 <span className="text-rose-500">*</span>
                </label>
                <textarea
                  name="message"
                  rows={4}
                  value={form.message}
                  onChange={handleChange}
                  className={`${inputClass('message')} resize-none`}
                  placeholder="請詳細說明問題現象（例如：何時開始異常、燈號閃爍顏色、無法配對或按鍵無反應等，至少 10 個字）"
                />
                {errors.message && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.message}</p>}
              </div>

              {/* 勾選同意條款防呆 */}
              <div>
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    name="agreePolicy"
                    type="checkbox"
                    checked={form.agreePolicy}
                    onChange={handleChange}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                  />
                  <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    我已閱讀並同意上述保固與送修說明（1 年原廠非人為保固，<strong>不含來回運費與到府收送</strong>，需自費寄送或預約親送門市；客服將於上班日回覆處理）。 <span className="text-rose-500">*</span>
                  </span>
                </label>
                {errors.agreePolicy && <p className="mt-1.5 text-xs text-rose-500 font-medium">{errors.agreePolicy}</p>}
              </div>

              <button
                type="submit"
                disabled={status === 'sending'}
                className={`w-full font-bold py-4 rounded-xl transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                  hasAllRequired
                    ? 'bg-gradient-to-r from-primary to-secondary text-white hover:opacity-95 shadow-primary/25'
                    : 'bg-slate-300 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-400/70'
                }`}
              >
                <span className="material-symbols-outlined text-xl">send</span>
                <span>
                  {status === 'sending'
                    ? '送出並開啟 AI 客服中...'
                    : status === 'sent'
                      ? '✓ 已送出！請查看右下角 AI 客服確認訊息'
                      : '送出報修單（將同步開啟右下角 AI 客服）'}
                </span>
              </button>
              {Object.keys(errors).length > 0 && (
                <p className="text-center text-xs text-rose-500 font-semibold">
                  ⚠️ 尚有 {Object.keys(errors).length} 項必填資訊未完成或格式有誤，請修正紅框欄位後再送出。
                </p>
              )}
            </form>
          </div>

          <div className="space-y-8">
            {/* 即時 AI 客服 */}
            <div className="bg-gradient-to-br from-primary to-secondary rounded-3xl p-8 shadow-xl text-white relative overflow-hidden">
              <span className="material-symbols-outlined absolute -right-4 -bottom-4 text-9xl text-white/10">smart_toy</span>
              <div className="relative z-10">
                <h2 className="text-2xl font-bold mb-3">24H AI 即時客服</h2>
                <p className="text-white/85 mb-6 text-sm leading-relaxed">
                  不確定是否故障？可先點下方按鈕與右下角合米 AI 助理初步排解，或直接填寫左側表單由專員於上班日處理。
                </p>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('homietek:open-chat'))}
                  className="inline-flex items-center gap-2 bg-white text-slate-900 font-bold px-5 py-3 rounded-xl shadow-md hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg text-primary">chat</span>
                  <span>立即開啟 AI 客服</span>
                </button>
              </div>
            </div>

            {/* 官方 Instagram QR Code */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800 text-center">
              <h2 className="text-xl font-bold mb-3 text-slate-900 dark:text-white">官方 Instagram 傳送故障照</h2>
              <p className="text-slate-500 dark:text-slate-400 text-xs mb-5">掃描 QR Code 前往 @homietek 傳送故障照片／影片加速判定</p>
              <a
                href="https://www.instagram.com/homietek/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block p-3 bg-white rounded-2xl shadow-md border border-slate-100 hover:scale-105 transition-transform"
              >
                <img src="/ig-qr.png" alt="HomieTek Instagram QR Code" width={144} height={144} className="rounded-lg" />
                <p className="font-bold text-xs text-slate-800 mt-2">@homietek</p>
              </a>
            </div>

            {/* 報修處理流程 */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 shadow-xl border border-slate-100 dark:border-slate-800">
              <h2 className="text-2xl font-bold mb-6 text-slate-900 dark:text-white">售後報修流程</h2>
              <div className="space-y-4">
                {[
                  '24H 線上填單登記（同步進入 AI 客服）',
                  '上班日專員確認保固憑證與故障現象',
                  '自費寄送檢測或預約親送門市',
                  '技術檢測與非人為保固免費換修',
                  '完成通知領取或寄回',
                ].map((step, idx) => (
                  <div key={idx} className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-full bg-primary text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="text-slate-700 dark:text-slate-300 font-medium text-sm leading-relaxed">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
