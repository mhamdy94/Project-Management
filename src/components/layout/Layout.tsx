import { ReactNode, useState, useEffect, useCallback } from 'react';
import Sidebar from './Sidebar';
import { Menu } from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const SIDEBAR_WIDTH = 260;
const SIDEBAR_COLLAPSED_WIDTH = 70;
const MOBILE_BREAKPOINT = 768;

export default function Layout({ children }: LayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const checkMobile = useCallback(() => {
    const mobile = window.innerWidth < MOBILE_BREAKPOINT;
    setIsMobile(mobile);
    if (mobile) setSidebarCollapsed(false);
  }, []);

  useEffect(() => {
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [checkMobile]);

  return (
    <div className="min-h-screen flex">
      {/* Mobile overlay */}
      {isMobile && mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 transition-opacity"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <Sidebar
        collapsed={isMobile ? false : sidebarCollapsed}
        onToggle={() => isMobile ? setMobileOpen(false) : setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileOpen}
        isMobile={isMobile}
      />

      <main
        className="flex-1 min-w-0 transition-all duration-300"
        style={{ marginLeft: isMobile ? 0 : (sidebarCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH) }}
      >
        {/* Mobile header bar */}
        {isMobile && (
          <div className="sticky top-0 z-30 bg-slate-900 px-4 py-3 flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="text-white p-1"
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>
            <span className="text-white font-bold text-sm">PTM</span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
