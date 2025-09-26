import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Login from './pages/login';
import Register from './pages/register';
import ResetPassword from './pages/resetPassword';
import Dashboard from './pages/dashboard';
import ProtectedRoute from './components/ProtectedRoute';
import BookingHistory from './pages/bookingHistory';
import Jobs from './pages/jobs';
import NotificationList from './pages/notificationList';
import ToastProvider from './components/ui/toast';
import { SocketProvider } from './contexts/SocketProvider';
import Messages from './pages/messages';
import DriverJobs from './pages/driverJobs';
import { ChatProvider } from './contexts/ChatContext';
import RoleProtectedRoute from './components/RoleProtectedRoute';
import Unauthorized from './pages/unauthorized';
import Home from './pages/Home';

function App() {
  return (
    <SocketProvider>
      <ToastProvider />
      <ChatProvider>
        <Router>
          <Layout>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/unauthorized" element={<Unauthorized />} />
              <Route
                path="/reset-password/:token"
                element={<ResetPassword />}
              />
              <Route element={<ProtectedRoute />}>
                <Route path="/notifications" element={<NotificationList />} />
                <Route path="/messages" element={<Messages />} />
              </Route>

              <Route element={<RoleProtectedRoute allowedRoles={['ADMIN']} />}>
                <Route path="/jobs" element={<Jobs />} />
              </Route>
              <Route
                element={<RoleProtectedRoute allowedRoles={['CUSTOMER']} />}
              >
                <Route path="/booking-history" element={<BookingHistory />} />
                <Route path="/dashboard" element={<Dashboard />} />
              </Route>
              <Route element={<RoleProtectedRoute allowedRoles={['DRIVER']} />}>
                <Route path="/open-jobs" element={<DriverJobs />} />
              </Route>

              <Route path="/" element={<Home />} />
            </Routes>
          </Layout>
        </Router>
      </ChatProvider>
    </SocketProvider>
  );
}

export default App;
