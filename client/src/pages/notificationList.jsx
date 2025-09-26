import { useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bell } from 'lucide-react';
import { jwtDecode } from 'jwt-decode';
import axios from 'axios';
import { format } from 'date-fns';

// ✅ Socket Setup
const socket = io('http://localhost:5000', { transports: ['websocket'] });

export default function NotificationList() {
  const [notifications, setNotifications] = useState([]);
  const endRef = useRef(null);

  // ✅ Get Token and Decode User ID
  const token = sessionStorage.getItem('token');
  if (!token) return <p>Loading...</p>;

  const decodedToken = jwtDecode(token);
  const userId = decodedToken.id;

  // ✅ Function to Fetch Old Notifications
  const fetchNotifications = async () => {
    try {
      const res = await axios.get(
        'http://localhost:5000/api/notifications/get-user-notification',
        {
          headers: { Authorization: token }, // Attach Token
        }
      );

      if (res.status === 200) {
        setNotifications(res.data); // ✅ API Response Array Set Karo
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  useEffect(() => {
    if (userId) {
      console.log(`Joining room: ${userId}`);
      socket.emit('join', userId); // ✅ User ko join karwana zaroori hai
    }

    // ✅ Fetch Old Notifications on Mount
    fetchNotifications();

    // ✅ Realtime Notification Listener
    socket.on('notification', (data) => {
      console.log('Received notification:', data);
      setNotifications((prev) => [data, ...prev]); // ✅ Nayi Notification Add Karo
    });

    return () => {
      socket.off('notification');
    };
  }, [userId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [notifications]);

  return (
    <div className="flex justify-center p-6">
      <ul className="flex flex-col bg-gray-300 p-4">
        <li className="mb-2 flex flex-row border-gray-400">
          <div className="flex flex-1 transform cursor-pointer items-center rounded-md bg-gray-200 p-4 transition duration-500 ease-in-out select-none hover:-translate-y-1 hover:shadow-lg">
            <div className="mr-4 flex h-10 w-10 flex-col items-center justify-center rounded-md bg-gray-300">
              ?
            </div>
            <div className="mr-16 flex-1 pl-1">
              <div className="font-medium">Cup of water</div>
              <div className="text-sm text-gray-600">200ml</div>
            </div>
            <div className="text-xs text-gray-600">6:00 AM</div>
          </div>
        </li>
      </ul>

      <Card className="w-full max-w-4xl shadow-lg border rounded-xl">
        <CardHeader className="bg-gray-100 rounded-t-xl p-4">
          <div className="flex items-center gap-2 text-xl font-semibold text-gray-700">
            <Bell className="text-yellow-500" /> Notifications
          </div>
        </CardHeader>

        <CardContent className="p-6">
          <ScrollArea className="h-80 overflow-auto border border-gray-200 p-4 rounded-lg bg-gray-50">
            {notifications.length > 0 ? (
              notifications.map((note, index) => (
                <div
                  key={index}
                  className="bg-white p-4 rounded-lg shadow-sm mb-3 border border-gray-200 flex justify-between items-center w-full"
                >
                  <div className="w-full">
                    <p className="text-gray-700 text-sm">{note.message}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      {format(
                        new Date(note?.createdAt),
                        'dd MMM yyyy, hh:mm a'
                      )}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-gray-500 text-center">No notifications yet.</p>
            )}
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
