import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from '../../../components/dashboard/Sidebar';
import NotificationsPopover from '../../../components/dashboard/NotificationsPopover';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '../../../components/ui/dialog';
import { logoutUser } from '../../../features/auth/authThunks';
import { useDispatch , useSelector } from 'react-redux';
import { toast } from '../../../hooks/use-toast';
import { fetchNotifications } from '../../../api/notificationsApi';
import globalWebSocketManager from '../../../services/globalWebSocketManager';

const Dashboard = () => {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user); 
  
  // Initialize WebSocket connections when Dashboard mounts
  useEffect(() => {
    if (user) {
      globalWebSocketManager.initialize();
    }

    // Cleanup: disconnect WebSocket when Dashboard unmounts
    return () => {
      globalWebSocketManager.disconnect();
    };
  }, [user]);

  useEffect(() => {
    const getNotifications = async () => {
      try {
        const data = await fetchNotifications();
        setNotifications(data);
      } catch {
        setNotifications([]);
      }
    };
    getNotifications();
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const handleMarkAllAsRead = () => {
    setNotifications(
      notifications.map(notification => ({ ...notification, read: true }))
    );
  };

  const handleSeeAllNotifications = () => {
    // console.log('Navigate to all notifications');
    
    // Implementation would navigate to a notifications page
  };

  const handleLogout = () => {
    setShowLogoutDialog(true);

  };

  const confirmLogout = async ()=>{
    try{
      await dispatch(logoutUser()).unwrap();
      toast({
        title:"Logout successfully",
        description:"You are always welcome",
        variant:"success"
      })
      // console.log("User log out")
      navigate('/auth')
    }catch {
      toast({
        title:"Logout Failed",
        description:"Somehting went wrong!!",
        variant:"error"
      })
      // console.log("logout failed")
    }finally{
      setShowLogoutDialog(false);
    }
  }



 

  return (
    <div className="min-h-screen bg-background">
      <Sidebar collapsed={sidebarCollapsed} onToggleCollapse={toggleSidebar} onLogout={handleLogout} />

      <main className={`transition-[margin] duration-200 ${sidebarCollapsed ? 'ml-[72px]' : 'ml-60'}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-2 border-b border-border bg-background/85 px-6 backdrop-blur">
          <NotificationsPopover
            notifications={notifications}
            onMarkAllAsRead={handleMarkAllAsRead}
            onSeeAllNotifications={handleSeeAllNotifications}
          />
        </header>
        <div className="px-6 py-8 lg:px-10">
          <Outlet />
        </div>
      </main>

      <Dialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Log out of Parley?</DialogTitle>
            <DialogDescription>You can sign back in any time.</DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-2 gap-2">
            <button type="button" onClick={() => setShowLogoutDialog(false)} className="btn-ghost">Cancel</button>
            <button type="button" onClick={confirmLogout} className="btn-ember">Log out</button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
