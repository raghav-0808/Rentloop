import { Outlet } from "react-router-dom";
import Footer from "../components/common/Footer.jsx";
import Navbar from "../components/navigation/Navbar.jsx";

export default function AppLayout() {
  return (
    <div className="rl-shell">
      <Navbar />
      <main className="rl-main">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
