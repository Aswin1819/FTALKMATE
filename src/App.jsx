import { Suspense } from 'react';
import { BrowserRouter as Router, Routes } from 'react-router-dom'
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import store, { persistor } from './store/index';
import { Toaster } from './components/ui/toaster';
import AuthProvider from './components/routes/AuthProvider'
import userRoutes from './routes/userRoutes';
import adminRoutes from './routes/adminRoutes';
import { LogoMark } from './components/brand/Logo';
import ThemeByRoute from './components/routes/ThemeByRoute';

// Separate component that uses Redux hooks
const AppContent = () => {
  return (
    <Router>
      <AuthProvider>
        <ThemeByRoute />
        <Suspense fallback={<div className="grid min-h-screen place-items-center"><LogoMark className="h-10 w-10 animate-pulse" /></div>}>
          <Routes>
            {userRoutes}
            {adminRoutes}
          </Routes>
        </Suspense>
        <Toaster />
      </AuthProvider>
    </Router>
  );
};

const App = () => {
  return (
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <AppContent />
      </PersistGate>
    </Provider>
  );
};

export default App;