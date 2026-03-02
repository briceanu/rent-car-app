import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Layout from './components/Layout';
import { useTokenRefresh } from './hooks/useTokenRefresh';
import Home from './pages/Home';
import Cars from './pages/Cars';
import CarRental from './pages/CarRental';
import Contact from './pages/Contact';
import Login from './pages/Login';
import Register from './pages/Register';
import Update from './pages/Update';
import Admin from './pages/Admin';
import Account from './pages/Account';
import ActiveReservations from './pages/ActiveReservations';
import AdminReservations from './pages/AdminReservations';
import ManageFleet from './pages/ManageFleet';
import Booking from './pages/Booking';

function App() {
  useTokenRefresh();

  return (
    <Router>
      <ToastContainer position="top-right" autoClose={4000} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="cars" element={<Cars />} />
          <Route path="car-rental" element={<CarRental />} />
          <Route path="contact" element={<Contact />} />
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="account" element={<Account />} />
          <Route path="update" element={<Update />} />
          <Route path="admin" element={<Admin />} />
          <Route path="manage-fleet" element={<ManageFleet />} />
          <Route path="admin-reservations" element={<AdminReservations />} />
          <Route path="active-reservations" element={<ActiveReservations />} />
          <Route path="booking" element={<Booking />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;
