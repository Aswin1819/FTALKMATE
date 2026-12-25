import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  ArrowRight, Hand, Lock, MessageSquareText, MonitorUp, Menu, Mic, Sparkles, Trophy, Users, Video, X,
} from 'lucide-react';
import Logo from '@/components/brand/Logo';
import { cn } from '@/lib/utils';

const LANGUAGES = ['Spanish', 'Japanese', 'Hindi', 'Malayalam', 'French', 'German', 'Korean', 'Arabic', 'Portuguese', 'Tamil', 'Italian', 'Mandarin'];

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
};

export function LandingHeader() {
  const user = useSelector((s) => s.auth.user);
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const links = [['How it works', '#how'], ['Inside a room', '#features'], ['Plus', '#plus']];
  const cta = user ? { to: '/dashboard', label: 'Open dashboard' } : { to: '/auth', label: 'Start speaking' };

  return (
    <header className={cn(
      'fixed inset-x-0 top-0 z-50 transition-colors duration-300',
      scrolled ? 'border-b border-border bg-background/90 backdrop-blur-xl' : 'bg-transparent',
    )}>
      <div className="container flex h-16 items-center justify-between">
        <Logo />
        <nav className="hidden items-center gap-8 md:flex">
          {links.map(([label, href]) => (
            <a key={href} href={href} className="text-sm text-foreground/80 transition hover:text-foreground">{label}</a>
          ))}
        </nav>
        <div className="hidden items-center gap-3 md:flex">
          {!user && <Link to="/auth" className="text-sm text-foreground/80 hover:text-foreground">Sign in</Link>}
          <Link to={cta.to} className="btn-ember">{cta.label}<ArrowRight className="h-4 w-4" /></Link>
        </div>
        <button className="text-foreground md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>
      {open && (
        <div className="border-t border-border bg-background/90 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-4">
            {links.map(([label, href]) => (
              <a key={href} href={href} onClick={() => setOpen(false)} className="text-foreground/80">{label}</a>
            ))}
            <Link to={cta.to} className="btn-ember w-full">{cta.label}</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/** Illustrative room built from UI, not stock photos. */
function RoomPreview() {
  const people = [
    { name: 'Lucía', initial: 'L', tone: 'from-ember-500/30', speaking: true, flag: 'Host' },
    { name: 'Kenji', initial: 'K', tone: 'from-mint-500/25' },
    { name: 'Anaya', initial: 'A', tone: 'from-saffron-400/25', hand: true },
    { name: 'You', initial: 'Y', tone: 'from-ink-400/25', you: true },
  ];
  return (
    <div className="dark relative text-foreground">
      <div className="absolute -inset-6 rounded-[2rem] bg-ember-500/10 blur-3xl" aria-hidden="true" />
      <div className="relative rounded-[1.75rem] border border-white/[0.08] bg-ink-900/90 p-3 shadow-2xl shadow-black/50">
        <div className="flex items-center justify-between px-2 pb-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-mint-400" /></span>
            <span className="text-sm font-medium text-paper">Café con charla</span>
          </div>
          <span className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] text-paper/70">Spanish · B1</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {people.map((p) => (
            <div key={p.name} className={cn(
              'relative aspect-[4/3] overflow-hidden rounded-2xl bg-gradient-to-br to-ink-800',
              p.tone,
              p.speaking && 'ring-2 ring-mint-400 ring-offset-2 ring-offset-ink-900',
            )}>
              <div className="absolute inset-0 grid place-items-center">
                <div className="grid h-14 w-14 place-items-center rounded-full bg-ink-950/60 font-display text-xl font-semibold text-paper">{p.initial}</div>
              </div>
              <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full bg-ink-950/70 px-2 py-0.5 text-[11px] text-paper">
                {p.name}{p.flag && <span className="text-ember-400">· {p.flag}</span>}
              </div>
              {p.speaking && (
                <div className="absolute right-2 top-2 flex h-5 items-end gap-[3px] rounded-full bg-ink-950/70 px-1.5 py-1">
                  {[0, 1, 2].map((i) => <span key={i} className="w-[3px] origin-bottom animate-wave rounded-full bg-mint-400" style={{ height: '100%', animationDelay: `${i * 0.15}s` }} />)}
                </div>
              )}
              {p.hand && <div className="absolute right-2 top-2 grid h-6 w-6 place-items-center rounded-full bg-saffron-400 text-ink-950"><Hand className="h-3.5 w-3.5" /></div>}
            </div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-center gap-2">
          {[Mic, Video, MonitorUp, Hand, MessageSquareText].map((Icon, i) => (
            <div key={i} className={cn('grid h-10 w-10 place-items-center rounded-full', i === 0 ? 'bg-paper text-ink-950' : 'bg-white/[0.06] text-paper/80')}>
              <Icon className="h-4 w-4" />
            </div>
          ))}
          <div className="ml-1 h-10 rounded-full bg-ember-500 px-4 text-sm font-semibold leading-10 text-ink-950">Leave</div>
        </div>
      </div>
      <motion.div
        className="absolute -left-6 bottom-16 hidden rounded-2xl border border-white/[0.08] bg-ink-900/95 px-4 py-3 shadow-xl sm:block"
        initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}
      >
        <p className="text-[11px] uppercase tracking-wider text-paper/50">Kenji</p>
        <p className="text-sm text-paper">¿Cómo se dice <span className="accent-serif text-ember-300">“deadline”</span>?</p>
      </motion.div>
      <motion.div
        className="absolute -right-4 top-20 hidden rounded-full border border-white/[0.08] bg-ink-900/95 px-3 py-1.5 text-sm text-paper shadow-xl sm:block"
        initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}
      >
        +40 XP · 7 day streak 🔥
      </motion.div>
    </div>
  );
}

export function Hero() {
  const user = useSelector((s) => s.auth.user);
  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28">
      <div className="container grid items-center gap-16 lg:grid-cols-[1.05fr_1fr]">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <p className="eyebrow mb-6">Live language rooms</p>
          <h1 className="text-5xl leading-[0.95] text-foreground sm:text-6xl md:text-7xl">
            Speak it<br />to <span className="accent-serif text-ember-500">learn it.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-foreground/80">
            Parley drops you into small voice and video rooms with people who speak the language you want.
            No drills, no scripts. Just real conversation, a raised hand when you're stuck, and a streak that keeps you coming back.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to={user ? '/dashboard/explore' : '/auth'} className="btn-ember px-6 py-3 text-base">
              {user ? 'Find a room' : 'Join a room free'}<ArrowRight className="h-4 w-4" />
            </Link>
            <a href="#how" className="btn-ghost px-6 py-3 text-base">How it works</a>
          </div>
          <dl className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-border pt-6">
            {[['2–8', 'people per room'], ['P2P', 'encrypted media'], ['0 ₹', 'to start']].map(([k, v]) => (
              <div key={v}>
                <dt className="font-display text-2xl font-semibold text-foreground">{k}</dt>
                <dd className="mt-1 text-xs text-foreground/80">{v}</dd>
              </div>
            ))}
          </dl>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.15 }}>
          <RoomPreview />
        </motion.div>
      </div>
    </section>
  );
}

export function LanguageStrip() {
  const row = [...LANGUAGES, ...LANGUAGES];
  return (
    <div className="relative overflow-hidden border-y border-border py-5 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max animate-[marquee_40s_linear_infinite] gap-10">
        {row.map((lang, i) => (
          <span key={i} className="flex items-center gap-10 font-display text-xl text-foreground/80">
            {lang}<span className="h-1.5 w-1.5 rounded-full bg-ember-500/60" />
          </span>
        ))}
      </div>
      <style>{'@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}'}</style>
    </div>
  );
}

export function HowItWorks() {
  const steps = [
    { n: '01', title: 'Pick a room', body: 'Browse live rooms by language and level, or open your own in ten seconds. Private rooms are a Plus perk.' },
    { n: '02', title: 'Talk, for real', body: 'Mic on when you’re ready. Raise a hand to get a word in, drop a reaction, or type the phrase you can’t pronounce yet.' },
    { n: '03', title: 'Keep the streak', body: 'Every minute you spend speaking earns XP. Daily practice builds a streak, and your profile shows how far you’ve come.' },
  ];
  return (
    <section id="how" className="py-24 md:py-32">
      <div className="container">
        <motion.div {...fadeUp} className="max-w-2xl">
          <p className="eyebrow mb-4">How it works</p>
          <h2 className="text-4xl text-foreground md:text-5xl">Three steps between you and <span className="accent-serif text-ember-500">fluent-ish.</span></h2>
        </motion.div>
        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-border bg-muted md:grid-cols-3">
          {steps.map((s, i) => (
            <motion.div key={s.n} {...fadeUp} transition={{ ...fadeUp.transition, delay: i * 0.08 }} className="bg-card p-8 md:p-10">
              <span className="font-display text-sm text-ember-400">{s.n}</span>
              <h3 className="mt-6 text-2xl text-foreground">{s.title}</h3>
              <p className="mt-3 leading-relaxed text-foreground/80">{s.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Features() {
  const items = [
    { icon: Users, title: 'Mesh video for small groups', body: 'Every person connects directly to every other person. Up to eight voices, no server in the middle of your audio.' },
    { icon: Hand, title: 'Raise a hand', body: 'Shy speakers get a queue, not a fight for airtime. The host sees who’s waiting.' },
    { icon: MonitorUp, title: 'Share your screen', body: 'Walk through a worksheet, a menu or a meme. One click, no reconnect.' },
    { icon: MessageSquareText, title: 'Chat on the side', body: 'Type the word you’re missing without interrupting. History stays with the room.' },
    { icon: Sparkles, title: 'Quick reactions', body: 'A 👏 says “nice sentence” without breaking anyone’s flow.' },
    { icon: Trophy, title: 'XP and streaks', body: 'Minutes spoken turn into levels. Follow the people you clicked with and meet again.' },
  ];
  return (
    <section id="features" className="py-24 md:py-32">
      <div className="container">
        <motion.div {...fadeUp} className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <p className="eyebrow mb-4">Inside a room</p>
            <h2 className="text-4xl text-foreground md:text-5xl">Built for talking, <span className="accent-serif text-ember-500">not presenting.</span></h2>
          </div>
          <p className="max-w-sm text-foreground/80">The speaker lights up, everyone else can jump in. Everything you need for a good conversation, and nothing you don't.</p>
        </motion.div>
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ icon: Icon, title, body }, i) => (
            <motion.div key={title} {...fadeUp} transition={{ ...fadeUp.transition, delay: (i % 3) * 0.06 }}
              className="surface group p-7 transition hover:border-ember-500/30">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-ember-500/10 text-ember-400 transition group-hover:bg-ember-500 group-hover:text-ink-950">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-6 text-xl text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground/80">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PlusBand() {
  return (
    <section id="plus" className="py-24 md:py-32">
      <div className="container">
        <motion.div {...fadeUp} className="relative overflow-hidden rounded-[2rem] bg-ember-500 p-10 text-ink-950 md:p-16">
          <div className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-saffron-300/50 blur-3xl" aria-hidden="true" />
          <div className="relative grid gap-10 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-950/70">Parley Plus</p>
              <h2 className="mt-4 text-4xl text-ink-950 md:text-5xl">Your own room, <span className="accent-serif">your own rules.</span></h2>
              <ul className="mt-8 grid gap-3 text-ink-950/80 sm:grid-cols-2">
                {['Password-protected private rooms', 'Bigger rooms for study groups', 'Priority in busy rooms', 'Support an indie project'].map((t) => (
                  <li key={t} className="flex items-center gap-2"><Lock className="h-4 w-4 shrink-0" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="md:text-right">
              <p className="font-display text-5xl font-bold">₹189<span className="text-lg font-medium text-ink-950/60">/month</span></p>
              <p className="mt-1 text-sm text-ink-950/60">Cancel anytime</p>
              <Link to="/subscription" className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink-950 px-6 py-3 font-semibold text-paper transition hover:bg-ink-800">
                Go Plus <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function LandingFooter() {
  return (
    <footer className="border-t border-border py-12">
      <div className="container flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-foreground/80">Small rooms, real voices. Practice a language with people, not flashcards.</p>
        </div>
        <div className="flex gap-8 text-sm text-foreground/80">
          <a href="#how" className="hover:text-foreground">How it works</a>
          <a href="#features" className="hover:text-foreground">Features</a>
          <Link to="/auth" className="hover:text-foreground">Sign in</Link>
        </div>
        <p className="text-xs text-foreground/80">© {new Date().getFullYear()} Parley</p>
      </div>
    </footer>
  );
}
