
import {
  ShieldCheck,
  LayoutDashboard,
  Code2,
  Workflow,
  Settings,
  X,
} from "lucide-react";

import { NavLink } from "react-router";

const menuItems = [
  { name: "Dashboard", path: "/", icon: LayoutDashboard },
  { name: "Regex Validator", path: "/validator", icon: ShieldCheck },
  { name: "Regex Builder", path: "/builder", icon: Code2 },
  { name: "Automata Visualizer", path: "/visualizer", icon: Workflow },
];

function Sidebar({ isOpen, onClose }) {
  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed lg:sticky top-0 left-0 z-50
          w-64 h-screen bg-[#171B2E] text-white
          flex flex-col p-5 shrink-0
          transition-transform duration-300
          ${isOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between mb-12">
          <div className="flex items-center gap-3">
            <div className="bg-violet-600 p-2.5 rounded-xl">
              <ShieldCheck size={25} />
            </div>

            <div>
              <h1 className="text-xl font-bold">RegexGuard</h1>
              <p className="text-[9px] text-gray-400 tracking-widest">
                SMART PATTERN VALIDATOR
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="lg:hidden text-gray-400 hover:text-white"
            aria-label="Close menu"
          >
            <X size={22} />
          </button>
        </div>

        <p className="text-xs text-gray-500 font-semibold mb-4 px-2">
          MAIN MENU
        </p>

        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition ${
                    isActive
                      ? "bg-violet-600 text-white"
                      : "text-gray-400 hover:bg-[#292D48] hover:text-white"
                  }`
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto border-t border-gray-700 pt-6">
          <button className="flex items-center gap-3 text-gray-400 px-3 text-sm">
            <Settings size={19} />
            Settings
          </button>

          <div className="flex items-center gap-3 mt-7">
            <div className="w-9 h-9 rounded-full bg-violet-600 flex items-center justify-center font-bold text-xs">
              RG
            </div>

            <div>
              <p className="text-sm font-semibold">Project Admin</p>
              <p className="text-xs text-gray-400">Student Account</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
