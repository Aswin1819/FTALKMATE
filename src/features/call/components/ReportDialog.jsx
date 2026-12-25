import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

const REASONS = [
  ['spam', 'Spam or unwanted messages'],
  ['misbehavior', 'Inappropriate behavior'],
  ['harassment', 'Harassment or bullying'],
  ['inappropriate_content', 'Inappropriate content'],
  ['fake_identity', 'Fake identity or impersonation'],
  ['disruptive', 'Disrupting conversations'],
  ['hate_speech', 'Hate speech or discrimination'],
  ['other', 'Something else'],
];

export default function ReportDialog({ target, onClose, onSubmit }) {
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setReason(''); setDetails(''); setError(''); }, [target]);

  const valid = reason && (reason !== 'other' || details.trim());

  const submit = async () => {
    setBusy(true); setError('');
    try {
      await onSubmit({ reason, custom_description: reason === 'other' ? details.trim() : null });
      onClose();
    } catch (e) {
      setError(e.response?.data?.[0] || e.response?.data?.detail || 'Couldn’t send the report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={!!target} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md rounded-2xl border-white/10 bg-ink-900 text-paper">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Report {target?.username}</DialogTitle>
          <p className="text-sm text-paper/55">Reports are private. The person won’t know who sent it.</p>
        </DialogHeader>
        <div className="grid gap-1.5">
          {REASONS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => setReason(id)}
              className={cn('rounded-xl border px-3.5 py-2.5 text-left text-sm transition',
                reason === id ? 'border-ember-500 bg-ember-500/10 text-paper' : 'border-white/[0.06] text-paper/75 hover:border-white/15')}>
              {label}
            </button>
          ))}
        </div>
        {reason === 'other' && (
          <textarea value={details} onChange={(e) => setDetails(e.target.value)} rows={3} maxLength={500}
            placeholder="What happened?"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm text-paper placeholder:text-paper/35 focus:border-ember-500/60 focus:outline-none" />
        )}
        {error && <p className="text-sm text-ember-300">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="button" onClick={submit} disabled={!valid || busy} className="btn-ember">{busy ? 'Sending…' : 'Send report'}</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
