import { createContext, useContext, useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext();
const socket = io('http://localhost:5000', { transports: ['websocket'] });

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(sessionStorage.getItem('token') || null);

  useEffect(() => {
    const syncToken = () => {
      setToken(sessionStorage.getItem('token'));
    };

    window.addEventListener('storage', syncToken);
    return () => window.removeEventListener('storage', syncToken);
  }, []);

  const login = (newToken) => {
    sessionStorage.setItem('token', newToken);
    setToken(newToken);

    // ✅ Ensure clean socket state before reconnecting
    socket.removeAllListeners();
    socket.connect();
    console.log('Socket connected on login');
  };

  const logout = () => {
    if (token) {
      const decodedToken = jwtDecode(token);
      const userId = decodedToken?.id;
      socket.emit('leave', userId);
    }

    sessionStorage.removeItem('token');
    setToken(null);

    socket.removeAllListeners(); // ✅ Ensure all listeners are removed
    socket.disconnect(); // ✅ Close socket connection
  };

  return (
    <AuthContext.Provider value={{ token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  return useContext(AuthContext);
};
