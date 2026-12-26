import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Compass, Home, LogOut, MessageSquare, PanelLeftClose, PanelLeftOpen, Settings, User } from 'lucide-react';
import Logo, { LogoMark } from '@/components/brand/Logo';
import axiosInstance from '@/features/auth/axiosInstance';
import { cn } from '@/lib/utils';
import { SocialListModal } from './SocialListModal';

const NAV = [
  { label: 'Home', icon: Home, to: '/dashboard', exact: true },
  { label: 'Live rooms', icon: Compass, to: '/dashboard/explore' },
  { label: 'Messages', icon: MessageSquare, to: '/dashboard/chat' },
  { label: 'Profile', icon: User, to: '/dashboard/profile' },
  { label: 'Settings', icon: Settings, to: '/dashboard/settings' },
];

/**
 * Calm, light app shell: navigation first, then a compact progress card.
 * The social counts live on the profile; the card only links to them.
 */
export default function Sidebar({ collapsed, onToggleCollapse, onLogout }) {
  const user = useSelector((s) => s.auth.user);
  const { pathname } = useLocation();
  const [profile, setProfile] = useState(null);
  const [social, setSocial] = useState(null);

  const refreshProfile = () => axiosInstance.get('/profile/').then((r) => setProfile(r.data)).catch(() => {});
  useEffect(() => { refreshProfile(); }, []);

  const xp = profile?.xp || 0;
  const level = profile?.level || user?.level || 1;
  const inLevel = xp % 1000;

  return (
    <aside className={cn('fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-card transition-[width] duration-200', collapsed ? 'w-[72px]' : 'w-60')}>
      <div className={cn('flex h-16 items-center', collapsed ? 'justify-center' : 'justify-between pl-5 pr-3')}>
        {collapsed ? <Link to="/dashboard" aria-label="Parley home"><LogoMark className="h-7 w-7" /></Link> : <Logo to="/dashboard" markClassName="h-7 w-7" />}
        {!collapsed && (
          <button type="button" onClick={onToggleCollapse} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Collapse sidebar">
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-0.5 px-3 pt-2" aria-label="Main">
        {NAV.map(({ label, icon: Icon, to, exact }) => {
          const active = exact ? pathname === to : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              title={collapsed ? label : undefined}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                collapsed && 'justify-center px-0',
                active ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed && label}
            </Link>
          );
        })}
      </nav>

      {!collapsed && profile && (
        <div className="mx-3 mb-3 rounded-2xl bg-muted p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Level {level}</span>
            <span className="text-xs tabular-nums text-muted-foreground">{inLevel}/1000 XP</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
            <div className="h-full rounded-full bg-ember-500" style={{ width: `${inLevel / 10}%` }} />
          </div>
          <div className="mt-3 flex gap-3 text-xs text-muted-foreground">
            <button type="button" onClick={() => setSocial('followers')} className="hover:text-foreground"><b className="font-semibold text-foreground">{profile.followers_count || 0}</b> followers</button>
            <button type="button" onClick={() => setSocial('following')} className="hover:text-foreground"><b className="font-semibold text-foreground">{profile.following_count || 0}</b> following</button>
          </div>
        </div>
      )}

      <div className={cn('flex items-center gap-3 border-t border-border p-3', collapsed && 'flex-col')}>
        <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-ember-100 font-display text-sm font-semibold text-ember-800">
          {profile?.avatar ? <img src={profile.avatar} alt="" className="h-full w-full object-cover" /> : user?.username?.[0]?.toUpperCase()}
        </span>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{user?.username}</p>
            <p className="truncate text-xs text-muted-foreground">{user?.is_premium ? 'Parley Plus' : 'Free plan'}</p>
          </div>
        )}
        <button type="button" onClick={onLogout} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Log out" title="Log out">
          <LogOut className="h-4 w-4" />
        </button>
        {collapsed && (
          <button type="button" onClick={onToggleCollapse} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Expand sidebar">
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}
      </div>

      <SocialListModal open={!!social} onOpenChange={(o) => !o && setSocial(null)} defaultTab={social || 'followers'} userId={null} onCloseProfileRefresh={refreshProfile} />
    </aside>
  );
}
