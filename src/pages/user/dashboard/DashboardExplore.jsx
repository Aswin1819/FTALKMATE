import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { Plus, RefreshCw, Search } from 'lucide-react';
import { roomApi } from '@/api/roomApi';
import RoomCard, { roomLevel } from '@/components/dashboard/RoomCard';
import CreateRoomDialog from '@/components/dashboard/CreateRoomDialog';
import RoomPasswordDialog from '@/components/dashboard/RoomPasswordDialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { useRoomActions } from './useRoomActions';

const LEVELS = [['all', 'Any level'], ['beginner', 'Beginner'], ['intermediate', 'Intermediate'], ['advanced', 'Advanced']];
const REFRESH_MS = 10000;

function CardSkeleton() {
  return (
    <div className="h-[244px] animate-pulse rounded-2xl border border-border bg-card p-5">
      <div className="h-5 w-24 rounded bg-muted" />
      <div className="mt-4 h-5 w-3/4 rounded bg-muted" />
      <div className="mt-2 h-4 w-1/2 rounded bg-muted" />
      <div className="mt-6 flex gap-2.5">{[0, 1, 2, 3].map((i) => <div key={i} className="h-11 w-11 rounded-full bg-muted" />)}</div>
    </div>
  );
}

export default function DashboardExplore() {
  const user = useSelector((s) => s.auth.user);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [meta, setMeta] = useState({ roomTypes: [], tags: [], languages: [] });
  const [createOpen, setCreateOpen] = useState(false);

  const [search, setSearch] = useState('');
  const [language, setLanguage] = useState('all');
  const [level, setLevel] = useState('all');
  const [roomType, setRoomType] = useState('all');
  const [openOnly, setOpenOnly] = useState(false);

  const roomActions = useRoomActions();
  const { handleJoinRoom, handleEditRoom, closeEditDialog, editingRoom, editDialogOpen, formatTimeAgo } = roomActions;

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      setRooms(await roomApi.getLiveRooms());
      setError(null);
    } catch {
      if (!quiet) setError('Couldn’t load rooms.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Rooms change constantly; refresh quietly while the tab is visible.
  useEffect(() => {
    load();
    const id = setInterval(() => { if (document.visibilityState === 'visible') load(true); }, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  useEffect(() => {
    Promise.all([roomApi.getRoomTypes(), roomApi.getTags(), roomApi.getLanguages()])
      .then(([roomTypes, tags, languages]) => setMeta({ roomTypes, tags, languages }))
      .catch(() => {});
  }, []);

  const languageCounts = useMemo(() => {
    const counts = {};
    rooms.forEach((r) => { counts[r.language] = (counts[r.language] || 0) + 1; });
    return counts;
  }, [rooms]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms
      .filter((r) => !q || r.title.toLowerCase().includes(q) || r.description?.toLowerCase().includes(q)
        || r.tags?.some((t) => t.name.toLowerCase().includes(q)) || r.language_name?.toLowerCase().includes(q))
      .filter((r) => language === 'all' || r.language === Number(language))
      .filter((r) => roomType === 'all' || r.room_type === Number(roomType))
      .filter((r) => level === 'all' || roomLevel(r) === level)
      .filter((r) => !openOnly || r.participant_count < r.max_participants)
      // Rooms with people (but space) first: that's where conversations are happening.
      .sort((a, b) => {
        const score = (r) => (r.participant_count >= r.max_participants ? -1 : r.participant_count);
        return score(b) - score(a) || new Date(b.created_at) - new Date(a.created_at);
      });
  }, [rooms, search, language, roomType, level, openOnly]);

  const peopleTalking = rooms.reduce((n, r) => n + (r.participant_count || 0), 0);
  const filtered = search || language !== 'all' || level !== 'all' || roomType !== 'all' || openOnly;
  const reset = () => { setSearch(''); setLanguage('all'); setLevel('all'); setRoomType('all'); setOpenOnly(false); };

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="page-title">Live rooms</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mint-500 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-mint-500" /></span>
            {rooms.length} {rooms.length === 1 ? 'room' : 'rooms'} · {peopleTalking} {peopleTalking === 1 ? 'person' : 'people'} talking now
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-ember self-start sm:self-auto">
          <Plus className="h-4 w-4" /> New room
        </button>
      </div>

      {/* filter bar */}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search topics, languages, tags"
            className="h-10 w-full rounded-xl bg-muted pl-9 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:bg-card focus:outline-none focus:ring-2 focus:ring-ring/40"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={language} onValueChange={setLanguage}>
            <SelectTrigger className="h-10 w-[170px] rounded-xl border-border bg-card"><SelectValue placeholder="Language" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All languages</SelectItem>
              {meta.languages.map((l) => (
                <SelectItem key={l.id} value={String(l.id)}>
                  {l.name}{languageCounts[l.id] ? ` (${languageCounts[l.id]})` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={roomType} onValueChange={setRoomType}>
            <SelectTrigger className="h-10 w-[150px] rounded-xl border-border bg-card"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              {meta.roomTypes.map((t) => <SelectItem key={t.id} value={String(t.id)}>{t.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex rounded-xl bg-muted p-1" role="radiogroup" aria-label="Level">
            {LEVELS.map(([key, label]) => (
              <button key={key} type="button" role="radio" aria-checked={level === key} onClick={() => setLevel(key)}
                className={cn('rounded-lg px-3 py-1.5 text-xs font-medium transition', level === key ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
                {label}
              </button>
            ))}
          </div>
          <label className="flex cursor-pointer select-none items-center gap-2 rounded-xl px-2 text-sm text-muted-foreground">
            <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} className="h-4 w-4 accent-ember-500" />
            Open seats
          </label>
        </div>
      </div>

      {error && (
        <div className="mt-6 flex items-center justify-between rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
          <button type="button" onClick={() => load()} className="inline-flex items-center gap-1.5 font-medium"><RefreshCw className="h-4 w-4" />Retry</button>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {loading
          ? [0, 1, 2].map((i) => <CardSkeleton key={i} />)
          : visible.map((room) => {
            const isHost = user && room.host === user.user_id;
            return (
              <RoomCard
                key={room.id}
                room={room}
                onJoin={() => handleJoinRoom(room)}
                onEdit={() => handleEditRoom(room)}
                showEdit={isHost}
                timeAgo={formatTimeAgo(room.started_at)}
              />
            );
          })}
      </div>

      {!loading && visible.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
          <p className="font-display text-xl font-semibold text-foreground">{filtered ? 'No rooms match those filters' : 'No one’s talking yet'}</p>
          <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
            {filtered ? 'Try another language or level, or open your own room and others will find it.' : 'Open a room and it shows up here for everyone. Most rooms fill within a few minutes.'}
          </p>
          <div className="mt-6 flex justify-center gap-2">
            {filtered && <button type="button" onClick={reset} className="btn-ghost">Clear filters</button>}
            <button type="button" onClick={() => setCreateOpen(true)} className="btn-ember"><Plus className="h-4 w-4" />New room</button>
          </div>
        </div>
      )}

      <CreateRoomDialog
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onRoomCreated={(room) => setRooms((prev) => [room, ...prev])}
        roomTypes={meta.roomTypes}
        tags={meta.tags}
        languages={meta.languages}
        isPremium={!!user?.is_premium}
      />
      <CreateRoomDialog
        isOpen={editDialogOpen}
        onClose={closeEditDialog}
        onRoomCreated={() => { closeEditDialog(); load(true); }}
        initialRoom={editingRoom}
        mode="edit"
        isPremium={!!user?.is_premium}
        roomTypes={meta.roomTypes}
        tags={meta.tags}
        languages={meta.languages}
      />

      <RoomPasswordDialog actions={roomActions} />
    </div>
  );
}
