import FlowCanvas from '@/components/FlowCanvas';
import Sidebar from '@/components/Sidebar';
import RightSidebar from '@/components/RightSidebar';

export default function Home() {
  return (
    <main className="flex h-screen w-screen overflow-hidden bg-white dark:bg-black text-slate-900 dark:text-slate-100">
      <Sidebar />
      <div className="flex-1 h-full relative">
        <FlowCanvas />
      </div>
      <RightSidebar />
    </main>
  );
}
