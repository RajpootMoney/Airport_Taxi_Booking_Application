import { useState } from 'react';
import Login from './login';

export default function Home() {
  const [openLogin, setOpenLogin] = useState(false);
  return (
    <div className="min-h-screen bg-gradient-to-r from-blue-500 to-green-400 text-white font-poppins flex flex-col">
      {/* Navbar */}
      <header className="py-6 px-12 flex justify-between items-center">
        <h1 className="text-4xl font-bold tracking-wide">SkyMove</h1>
        <nav className="space-x-6">
          <a href="#services" className="hover:text-gray-200">
            Services
          </a>
          <a href="#about" className="hover:text-gray-200">
            About
          </a>
          <a href="#contact" className="hover:text-gray-200">
            Contact
          </a>
          <a
            onClick={() => setOpenLogin(true)}
            className="bg-white text-blue-500 px-6 py-2 rounded-full hover:bg-gray-200"
          >
            Login
          </a>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center text-center flex-1 px-6">
        <h2 className="text-5xl font-extrabold leading-tight mb-4">
          Ride with Comfort and Convenience
        </h2>
        <p className="text-lg mb-8">
          Your reliable taxi booking service is just a few clicks away.
        </p>
        <a
          href="/register"
          className="bg-yellow-400 mb-4 text-blue-900 px-8 py-3 rounded-full text-xl font-bold hover:bg-yellow-300 transition"
        >
          Book a Ride
        </a>
      </section>

      {/* Features Section */}
      <section id="services" className="py-20 bg-white text-gray-800">
        <h3 className="text-4xl font-bold text-center mb-12">
          Why Choose SkyMove?
        </h3>
        <div className="grid md:grid-cols-3 gap-12 max-w-6xl mx-auto px-6">
          {[
            {
              title: 'Fast and Reliable',
              desc: 'Reach your destination on time with our reliable drivers.',
            },
            {
              title: 'Safe Rides',
              desc: 'Verified drivers ensure your safety on every ride.',
            },
            {
              title: 'Affordable Fares',
              desc: 'Enjoy budget-friendly rides without compromising on quality.',
            },
          ].map((item, index) => (
            <div
              key={index}
              className="p-8 border rounded-xl shadow-lg hover:shadow-2xl transition"
            >
              <h4 className="text-2xl font-bold mb-4">{item.title}</h4>
              <p>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-blue-50 text-gray-800">
        <div className="max-w-5xl mx-auto text-center px-6">
          <h3 className="text-4xl font-bold mb-8">About SkyMove</h3>
          <p className="text-lg">
            SkyMove is committed to providing seamless, reliable, and safe
            transportation solutions. Our app connects riders with professional
            drivers, ensuring a hassle-free travel experience every time.
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8">
        <div className="max-w-6xl mx-auto flex justify-between px-6">
          <p>&copy; 2025 SkyMove. All Rights Reserved.</p>
          <nav className="space-x-6">
            <a href="#services" className="hover:text-gray-400">
              Services
            </a>
            <a href="#about" className="hover:text-gray-400">
              About
            </a>
            <a href="#contact" className="hover:text-gray-400">
              Contact
            </a>
          </nav>
        </div>
      </footer>
      {/* Login Popup */}
      {openLogin && <Login open={openLogin} setOpen={setOpenLogin} />}
    </div>
  );
}
