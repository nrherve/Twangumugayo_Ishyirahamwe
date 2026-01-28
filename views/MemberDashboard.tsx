
import React, { useState, useEffect, useMemo } from 'react';
import { User, Contribution, PaymentStatus, Announcement, GroupConfig, Tab, ActionPlan, HubPayment, PaymentGateway } from '../types';
import { generateFinancialAdvice } from '../geminiService';
import CountdownTimer from '../components/CountdownTimer';
import { useLanguage } from '../LanguageContext';

interface MemberDashboardProps {
  config: GroupConfig;
  user: User;
  contributions: Contribution[];
  announcements: Announcement[];
  actionPlans: ActionPlan[];
  hubPayments: HubPayment[];
  onHubSubmit: (payment: Omit<HubPayment, 'id' | 'userId' | 'userName' | 'status' | 'timestamp'> & { status: PaymentStatus }) => void;
  activeTab: Tab;
}

const MemberDashboard: React.FC<MemberDashboardProps> = ({ config, user, contributions, announcements, actionPlans, hubPayments, onHubSubmit, activeTab }) => {
  const { t, language } = useLanguage();
  const [advice, setAdvice] = useState<string | null>(null);
  const [loadingAdvice, setLoadingAdvice] = useState(false);

  // Contribution Hub State
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDays, setSelectedDays] = useState<string[]>([]);
  const [localCollectionDate, setLocalCollectionDate] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');

  useEffect(() => {
    const loadAdvice = async () => {
      setLoadingAdvice(true);
      const res = await generateFinancialAdvice(user.name, config.contributionAmount, language);
      setAdvice(res);
      setLoadingAdvice(false);
    };
    loadAdvice();
  }, [user.name, config.contributionAmount, language]);

  // Derived Values
  const personalHubPayments = useMemo(() => 
    hubPayments.filter(hp => hp.userId === user.id)
  , [hubPayments, user.id]);

  const existingCollectionDate = useMemo(() => {
    const activePayment = personalHubPayments.find(p => p.status !== PaymentStatus.REJECTED);
    return activePayment?.collectionDate;
  }, [personalHubPayments]);

  const calculatedTotal = selectedDays.length * config.dailyRate;
  const canPay = selectedDays.length > 0 && (existingCollectionDate || localCollectionDate !== '');

  const personalContributions = contributions.filter(c => c.userId === user.id);
  const totalSaved = personalContributions.filter(c => c.status === PaymentStatus.VERIFIED).reduce((acc, c) => acc + c.amount, 0);

  const isUrgent = (dateStr: string) => {
    const target = new Date(dateStr).getTime();
    const now = new Date().getTime();
    const diff = target - now;
    const hours = diff / (1000 * 60 * 60);
    return hours > 0 && hours <= 48;
  };

  const sortedActions = useMemo(() => {
    return [...actionPlans].sort((a, b) => new Date(a.targetDate).getTime() - new Date(b.targetDate).getTime());
  }, [actionPlans]);

  // Calendar Logic
  const calendarData = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysCount = new Date(year, month + 1, 0).getDate();
    const days = [];
    for (let i = 0; i < firstDayOfMonth; i++) days.push(null);
    for (let i = 1; i <= daysCount; i++) {
      days.push(new Date(year, month, i).toISOString().split('T')[0]);
    }
    return days;
  }, [viewDate]);

  const changeMonth = (offset: number) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  const handleToggleDay = (day: string) => {
    setSelectedDays(prev => 
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const initiatePayment = (gateway: PaymentGateway) => {
    if (!canPay) return;
    setIsProcessing(true);
    setProcessingMessage(gateway === 'MOMO' ? t('momoPrompt') : t('paypalRedirect'));

    // Simulate API call
    setTimeout(() => {
      const txId = Math.random().toString(36).substring(2, 10).toUpperCase();
      const finalCollectionDate = existingCollectionDate || new Date(localCollectionDate).toISOString();

      onHubSubmit({
        selectedDays,
        amount: calculatedTotal,
        gateway,
        transactionId: txId,
        collectionDate: finalCollectionDate,
        status: PaymentStatus.VERIFIED // Automated payments are auto-verified on success
      });

      setIsProcessing(false);
      setSelectedDays([]);
      setLocalCollectionDate('');
    }, 3000);
  };

  const renderDashboard = () => (
    <div className="space-y-12 animate-fadeIn pb-12">
      <section className="bg-emerald-700 rounded-[40px] p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600 rounded-full -mr-32 -mt-32 opacity-40"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-800 rounded-full -ml-24 -mb-24 opacity-40"></div>
        <div className="relative z-10">
          <header className="flex justify-between items-start mb-12">
            <div className="max-w-xl">
              <h1 className="text-5xl font-black tracking-tighter mb-4">{config.name}</h1>
              <p className="text-xl text-emerald-100 font-medium leading-relaxed opacity-90">
                {t('missionText').split('.')[0]}. {t('welcomeBack')}, {user.name}.
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md text-white text-[10px] font-black px-4 py-2 rounded-xl uppercase tracking-widest border border-white/20">
               {t('payoutPriority')} #{user.payoutRank}
            </div>
          </header>

          <div className="flex flex-wrap gap-10 border-t border-white/10 pt-10">
             <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-2">{t('totalSavings')}</p>
                <p className="text-3xl font-black">{totalSaved.toLocaleString()} {config.currency}</p>
             </div>
             <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-2">{t('estimatedAmount')}</p>
                <p className="text-3xl font-black">{(config.contributionAmount * config.totalMembers).toLocaleString()} {config.currency}</p>
             </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-[48px] shadow-xl shadow-slate-200/50 border border-slate-50 p-12 text-center relative overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
        <div className="relative z-10">
          <div className="w-16 h-16 bg-emerald-600 rounded-[24px] mx-auto mb-6 flex items-center justify-center text-white shadow-xl rotate-3">
             <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">{t('nextPayout')}</h2>
          {user.payoutDate && <CountdownTimer targetDate={user.payoutDate} />}
        </div>
      </section>

      {advice && (
        <section className="bg-indigo-600 rounded-[40px] p-10 text-white shadow-xl shadow-indigo-100">
           <p className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-200 mb-4">Daily Tip</p>
           <p className="text-xl font-medium leading-relaxed italic">"{advice}"</p>
        </section>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-10 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-emerald-600 font-black uppercase text-xs tracking-widest mb-4">{t('missionTitle')}</h3>
          <p className="text-slate-700 text-lg font-medium leading-relaxed">{t('missionText')}</p>
        </div>
        <div className="bg-white p-10 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-emerald-600 font-black uppercase text-xs tracking-widest mb-4">{t('visionTitle')}</h3>
          <p className="text-slate-700 text-lg font-medium leading-relaxed">{t('visionText')}</p>
        </div>
      </div>
    </div>
  );

  const renderContributionHub = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto pb-12 relative">
      {isProcessing && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-6 text-center">
          <div className="bg-white p-12 rounded-[40px] shadow-2xl max-w-sm w-full space-y-8 animate-scaleIn">
             <div className="w-20 h-20 border-4 border-emerald-500 border-t-transparent rounded-full mx-auto animate-spin"></div>
             <div>
                <h3 className="text-2xl font-black text-slate-900 mb-2">{t('processingPayment')}</h3>
                <p className="text-slate-500 font-medium leading-relaxed">{processingMessage}</p>
             </div>
          </div>
        </div>
      )}

      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabContributionHub')}</h1>
        <p className="text-slate-500 font-medium">Pay your daily savings instantly via MoMo or PayPal.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-xl">
            <h2 className="text-2xl font-black text-slate-900 mb-8">{t('submitSavings')}</h2>
            
            <div className="space-y-10">
              {/* Calendar Grid */}
              <div className="bg-slate-50 p-8 rounded-[32px] border border-slate-100">
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-4">
                    <button type="button" onClick={() => changeMonth(-1)} className="p-2 bg-white rounded-xl shadow-sm hover:text-emerald-600 transition-colors border border-slate-100">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                    </button>
                    <label className="text-[12px] font-black text-slate-900 uppercase tracking-widest">
                      {viewDate.toLocaleString(language, { month: 'long', year: 'numeric' })}
                    </label>
                    <button type="button" onClick={() => changeMonth(1)} className="p-2 bg-white rounded-xl shadow-sm hover:text-emerald-600 transition-colors border border-slate-100">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                    </button>
                  </div>
                  <span className="text-[10px] font-bold text-slate-400 italic">Select payment days</span>
                </div>

                <div className="grid grid-cols-7 gap-2 mb-4">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                    <div key={day} className="text-center text-[9px] font-black uppercase text-slate-400 tracking-tighter">{day}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-2">
                  {calendarData.map((day, idx) => {
                    if (!day) return <div key={`empty-${idx}`} className="h-10 md:h-12"></div>;
                    const isSelected = selectedDays.includes(day);
                    return (
                      <button key={day} type="button" onClick={() => handleToggleDay(day)}
                        className={`h-10 md:h-12 flex items-center justify-center rounded-xl text-xs font-black transition-all ${
                          isSelected ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-200 ring-2 ring-emerald-600 scale-105 z-10' : 'bg-white text-slate-400 border border-slate-100 hover:border-emerald-200 hover:text-emerald-600'
                        }`}
                      >
                        {new Date(day).getDate()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Calculations & Locked Payout Date */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-stretch">
                <div className="bg-emerald-50 border border-emerald-100 p-8 rounded-[32px] relative overflow-hidden flex flex-col justify-center">
                  <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-600/5 rounded-full -mr-12 -mt-12"></div>
                  <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest block mb-2">{t('totalAmountPaid')}</label>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-black text-emerald-700">{calculatedTotal.toLocaleString()}</span>
                    <span className="text-sm font-black text-emerald-500 uppercase">{config.currency}</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{t('preferredCollection')}</label>
                  {existingCollectionDate ? (
                    <div className="bg-slate-900 text-white p-8 rounded-[32px] shadow-xl relative overflow-hidden flex flex-col justify-center h-full border border-slate-800">
                      <div className="absolute top-0 right-0 p-4 opacity-20">
                         <svg className="w-12 h-12" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>
                      </div>
                      <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1">Assigned Slot</p>
                      <p className="text-2xl font-black">{new Date(existingCollectionDate).toLocaleDateString(language, { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                    </div>
                  ) : (
                    <input
                      type="date"
                      required
                      value={localCollectionDate}
                      onChange={(e) => setLocalCollectionDate(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-[24px] p-6 text-slate-900 font-bold focus:outline-none shadow-sm"
                    />
                  )}
                </div>
              </div>

              {/* Automated Payment Section */}
              <div className="space-y-6 pt-4">
                 <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest text-center">{t('selectPaymentMethod')}</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      type="button"
                      disabled={!canPay || isProcessing}
                      onClick={() => initiatePayment('MOMO')}
                      className={`flex items-center justify-center gap-4 py-5 rounded-[28px] font-black transition-all shadow-lg active:scale-95 ${
                        canPay 
                          ? 'bg-[#FFCC00] text-[#331E11] hover:bg-[#F2C200] shadow-yellow-200/50' 
                          : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      <div className="w-8 h-8 rounded-full bg-[#331E11] flex items-center justify-center text-[#FFCC00] font-black text-[10px]">MTN</div>
                      {t('payWithMoMo')}
                    </button>

                    <button
                      type="button"
                      disabled={!canPay || isProcessing}
                      onClick={() => initiatePayment('PAYPAL')}
                      className={`flex items-center justify-center gap-4 py-5 rounded-[28px] font-black transition-all shadow-lg active:scale-95 ${
                        canPay 
                          ? 'bg-[#003087] text-white hover:bg-[#00246D] shadow-blue-200/50' 
                          : 'bg-slate-100 text-slate-300 cursor-not-allowed'
                      }`}
                    >
                      <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor"><path d="M7.076 21.337L8.51 12.215L8.54 12.025H6.262V12.022L4.012 12.022L4 12.025V12.022H4.012C3.766 12.022 3.535 12.122 3.365 12.292C3.195 12.462 3.095 12.693 3.095 12.939V12.942H3.092L3.095 21.34H3.092V21.343H5.342V21.34L7.592 21.34L7.602 21.277L7.076 21.337Z"/><path d="M19.345 9.043C19.345 13.045 16.327 15.345 12.325 15.345H10.125L9.125 21.345H14.125C18.125 21.345 21.125 18.045 21.125 14.045C21.125 11.045 19.345 9.043 19.345 9.043Z" fillOpacity="0.5"/><path d="M11.675 3.045C8.675 3.045 6.175 5.545 6.175 8.545L5.175 14.545H9.175L10.175 8.545H12.675C14.675 8.545 16.175 9.745 16.175 11.545C16.175 13.345 14.675 14.545 12.675 14.545H9.175L8.175 20.545H13.175C17.175 20.545 20.175 17.245 20.175 13.245C20.175 10.245 18.395 8.243 18.395 8.243C17.395 5.243 14.675 3.045 11.675 3.045Z"/></svg>
                      {t('payWithPayPal')}
                    </button>
                 </div>
              </div>
            </div>
          </section>
        </div>

        {/* History Column */}
        <div className="space-y-8">
          <section className="bg-white rounded-[40px] p-8 border border-slate-100 shadow-sm flex flex-col h-full">
            <h2 className="text-xl font-black text-slate-900 mb-6">Recent Transactions</h2>
            <div className="space-y-4 flex-1">
              {personalHubPayments.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12 text-slate-300">
                   <p className="italic font-bold">No payments found</p>
                </div>
              ) : (
                personalHubPayments.map(p => (
                  <div key={p.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(p.timestamp).toLocaleDateString()}</span>
                      <span className={`text-[8px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest ${p.status === PaymentStatus.VERIFIED ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {p.status}
                      </span>
                    </div>
                    <p className="text-sm font-black text-slate-900">{p.amount.toLocaleString()} {config.currency}</p>
                    <div className="flex items-center justify-between mt-2">
                      <p className="text-[9px] text-slate-400 font-bold uppercase">{p.gateway}</p>
                      <p className="text-[8px] text-slate-300 font-mono">{p.transactionId}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  const renderUpdates = () => (
    <div className="space-y-12 animate-fadeIn max-w-4xl mx-auto pb-12">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabUpdates')}</h1>
        <p className="text-slate-500 font-medium">Official broadcasts from Ibimina administrators.</p>
      </header>
      <div className="space-y-6">
        {announcements.length === 0 ? (
          <div className="bg-white p-20 rounded-[40px] text-center border border-slate-100 text-slate-400 font-bold italic">No updates at this time.</div>
        ) : (
          announcements.map(a => (
            <div key={a.id} className="bg-white p-10 rounded-[40px] border border-slate-100 shadow-sm flex gap-8 group hover:shadow-xl transition-all">
               <div className="w-16 h-16 rounded-[24px] bg-slate-900 flex items-center justify-center text-white flex-shrink-0 shadow-lg group-hover:rotate-6 transition-transform">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
               </div>
               <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(a.timestamp).toLocaleString()}</p>
                    <span className="w-1 h-1 rounded-full bg-slate-200"></span>
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{a.sender}</p>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 mb-4">{a.title}</h3>
                  <p className="text-slate-600 leading-relaxed text-lg font-medium">{a.message}</p>
               </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderActionPlan = () => (
    <div className="space-y-8 animate-fadeIn max-w-4xl mx-auto">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabActionPlan')}</h1>
        <p className="text-slate-500 font-medium">Timeline of upcoming group activities and goals.</p>
      </header>
      <div className="grid grid-cols-1 gap-6">
        {sortedActions.map(ap => {
          const isComp = ap.status === 'COMPLETED';
          const isUrg = isUrgent(ap.targetDate) && !isComp;
          return (
            <div key={ap.id} className={`p-8 rounded-[32px] border shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-6 ${isComp ? 'bg-emerald-50 border-emerald-100' : isUrg ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-100'}`}>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className={`w-2 h-2 rounded-full ${isComp ? 'bg-emerald-500' : isUrg ? 'bg-amber-500' : 'bg-blue-500'}`}></div>
                  <h3 className="text-xl font-black text-slate-900">{ap.title}</h3>
                </div>
                <p className="text-slate-500 mb-4 font-medium">{ap.description}</p>
                <div className="flex gap-4">
                   <div className="flex items-center gap-1.5 text-slate-400">
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                     <span className="text-[10px] font-black uppercase tracking-widest">{new Date(ap.targetDate).toLocaleDateString()}</span>
                   </div>
                </div>
              </div>
              <div className="flex-shrink-0">
                <div className={`px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-tighter ${isComp ? 'bg-emerald-600 text-white' : isUrg ? 'bg-amber-600 text-white animate-pulse' : 'bg-blue-600 text-white'}`}>
                  {isComp ? t('statusCompleted') : isUrg ? t('urgent') : t('statusPlanned')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderContributions = () => (
    <div className="space-y-8 animate-fadeIn">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabContributions')}</h1>
        <p className="text-slate-500 font-medium">{t('recentActivity')}</p>
      </header>
      <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
        {personalContributions.length === 0 ? (
          <div className="p-20 text-center text-slate-400 font-bold italic">No history available.</div>
        ) : (
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] text-slate-400 font-black uppercase border-b border-slate-100">
              <tr>
                <th className="px-8 py-5">Date</th>
                <th className="px-8 py-5">Amount</th>
                <th className="px-8 py-5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {personalContributions.map(p => (
                <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-6 text-slate-500 font-medium">{new Date(p.date).toLocaleDateString()}</td>
                  <td className="px-8 py-6 font-bold text-slate-800">{p.amount.toLocaleString()} {config.currency}</td>
                  <td className="px-8 py-6">
                    <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${p.status === PaymentStatus.VERIFIED ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                      {t(p.status.toLowerCase())}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-10 animate-fadeIn max-w-4xl mx-auto pb-12">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabSettings')}</h1>
        <p className="text-slate-500 font-medium">Personal account and contact details.</p>
      </header>
      <div className="bg-white rounded-[48px] p-12 border border-slate-100 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -mr-32 -mt-32 opacity-40"></div>
        <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
          <div className="w-32 h-32 rounded-[40px] bg-emerald-600 flex items-center justify-center text-white text-5xl font-black shadow-2xl shadow-emerald-200 rotate-3 transition-transform hover:rotate-0">
            {user.name.charAt(0)}
          </div>
          <div className="text-center md:text-left">
            <h2 className="text-4xl font-black text-slate-900 mb-2 tracking-tight">{user.name}</h2>
            <p className="text-emerald-600 font-black uppercase text-xs tracking-widest mb-8">{t('memberPortalBtn')}</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-50">
               <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{t('phone') || 'Contact Number'}</label>
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                   </div>
                   <p className="font-black text-slate-900 text-xl tracking-tight">{user.phone}</p>
                 </div>
               </div>
               <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{t('payoutPriority')}</label>
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                   </div>
                   <p className="font-black text-slate-900 text-xl tracking-tight">#{user.payoutRank}</p>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  switch(activeTab) {
    case Tab.CONTRIBUTIONS: return renderContributions();
    case Tab.SETTINGS: return renderSettings();
    case Tab.UPDATES: return renderUpdates();
    case Tab.ACTION_PLAN: return renderActionPlan();
    case Tab.CONTRIBUTION_HUB: return renderContributionHub();
    case Tab.HOME:
    default: return renderDashboard();
  }
};

export default MemberDashboard;
