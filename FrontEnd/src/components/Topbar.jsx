
import React from "react";
import { Bell, Search } from "lucide-react";

function Topbar() {
  return (
    <header className="topbar">
      <div>
        <h2>Welcome to MediMind AI</h2>
        <p>Your personal healthcare dashboard</p>
      </div>

      <div className="topbar-actions">
        <Search size={20} />
        <Bell size={20} />
      </div>
    </header>
  );
}

export default Topbar;
