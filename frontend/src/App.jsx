import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { BrowserRouter, Link, Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import FeaturesPage from "./pages/FeaturesPage";
import GoogleAuthSuccessPage from "./pages/GoogleAuthSuccessPage";
import LoginPage from "./pages/LoginPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ProfilePage from "./pages/ProfilePage";
import TripDetailsPage from "./pages/TripDetailsPage";
import TripsPage from "./pages/TripsPage";

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/auth/google/success" element={<GoogleAuthSuccessPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/trips/:id" element={<TripDetailsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          <Route
            path="*"
            element={
              <main className="grid min-h-[calc(100vh-120px)] place-items-center px-4">
                <div className="max-w-sm rounded-2xl border border-line bg-surface p-8 text-center">
                  <p className="text-xs font-semibold uppercase tracking-[0.09em] text-muted">404</p>
                  <h1 className="mt-2 font-display text-3xl font-medium text-ink">Page not found</h1>
                  <p className="mt-2 text-sm text-muted">
                    This route doesn’t exist. Head back to explore open trips.
                  </p>
                  <Link
                    to="/"
                    className="mt-6 inline-flex h-11 items-center rounded-[10px] bg-alpine px-5 text-sm font-semibold text-white transition hover:bg-alpine-hover"
                  >
                    Go home
                  </Link>
                </div>
              </main>
            }
          />
        </Routes>
      </motion.div>
    </AnimatePresence>
  );
}

function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <div className="min-h-screen bg-paper text-ink pb-20 md:pb-0">
          <Navbar />
          <AnimatedRoutes />
        </div>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
