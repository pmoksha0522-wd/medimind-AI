import { Outlet } from "react-router-dom";

export default function DoctorLayout() {
  return (
    <main className="page-content">
      <Outlet />
    </main>
  );
}
