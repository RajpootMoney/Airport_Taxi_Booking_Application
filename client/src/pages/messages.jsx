import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { io } from 'socket.io-client';
import { useChat } from '../contexts/ChatContext';

const socket = io('http://localhost:5000');

const Messages = () => {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const endRef = useRef(null);
  const { setUnreadCount } = useChat();

  useEffect(() => {
    const fetchChats = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;

        const response = await axios.get(
          'http://localhost:5000/api/chat/user-inbox',
          {
            headers: { Authorization: token },
          }
        );

        setChats(response.data);
      } catch (error) {
        console.error('Error fetching chats:', error);
      }
    };

    fetchChats();
  }, []);

  useEffect(() => {
    if (!selectedChat) return;

    const fetchMessages = async () => {
      try {
        const token = sessionStorage.getItem('token');
        if (!token) return;

        const response = await axios.get(
          `http://localhost:5000/api/chat/messages/${selectedChat.bookingId}`,
          { headers: { Authorization: token } }
        );

        setMessages(response.data);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };

    socket.emit('joinChat', selectedChat.bookingId);
    fetchMessages();

    const messageListener = (message) => {
      setMessages((prevMessages) => {
        const isDuplicate = prevMessages.some((msg) => msg.id === message.id);
        if (!isDuplicate) return [...prevMessages, message];
        return prevMessages;
      });
    };

    socket.on('new-message', messageListener);

    return () => {
      socket.off('new-message', messageListener);
      socket.emit('leaveChat', selectedChat.bookingId);
    };
  }, [selectedChat]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim()) return;

    try {
      const token = sessionStorage.getItem('token');
      const response = await axios.post(
        'http://localhost:5000/api/booking/send',
        {
          bookingId: selectedChat.bookingId,
          content: newMessage,
        },
        {
          headers: { Authorization: token },
        }
      );

      setMessages((prevMessages) => [...prevMessages, response.data]);
      socket.emit('sendMessage', {
        ...response.data,
        room: selectedChat.bookingId,
      });
      setNewMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  return (
    <div className="flex h-screen bg-white font-poppins">
      {/* Left Sidebar - Conversations */}
      <section className="w-80 border-r bg-gray-50 flex flex-col h-full">
        <div className="p-4 border-b">
          <div className="relative">
            <input
              className="w-full px-4 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Search conversations..."
              type="search"
            />
            <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <h3 className="px-4 pt-4 pb-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Recent Conversations
          </h3>
          <ul className="divide-y divide-gray-200">
            {chats.length > 0 ? (
              chats.map((chat) => (
                <li
                  key={chat.id}
                  className={`cursor-pointer transition-colors duration-150 ${
                    selectedChat?.id === chat.id
                      ? 'bg-blue-50 border-l-4 border-blue-500'
                      : 'hover:bg-gray-100'
                  }`}
                  onClick={() => setSelectedChat(chat)}
                >
                  <div className="px-4 py-3">
                    <div className="flex justify-between items-center">
                      <h4
                        className={`text-sm font-medium ${
                          selectedChat?.id === chat.id
                            ? 'text-blue-600'
                            : 'text-gray-800'
                        }`}
                      >
                        {chat.name}
                      </h4>
                      <span className="text-xs text-gray-500">{chat.time}</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1 truncate">
                      {chat.lastMessage}
                    </p>
                  </div>
                </li>
              ))
            ) : (
              <li className="px-4 py-6 text-center text-sm text-gray-500">
                No conversations available
              </li>
            )}
          </ul>
        </div>

        {/* <div className="p-4 border-t bg-gray-50">
          <button className="flex items-center justify-center w-full px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2">
            <svg
              className="w-4 h-4 mr-2"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            New Conversation
          </button>
        </div> */}
      </section>

      {/* Main Content - Chat Area */}
      <main className="flex-1 flex flex-col bg-gray-50">
        {selectedChat ? (
          <>
            {/* Chat Header */}
            <header className="h-16 flex items-center justify-between px-6 bg-white border-b shadow-sm z-10">
              <div className="flex items-center">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                  {selectedChat.name.charAt(0)}
                </div>
                <div className="ml-3">
                  <h2 className="text-sm font-medium text-gray-900">
                    {selectedChat.name}
                  </h2>
                </div>
              </div>

              <div className="flex items-center space-x-3">
                <button className="text-gray-500 hover:text-gray-700">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </button>
                <button
                  className="text-gray-500 hover:text-gray-700"
                  onClick={() => setSelectedChat(null)}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>
            </header>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-6 rounded bg-gray-200">
              <div className="space-y-4">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${
                      msg.senderId === selectedChat.id
                        ? 'justify-start'
                        : 'justify-end'
                    }`}
                  >
                    <div
                      className={`max-w-md px-4 py-2 rounded-lg ${
                        msg.senderId === selectedChat.id
                          ? 'bg-white text-gray-800 shadow-sm'
                          : 'bg-blue-600 text-white'
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <p
                        className={`text-xs mt-1 text-right ${
                          msg.senderId === selectedChat.id
                            ? 'text-gray-500'
                            : 'text-blue-200'
                        }`}
                      >
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
                <div ref={endRef} />
              </div>
            </div>

            {/* Message Input */}
            <footer className="p-4 bg-white border-t rounded">
              <div className="flex items-center rounded-lg border border-gray-300 bg-white overflow-hidden">
                <button className="text-gray-500 p-2 hover:text-gray-700">
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"
                    />
                  </svg>
                </button>
                <input
                  className="flex-1 px-4 py-2 text-sm focus:outline-none"
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                />
                <button
                  className={`p-2 ${
                    newMessage.trim()
                      ? 'text-blue-600 hover:text-blue-700'
                      : 'text-gray-400'
                  }`}
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                    />
                  </svg>
                </button>
              </div>
            </footer>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="h-16 w-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
              <svg
                className="w-8 h-8 text-gray-500"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
            </div>
            <h2 className="text-xl font-medium text-gray-800 mb-2">
              Your messages
            </h2>
            <p className="text-gray-500 max-w-md mb-6">
              Select a conversation or start a new one to begin messaging
            </p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Messages;
