import {
  Code2,
  Workflow,
  Activity,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

import { Link } from "react-router";

import StatCard from "../components/common/StatCard";

function Dashboard() {
  return (
    <div className="space-y-8">

      {/* Welcome */}
      <section className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">

        <div>
          <p className="text-xs font-bold tracking-widest text-violet-600">
            AUTOMATA THEORY PROJECT
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold text-gray-800 mt-2">
            Welcome to RegexGuard
          </h1>

          <p className="text-sm text-gray-500 mt-2">
            Build patterns, validate strings and explore finite automata.
          </p>
        </div>

        <div className="bg-green-100 text-green-700 rounded-full px-4 py-2 text-xs font-semibold">
          ● System Ready
        </div>

      </section>

      {/* Statistics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

        <StatCard
          title="Pattern Types"
          value="05"
          description="Built-in and custom patterns"
          icon={Code2}
          color="bg-violet-100 text-violet-600"
        />

        <StatCard
          title="Automata Models"
          value="01"
          description="DFA"
          icon={Workflow}
          color="bg-blue-100 text-blue-600"
        />

        <StatCard
          title="Validation Engine"
          value="Ready"
          description="Initial pattern testing"
          icon={Activity}
          color="bg-green-100 text-green-600"
        />

      </section>

      {/* Main Features */}
      <section>
        <h2 className="text-lg font-bold text-gray-800 mb-5">
          Explore Features
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

          <FeatureCard
            icon={ShieldCheck}
            title="Regex Validator"
            description="Test email, phone, password and custom patterns."
            link="/validator"
          />

          <FeatureCard
            icon={Code2}
            title="Regex Builder"
            description="Create and test your own regular expressions."
            link="/builder"
          />

          <FeatureCard
            icon={Workflow}
            title="Automata Visualizer"
            description="Explore DFA state transition diagrams."
            link="/visualizer"
          />

          <FeatureCard
            icon={Activity}
            title="String Simulator"
            description="Understand how input strings move between states."
            link="/visualizer"
          />

        </div>
      </section>

      <div className="bg-violet-50 border border-violet-100 rounded-xl p-5 flex gap-3 items-center">
        <ShieldCheck className="text-violet-600" size={24} />

        <p className="text-sm text-gray-600">
          RegexGuard – A Regular Expression and Finite Automata Learning Tool.
        </p>
      </div>

    </div>
  );
}

function FeatureCard({ icon: Icon, title, description, link }) {
  return (
    <Link
      to={link}
      className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 hover:border-violet-400 hover:shadow-md transition group"
    >
      <div className="w-11 h-11 rounded-xl bg-violet-100 text-violet-600 flex items-center justify-center">
        <Icon size={22} />
      </div>

      <h3 className="font-bold text-gray-800 mt-4">
        {title}
      </h3>

      <p className="text-sm text-gray-500 mt-2">
        {description}
      </p>

      <div className="flex items-center gap-2 text-violet-600 text-sm font-semibold mt-5">
        Explore Feature
        <ArrowRight size={16} className="group-hover:translate-x-1 transition" />
      </div>
    </Link>
  );
}
export default Dashboard;
