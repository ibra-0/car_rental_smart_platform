import React, { Suspense, lazy, useEffect } from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import { LanguageProvider } from "./i18n";
import { Layout } from "./components/Layout";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { ErrorState } from "./components/Common";
import Home from "./pages/Home";
import "./styles.css";

const Catalog = lazy(() => import("./pages/Catalog"));
const Details = lazy(() => import("./pages/Details"));
const Booking = lazy(() => import("./pages/Booking"));
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Recommendations = lazy(() => import("./pages/Recommendations"));
const Search = lazy(() => import("./pages/Search"));
const Admin = lazy(() => import("./pages/Admin"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title =
      (pathname === "/"
        ? "A better way to drive"
        : pathname.split("/")[1].replace(/^./, (x) => x.toUpperCase())) +
      " | DriveRent";
  }, [pathname]);
  return null;
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AppProvider>
          <ScrollToTop />
          <Suspense
            fallback={
              <div className="loading" role="status">
                Loading…
              </div>
            }
          >
            <Routes>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/cars" element={<Catalog />} />
                <Route path="/cars/:id" element={<Details />} />
                <Route path="/search" element={<Search />} />
                <Route path="/recommendations" element={<Recommendations />} />
                <Route path="/login" element={<Auth />} />
                <Route path="/register" element={<Auth register />} />
                <Route
                  path="/booking/:carId"
                  element={
                    <ProtectedRoute>
                      <Booking />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requiredRole="admin">
                      <Admin />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<ErrorState />} />
              </Route>
            </Routes>
          </Suspense>
        </AppProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
