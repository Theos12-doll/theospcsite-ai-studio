import { AccountTrustPanels, SellerReviewsPanel, SellerVerificationBadge, ReportButton } from '../components/MarketplaceTrust';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowUpRight, LogIn, MapPin, MessageCircle, Package, Send, ShieldCheck, Store, UserRound } from 'lucide-react';
import type { User } from 'firebase/auth';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import { useAuth } from '../context/AuthContext';
import { getSellerProfile, saveSellerProfile, fetchSellerListings, subscribeActivity, subscribeConversations, subscribeMessages, loadOlderMessages, sendMarketplaceMessage, closeMarketplaceConversation } from '../services/marketplaceAccounts';
import type { AccountActivity, MarketplaceConversation, MarketplaceMessage, Product, SellerProfile } from '../types/models';
import { HardwareVisual } from '../components/HardwareVisual';
import { formatINR, formatIST } from '../utils/format';
import { getReadableErrorMessage } from '../firebase/errors';

type Nav = { onNavigate: (path: string) => void };
const shell = 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-9';
const panel = 'bg-white rounded-2xl border border-slate-200 p-5 sm:p-6';
const primary = 'inline-flex items-center justify-center gap-2 bg-brand-600 hover:bg-brand-700 text-white rounded-lg px-4 py-2.5 font-semibold text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';
const secondary = 'inline-flex items-center justify-center gap-2 border border-slate-300 hover:bg-slate-50 rounded-lg px-4 py-2.5 font-semibold text-sm cursor-pointer disabled:opacity-50';
const field = 'w-full mt-1 px-3 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm';
const heading = 'font-display text-2xl sm:text-3xl font-bold text-slate-900';

function ErrorNote({ message }: { message: string }) {
  return message ? <p role="alert" className="text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-3 break-words">{message}</p> : null;
}
function SignInPanel({ title, description }: { title: string; description: string }) {
  const { signInWithGoogle, authReady, user, logout } = useAuth();
  const [error, setError] = useState(''), [pending, setPending] = useState(false);
  const signIn = async () => {
    setPending(true); setError('');
    try { await signInWithGoogle(); } catch (e) { setError(getReadableErrorMessage(e)); } finally { setPending(false); }
  };
  return <div className="max-w-lg mx-auto px-4 py-16"><div className={panel + ' text-center space-y-4'}>
    <div className="w-14 h-14 mx-auto bg-brand-50 text-brand-700 rounded-2xl flex items-center justify-center"><UserRound /></div>
    <h1 className={heading}>{title}</h1><p className="text-slate-600 text-sm leading-relaxed">{description}</p>
    <ErrorNote message={error}/>
    {user && !user.emailVerified ? <><p className="text-sm text-slate-600">Use a verified Google account to continue.</p><button className={secondary} onClick={() => void logout().catch(e => setError(getReadableErrorMessage(e)))}>Sign out</button></> :
      <button className={primary + ' w-full'} disabled={!authReady || pending} onClick={signIn}><LogIn size={17}/>{!authReady ? 'Checking your account…' : pending ? 'Signing in…' : 'Continue with Google'}</button>}
    <p className="text-xs text-slate-500">Your Google email is not displayed on a seller profile.</p>
  </div></div>;
}
function ProductGrid({ products, onNavigate }: Nav & { products: Product[] }) {
  return products.length ? <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{products.map(p => <button key={p.id} onClick={() => onNavigate('/product/' + encodeURIComponent(p.id))} className="text-left bg-white border border-slate-200 hover:border-brand-400 rounded-xl overflow-hidden cursor-pointer group">
    <HardwareVisual src={p.images?.[0]} alt={p.name} category={p.category} productCode={p.productCode} className="aspect-[16/10]"/>
    <div className="p-4"><p className="text-xs text-slate-500">{p.condition} · {p.status}</p><h3 className="font-semibold text-slate-900 mt-1 group-hover:text-brand-700">{p.name}</h3><p className="font-bold text-lg mt-2">{formatINR(p.price)}</p></div>
  </button>)}</div> : <p className="text-sm text-slate-500 py-5">No active listings right now.</p>;
}
export function AccountPage({ onNavigate }: Nav) {
  const { user, authReady } = useAuth();
  if (!authReady || !user?.emailVerified) return <SignInPanel title="Your marketplace account" description="Buy, sell, track submitted enquiries, and message sellers with one account."/>;
  return <AccountContent key={user.uid} user={user} onNavigate={onNavigate}/>;
}
function AccountContent({ user, onNavigate }: Nav & { user: User }) {
  const { logout, isAdmin } = useAuth();
  const [profile, setProfile] = useState<SellerProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false), [activityReady, setActivityReady] = useState(false);
  const [name, setName] = useState(''), [city, setCity] = useState(''), [bio, setBio] = useState(''), [published, setPublished] = useState(false);
  const [activity, setActivity] = useState<AccountActivity[]>([]), [listings, setListings] = useState<Product[]>([]);
  const [saving, setSaving] = useState(false), [notice, setNotice] = useState(''), [profileError, setProfileError] = useState(''), [activityError, setActivityError] = useState(''), [listingError, setListingError] = useState('');
  useEffect(() => {
    let active = true;
    getSellerProfile(user.uid).then(p => {
      if (!active) return;
      setProfile(p); setName(p?.displayName || ''); setCity(p?.city || ''); setBio(p?.bio || ''); setPublished(p?.published ?? false); setProfileReady(true);
    }).catch(e => { if (active) setProfileError(getReadableErrorMessage(e)); });
    fetchSellerListings(user.uid).then(p => { if (active) setListings(p); }).catch(e => { if (active) setListingError(getReadableErrorMessage(e)); });
    const unsub = subscribeActivity(user.uid, a => { setActivity(a); setActivityReady(true); }, e => { setActivityError(getReadableErrorMessage(e)); setActivityReady(true); });
    return () => { active = false; unsub(); };
  }, [user.uid]);
  const save = async (e: FormEvent) => {
    e.preventDefault(); setSaving(true); setProfileError(''); setNotice('');
    try {
      await saveSellerProfile(name, city, bio, published);
      const p = await getSellerProfile(user.uid);
      setProfile(p); setNotice(p?.published ? 'Your seller profile is public.' : 'Your seller profile is private.');
    } catch (e) { setProfileError(getReadableErrorMessage(e)); } finally { setSaving(false); }
  };
  return <div className={shell + ' space-y-7'}>
    <div className="flex flex-wrap items-center justify-between gap-4"><div><h1 className={heading}>My account</h1><p className="text-sm text-slate-600 mt-1 break-all">{user.email}</p></div><div className="flex flex-wrap gap-2">{isAdmin && <button className={secondary} onClick={() => onNavigate('/admin')}>Admin portal</button>}<button className={secondary} onClick={() => void logout().catch(e => setProfileError(getReadableErrorMessage(e)))}>Sign out</button></div></div>
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[{icon: Package, title:'Buy hardware', sub:'Browse or request hardware', path:'/buy'}, {icon: Store, title:'Sell hardware', sub:'Submit a listing for free', path:'/sell'}, {icon: MessageCircle, title:'Messages', sub:'Private buyer–seller inbox', path:'/messages'}].map(a => <button className="bg-[#18151F] hover:bg-[#25212e] text-white rounded-xl p-5 flex gap-3 items-center text-left cursor-pointer" key={a.path} onClick={() => onNavigate(a.path)}><a.icon className="text-brand-300 shrink-0" size={24}/><div className="flex-1"><p className="font-semibold">{a.title}</p><p className="text-xs text-slate-300 mt-1">{a.sub}</p></div><ArrowUpRight size={17}/></button>)}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
      <section className={panel + ' lg:col-span-2 space-y-4'}>
        <div className="flex items-center gap-3"><Store className="text-brand-600"/><h2 className="text-lg font-bold">Seller profile</h2></div>
        <p className="text-sm text-slate-600">Optional. Choose the details buyers can see. This is not a THEOS PC certification or identity check.</p>
        <ErrorNote message={profileError}/>{notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
        {!profileReady && !profileError && <p className="text-sm text-slate-500">Loading profile…</p>}
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm font-medium">Public display name<input className={field} required minLength={2} maxLength={60} value={name} onChange={e => setName(e.target.value)} placeholder="Shop or seller alias" disabled={!profileReady}/></label>
          <label className="block text-sm font-medium">City<input className={field} required minLength={2} maxLength={80} value={city} onChange={e => setCity(e.target.value)} placeholder="City only" disabled={!profileReady}/></label>
          <label className="block text-sm font-medium">About your hardware<textarea className={field} rows={4} maxLength={500} value={bio} onChange={e => setBio(e.target.value)} placeholder="What you sell and your experience" disabled={!profileReady}/></label>
          <label className="flex items-start gap-3 bg-slate-50 rounded-lg p-3 text-sm"><input className="mt-1 accent-brand-600" type="checkbox" checked={published} onChange={e => setPublished(e.target.checked)} disabled={!profileReady}/><span><strong>Make my profile public</strong><span className="block text-slate-600 mt-1">Allow visitors to see these fields. Link your profile to each new submission separately. Hiding it prevents new chats; existing conversations remain accessible.</span></span></label>
          <p className="text-xs text-slate-500">Do not put your phone number, email, exact address or payment details here.</p>
          <button className={primary + ' w-full'} disabled={saving || !profileReady}>{saving ? 'Saving…' : 'Save seller profile'}</button>
        </form>
        {profile?.published && <button className={secondary + ' w-full'} onClick={() => onNavigate('/seller/' + user.uid)}>View public profile <ArrowUpRight size={15}/></button>}
      </section>
      <section className={panel + ' lg:col-span-3 space-y-4'}>
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-bold">My marketplace activity</h2><button className="text-sm font-semibold text-brand-700 cursor-pointer" onClick={() => onNavigate('/wtb')}>Request hardware</button></div>
        <p className="text-xs text-slate-500">Product enquiries, sourcing requests and sell submissions sent while signed in. Guest and earlier submissions are not linked automatically.</p>
        <ErrorNote message={activityError}/>
        {!activityReady ? <p className="text-sm text-slate-500">Loading activity…</p> : activity.length === 0 ? <p className="text-sm text-slate-500 py-8 text-center">No enquiries or submissions yet.</p> : <div className="divide-y divide-slate-100">{activity.map(a => <article key={a.id} className="py-4 flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs tracking-wide text-slate-500">{a.kind === 'BUY' ? 'BUYING' : a.kind === 'WTB' ? 'SOURCING REQUEST' : 'SELLING'} · {a.reference}</p><p className="font-semibold break-words">{a.title}</p><p className="text-xs text-slate-500 mt-1">{formatIST(a.updatedAt)}</p></div><span className="text-xs font-semibold text-brand-700 bg-brand-50 rounded-full px-3 py-1.5">{a.status === 'CONVERTED' ? 'DRAFT CREATED / REVIEWED' : a.status}</span>{a.kind === 'BUY' && a.productId && <button className="text-brand-700 text-sm font-semibold cursor-pointer" onClick={() => onNavigate('/product/' + a.productId)}>View item</button>}</article>)}</div>}
      </section>
    </div>
    <AccountTrustPanels profile={profile} uid={user.uid} />
    <section><div className="flex flex-wrap justify-between items-center gap-2 mb-4"><h2 className="text-xl font-bold">My active listings</h2><button className={secondary} onClick={() => onNavigate('/sell')}>Submit hardware</button></div><ErrorNote message={listingError}/><ProductGrid products={listings} onNavigate={onNavigate}/><p className="text-xs text-slate-500 mt-3">Only listings published by THEOS PC and linked to your seller profile are shown here.</p></section>
  </div>;
}

export function SellerProfilePage({ uid, onNavigate }: Nav & { uid: string }) {
  const [profile, setProfile] = useState<SellerProfile | null>(null), [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true), [listingError, setListingError] = useState('');
  useEffect(() => {
    let live = true; setLoading(true); setProfile(null); setProducts([]); setListingError('');
    getSellerProfile(uid).then(async p => { if (!live || !p?.published) return; setProfile(p); try { const items = await fetchSellerListings(uid); if (live) setProducts(items); } catch(e) { if (live) setListingError(getReadableErrorMessage(e)); } }).catch(() => {}).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [uid]);
  return <div className={shell + ' space-y-6'}>
    <button className="text-slate-600 hover:text-slate-900 text-sm flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('/buy')}><ArrowLeft size={16}/>Marketplace</button>
    {loading ? <p className="text-slate-500">Loading seller…</p> : !profile ? <div className={panel}><h1 className={heading}>Seller profile unavailable</h1><p className="text-sm text-slate-600 mt-2">This profile may be private or no longer available.</p></div> : <>
    <div className="rounded-2xl bg-[#18151F] text-white p-6 sm:p-9">
      <div className="flex flex-wrap gap-5 items-center"><div className="w-20 h-20 rounded-2xl bg-brand-700 flex items-center justify-center text-3xl font-bold uppercase shrink-0">{profile.displayName.slice(0,2)}</div><div><h1 className="font-display font-bold text-3xl break-words">{profile.displayName}</h1><div className="mt-2"><SellerVerificationBadge profile={profile} /></div><p className="text-sm text-slate-300 mt-2 flex items-center gap-2"><MapPin size={15}/>{profile.city}</p><p className="text-xs text-slate-400 mt-2">Marketplace seller · Self-described profile</p></div></div>
      {profile.bio && <p className="mt-6 text-sm max-w-2xl whitespace-pre-wrap break-words text-slate-200">{profile.bio}</p>}
    </div>
    <ReportButton kind="SELLER" target={uid} />
    <SellerReviewsPanel uid={uid} />
    <div className="flex gap-2 items-start text-sm bg-white border border-slate-200 p-4 rounded-xl"><ShieldCheck size={19} className="text-brand-600 shrink-0"/><p>Seller profiles are not a warranty or verification of the hardware. Review each listing and its inspection status. Open an active listing to start a conversation.</p></div>
    <h2 className="text-xl font-bold">Available listings</h2><ErrorNote message={listingError}/><ProductGrid products={products} onNavigate={onNavigate}/>
    </>}
  </div>;
}

export function MessagesPage({ threadId, onNavigate }: Nav & { threadId?: string }) {
  const { user, authReady } = useAuth();
  if (!authReady || !user?.emailVerified) return <SignInPanel title="Marketplace messages" description="Keep product discussions in your private buyer–seller inbox."/>;
  return <Inbox key={user.uid} user={user} threadId={threadId} onNavigate={onNavigate}/>;
}
function Inbox({ user, threadId, onNavigate }: Nav & { user: User; threadId?: string }) {
  const [threads, setThreads] = useState<MarketplaceConversation[]>([]), [loading, setLoading] = useState(true), [error, setError] = useState('');
  useEffect(() => subscribeConversations(user.uid, items => { setThreads(items); setLoading(false); setError(''); }, e => { setLoading(false); setError(getReadableErrorMessage(e)); }), [user.uid]);
  const selected = threads.find(t => t.id === threadId);
  return <div className={shell + ' space-y-4'}>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className={heading}>Messages</h1><p className="text-sm text-slate-600 mt-1">Your private product conversations</p></div><button className={secondary} onClick={() => onNavigate('/account')}><UserRound size={16}/>My account</button></div>
    <ErrorNote message={error}/>
    <div className="grid grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] bg-white border border-slate-200 rounded-2xl overflow-hidden min-h-[520px]">
      <aside className={'border-r border-slate-200 ' + (selected ? 'hidden md:block' : '')}>
        <h2 className="font-semibold px-5 py-4 border-b border-slate-100">Inbox</h2>
        {loading ? <p className="p-5 text-sm text-slate-500">Loading conversations…</p> : threads.length === 0 ? <p className="p-5 text-sm text-slate-500">No messages yet. Start a chat from a linked listing.</p> : <div className="max-h-[640px] overflow-y-auto divide-y divide-slate-100">{threads.map(t => <button key={t.id} onClick={() => onNavigate('/messages/' + t.id)} className={'w-full text-left p-4 hover:bg-brand-50 cursor-pointer ' + (t.id === threadId ? 'bg-brand-50 border-l-4 border-l-brand-600' : '')}><p className="text-xs text-brand-700 font-semibold">{t.buyerUid === user.uid ? 'Buying' : 'Selling'}{t.closedBy ? ' · Closed' : ''}</p><p className="font-semibold text-sm break-words my-1">{t.productName}</p><p className="text-xs text-slate-500">{formatIST(t.lastMessageAt)}</p></button>)}</div>}
      </aside>
      {selected ? <ChatThread key={selected.id} thread={selected} user={user} onNavigate={onNavigate}/> : <div className="flex flex-col items-center justify-center p-10 text-center text-slate-500 gap-3"><MessageCircle size={40} className="text-brand-400"/><p className="font-semibold text-slate-800">{threadId && !loading ? 'Conversation unavailable or outside your latest 100 chats' : 'Choose a conversation'}</p><p className="text-sm">Discuss the listing, condition and delivery. Never share passwords or OTPs.</p><button className={secondary} onClick={() => onNavigate('/buy')}>Browse hardware</button></div>}
    </div>
  </div>;
}
function ChatThread({ thread, user, onNavigate }: Nav & { thread: MarketplaceConversation; user: User }) {
  const [messages, setMessages] = useState<MarketplaceMessage[]>([]), [older, setOlder] = useState<MarketplaceMessage[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot>(), [more, setMore] = useState(false), [loadedOlder, setLoadedOlder] = useState(false);
  const [text, setText] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [loading, setLoading] = useState(true), [paging, setPaging] = useState(false);
  const latest = useRef<MarketplaceMessage[]>([]);
  const messageBoxRef = useRef<HTMLDivElement>(null);
  const shouldScroll = useRef(true);
  useEffect(() => subscribeMessages(thread.id, (items, oldest) => {
    if (loadedOlder) { const prior = latest.current; setOlder(existing => Array.from(new Map([...existing, ...prior].map(m => [m.id, m])).values())); }
    const box = messageBoxRef.current;
    shouldScroll.current = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 120;
    latest.current = items; setMessages(items);
    if (!loadedOlder) { setCursor(oldest); setMore(items.length === 50); } setLoading(false);
  }, e => { setError(getReadableErrorMessage(e)); setLoading(false); }), [thread.id, loadedOlder]);
  useEffect(() => { if (shouldScroll.current && messageBoxRef.current) messageBoxRef.current.scrollTop = messageBoxRef.current.scrollHeight; }, [messages]);
  const pageOlder = async () => {
    if (!cursor || paging) return; setPaging(true);
    try { const result = await loadOlderMessages(thread.id, cursor); setOlder(prev => [...result.items, ...prev]); setCursor(result.oldest); setMore(result.items.length === 50); setLoadedOlder(true); } catch(e) { setError(getReadableErrorMessage(e)); } finally { setPaging(false); }
  };
  const combined = Array.from(new Map([...older, ...messages].map(m => [m.id, m])).values()).sort((a,b) => {
    const time = (v: unknown) => v && typeof v === 'object' && 'toMillis' in v ? (v as {toMillis:()=>number}).toMillis() : Number.MAX_SAFE_INTEGER;
    return time(a.createdAt) - time(b.createdAt);
  });
  const send = async (e: FormEvent) => {
    e.preventDefault(); if (busy || thread.closedBy) return; setBusy(true); setError('');
    try { await sendMarketplaceMessage(thread.id, text); setText(''); if (messageBoxRef.current) messageBoxRef.current.scrollTop = messageBoxRef.current.scrollHeight; } catch(e) { setError(getReadableErrorMessage(e)); } finally { setBusy(false); }
  };
  const close = async () => {
    if (!window.confirm('Close this conversation? Neither participant will be able to send new messages in this thread.')) return;
    setBusy(true); setError(''); try { await closeMarketplaceConversation(thread.id); } catch(e) { setError(getReadableErrorMessage(e)); } finally { setBusy(false); }
  };
  return <section className="flex flex-col min-w-0">
    <header className="p-4 flex justify-between items-start gap-3 border-b border-slate-200">
      <div className="min-w-0"><button className="md:hidden text-brand-700 text-xs font-semibold mb-2 flex items-center gap-1 cursor-pointer" onClick={() => onNavigate('/messages')}><ArrowLeft size={14}/>Inbox</button><p className="font-semibold break-words">{thread.productName}</p><p className="text-xs text-slate-500">{thread.buyerUid === user.uid ? 'Chat with seller' : 'Chat with buyer'}</p><button className="text-brand-700 text-xs font-semibold mt-1 cursor-pointer" onClick={() => onNavigate('/product/' + thread.productId)}>View listing</button></div>
      {!thread.closedBy && <button disabled={busy} className={secondary + ' text-xs shrink-0'} onClick={close}>Close chat</button>}
    </header>
    <p className="bg-brand-50 text-xs text-slate-600 p-3">Chat is not a payment or escrow service. Contact THEOS PC for a managed deal or optional inspection and warranty. <button className="text-brand-700 font-semibold cursor-pointer" onClick={() => onNavigate('/marketplace-guide')}>See the guide</button>.</p>
    <div ref={messageBoxRef} className="flex-1 min-h-[260px] max-h-[460px] overflow-y-auto px-4 py-4 space-y-3 flex flex-col" aria-label="Conversation messages">
      {more && <button className={secondary + ' self-center'} disabled={paging} onClick={pageOlder}>{paging ? 'Loading…' : 'Load older messages'}</button>}
      {loading && <p className="text-sm text-slate-500">Loading messages…</p>}
      {!loading && !combined.length && <p className="text-center text-sm text-slate-500 mt-10">Start by asking about the product or availability.</p>}
      {combined.map(m => <div key={m.id} className={'max-w-[90%] sm:max-w-[80%] flex flex-col ' + (m.senderUid === user.uid ? 'self-end items-end' : 'self-start items-start')}><p className={'px-4 py-3 text-sm rounded-xl whitespace-pre-wrap break-words [overflow-wrap:anywhere] ' + (m.senderUid === user.uid ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-900')}>{m.text}</p><span className="text-[11px] text-slate-500 mt-1">{m.createdAt ? formatIST(m.createdAt) : 'Sending…'}</span></div>)}
    </div>
    <div className="p-4 border-t border-slate-200 space-y-2"><ReportButton kind="CONVERSATION" target={thread.id} /><ErrorNote message={error}/>
      {thread.closedBy ? <p className="text-sm text-slate-600">Chat closed. <button className="font-semibold text-brand-700 cursor-pointer" onClick={() => onNavigate('/contact')}>Contact THEOS PC for support.</button></p> : <form onSubmit={send} className="flex gap-2 items-end"><label className="flex-1"><span className="sr-only">Message</span><textarea rows={2} maxLength={2000} className={field + ' resize-y'} value={text} placeholder="Write a message…" onChange={e => setText(e.target.value)}/></label><button className={primary} disabled={busy || !text.trim()}><Send size={16}/><span>Send</span></button></form>}
    </div>
  </section>;
}
