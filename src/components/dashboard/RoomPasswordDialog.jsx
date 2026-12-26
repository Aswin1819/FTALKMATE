import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** Password prompt for private rooms; driven by useRoomActions(). */
export default function RoomPasswordDialog({ actions }) {
  const { showPasswordModal, setShowPasswordModal, passwordInput, setPasswordInput, joiningRoom, setJoiningRoom, handlePasswordSubmit } = actions;
  const close = (open) => {
    setShowPasswordModal(open);
    if (!open) { setPasswordInput(''); setJoiningRoom(null); }
  };
  return (
    <Dialog open={showPasswordModal} onOpenChange={close}>
      <DialogContent className="max-w-sm rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display">Private room</DialogTitle>
          <p className="text-sm text-muted-foreground">Enter the password the host shared for “{joiningRoom?.title}”.</p>
        </DialogHeader>
        <form onSubmit={(e) => { e.preventDefault(); handlePasswordSubmit(); }} className="space-y-4">
          <input type="password" autoFocus value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="Room password"
            className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40" />
          <button type="submit" disabled={!passwordInput.trim()} className="btn-ember w-full">Join room</button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
