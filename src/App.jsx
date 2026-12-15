
import { BrowserRouter, Routes, Route, Navigate } from "react-router";

import MainLayout from "./components/layout/MainLayout";

import Dashboard from "./Pages/Dashboard";
import Validator from "./Pages/Validator";
import RegexBuilder from "./Pages/RegexBuilder";
import AutomataVisualizer from "./Pages/AutomataVisualizer";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route element={<MainLayout />}>

          <Route path="/" element={<Dashboard />} />

          <Route path="/validator" element={<Validator />} />

          <Route path="/builder" element={<RegexBuilder />} />

          <Route path="/visualizer" element={<AutomataVisualizer />} />

          <Route path="*" element={<Navigate to="/" replace />} />

        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;
