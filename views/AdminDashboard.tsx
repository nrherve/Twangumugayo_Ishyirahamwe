
import React, { useState } from 'react';
import { User, Contribution, PaymentStatus, Announcement, GroupConfig, Tab, ActionPlan, HubPayment, UserRole } from '../types';
import { useLanguage } from '../LanguageContext';
import { draftAnnouncement } from '../geminiService';

interface AdminDashboardProps {
  config: GroupConfig;
  onUpdateConfig: (config: Partial<GroupConfig>) => void;
  user: User;
  users: User[];
  contributions: Contribution[];
  announcements: Announcement[];
  actionPlans: ActionPlan[];
  hubPayments: HubPayment[];
  onVerifyPayment: (id: string) => void;
  onAddAnnouncement: (title: string, message: string) => void;
  onAddActionPlan: (plan: Omit<ActionPlan, 'id' | 'status'>) => void;
  onUpdateActionStatus: (id: string, status: 'PLANNED' | 'COMPLETED') => void;
  onDeleteActionPlan: (id: string) => void;
  onHubVerify: (id: string, isApproved: boolean) => void;
  onUnlockCollection: (id: string) => void;
  activeTab: Tab;
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ 
  config, onUpdateConfig, user, users, contributions, announcements, actionPlans, hubPayments,
  onVerifyPayment, onAddAnnouncement, onAddActionPlan, 
  onUpdateActionStatus, onDeleteActionPlan, onHubVerify, onUnlockCollection, activeTab 
}) => {
  const { t, language } = useLanguage();

  // Announcement Form State
  const [annTitle, setAnnTitle] = useState('');
  const [annMessage, setAnnMessage] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);

  // Action Plan Form State
  const [apTitle, setApTitle] = useState('');
  const [apDesc, setApDesc] = useState('');
  const [apDate, setApDate] = useState('');

  const totalPool = contributions.filter(c => c.status === PaymentStatus.VERIFIED).reduce((acc, c) => acc + c.amount, 0);

  const handleAIDraft = async () => {
    if (!annTitle) return;
    setIsDrafting(true);
    const draft = await draftAnnouncement(annTitle, language);
    if (draft) setAnnMessage(draft);
    setIsDrafting(false);
  };

  const handleSendAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annTitle || !annMessage) return;
    onAddAnnouncement(annTitle, annMessage);
    setAnnTitle('');
    setAnnMessage('');
  };

  const handleAddAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apTitle || !apDesc || !apDate) return;
    onAddActionPlan({ title: apTitle, description: apDesc, targetDate: new Date(apDate).toISOString() });
    setApTitle(''); setApDesc(''); setApDate('');
  };

  const renderDashboard = () => (
    <div className="space-y-12 animate-fadeIn pb-12">
      <section className="bg-emerald-700 rounded-[40px] p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-600 rounded-full -mr-32 -mt-32 opacity-40"></div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-5xl font-black tracking-tighter mb-4">{config.name}</h1>
          <p className="text-xl text-emerald-100 font-medium opacity-90">{t('adminPortal')}</p>
          <div className="mt-8 flex gap-4">
             <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/10">
               <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">{t('groupBalance')}</p>
               <p className="text-2xl font-black">{totalPool.toLocaleString()} {config.currency}</p>
             </div>
             <div className="bg-white/10 backdrop-blur-md px-6 py-3 rounded-2xl border border-white/10">
               <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300">{t('cycleMembers')}</p>
               <p className="text-2xl font-black">{users.length}</p>
             </div>
          </div>
        </div>
      </section>

      {/* Strategic Vision Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <section className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-sm space-y-6">
          <div className="space-y-6">
            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
               <span className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-sm font-black">M</span>
               {t('missionTitle')}
            </h2>
            <p className="text-slate-600 font-medium leading-relaxed">{t('missionText')}</p>
          </div>
          <hr className="border-slate-50" />
          <div className="space-y-6">
            <h2 className="text-2xl font-black text-slate-900 flex items-center gap-3">
               <span className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center text-sm font-black">V</span>
               {t('visionTitle')}
            </h2>
            <p className="text-slate-600 font-medium leading-relaxed">{t('visionText')}</p>
          </div>
        </section>

        <section className="bg-slate-900 rounded-[40px] p-10 text-white shadow-xl space-y-8">
          <div>
            <h2 className="text-2xl font-black tracking-tight mb-2">{t('goalsTitle')}</h2>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest">Quarterly Milestones</p>
          </div>
          <div className="space-y-4">
            {[
              { title: t('goal1Title'), text: t('goal1Text'), color: 'bg-emerald-500', icon: '🎯' },
              { title: t('goal2Title'), text: t('goal2Text'), color: 'bg-indigo-500', icon: '🤝' },
              { title: t('goal3Title'), text: t('goal3Text'), color: 'bg-amber-500', icon: '🌍' }
            ].map((goal, idx) => (
              <div key={idx} className="flex gap-4 p-5 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all group">
                <div className={`w-12 h-12 rounded-2xl ${goal.color} bg-opacity-10 flex items-center justify-center text-xl group-hover:scale-110 transition-transform`}>
                  {goal.icon}
                </div>
                <div>
                  <h4 className="font-black text-base">{goal.title}</h4>
                  <p className="text-xs text-slate-400 mt-1 font-medium leading-relaxed">{goal.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="bg-white rounded-[40px] p-10 border border-slate-100 shadow-sm">
        <h2 className="text-2xl font-black text-slate-900 mb-8 flex items-center gap-3">
          <div className="w-10 h-10 bg-slate-900 rounded-2xl flex items-center justify-center text-white text-sm font-black">S</div>
          {t('cycleSettings')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">{t('termInterval')}</label>
            <select 
              value={config.interval}
              onChange={(e) => onUpdateConfig({ interval: e.target.value as any })}
              className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="WEEKLY">WEEKLY</option>
              <option value="MONTHLY">MONTHLY</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">Daily Rate (RWF)</label>
            <input 
              type="number"
              value={config.dailyRate}
              onChange={(e) => onUpdateConfig({ dailyRate: Number(e.target.value) })}
              className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
          <div className="flex items-end">
            <button className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl shadow-xl transition-all hover:bg-slate-800">
              {t('saveConfig')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );

  const renderUpdates = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto pb-12">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabUpdates')}</h1>
        <p className="text-slate-500 font-medium">Broadcast messages to all community members.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <section className="lg:col-span-1 bg-white rounded-[40px] p-8 border border-slate-100 shadow-xl h-fit sticky top-24">
          <h2 className="text-xl font-black text-slate-900 mb-6 flex items-center gap-2">
            <svg className="w-6 h-6 text-emerald-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
            {t('broadcastTitle')}
          </h2>
          <form onSubmit={handleSendAnnouncement} className="space-y-6">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{t('broadcastTopic')}</label>
              <input value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} placeholder="Topic" className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 font-bold" required />
            </div>
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">{t('broadcastMessage')}</label>
                <button type="button" onClick={handleAIDraft} className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">{t('aiDraft')}</button>
              </div>
              <textarea value={annMessage} onChange={(e) => setAnnMessage(e.target.value)} className="w-full bg-slate-50 border border-slate-100 rounded-xl p-4 h-32 resize-none" required />
            </div>
            <button type="submit" className="w-full bg-slate-900 text-white font-black py-4 rounded-xl">{t('sendBroadcast')}</button>
          </form>
        </section>
        <section className="lg:col-span-2 space-y-6">
          {announcements.map(a => (
            <div key={a.id} className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex gap-6">
              <div className="w-12 h-12 rounded-2xl bg-slate-900 flex items-center justify-center text-white flex-shrink-0"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg></div>
              <div className="flex-1">
                <h3 className="text-xl font-black mb-1">{a.title}</h3>
                <p className="text-slate-500 font-medium">{a.message}</p>
                <p className="text-[10px] text-slate-300 font-bold mt-4 uppercase">{new Date(a.timestamp).toLocaleString()}</p>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );

  const renderContributionHub = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('verificationHub')}</h1>
        <p className="text-slate-500 font-medium">Community transaction history and gateway settlements.</p>
      </header>

      <div className="bg-white rounded-[40px] border border-slate-100 shadow-xl overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <tr>
              <th className="px-10 py-5">Date</th>
              <th className="px-10 py-5">Member</th>
              <th className="px-10 py-5">Gateway</th>
              <th className="px-10 py-5">Amount</th>
              <th className="px-10 py-5">Transaction ID</th>
              <th className="px-10 py-5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {hubPayments.map(p => (
              <tr key={p.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-10 py-6 text-slate-500 font-medium">{new Date(p.timestamp).toLocaleDateString()}</td>
                <td className="px-10 py-6 font-black text-slate-900">{p.userName}</td>
                <td className="px-10 py-6">
                  <span className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase ${
                    p.gateway === 'MOMO' ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'
                  }`}>
                    {p.gateway}
                  </span>
                </td>
                <td className="px-10 py-6 font-black text-slate-900">{p.amount.toLocaleString()} {config.currency}</td>
                <td className="px-10 py-6 font-mono text-[10px] text-slate-400">{p.transactionId || '---'}</td>
                <td className="px-10 py-6">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                    p.status === PaymentStatus.VERIFIED ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                  }`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {hubPayments.length === 0 && (
          <div className="p-20 text-center text-slate-400 font-bold italic">No transactions logged.</div>
        )}
      </div>
    </div>
  );

  const renderActionPlan = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabActionPlan')}</h1>
        <p className="text-slate-500 font-medium">Manage upcoming group milestones and activities.</p>
      </header>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <section className="bg-white p-8 rounded-[40px] border border-slate-100 shadow-xl h-fit">
          <h2 className="text-xl font-black mb-6">{t('addAction')}</h2>
          <form onSubmit={handleAddAction} className="space-y-4">
            <input value={apTitle} onChange={(e) => setApTitle(e.target.value)} placeholder="Title" className="w-full p-4 bg-slate-50 rounded-2xl font-bold" required />
            <textarea value={apDesc} onChange={(e) => setApDesc(e.target.value)} placeholder="Description" className="w-full p-4 bg-slate-50 rounded-2xl h-24" required />
            <input type="datetime-local" value={apDate} onChange={(e) => setApDate(e.target.value)} className="w-full p-4 bg-slate-50 rounded-2xl font-bold" required />
            <button type="submit" className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl">Add Plan</button>
          </form>
        </section>
        <section className="lg:col-span-2 space-y-4">
          {actionPlans.map(ap => (
            <div key={ap.id} className={`p-6 rounded-[32px] border ${ap.status === 'COMPLETED' ? 'bg-emerald-50 border-emerald-100 opacity-60' : 'bg-white border-slate-100 shadow-sm'} flex justify-between items-center`}>
              <div>
                <h3 className="text-lg font-black">{ap.title}</h3>
                <p className="text-slate-500 text-sm">{ap.description}</p>
                <p className="text-[10px] font-black text-indigo-400 mt-2">{new Date(ap.targetDate).toLocaleString()}</p>
              </div>
              <div className="flex gap-2">
                {ap.status !== 'COMPLETED' && (
                  <button onClick={() => onUpdateActionStatus(ap.id, 'COMPLETED')} className="p-2 bg-emerald-100 text-emerald-700 rounded-xl"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg></button>
                )}
                <button onClick={() => onDeleteActionPlan(ap.id)} className="p-2 bg-rose-50 text-rose-600 rounded-xl"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );

  const renderMembers = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabMembers')}</h1>
        <p className="text-slate-500 font-medium">Community overview and payout ranks.</p>
      </header>
      <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
            <tr>
              <th className="px-10 py-5">Rank</th>
              <th className="px-10 py-5">Member</th>
              <th className="px-10 py-5">Phone</th>
              <th className="px-10 py-5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                <td className="px-10 py-6"><span className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 font-black flex items-center justify-center">#{u.payoutRank}</span></td>
                <td className="px-10 py-6">
                  <p className="font-black text-slate-900">{u.name}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{u.role}</p>
                </td>
                <td className="px-10 py-6 font-medium text-slate-500">{u.phone}</td>
                <td className="px-10 py-6"><span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[10px] font-black uppercase">ACTIVE</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderHistory = () => (
    <div className="space-y-12 animate-fadeIn max-w-5xl mx-auto">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabContributions')}</h1>
        <p className="text-slate-500 font-medium">Global history of verified contributions.</p>
      </header>
      <div className="bg-white rounded-[40px] border border-slate-100 shadow-sm overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase">
            <tr>
              <th className="px-10 py-5">Date</th>
              <th className="px-10 py-5">Member</th>
              <th className="px-10 py-5">Amount</th>
              <th className="px-10 py-5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {contributions.map(c => (
              <tr key={c.id}>
                <td className="px-10 py-6 font-medium">{new Date(c.date).toLocaleDateString()}</td>
                <td className="px-10 py-6 font-black">{users.find(u => u.id === c.userId)?.name || 'Unknown'}</td>
                <td className="px-10 py-6 font-black text-emerald-600">{c.amount.toLocaleString()} RWF</td>
                <td className="px-10 py-6"><span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">VERIFIED</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className="space-y-10 animate-fadeIn max-w-4xl mx-auto pb-12">
      <header>
        <h1 className="text-4xl font-black text-slate-900 tracking-tighter mb-2">{t('tabSettings')}</h1>
        <p className="text-slate-500 font-medium">Administrator account and contact details.</p>
      </header>
      <div className="bg-white rounded-[48px] p-12 border border-slate-100 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-slate-50 rounded-full -mr-32 -mt-32 opacity-40"></div>
        <div className="flex flex-col md:flex-row items-center gap-10 relative z-10">
          <div className="w-32 h-32 rounded-[40px] bg-slate-900 flex items-center justify-center text-white text-5xl font-black shadow-2xl shadow-slate-200 rotate-3 transition-transform hover:rotate-0">
            {user.name.charAt(0)}
          </div>
          <div className="text-center md:text-left">
            <div className="flex flex-wrap justify-center md:justify-start items-center gap-3 mb-2">
               <h2 className="text-4xl font-black text-slate-900 tracking-tight">{user.name}</h2>
               <span className="bg-emerald-600 text-white text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest">{user.role}</span>
            </div>
            <p className="text-slate-500 font-bold text-lg mb-8 uppercase tracking-tighter">{t('appName')} Administrator</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-slate-50">
               <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">{t('phone') || 'Phone Contact'}</label>
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-400 shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                   </div>
                   <p className="font-black text-slate-900 text-xl tracking-tight">{user.phone}</p>
                 </div>
               </div>
               <div className="bg-slate-50 p-6 rounded-[32px] border border-slate-100">
                 <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Account Status</label>
                 <div className="flex items-center gap-3">
                   <div className="w-8 h-8 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" /></svg>
                   </div>
                   <p className="font-black text-emerald-600 text-xl tracking-tight">Verified Admin</p>
                 </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  switch(activeTab) {
    case Tab.CONTRIBUTION_HUB: return renderContributionHub();
    case Tab.ACTION_PLAN: return renderActionPlan();
    case Tab.MEMBERS: return renderMembers();
    case Tab.CONTRIBUTIONS: return renderHistory();
    case Tab.UPDATES: return renderUpdates();
    case Tab.SETTINGS: return renderSettings();
    case Tab.HOME:
    default: return renderDashboard();
  }
};

export default AdminDashboard;
