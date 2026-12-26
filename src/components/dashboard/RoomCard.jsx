import { Lock, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

const LEVELS = ['beginner', 'intermediate', 'advanced'];
const LEVEL_STYLE = {
  beginner: 'bg-mint-50 text-mint-700 ring-mint-200',
  intermediate: 'bg-saffron-50 text-saffron-800 ring-saffron-200',
  advanced: 'bg-ember-50 text-ember-700 ring-ember-200',
};

export function roomLevel(room) {
  const names = (room.tags || []).map((t) => (typeof t === 'string' ? t : t.name).toLowerCase());
  return LEVELS.find((l) => names.includes(l)) || null;
}

const TONES = ['bg-ember-100 text-ember-800', 'bg-mint-100 text-mint-800', 'bg-saffron-100 text-saffron-900', 'bg-sky-100 text-sky-800', 'bg-rose-100 text-rose-800', 'bg-ink-100 text-ink-700'];

function Seat({ person, size = 'h-11 w-11' }) {
  if (!person) {
    return <span className={cn(size, 'rounded-full border-2 border-dashed border-border')} aria-hidden="true" />;
  }
  return (
    <span className="relative" title={person.username}>
      <span className={cn(size, 'grid place-items-center overflow-hidden rounded-full font-display text-sm font-semibold ring-2 ring-card', TONES[person.user_id % TONES.length])}>
        {person.avatar
          ? <img src={person.avatar} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
          : person.username?.[0]?.toUpperCase()}
      </span>
      {person.role === 'host' && (
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-foreground px-1.5 text-[9px] font-bold uppercase leading-4 text-background">host</span>
      )}
      {person.is_muted === false && (
        <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-card bg-mint-500" title="Mic on" />
      )}
    </span>
  );
}

/**
 * Room card, modelled on how language-exchange lobbies present rooms:
 * language and level up top, topic as the title, and one seat per place so
 * you can see who's talking and how much room is left before you join.
 */
export default function RoomCard({ room, onJoin, onEdit, showEdit = false, timeAgo = '' }) {
  const people = room.participants_preview || [];
  const seats = Math.max(room.max_participants || 0, people.length);
  const count = room.participant_count ?? people.length;
  const full = count >= room.max_participants;
  const level = roomLevel(room);
  const otherTags = (room.tags || [])
    .map((t) => (typeof t === 'string' ? t : t.name))
    .filter((n) => !LEVELS.includes(n.toLowerCase()));

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-ink-200 hover:shadow-[0_12px_32px_-16px_rgba(20,20,30,0.25)]">
      <header className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {room.language_name && (
            <span className="rounded-md bg-foreground px-2 py-0.5 text-xs font-semibold text-background">{room.language_name}</span>
          )}
          {level && (
            <span className={cn('rounded-md px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset', LEVEL_STYLE[level])}>{level}</span>
          )}
          {room.is_private && (
            <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground"><Lock className="h-3 w-3" />Private</span>
          )}
        </div>
        {showEdit && (
          <button type="button" onClick={onEdit} className="-m-1 rounded-lg p-1.5 text-muted-foreground opacity-0 transition hover:bg-muted hover:text-foreground focus:opacity-100 group-hover:opacity-100" aria-label="Edit room">
            <Pencil className="h-4 w-4" />
          </button>
        )}
      </header>

      <h3 className="mt-3 line-clamp-2 font-display text-lg font-semibold leading-snug text-foreground">{room.title}</h3>
      <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
        {room.description || [room.room_type_name, ...otherTags].filter(Boolean).join(' · ') || 'Open conversation'}
      </p>

      <div className="mt-5 flex flex-wrap gap-2.5" aria-label={`${count} of ${room.max_participants} seats taken`}>
        {Array.from({ length: seats }, (_, i) => <Seat key={i} person={people[i]} />)}
      </div>

      <footer className="mt-auto flex items-center justify-between gap-3 pt-5">
        <p className="text-xs text-muted-foreground">
          <span className={cn('font-semibold', full ? 'text-ember-600' : 'text-foreground')}>{count}/{room.max_participants}</span>
          {timeAgo && <> · started {timeAgo.toLowerCase()}</>}
        </p>
        <button
          type="button"
          onClick={onJoin}
          disabled={full}
          className={cn(
            'rounded-full px-4 py-2 text-sm font-semibold transition',
            full ? 'cursor-not-allowed bg-muted text-muted-foreground' : 'bg-foreground text-background hover:bg-ember-600',
          )}
        >
          {full ? 'Full' : 'Join'}
        </button>
      </footer>
    </article>
  );
}

export { Seat };
