import { motion } from 'framer-motion';
import Logo from '@/components/brand/Logo';

const PHRASES = [
  ['¿Qué tal tu día?', 'Spanish'],
  ['今日はどうでしたか？', 'Japanese'],
  ['ഇന്ന് എങ്ങനെയുണ്ടായിരുന്നു?', 'Malayalam'],
  ['Comment s’est passée ta journée ?', 'French'],
  ['आज का दिन कैसा रहा?', 'Hindi'],
];

/** Shared shell for sign-in, sign-up, OTP and reset screens. */
const AuthLayout = ({ children, subtitle }) => (
  <div className="flex min-h-screen w-full flex-col lg:flex-row">
    <aside className="dark relative hidden w-full overflow-hidden border-r border-white/[0.06] bg-ink-900 lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-12">
      <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-ember-500/15 blur-3xl" aria-hidden="true" />
      <Logo className="relative" />
      <div className="relative">
        <h1 className="text-5xl leading-[1] text-paper xl:text-6xl">
          Every fluent speaker<br />started <span className="accent-serif text-ember-400">mid-sentence.</span>
        </h1>
        <p className="mt-6 max-w-md text-paper/60">{subtitle || 'Small live rooms for practicing languages with real people.'}</p>
      </div>
      <ul className="relative space-y-3">
        {PHRASES.map(([text, lang], i) => (
          <motion.li
            key={lang}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 + i * 0.1 }}
            className="flex w-fit items-center gap-3 rounded-2xl rounded-bl-md border border-white/[0.06] bg-ink-950/70 px-4 py-2.5"
            style={{ marginLeft: `${(i % 3) * 1.5}rem` }}
          >
            <span className="text-paper">{text}</span>
            <span className="text-[11px] uppercase tracking-wider text-paper/40">{lang}</span>
          </motion.li>
        ))}
      </ul>
    </aside>

    <main className="flex flex-1 items-center justify-center px-6 py-12 sm:px-10">
      <div className="w-full max-w-md">
        <Logo className="mb-10 lg:hidden" />
        {children}
      </div>
    </main>
  </div>
);

export default AuthLayout;
