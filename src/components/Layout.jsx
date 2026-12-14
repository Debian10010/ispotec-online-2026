import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useInstitution } from '../context/InstitutionContext';
import Sidebar from './Sidebar';
import Header from './Header';
import Footer from './Footer';
import ContactsModal from './ContactsModal';
import FloatingChatbot from './FloatingChatbot';
import {
  ScrollProgressBar,
  BackToTop,
  PageTransition,
  useMagneticEffect,
  useGlobalScrollRevealObserver,
} from './MotionPrimitives';

export default function Layout({ children }) {
  const location = useLocation();
  const { institution } = useInstitution();
  const whatsappMagneticRef = useMagneticEffect({ strength: 0.28, maxOffset: 8, scale: 1.08 });
  useGlobalScrollRevealObserver(location.pathname);

  // Desktop sidebar collapse state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('ispotec_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  // Mobile drawer state
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Contacts modal state
  const [isContactsModalOpen, setIsContactsModalOpen] = useState(false);

  // Automatically close mobile drawer upon navigation
  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname, location.search]);

  // Persist sidebar collapsed state
  const handleToggleSidebar = () => {
    setIsSidebarCollapsed(prev => {
      const next = !prev;
      try {
        localStorage.setItem('ispotec_sidebar_collapsed', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleToggleMobileSidebar = () => {
    setIsMobileOpen(prev => !prev);
  };

  const handleCloseMobile = () => {
    setIsMobileOpen(false);
  };

  const handleOpenContacts = () => {
    setIsContactsModalOpen(true);
  };

  const handleCloseContacts = () => {
    setIsContactsModalOpen(false);
  };

  return (
    <div className={`app-shell ${isSidebarCollapsed ? 'sidebar-is-collapsed' : ''}`}>
      {/* Fixed Top Reading Scroll Progress Bar */}
      <ScrollProgressBar />

      {/* Mobile Drawer Backdrop */}
      <div
        className={`sidebar-backdrop ${isMobileOpen ? 'active' : ''}`}
        onClick={handleCloseMobile}
        aria-hidden="true"
      />

      {/* Enterprise Left Sidebar */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        isMobileOpen={isMobileOpen}
        onCloseMobile={handleCloseMobile}
        onOpenContacts={handleOpenContacts}
      />

      {/* Main Layout Area */}
      <div className="app-main-wrapper">
        {/* Top Header */}
        <Header
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={handleToggleSidebar}
          onToggleMobileSidebar={handleToggleMobileSidebar}
          onOpenContacts={handleOpenContacts}
        />

        {/* Page Content with Coordinated Route Transition */}
        <main className="app-page-content" id="main-content">
          <PageTransition routeKey={location.pathname} hash={location.hash}>
            {children}
          </PageTransition>
        </main>

        {/* Institutional Footer */}
        <Footer />
      </div>

      {/* Official Contacts Modal */}
      <ContactsModal
        isOpen={isContactsModalOpen}
        onClose={handleCloseContacts}
      />

      {/* Floating Back to Top Button */}
      <BackToTop threshold={300} />

      {/* Floating Chatbot Assistant */}
      <FloatingChatbot />

      {/* Floating WhatsApp Action */}
      <a
        ref={whatsappMagneticRef}
        href={`https://api.whatsapp.com/send/?phone=${institution.contacts.whatsapp}&text&type=phone_number&app_absent=0`}
        target="_blank"
        rel="noreferrer"
        className="whatsapp-fixed magnetic-btn"
        title={`Falar no WhatsApp (${institution.contacts.phones[0]})`}
        aria-label="Contactar via WhatsApp"
      >
        💬
      </a>
    </div>
  );
}
