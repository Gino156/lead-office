import OfficeScene from './components/scene/OfficeScene';
import BrandChip from './components/ui/BrandChip';
import TopKpiBar from './components/ui/TopKpiBar';
import SurgeBanner from './components/ui/SurgeBanner';
import ActivityFeed from './components/ui/ActivityFeed';
import AgentInspector from './components/ui/AgentInspector';
import ControlDock from './components/ui/ControlDock';

export default function App() {
  return (
    <div className="relative h-full w-full overflow-hidden font-sans text-white">
      <OfficeScene />
      <BrandChip />
      <TopKpiBar />
      <SurgeBanner />
      <ActivityFeed />
      <AgentInspector />
      <ControlDock />
    </div>
  );
}
