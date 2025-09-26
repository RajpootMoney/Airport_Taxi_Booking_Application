import { createContext, useContext, useEffect } from 'react';
import { io } from 'socket.io-client';
import { useToast } from '../components/ui/use-toast';
import { jwtDecode } from 'jwt-decode';
import { useAuth } from './AuthContext';

const socket = io('http://localhost:5000', { transports: ['websocket'] });

const SocketContext = createContext(socket);

export function SocketProvider({ children }) {
  const { toast } = useToast();
  const { token } = useAuth(); // ✅ Token from AuthContext

  useEffect(() => {
    if (!token) return;

    let decodedToken;
    try {
      decodedToken = jwtDecode(token);
    } catch (error) {
      console.error('Invalid token:', error);
      return;
    }

    const userId = decodedToken?.id;
    const userName = decodedToken?.name;

    if (!userId) {
      console.warn('No userId found in token');
      return;
    }

    console.log(`Joining room FE: ${userId} ${userName}`);

    // ✅ Ensure clean socket state before reconnecting
    socket.removeAllListeners();
    socket.emit('join', userId);

    const handleNotification = (data) => {
      console.log('Received notification:', data);
      toast.success(`📢 New Notification: ${data.message}`, {
        duration: 5000,
      });
    };

    socket.on('notification', handleNotification);

    return () => {
      console.log(`Leaving room FE: ${userId}`);
      socket.emit('leave', userId);
      socket.off('notification', handleNotification);
    };
  }, [token, toast]);

  return (
    <SocketContext.Provider value={socket}>{children}</SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);
