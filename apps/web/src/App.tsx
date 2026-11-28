import { HashRouter, Route, Routes } from "react-router";
import { ThemeProvider } from "./lib/theme";
import { TopBar } from "./components/TopBar";
import { Home } from "./screens/Home";
import { FieldGuide } from "./screens/FieldGuide";
import { Building } from "./screens/Building";
import { Loom } from "./screens/loom/Loom";

export function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <div className="page">
          <TopBar />
          <main id="main">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/learn/*" element={<Building title="Primers" track="Learn" />} />
              <Route path="/guide" element={<FieldGuide />} />
              <Route path="/guide/:id" element={<FieldGuide />} />
              <Route path="/teach" element={<Building title="For teachers" track="Instructor mode" />} />
              <Route path="/play/loom" element={<Loom />} />
              <Route path="/play/loom/:level" element={<Loom />} />
              <Route path="/play/bench/*" element={<Building title="The Bias Bench" track="Mitigation" />} />
              <Route path="/play/lattice/*" element={<Building title="The Lattice" track="Correction" />} />
              <Route path="*" element={<Building title="Page not found" track="404" />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </ThemeProvider>
  );
}
