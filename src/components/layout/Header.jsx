
import { Bell, Search, Menu } from "lucide-react";
import { useLocation } from "react-router";

function Header({ onMenuClick }) {
  const location = useLocation();

  const titles = {
    "/": "Dashboard",
    "/validator": "Regex Validator",
    "/builder": "Regex Builder",
    "/visualizer": "Automata Visualizer",
  };

  return (
    <header className="h-[68px] sm:h-[75px] bg-white border-b border-gray-200 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-30">

      <div className="flex items-center gap-3 min-w-0">

        <button
          onClick={onMenuClick}
          className="lg:hidden text-gray-600 hover:text-violet-600"
          aria-label="Open navigation"
        >
          <Menu size={23} />
        </button>

        <span className="hidden sm:block text-gray-400 text-sm">
          Workspace /
        </span>

        <span className="text-sm font-semibold text-gray-800 truncate">
          {titles[location.pathname] || "Dashboard"}
        </span>

      </div>

      <div className="flex items-center gap-3 sm:gap-6">

        <div className="hidden md:flex items-center gap-2 border rounded-lg px-3 py-2 text-gray-400">
          <Search size={17} />
          <span className="text-xs">Search...</span>
        </div>

        <button className="text-gray-500">
          <Bell size={20} />
        </button>

        <div className="w-9 h-9 shrink-0 bg-violet-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
          RG
        </div>

      </div>
    </header>
  );
}

export default Header;
