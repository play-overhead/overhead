import { HashRouter, Route, Routes } from "react-router";
import { ThemeProvider } from "./lib/theme";
import { TopBar } from "./components/TopBar";
import { Home } from "./screens/Home";
import { FieldGuide } from "./screens/FieldGuide";
import { Building } from "./screens/Building";
import { Loom } from "./screens/loom/Loom";
import { LoomHardware } from "./screens/loom/LoomHardware";
import { Lattice } from "./screens/lattice/Lattice";
import { Bench } from "./screens/bench/Bench";
import { ThresholdLab } from "./screens/lattice/ThresholdLab";
import { LearnIndex } from "./screens/learn/LearnIndex";
import { P0 } from "./screens/learn/P0";
import { P1 } from "./screens/learn/P1";
import { P2 } from "./screens/learn/P2";
import { P3 } from "./screens/learn/P3";

export function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <div className="page">
          <TopBar />
          <main id="main">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/learn" element={<LearnIndex />} />
              <Route path="/learn/p0" element={<P0 />} />
              <Route path="/learn/p1" element={<P1 />} />
              <Route path="/learn/p2" element={<P2 />} />
              <Route path="/learn/p3" element={<P3 />} />
              <Route path="/guide" element={<FieldGuide />} />
              <Route path="/guide/:id" element={<FieldGuide />} />
              <Route path="/teach" element={<Building title="For teachers" track="Instructor mode" />} />
              <Route path="/play/loom" element={<Loom />} />
              <Route path="/play/loom/hw" element={<LoomHardware />} />
              <Route path="/play/loom/:level" element={<Loom />} />
              <Route path="/play/bench" element={<Bench />} />
              <Route path="/play/bench/:level" element={<Bench />} />
              <Route path="/play/lattice" element={<Lattice />} />
              <Route path="/play/lattice/lab" element={<ThresholdLab />} />
              <Route path="/play/lattice/:level" element={<Lattice />} />
              <Route path="*" element={<Building title="Page not found" track="404" />} />
            </Routes>
          </main>
        </div>
      </HashRouter>
    </ThemeProvider>
  );
}
