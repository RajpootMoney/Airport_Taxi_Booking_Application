import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

const Unauthorized = () => {
  const navigate = useNavigate();

  const handleBackToHome = () => {
    navigate('/dashboard'); // Adjust as needed
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-2xl shadow-lg max-w-md text-center">
        <AlertTriangle className="text-red-500 w-16 h-16 mx-auto mb-4" />
        <h1 className="text-3xl font-bold text-gray-800 mb-4">Access Denied</h1>
        <p className="text-gray-500 mb-6">
          You do not have permission to view this page. Please contact your
          administrator if you believe this is a mistake.
        </p>
        <Button
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleBackToHome}
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
};

export default Unauthorized;
