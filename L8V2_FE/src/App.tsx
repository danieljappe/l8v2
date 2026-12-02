import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Events from './pages/Events';
import Gallery from './pages/Gallery';
import AboutUs from './pages/AboutUs';
import Contact from './pages/Contact';
import BookingHome from './pages/BookingHome';
import BookingAbout from './pages/BookingAbout';
import BookingArtists from './pages/BookingArtists';
import ArtistPage from './pages/ArtistPage';
import Admin from './pages/Admin';
import Login from './pages/Login';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Header from './components/Header';
import PlatformRouter from './components/PlatformRouter';
import ScrollToTop from './components/ScrollToTop';
import { useAuth } from './hooks/useAuth';
import Footer from './components/Footer';
import ConsentBanner from './consent/ConsentBanner';
import { AuthProvider } from './contexts/AuthContext';
import { BOOKING_ENABLED } from './config/features';

function PrivateRoute({ children }: { children: JSX.Element }) {
  const { isAuthenticated, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }
  
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

const AppContent = () => {
  const location = useLocation();
  const isAdminPage = location.pathname === '/admin';
  const isLoginPage = location.pathname === '/login';
  const isBookingPage = BOOKING_ENABLED && location.pathname.startsWith('/booking');

  return (
    <div className="relative min-h-screen">
      {!isAdminPage && !isLoginPage && (
        <div className={`fixed inset-0 bg-gradient-to-br -z-10 ${
          isBookingPage 
            ? 'from-booking-dark via-booking-dark to-booking-teal-dark'
            : 'from-l8-dark via-l8-blue-dark to-l8-blue'
        }`} />
      )}
      <div className="relative z-10">
        {!isAdminPage && !isLoginPage && <Header />}
        <main>
          <Routes>
            {/* With Booking on, / is the platform-choice screen (PlatformRouter
                intercepts before these routes). With it off there is nothing to
                choose, so / redirects to the canonical home rather than
                rendering Home at two URLs. */}
            <Route
              path="/"
              element={BOOKING_ENABLED ? <Home /> : <Navigate to="/home" replace />}
            />
            <Route path="/home" element={<Home />} />
            <Route path="/events" element={<Events />} />
            {/* Event detail pages were retired with the site simplification;
                keep shared links working by sending them to the events page. */}
            <Route path="/events/:eventName" element={<Navigate to="/events" replace />} />
            <Route path="/gallery" element={<Gallery />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/artists" element={<Navigate to="/home" replace />} />
            <Route path="/privatlivspolitik" element={<PrivacyPolicy />} />
            {BOOKING_ENABLED && (
              <>
                <Route path="/booking" element={<BookingHome />} />
                <Route path="/booking/artists" element={<BookingArtists />} />
                <Route path="/booking/artists/:artistName" element={<ArtistPage />} />
                <Route path="/booking/about" element={<BookingAbout />} />
                <Route path="/booking/contact" element={<Contact />} />
              </>
            )}
            {/* Keep previously-shared and still-indexed booking links alive
                instead of dropping them onto a blank page. */}
            {!BOOKING_ENABLED && (
              <Route path="/booking/*" element={<Navigate to="/home" replace />} />
            )}
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={<PrivateRoute><Admin /></PrivateRoute>} />
          </Routes>
        </main>
        {!isAdminPage && !isLoginPage && <Footer />}
      </div>
    </div>
  );
};

const App = () => {
  return (
    <Router>
      {/* First in DOM order so keyboard users reach it on their first Tab, and
          outside PlatformRouter so it also shows on the platform-choice screen. */}
      <ConsentBanner />
      <AuthProvider>
        <PlatformRouter>
          <ScrollToTop />
          <AppContent />
        </PlatformRouter>
      </AuthProvider>
    </Router>
  );
};

export default App;