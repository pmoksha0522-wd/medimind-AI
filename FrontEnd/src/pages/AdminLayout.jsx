import { Outlet } from "react-router-dom";
import Navigation from "../components/Navigation";

export default function AdminLayout() {
  return (
    <div className="app-layout-with-nav">
      <Navigation />
      <main className="page-content-with-nav">
        <Outlet />
      </main>
    </div>
  );
}
