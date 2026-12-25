import { useEffect, useRef, useState } from 'react';
import { Crown, Hand, MicOff, MoreVertical, Send, UserX, Video, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const time = (iso) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Chat({ messages, selfId, onSend }) {
  const [text, setText] = useState('');
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [messages.length]);

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.length === 0 && (
          <div className="grid h-full place-items-center text-center">
            <div>
              <p className="font-display text-lg text-paper">Quiet in here.</p>
              <p className="mt-1 text-sm text-paper/50">Drop a word you can’t pronounce yet.</p>
            </div>
          </div>
        )}
        {messages.map((m, i) => {
          const mine = m.user === selfId;
          const grouped = i > 0 && messages[i - 1].user === m.user;
          return (
            <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start', grouped && '-mt-2.5')}>
              {!grouped && (
                <span className="mb-1 text-[11px] text-paper/45">{mine ? 'You' : m.username} · {time(m.sent_at)}</span>
              )}
              <p className={cn(
                'max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm leading-relaxed',
                mine ? 'rounded-br-md bg-ember-500 text-ink-950' : 'rounded-bl-md bg-white/[0.07] text-paper',
              )}>
                {m.content}
              </p>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex items-center gap-2 border-t border-white/[0.06] p-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={1000}
          placeholder="Message the room"
          className="h-11 flex-1 rounded-full border border-white/10 bg-white/[0.04] px-4 text-sm text-paper placeholder:text-paper/35 focus:border-ember-500/60 focus:outline-none"
        />
        <button type="submit" disabled={!text.trim()} aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-ember-500 text-ink-950 transition hover:bg-ember-400 disabled:opacity-40">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </>
  );
}

function PersonRow({ p, selfId, speaking, amHost, onModerate, queueNo }) {
  const isSelf = p.user_id === selfId;
  return (
    <li className="group flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-white/[0.04]">
      <div className="relative">
        <div className={cn('grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full bg-ink-700 font-display text-sm text-paper', speaking[isSelf ? 'self' : p.user_id] && 'ring-2 ring-mint-400')}>
          {p.avatar ? <img src={p.avatar} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" /> : p.username?.[0]?.toUpperCase()}
        </div>
        {queueNo && <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-saffron-400 px-1 text-[10px] font-bold text-ink-950">{queueNo}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-paper">{isSelf ? `${p.username} (you)` : p.username}</p>
        {p.role === 'host' && <p className="text-[11px] text-ember-400">Host</p>}
      </div>
      <div className="flex items-center gap-1.5 text-paper/50">
        {p.hand_raised && <Hand className="h-4 w-4 text-saffron-400" aria-label="Hand raised" />}
        {p.video_enabled && <Video className="h-4 w-4" aria-label="Camera on" />}
        {p.is_muted && <MicOff className="h-4 w-4 text-ember-400" aria-label="Muted" />}
        {amHost && !isSelf && (
          <DropdownMenu>
            <DropdownMenuTrigger className="grid h-8 w-8 place-items-center rounded-full text-paper/60 opacity-0 transition hover:bg-white/10 hover:text-paper focus:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100" aria-label={`Manage ${p.username}`}>
              <MoreVertical className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              {p.hand_raised && <DropdownMenuItem onSelect={() => onModerate('lower_hand', p.user_id)}><Hand className="mr-2 h-4 w-4" />Lower hand</DropdownMenuItem>}
              {!p.is_muted && <DropdownMenuItem onSelect={() => onModerate('mute', p.user_id)}><MicOff className="mr-2 h-4 w-4" />Mute</DropdownMenuItem>}
              <DropdownMenuItem onSelect={() => onModerate('make_host', p.user_id)}><Crown className="mr-2 h-4 w-4" />Make host</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => onModerate('remove', p.user_id)}><UserX className="mr-2 h-4 w-4" />Remove from room</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </li>
  );
}

function People({ participants, selfId, speaking, onModerate }) {
  const amHost = participants.some((p) => p.user_id === selfId && p.role === 'host');
  const hands = participants.filter((p) => p.hand_raised).sort((a, b) => (a.hand_raised_at ?? 0) - (b.hand_raised_at ?? 0));
  const others = participants.filter((p) => !p.hand_raised).sort((a, b) => (a.role === 'host' ? -1 : b.role === 'host' ? 1 : 0));
  const rowProps = { selfId, speaking, amHost, onModerate };
  return (
    <div className="flex-1 overflow-y-auto p-3">
      {hands.length > 0 && (
        <section className="mb-3 rounded-2xl bg-saffron-400/[0.07] p-2">
          <div className="flex items-center justify-between px-2 pb-1 pt-1">
            <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-saffron-300">Raised hands · {hands.length}</h3>
            {amHost && <button type="button" onClick={() => onModerate('lower_all_hands')} className="rounded-full px-2 py-1 text-xs font-medium text-paper/70 hover:bg-white/10 hover:text-paper">Lower all</button>}
          </div>
          <ul>{hands.map((p, i) => <PersonRow key={p.user_id} p={p} queueNo={i + 1} {...rowProps} />)}</ul>
        </section>
      )}
      <h3 className="px-2 pb-1 font-sans text-xs font-semibold uppercase tracking-wider text-paper/40">In the room</h3>
      <ul className="space-y-0.5">{others.map((p) => <PersonRow key={p.user_id} p={p} {...rowProps} />)}</ul>
    </div>
  );
}

export default function SidePanel({ panel, onClose, onTab, ...props }) {
  return (
    <aside className="flex h-full w-full flex-col overflow-hidden rounded-2xl border border-white/[0.06] bg-ink-900 sm:w-[360px]">
      <div className="flex items-center justify-between border-b border-white/[0.06] p-2 pl-3">
        <div className="flex gap-1 rounded-full bg-white/[0.04] p-1">
          {[['chat', 'Chat'], ['people', `People · ${props.participants.length}${props.participants.some((p) => p.hand_raised) ? ' ✋' : ''}`]].map(([key, label]) => (
            <button key={key} type="button" onClick={() => onTab(key)}
              className={cn('rounded-full px-3.5 py-1.5 text-sm transition', panel === key ? 'bg-paper font-medium text-ink-950' : 'text-paper/60 hover:text-paper')}>
              {label}
            </button>
          ))}
        </div>
        <button type="button" onClick={onClose} aria-label="Close panel" className="grid h-9 w-9 place-items-center rounded-full text-paper/60 hover:bg-white/5 hover:text-paper">
          <X className="h-4 w-4" />
        </button>
      </div>
      {panel === 'chat'
        ? <Chat messages={props.messages} selfId={props.selfId} onSend={props.onSend} />
        : <People participants={props.participants} selfId={props.selfId} speaking={props.speaking} onModerate={props.onModerate} />}
    </aside>
  );
}
