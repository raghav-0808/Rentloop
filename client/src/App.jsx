import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "./layouts/AppLayout.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import ExplorePage from "./pages/ExplorePage.jsx";
import HomePage from "./pages/HomePage.jsx";
import ListingFormPage from "./pages/ListingFormPage.jsx";
import MyListingsPage from "./pages/MyListingsPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProductPage from "./pages/ProductPage.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="products/:productId" element={<ProductPage />} />
          <Route path="my-listings" element={<ProtectedRoute><MyListingsPage /></ProtectedRoute>} />
          <Route path="listings/new" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
          <Route path="listings/:productId/edit" element={<ProtectedRoute><ListingFormPage /></ProtectedRoute>} />
          <Route path="login" element={<AuthPage mode="login" />} />
          <Route path="register" element={<AuthPage mode="register" />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
