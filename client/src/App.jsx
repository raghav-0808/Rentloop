import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ListingFormPage from "./pages/ListingFormPage.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import AdminPage from "./pages/AdminPage.jsx";
import DisputesPage from "./pages/DisputesPage.jsx";
import InfoPage from "./pages/InfoPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import NotificationsPage from "./pages/NotificationsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import WishlistPage from "./pages/WishlistPage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="products/:productId" element={<ProductPage />} />
          <Route path="dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
          <Route path="rentals" element={<ProtectedRoute><BookingsPage /></ProtectedRoute>} />
          <Route path="requests" element={<ProtectedRoute><BookingsPage /></ProtectedRoute>} />
          <Route path="disputes" element={<ProtectedRoute><DisputesPage /></ProtectedRoute>} />
          <Route path="wishlist" element={<ProtectedRoute><WishlistPage /></ProtectedRoute>} />
          <Route path="notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="admin" element={<ProtectedRoute roles={["admin"]}><AdminPage /></ProtectedRoute>} />
          <Route path="my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
          <Route path="listings/new" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
          <Route path="listings/:productId/edit" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
          <Route path="about" element={<InfoPage />} />
          <Route path="contact" element={<InfoPage />} />
          <Route path="how-it-works" element={<InfoPage />} />
          <Route path="faq" element={<InfoPage />} />
          <Route path="privacy" element={<InfoPage />} />
          <Route path="terms" element={<InfoPage />} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
