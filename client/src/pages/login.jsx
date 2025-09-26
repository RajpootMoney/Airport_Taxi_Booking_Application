import { useState } from 'react';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import Register from '../pages/register';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useAuth } from '../contexts/AuthContext';
import { jwtDecode } from 'jwt-decode';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '../components/ui/dialog';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../components/ui/use-toast';

const Login = ({ open, setOpen }) => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotMessage, setForgotMessage] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [openRegister, setOpenRegister] = useState(false);

  // Login API Call
  const onSubmit = async (data) => {
    setLoading(true);
    setMessage('');

    try {
      const response = await axios.post(
        'http://localhost:5000/api/users/login',
        data
      );
      login(response.data.token);
      toast.success('Login Success!');
      sessionStorage.setItem('token', response.data.token);
      const decodedToken = jwtDecode(response.data.token);
      if (decodedToken.role === 'ADMIN') {
        navigate('/jobs');
      } else if (decodedToken.role === 'DRIVER') {
        navigate('/open-jobs');
      } else {
        navigate('/dashboard');
      }
      setOpen(false);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Login failed ❌');
    } finally {
      setLoading(false);
    }
  };

  // Forgot Password API Call
  const handleForgotPassword = async () => {
    setLoading(true);
    setForgotMessage('');

    if (!forgotPasswordEmail) {
      setForgotMessage('Please enter your email.');
      setLoading(false);
      return;
    }

    try {
      await axios.post('http://localhost:5000/api/users/forgot-password', {
        email: forgotPasswordEmail,
      });
      setForgotMessage('Password reset link sent! ✅');
    } catch (error) {
      setForgotMessage(
        error.response?.data?.message || 'Error sending email ❌'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Dialog open={open && !openRegister} onOpenChange={setOpen}>
        <DialogTitle></DialogTitle>
        <DialogContent className="bg-white p-8 rounded-3xl font-sans shadow-xl max-w-md">
          <Card className="w-full border-0 shadow-none">
            <CardHeader className="pb-4">
              <CardTitle className="text-center text-3xl font-bold text-indigo-600">
                Welcome Back to SkyMove
              </CardTitle>
              <p className="text-center text-gray-500 mt-2">
                Sign in to continue your journey
              </p>
            </CardHeader>
            <CardContent>
              {showForgotPassword ? (
                <div className="space-y-4">
                  <h2 className="text-center text-xl font-semibold mb-4 text-gray-700">
                    Forgot Password
                  </h2>
                  <div className="relative">
                    <Input
                      type="email"
                      placeholder="Enter your email"
                      value={forgotPasswordEmail}
                      onChange={(e) => setForgotPasswordEmail(e.target.value)}
                      className="py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full"
                    />
                  </div>
                  <Button
                    className="w-full mt-4 bg-indigo-500 hover:bg-indigo-600 text-white py-6 rounded-xl transition duration-300 font-medium"
                    onClick={handleForgotPassword}
                    disabled={loading}
                  >
                    {loading ? 'Sending...' : 'Send Reset Link'}
                  </Button>
                  {forgotMessage && (
                    <p className="mt-3 text-center text-green-600 font-medium">
                      {forgotMessage}
                    </p>
                  )}
                  <Button
                    className="w-full mt-2 text-indigo-500 hover:text-indigo-600 bg-transparent hover:bg-gray-50 py-3"
                    onClick={() => setShowForgotPassword(false)}
                  >
                    Back to Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div className="space-y-4">
                    <div className="relative">
                      <Input
                        type="email"
                        placeholder="Email Address"
                        {...register('email', {
                          required: 'Email is required',
                        })}
                        className="py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full"
                      />
                      {errors.email && (
                        <p className="text-red-500 text-sm mt-1">
                          Email is required
                        </p>
                      )}
                    </div>

                    <div className="relative">
                      <Input
                        type="password"
                        placeholder="Password"
                        {...register('password', {
                          required: 'Password is required',
                        })}
                        className="py-3 px-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 w-full"
                      />
                      {errors.password && (
                        <p className="text-red-500 text-sm mt-1">
                          Password is required
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-2">
                    <Button
                      className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 hover:from-indigo-600 hover:to-purple-600 text-white font-semibold py-6 rounded-xl shadow-md transition duration-300"
                      type="submit"
                      disabled={loading}
                    >
                      {loading ? 'Logging in...' : 'Login'}
                    </Button>
                  </div>

                  {message && (
                    <p className="text-center mt-3 text-green-600 font-medium">
                      {message}
                    </p>
                  )}
                </form>
              )}

              {!showForgotPassword && (
                <div className="mt-6">
                  <Button
                    className="w-full text-indigo-500 hover:text-indigo-600 bg-transparent hover:bg-gray-50 py-3"
                    onClick={() => setShowForgotPassword(true)}
                  >
                    Forgot Password?
                  </Button>

                  <div className="mt-6 text-center">
                    <p className="text-gray-500">
                      Don't have an account?{' '}
                      <a
                        onClick={() => {
                          setOpenRegister(true);
                          //   setOpen(false);
                        }}
                        className="text-indigo-600 hover:text-indigo-800 font-medium"
                      >
                        Sign up
                      </a>
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </DialogContent>
      </Dialog>
      {openRegister && (
        <Register open={openRegister} setOpen={setOpenRegister} />
      )}
    </div>
  );
};

export default Login;
