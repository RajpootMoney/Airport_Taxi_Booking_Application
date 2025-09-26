import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import { motion } from 'framer-motion';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogTitle } from '../components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/use-toast';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Checkbox } from '../components/ui/checkbox';
import { Label } from '../components/ui/label';

const Register = ({ open, setOpen }) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const password = watch('password'); // For password validation

  // API Call
  const onSubmit = async (data) => {
    setLoading(true);
    setMessage('');

    try {
      const response = await axios.post(
        'http://localhost:5000/api/users/register',
        data
      );
      toast.success('Registration successful!');
      navigate('/');
      setOpen(false);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Registration failed ❌');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTitle></DialogTitle>
      <DialogContent className="bg-white p-8 rounded-3xl font-sans shadow-xl max-w-md">
        <Card className="w-full border-0 shadow-none">
          <CardHeader className="pb-4 space-y-1">
            <CardTitle className="text-center text-3xl font-bold text-blue-600">
              Welcome to SkyMove
            </CardTitle>
            <p className="text-center text-gray-500 mt-2">
              Create your account to start your journey
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Full Name
                </Label>
                <Input
                  type="text"
                  placeholder="Full Name"
                  {...register('name', { required: 'Name is required' })}
                  className="mt-1 py-2 px-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.name && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.name.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Email
                </Label>
                <Input
                  type="email"
                  placeholder="Email"
                  {...register('email', { required: 'Email is required' })}
                  className="mt-1 py-2 px-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Phone Number
                </Label>
                <Input
                  type="tel"
                  placeholder="Phone Number"
                  {...register('mobileNumber', {
                    required: 'Phone number is required',
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: 'Enter a valid 10-digit phone number',
                    },
                  })}
                  className="mt-1 py-2 px-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.mobileNumber && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.mobileNumber.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Password
                </Label>
                <Input
                  type="password"
                  placeholder="Password"
                  {...register('password', {
                    required: 'Password is required',
                    minLength: {
                      value: 6,
                      message: 'Password must be at least 6 characters',
                    },
                  })}
                  className="mt-1 py-2 px-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.password && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <Label className="text-sm font-medium text-gray-700">
                  Confirm Password
                </Label>
                <Input
                  type="password"
                  placeholder="Confirm Password"
                  {...register('password2', {
                    required: 'Please confirm your password',
                    validate: (value) =>
                      value === password || 'Passwords do not match',
                  })}
                  className="mt-1 py-2 px-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                {errors.confirmPassword && (
                  <p className="text-red-500 text-sm mt-1">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <div className="flex items-center space-x-2 mt-2">
                <Checkbox
                  id="isDriver"
                  {...register('isDriver')}
                  className="w-4 h-4 text-blue-600"
                />
                <Label htmlFor="isDriver" className="text-sm text-gray-700">
                  Are you registering as a Driver?
                </Label>
              </div>

              <motion.div whileHover={{ scale: 1.02 }} className="pt-2">
                <Button
                  className="w-full bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 text-white font-semibold py-5 rounded-xl shadow-md transition duration-300"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? 'Registering...' : 'Register'}
                </Button>
              </motion.div>

              {message && (
                <p className="text-center mt-3 text-green-600 font-medium">
                  {message}
                </p>
              )}

              <div className="mt-4 text-center">
                <p className="text-gray-500">
                  Already have an account?{' '}
                  <a
                    onClick={() => setOpen(false)}
                    className="text-blue-600 hover:text-blue-800 font-medium cursor-pointer"
                  >
                    Sign in
                  </a>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      </DialogContent>
    </Dialog>
  );
};

export default Register;
