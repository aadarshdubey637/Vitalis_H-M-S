import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import HospitalDetail from './pages/HospitalDetail';
import DoctorProfile from './pages/DoctorProfile';
import Chatbot from './pages/Chatbot';
import SymptomChecker from './pages/SymptomChecker';
import Login from './pages/Login';
import Signup from './pages/Signup';
import RegisterHospital from './pages/RegisterHospital';
import HospitalDashboard from './pages/HospitalDashboard';
import DoctorLogin from './pages/DoctorLogin';
import DoctorSignup from './pages/DoctorSignup';
import DoctorDashboard from './pages/DoctorDashboard';
import AdminDashboard from './pages/AdminDashboard';
import BookingDetails from './pages/BookingDetails';
import UserDashboard from './pages/UserDashboard';
import HospitalsList from './pages/HospitalsList';
import Bookings from './pages/Bookings';
import Dashboard from './pages/Dashboard';
import Hospitals from './pages/Hospitals';
import Book from './pages/Book';
import Doctors from './pages/Doctors';

function App() {
  return (
    <LanguageProvider>
      <Router>
        <div className="d-flex flex-column min-vh-100">
          <Navbar />
          <main className="flex-shrink-0">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/hospitals" element={<HospitalsList />} />
              <Route path="/hospital/:id" element={<HospitalDetail />} />
              <Route path="/doctors" element={<Doctors />} />
              <Route path="/doctor/:doctorId" element={<DoctorProfile />} />
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/book" element={<Book />} />
              <Route path="/bookings" element={<BookingDetails />} />
              <Route path="/chatbot" element={<Chatbot />} />
              <Route path="/symptom-checker" element={<SymptomChecker />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
              <Route path="/register-hospital" element={<RegisterHospital />} />
              <Route path="/hospital-status/:licenseNumber" element={<HospitalDashboard />} />
              <Route path="/doctor/login" element={<DoctorLogin />} />
              <Route path="/doctor/signup" element={<DoctorSignup />} />
              <Route path="/doctor/dashboard" element={<DoctorDashboard />} />
              <Route path="/my-bookings" element={<Bookings />} />
              <Route path="/all-hospitals" element={<Hospitals />} />
              <Route path="/user-dashboard-alt" element={<Dashboard />} />
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              {/* Add more routes here as we convert more pages */}
              <Route path="*" element={<Home />} /> 
            </Routes>
          </main>
          <Footer />
        </div>
      </Router>
    </LanguageProvider>
  );
}

export default App;
