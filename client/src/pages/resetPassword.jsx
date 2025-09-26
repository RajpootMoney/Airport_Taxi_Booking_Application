import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card';

const ResetPassword = () => {
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const location = useLocation();
  const path = location.pathname; // "/reset-password/token=XXXXXXX"

  // Extract token using regex
  const tokenMatch = path.match(/token=([a-fA-F0-9]+)/);
  const token = tokenMatch ? tokenMatch[1] : null;

  const onSubmit = async (data) => {
    if (data.newPassword !== data.repeatPassword) {
      setMessage('Passwords do not match ❌');
      return;
    }

    if (!token) {
      setMessage('Invalid or missing token ❌');
      return;
    }

    setLoading(true);
    setMessage('');

    try {
      const response = await axios.post(
        `http://localhost:5000/api/users/reset-password/token=${token}`, // ✅ Token URL me add kiya
        { newPassword: data.newPassword }
      );

      if (response.status === 200) {
        setMessage('Password reset successful! ✅');
        setTimeout(() => {
          navigate('/login');
        }, 2000);
      }
    } catch (error) {
      setMessage(error.response?.data?.message || 'Reset failed ❌');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-100">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
      >
        <Card className="w-[380px] p-6 shadow-xl bg-white rounded-2xl">
          <CardHeader>
            <CardTitle className="text-center text-2xl font-semibold">
              Reset Password
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                type="password"
                placeholder="New Password"
                {...register('newPassword', { required: true, minLength: 6 })}
              />
              {errors.newPassword && (
                <p className="text-red-500 text-sm">
                  Password must be at least 6 characters
                </p>
              )}

              <Input
                type="password"
                placeholder="Repeat Password"
                {...register('repeatPassword', { required: true })}
              />
              {errors.repeatPassword && (
                <p className="text-red-500 text-sm">Please repeat password</p>
              )}

              <motion.div whileHover={{ scale: 1.05 }}>
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 transition-all"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Resetting...' : 'Reset Password'}
                </Button>
              </motion.div>
            </form>
            {message && (
              <p className="text-center mt-3 text-green-600">{message}</p>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
