import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { X } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { io } from 'socket.io-client';
import { useChat } from '../contexts/ChatContext';
const env = import.meta.env;

const socket = io(env.VITE_WEBSOCKET_BASE_URL);

const ChatSlider = ({ chat, onClose }) => {
  const { setUnreadCount } = useChat();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const endRef = useRef(null);

  const token = sessionStorage.getItem('token');
  if (!token) {
    console.error('No token found');
    return;
  }

  const fetchMessages = async () => {
    debugger;
    try {
      const response = await axios.get(
        `${env.VITE_BASE_URL}/chat/messages/${chat.bookingId}`,
        {
          headers: {
            Authorization: token,
          },
        }
      );

      setMessages(response.data);
    } catch (error) {
      console.error('Error fetching messages:', error);
    }
  };

  useEffect(() => {
    socket.emit('joinChat', chat.bookingId); // ✅ Prefix added

    fetchMessages();

    const messageListener = (message) => {
      setMessages((prevMessages) => {
        const isDuplicate = prevMessages.some((msg) => msg.id === message.id);

        if (!isDuplicate) {
          console.log('Received Message:', message);
          setUnreadCount((count) => count);
          return [...prevMessages, message];
        }
        return prevMessages;
      });
    };

    socket.on('new-message', messageListener);

    return () => {
      socket.off('new-message', messageListener);
      socket.emit('leaveChat', chat.bookingId); // ✅ Prefix added on leave
    };
  }, [chat.bookingId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const token = sessionStorage.getItem('token');
      const response = await axios.post(
        `${env.VITE_BASE_URL}/booking/send`,
        {
          bookingId: chat.bookingId,
          content: newMessage,
        },
        {
          headers: {
            Authorization: token,
          },
        }
      );

      setMessages((prevMessages) => [...prevMessages, response.data]);
      socket.emit('sendMessage', {
        ...response.data,
        room: chat.bookingId,
      }); // ✅ Room added in message
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  return (
    <div className="fixed right-0 top-0 w-[calc(20rem*1.2)] h-full bg-white shadow-lg border-l p-4 flex flex-col">
      {/* Header with Sea Green Gradient */}
      <div className="flex justify-between items-center pb-3 border-b bg-gradient-to-r from-green-400 to-teal-500 text-white p-3 rounded-t-lg">
        <p className="text-lg font-semibold">{chat.name}</p>
        <X className="cursor-pointer" onClick={onClose} />
      </div>

      {/* Messages List */}
      <ScrollArea className="flex-1 my-3 p-2">
        <div className="flex flex-col space-y-3">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded-xl max-w-[80%] shadow-md ${
                msg.senderId === chat.id
                  ? 'bg-blue-100 text-gray-800 self-start'
                  : 'bg-green-500 text-white self-end'
              }`}
            >
              <p className="text-sm">{msg.content}</p>
              <p className="text-xs text-right">
                {new Date(msg.createdAt).toLocaleTimeString()}
              </p>
            </div>
          ))}
          {/* ✅ Automatic Scroll Reference */}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      {/* Message Input with Rounded Design */}
      <div className="flex gap-2 items-center">
        <Input
          className="flex-1 border-gray-300 focus:ring-green-500 rounded-full px-4 py-2"
          placeholder="Type a message..."
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
        />
        <Button
          className="bg-gradient-to-r from-green-400 to-teal-500 text-white rounded-full px-5 py-2"
          onClick={handleSendMessage}
        >
          Send
        </Button>
      </div>
    </div>
  );
};

export default ChatSlider;
