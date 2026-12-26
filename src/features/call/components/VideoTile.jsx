import { Hand, Loader2, MicOff, MonitorUp, MoreHorizontal, Flag, UserMinus, UserPlus, WifiOff } from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { StreamVideo, hasLiveVideo } from './MediaElements';

const TONES = ['from-ember-500/35', 'from-mint-500/30', 'from-saffron-400/30', 'from-sky-500/25', 'from-rose-500/25', 'from-ink-400/30'];
const toneFor = (id) => TONES[Math.abs(Number(id) || 0) % TONES.length];

/** Shown only when a link is degraded, like call apps do: no news is good news. */
function SignalBars({ level }) {
  const label = level >= 2 ? 'Poor connection' : 'Unstable connection';
  const color = level >= 2 ? 'bg-ember-400' : 'bg-saffron-400';
  return (
    <span className="flex h-3 items-end gap-[2px]" title={label} aria-label={label}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`w-[3px] rounded-sm ${i < 3 - level ? color : 'bg-white/25'}`} style={{ height: `${(i + 1) * 4}px` }} />
      ))}
    </span>
  );
}

export default function VideoTile({
  participant, stream, isSelf, speaking, peerState, isScreen, reactions = [], network,
  following, onFollowToggle, onReport, compact = false, className,
}) {
  const showVideo = (isScreen || participant.video_enabled) && hasLiveVideo(stream);
  const connecting = !isSelf && peerState && !['connected', 'completed'].includes(peerState);
  const lost = peerState === 'failed' || peerState === 'disconnected';
  const name = isSelf ? 'You' : participant.username;

  return (
    <div
      className={cn(
        'group relative isolate overflow-hidden rounded-2xl bg-gradient-to-br to-ink-800 transition-shadow duration-200',
        toneFor(participant.user_id),
        speaking && !isScreen && 'ring-2 ring-mint-400 ring-offset-2 ring-offset-ink-950',
        className,
      )}
    >
      {showVideo ? (
        <StreamVideo
          stream={stream}
          mirror={isSelf && !isScreen}
          fit={isScreen ? 'contain' : 'cover'}
          className={cn('absolute inset-0 h-full w-full', isScreen && 'bg-ink-950')}
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <div className={cn(
            'relative grid place-items-center overflow-hidden rounded-full bg-ink-950/60 font-display font-semibold text-paper',
            compact ? 'h-12 w-12 text-lg' : 'h-20 w-20 text-3xl md:h-24 md:w-24',
          )}>
            {participant.avatar
              ? <img src={participant.avatar} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
              : participant.username?.[0]?.toUpperCase()}
            {speaking && <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-mint-400/60" />}
          </div>
        </div>
      )}

      {/* top-right status */}
      <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
        {participant.hand_raised && (
          <span className="grid h-7 w-7 animate-bounce place-items-center rounded-full bg-saffron-400 text-ink-950 shadow-lg" title="Hand raised">
            <Hand className="h-4 w-4" />
          </span>
        )}
        {!isSelf && !isScreen && onReport && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="grid h-7 w-7 place-items-center rounded-full bg-ink-950/70 text-paper opacity-0 transition focus:opacity-100 group-hover:opacity-100" aria-label={`Options for ${name}`}>
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-[170px] rounded-xl border-white/10 bg-ink-900 p-1 text-paper">
              <DropdownMenuItem onClick={onFollowToggle} className="gap-2 rounded-lg">
                {following ? <UserMinus className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                {following ? 'Unfollow' : 'Follow'}
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onReport} className="gap-2 rounded-lg text-ember-300 focus:text-ember-200">
                <Flag className="h-4 w-4" /> Report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      {/* connection overlay */}
      {connecting && (
        <div className="absolute inset-0 grid place-items-center bg-ink-950/40 backdrop-blur-[2px]">
          <span className="flex items-center gap-2 rounded-full bg-ink-950/80 px-3 py-1.5 text-xs text-paper/80">
            {lost ? <WifiOff className="h-3.5 w-3.5" /> : <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {lost ? 'Reconnecting…' : 'Connecting…'}
          </span>
        </div>
      )}

      {/* name plate */}
      <div className="absolute bottom-2.5 left-2.5 flex max-w-[85%] items-center gap-1.5 rounded-full bg-ink-950/75 py-1 pl-2.5 pr-2 text-xs text-paper backdrop-blur">
        {isScreen && <MonitorUp className="h-3.5 w-3.5 text-ember-400" />}
        <span className="truncate font-medium">{isScreen ? `${name} · screen` : name}</span>
        {participant.role === 'host' && !isScreen && <span className="rounded-full bg-ember-500 px-1.5 text-[10px] font-bold uppercase text-ink-950">Host</span>}
        {participant.is_muted && !isScreen && <MicOff className="h-3.5 w-3.5 text-ember-400" aria-label="Muted" />}
        {network >= 1 && !isScreen && (
          <SignalBars level={network} />
        )}
      </div>

      {/* floating reactions */}
      <div className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
        {reactions.map((r, i) => (
          <span key={r.id} className="absolute animate-float-up text-4xl" style={{ left: `${40 + ((i * 13) % 25)}%` }}>{r.emoji}</span>
        ))}
      </div>
    </div>
  );
}
