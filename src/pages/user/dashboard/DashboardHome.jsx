import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ArrowRight, Clock, Flame, Plus, Sparkles } from 'lucide-react';
import axiosInstance from '@/features/auth/axiosInstance';
import roomApi from '@/api/roomApi';
import RoomCard from '@/components/dashboard/RoomCard';
import CreateRoomDialog from '@/components/dashboard/CreateRoomDialog';
import RoomPasswordDialog from '@/components/dashboard/RoomPasswordDialog';
import { useRoomActions } from './useRoomActions';

const WEEKLY_GOAL_HOURS = 2;

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

function Stat({ icon: Icon, label, value, hint, tone }) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-border bg-card p-5">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <p className="font-display text-2xl font-semibold tabular-nums text-foreground">{value}</p>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function DashboardHome() {
  const user = useSelector((s) => s.auth.user);
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState(null);
  const [suggested, setSuggested] = useState(null);
  const [meta, setMeta] = useState({ roomTypes: [], tags: [], languages: [] });
  const [createOpen, setCreateOpen] = useState(false);

  const roomActions = useRoomActions();
  const { handleJoinRoom, handleEditRoom, closeEditDialog, editingRoom, editDialogOpen, formatTimeAgo } = roomActions;

  const fetchRooms = () => {
    roomApi.getRecentlyJoinedRooms().then(setRecent).catch(() => setRecent([]));
    roomApi.getSuggestedRooms().then(setSuggested).catch(() => setSuggested([]));
  };

  useEffect(() => {
    axiosInstance.get('/profile/').then((r) => setStats(r.data)).catch(() => setStats({}));
    fetchRooms();
    Promise.all([roomApi.getRoomTypes(), roomApi.getTags(), roomApi.getLanguages()])
      .then(([roomTypes, tags, languages]) => setMeta({ roomTypes, tags, languages }))
      .catch(() => {});
  }, []);

  const hours = Number(stats?.weekly_practice_hours || 0);
  const goalPct = Math.min(100, Math.round((hours / WEEKLY_GOAL_HOURS) * 100));
  const streak = stats?.current_streak || 0;

  const renderRooms = (rooms, empty) => {
    if (rooms === null) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-[244px] animate-pulse rounded-2xl border border-border bg-card" />)}</div>;
    if (!rooms.length) return empty;
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rooms.map((room) => (
          <RoomCard key={room.id} room={room} onJoin={() => handleJoinRoom(room)} onEdit={() => handleEditRoom(room)}
            showEdit={user && room.host === user.user_id} timeAgo={formatTimeAgo(room.started_at)} />
        ))}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-muted-foreground">{greeting()},</p>
          <h1 className="page-title">{user?.username || 'there'}</h1>
        </div>
        <div className="flex gap-2">
          <Link to="/dashboard/explore" className="btn-ghost">Browse rooms</Link>
          <button type="button" onClick={() => setCreateOpen(true)} className="btn-ember"><Plus className="h-4 w-4" />New room</button>
        </div>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-ink-900 p-5 text-paper md:row-span-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-ink-300">This week</p>
            <span className="text-xs text-ink-300">Goal {WEEKLY_GOAL_HOURS} h</span>
          </div>
          <p className="mt-1 font-display text-3xl font-semibold tabular-nums">{hours.toFixed(1)} <span className="text-base font-normal text-ink-300">hours spoken</span></p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-ember-500 transition-[width]" style={{ width: `${goalPct}%` }} />
          </div>
          <p className="mt-2 text-xs text-ink-300">{goalPct >= 100 ? 'Goal reached. Nice work.' : `${goalPct}% of your weekly goal`}</p>
        </div>
        <Stat icon={Flame} label="Streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} hint={streak ? 'Talk today to keep it going' : 'Join any room to start one'} tone="bg-saffron-100 text-saffron-700" />
        <Stat icon={Sparkles} label="XP today" value={stats?.daily_xp ?? 0} hint={`Level ${stats?.level || user?.level || 1}`} tone="bg-mint-100 text-mint-700" />
      </div>

      <Section title="Pick up where you left off">
        {renderRooms(recent, (
          <div className="flex items-center justify-between rounded-2xl border border-dashed border-border px-5 py-6 text-sm text-muted-foreground">
            <span className="flex items-center gap-2"><Clock className="h-4 w-4" />Rooms you join show up here while they’re still live.</span>
          </div>
        ))}
      </Section>

      <Section title="Live now" action={<Link to="/dashboard/explore" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">See all <ArrowRight className="h-4 w-4" /></Link>}>
        {renderRooms(suggested, (
          <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
            <p className="font-display text-lg font-semibold">No rooms are live right now</p>
            <p className="mt-1 text-sm text-muted-foreground">Start one. People browsing will see it straight away.</p>
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-ember mt-5"><Plus className="h-4 w-4" />New room</button>
          </div>
        ))}
      </Section>

      <CreateRoomDialog isOpen={createOpen} onClose={() => setCreateOpen(false)} isPremium={!!user?.is_premium}
        roomTypes={meta.roomTypes} tags={meta.tags} languages={meta.languages} />
      <CreateRoomDialog isOpen={editDialogOpen} onClose={closeEditDialog} onRoomCreated={() => { closeEditDialog(); fetchRooms(); }}
        initialRoom={editingRoom} mode="edit" isPremium={!!user?.is_premium} roomTypes={meta.roomTypes} tags={meta.tags} languages={meta.languages} />
      <RoomPasswordDialog actions={roomActions} />
    </div>
  );
}
