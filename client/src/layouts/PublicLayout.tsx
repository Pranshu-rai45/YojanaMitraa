import { Outlet } from 'react-router-dom';
import { YojanaMitraChatbot } from '@/components/chatbot/YojanaMitraChatbot';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-ink">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <YojanaMitraChatbot />
    </div>
  );
}
