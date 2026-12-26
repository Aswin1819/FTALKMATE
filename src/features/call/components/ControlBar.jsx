import { Hand, MessageSquareText, Mic, MicOff, MonitorUp, PhoneOff, Smile, Users, Video, VideoOff } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export const REACTIONS = ['👍', '👏', '😂', '❤️', '🎉', '🤔', '😮', '🙌'];

function RoundButton({ label, shortcut, active, danger, off, onClick, children, badge, disabled }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          aria-pressed={active}
          className={cn(
            'relative grid h-12 w-12 place-items-center rounded-full transition active:scale-95 disabled:opacity-40',
            off ? 'bg-ember-500/15 text-ember-300 hover:bg-ember-500/25'
              : active ? 'bg-paper text-ink-950 hover:bg-paper/90'
                : 'bg-white/[0.07] text-paper hover:bg-white/[0.12]',
            danger && 'bg-ember-500 text-ink-950 hover:bg-ember-400',
          )}
        >
          {children}
          {badge > 0 && (
            <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-ember-500 px-1 text-[10px] font-bold text-ink-950">
              {badge > 9 ? '9+' : badge}
            </span>
          )}
        </button>
      </TooltipTrigger>
      <TooltipContent className="border-white/10 bg-ink-800 text-paper">
        {label}{shortcut && <kbd className="ml-2 rounded bg-white/10 px-1.5 text-[10px]">{shortcut}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default function ControlBar({
  local, handRaised, panel, unread, onMic, onCamera, onScreen, onHand, onReact, onPanel, onLeave,
}) {
  const canShare = !!navigator.mediaDevices?.getDisplayMedia;
  return (
    <TooltipProvider delayDuration={250}>
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        <RoundButton label={local.audio ? 'Mute' : 'Unmute'} shortcut="M" active={local.audio} off={!local.audio} onClick={onMic}>
          {local.audio ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
        </RoundButton>
        <RoundButton label={local.video ? 'Turn camera off' : 'Turn camera on'} shortcut="V" active={local.video} off={!local.video} onClick={onCamera}>
          {local.video ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}
        </RoundButton>
        {canShare && (
          <span className="hidden sm:inline-flex">
            <RoundButton label={local.screen ? 'Stop sharing' : 'Share screen'} active={local.screen} onClick={onScreen}>
              <MonitorUp className="h-5 w-5" />
            </RoundButton>
          </span>
        )}
        <RoundButton label={handRaised ? 'Lower hand' : 'Raise hand'} shortcut="H" active={handRaised} onClick={onHand}>
          <Hand className="h-5 w-5" />
        </RoundButton>
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" aria-label="Reactions" className="grid h-12 w-12 place-items-center rounded-full bg-white/[0.07] text-paper transition hover:bg-white/[0.12]">
              <Smile className="h-5 w-5" />
            </button>
          </PopoverTrigger>
          <PopoverContent side="top" className="flex w-auto gap-1 rounded-full border-white/10 bg-ink-900 p-1.5">
            {REACTIONS.map((e) => (
              <button key={e} type="button" onClick={() => onReact(e)} className="grid h-10 w-10 place-items-center rounded-full text-2xl transition hover:scale-125 hover:bg-white/10">
                {e}
              </button>
            ))}
          </PopoverContent>
        </Popover>

        <span className="mx-1 hidden h-8 w-px bg-white/10 sm:block" />

        <RoundButton label="Chat" shortcut="C" active={panel === 'chat'} onClick={() => onPanel('chat')} badge={panel === 'chat' ? 0 : unread}>
          <MessageSquareText className="h-5 w-5" />
        </RoundButton>
        <RoundButton label="People" active={panel === 'people'} onClick={() => onPanel('people')}>
          <Users className="h-5 w-5" />
        </RoundButton>

        <button
          type="button"
          onClick={onLeave}
          className="ml-1 flex h-12 items-center gap-2 rounded-full bg-ember-500 px-5 font-semibold text-ink-950 transition hover:bg-ember-400 active:scale-95"
        >
          <PhoneOff className="h-5 w-5" /><span className="hidden sm:inline">Leave</span>
        </button>
      </div>
    </TooltipProvider>
  );
}
