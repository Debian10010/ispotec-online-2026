import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useInstitution } from '../context/InstitutionContext';

export default function Sidebar({
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  onOpenContacts
}) {
  const { user, isAuthenticated, isAdmin, isEstudante, logout } = useAuth();
  const { institution, isIfoptec, isIspotec, isLockedInstitution, switchInstitution } = useInstitution();
  const location = useLocation();
  const navigate = useNavigate();

  const handleNavClick = () => {
    if (onCloseMobile) onCloseMobile();
  };

  const handleLogout = (e) => {
    e.preventDefault();
    if (onCloseMobile) onCloseMobile();
    logout();
    navigate('/?logout=1');
  };

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/' || location.pathname === '/index.php';
    return location.pathname.startsWith(path);
  };

  const userInitial = user?.nome ? user.nome.charAt(0).toUpperCase() : 'U';
  const roleName = user?.tipo ? user.tipo.charAt(0).toUpperCase() + user.tipo.slice(1) : 'Estudante';

  return (
    <aside
      className={`app-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
      aria-label="Navegação Principal"
    >
      {/* Brand Header */}
      <div className="sidebar-brand-header">
        <Link to={institution.homeUrl} className="sidebar-brand-link" onClick={handleNavClick}>
          <img
            src={institution.logo}
            alt={institution.shortName}
            className="sidebar-brand-logo"
            style={{ borderRadius: isIfoptec ? '50%' : '8px' }}
          />
          <div className="sidebar-brand-info">
            <span className="sidebar-brand-title">{institution.shortName}</span>
            <span className="sidebar-brand-sub">{institution.level}</span>
          </div>
        </Link>

        {/* Desktop Menu Toggle (Collapse / Expand) */}
        <button
          type="button"
          className="sidebar-collapse-btn"
          onClick={onToggleCollapse}
          title={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          aria-label={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          aria-expanded={!isCollapsed}
        >
          ☰
        </button>
      </div>

      {/* Institution Switcher Widget (Desktop & Mobile) */}
      {!isCollapsed && (
        <div style={{
          padding: '0.5rem 0.85rem',
          margin: '0 0.5rem 0.5rem',
          background: 'rgba(0,0,0,0.04)',
          borderRadius: '8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '0.35rem'
        }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {isLockedInstitution ? 'Instituição Associada' : 'Instituição Activa'}
          </div>
          {isLockedInstitution ? (
            <div
              style={{
                borderRadius: '6px',
                padding: '0.4rem 0.5rem',
                fontSize: '0.74rem',
                fontWeight: 700,
                background: isIfoptec ? '#02529c' : '#0055a4',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.3rem'
              }}
            >
              {isIfoptec ? '🏥 IFOPTEC' : '🏛️ ISPOTEC'}
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem' }}>
              <button
                type="button"
                onClick={() => { switchInstitution('ispotec'); handleNavClick(); }}
                style={{
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.35rem 0.4rem',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: isIspotec ? '#0055a4' : '#f1f5f9',
                  color: isIspotec ? '#fff' : '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem'
                }}
              >
                🏛️ ISPOTEC
              </button>
              <button
                type="button"
                onClick={() => { switchInstitution('ifoptec'); handleNavClick(); }}
                style={{
                  border: 'none',
                  borderRadius: '6px',
                  padding: '0.35rem 0.4rem',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: isIfoptec ? '#02529c' : '#f1f5f9',
                  color: isIfoptec ? '#fff' : '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.25rem'
                }}
              >
                🏥 IFOPTEC
              </button>
            </div>
          )}
        </div>
      )}

      {/* Nav Scroll Area */}
      <div className="sidebar-nav-scroll">
        {/* ================= HOME ================= */}
        <div className="sidebar-section">
          <div className="sidebar-section-title">Home</div>

          {isAuthenticated ? (
            <>
              <Link
                to={isIfoptec ? '/ifoptec/dashboard' : '/dashboard'}
                className={`sidebar-nav-item ${(isActive('/dashboard') || isActive('/ifoptec/dashboard')) && !isActive('/dashboard/feed') && !isActive('/ifoptec/feed') && !isActive('/dashboard/chat-global') && !isActive('/ifoptec/chat-global') && !isActive('/dashboard/users-list') && !isActive('/dashboard/users-pending') && !isActive('/dashboard/groups-manage') && !isActive('/dashboard/my-groups') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Dashboard"
              >
                <span className="sidebar-item-icon">📊</span>
                <span className="sidebar-item-label">Dashboard</span>
              </Link>

              <Link
                to={isIfoptec ? '/ifoptec/feed' : '/dashboard/feed'}
                className={`sidebar-nav-item ${isActive('/dashboard/feed') || isActive('/ifoptec/feed') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Feed Académico"
              >
                <span className="sidebar-item-icon">📰</span>
                <span className="sidebar-item-label">Feed Académico</span>
              </Link>
            </>
          ) : (
            <>
              {isIfoptec ? (
                <>
                  <Link
                    to="/ifoptec"
                    className={`sidebar-nav-item ${location.pathname === '/ifoptec' ? 'active' : ''}`}
                    onClick={handleNavClick}
                    data-tooltip="Início IFOPTEC"
                  >
                    <span className="sidebar-item-icon">🏥</span>
                    <span className="sidebar-item-label">Início IFOPTEC</span>
                  </Link>

                  <Link
                    to="/ifoptec/cursos"
                    className={`sidebar-nav-item ${location.pathname === '/ifoptec/cursos' ? 'active' : ''}`}
                    onClick={handleNavClick}
                    data-tooltip="Cursos IFOPTEC"
                  >
                    <span className="sidebar-item-icon">📋</span>
                    <span className="sidebar-item-label">Cursos Médios &amp; Saúde</span>
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/"
                    className={`sidebar-nav-item ${isActive('/') && location.pathname !== '/ifoptec' && !location.pathname.startsWith('/ifoptec') ? 'active' : ''}`}
                    onClick={handleNavClick}
                    data-tooltip="Início ISPOTEC"
                  >
                    <span className="sidebar-item-icon">🏛️</span>
                    <span className="sidebar-item-label">Início ISPOTEC</span>
                  </Link>

                  <Link
                    to="/pre-inscricao"
                    className={`sidebar-nav-item ${isActive('/pre-inscricao') ? 'active' : ''}`}
                    onClick={handleNavClick}
                    data-tooltip="Pré-Inscrição Online 2027"
                  >
                    <span className="sidebar-item-icon">📝</span>
                    <span className="sidebar-item-label">Pré-Inscrição 2027</span>
                  </Link>

                  <Link
                    to="/consultar-candidatura"
                    className={`sidebar-nav-item ${isActive('/consultar-candidatura') ? 'active' : ''}`}
                    onClick={handleNavClick}
                    data-tooltip="Consultar Candidatura"
                  >
                    <span className="sidebar-item-icon">🔍</span>
                    <span className="sidebar-item-label">Consultar Candidatura</span>
                  </Link>
                </>
              )}
            </>
          )}
        </div>

        {/* ================= ESTUDANTE → RECURSOS PEDAGÓGICOS ================= */}
        {isAuthenticated && isEstudante && (
          <div className="sidebar-section">
            <div className="sidebar-section-title">Estudante</div>
            {!isCollapsed && (
              <div style={{
                padding: '0.15rem 1rem 0.35rem',
                fontSize: '0.67rem',
                fontWeight: 700,
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '0.06em'
              }}>
                Recursos Pedagógicos
              </div>
            )}

            <Link
              to={`${isIfoptec ? '/ifoptec/dashboard' : '/dashboard'}#menu-estudante`}
              className={`sidebar-nav-item ${location.hash === '#menu-estudante' ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="Menu do Estudante"
            >
              <span className="sidebar-item-icon">🎓</span>
              <span className="sidebar-item-label">Menu do Estudante</span>
            </Link>

            <Link
              to={`${isIfoptec ? '/ifoptec/dashboard' : '/dashboard'}#meus-modulos`}
              className={`sidebar-nav-item ${location.hash === '#meus-modulos' ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="Os Meus Módulos"
            >
              <span className="sidebar-item-icon">📚</span>
              <span className="sidebar-item-label">Os Meus Módulos</span>
            </Link>

            <Link
              to={`${isIfoptec ? '/ifoptec/dashboard' : '/dashboard'}#calendario-eventos`}
              className={`sidebar-nav-item ${location.hash === '#calendario-eventos' ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="Calendário de Eventos"
            >
              <span className="sidebar-item-icon">📆</span>
              <span className="sidebar-item-label">Calendário de Eventos</span>
            </Link>

            <Link
              to={`${isIfoptec ? '/ifoptec/dashboard' : '/dashboard'}#calendario-exames`}
              className={`sidebar-nav-item ${location.hash === '#calendario-exames' ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="Calendário de Exames"
            >
              <span className="sidebar-item-icon">📝</span>
              <span className="sidebar-item-label">Calendário de Exames</span>
            </Link>
          </div>
        )}

        {/* ================= ACADEMIC ================= */}
        <div className="sidebar-section">
          <div className="sidebar-section-title">Académico</div>

          {isIfoptec ? (
            <>
              <Link
                to="/ifoptec/cursos"
                className={`sidebar-nav-item ${location.pathname === '/ifoptec/cursos' ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Cursos Médios & Saúde"
              >
                <span className="sidebar-item-icon">🩺</span>
                <span className="sidebar-item-label">Cursos Médios &amp; Saúde</span>
              </Link>

              {isAuthenticated && (
                <Link
                  to="/ifoptec/ensino"
                  className={`sidebar-nav-item ${location.pathname === '/ifoptec/ensino' ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Ensino IFOPTEC"
                >
                  <span className="sidebar-item-icon">🎓</span>
                  <span className="sidebar-item-label">Ensino</span>
                </Link>
              )}

              <Link
                to="/ifoptec/homeschool"
                className={`sidebar-nav-item ${isActive('/ifoptec/homeschool') || isActive('/ifoptec/ava') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Ambiente Virtual de Aprendizagem"
              >
                <span className="sidebar-item-icon">🏫</span>
                <span className="sidebar-item-label">Ambiente Virtual de Aprendizagem</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/calendario-academico"
                className={`sidebar-nav-item ${isActive('/calendario') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Calendário Académico"
              >
                <span className="sidebar-item-icon">📅</span>
                <span className="sidebar-item-label">Calendário Académico</span>
              </Link>

              <Link
                to="/ensino"
                className={`sidebar-nav-item ${isActive('/ensino') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Ensino"
              >
                <span className="sidebar-item-icon">🎓</span>
                <span className="sidebar-item-label">Ensino</span>
              </Link>

              <Link
                to="/extensao"
                className={`sidebar-nav-item ${isActive('/extensao') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Extensão"
              >
                <span className="sidebar-item-icon">🤝</span>
                <span className="sidebar-item-label">Extensão</span>
              </Link>

              <Link
                to="/investigacao"
                className={`sidebar-nav-item ${isActive('/investigacao') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Investigação"
              >
                <span className="sidebar-item-icon">🔬</span>
                <span className="sidebar-item-label">Investigação</span>
              </Link>

              <Link
                to="/tecnologia-inovacao"
                className={`sidebar-nav-item ${isActive('/tecnologia-inovacao') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Inovação & Tecnologia"
              >
                <span className="sidebar-item-icon">💡</span>
                <span className="sidebar-item-label">Inovação & Tecnologia</span>
              </Link>

              <Link
                to="/homeschool"
                className={`sidebar-nav-item ${isActive('/homeschool') || isActive('/ambiente-virtual-aprendizagem') || isActive('/ava') || isActive('/grupo-de-estudos') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Ambiente Virtual de Aprendizagem"
              >
                <span className="sidebar-item-icon">🏫</span>
                <span className="sidebar-item-label">Ambiente Virtual de Aprendizagem</span>
              </Link>

              <a
                href="https://ispotec.coursify.me/"
                target="_blank"
                rel="noopener noreferrer"
                className="sidebar-nav-item"
                onClick={handleNavClick}
                data-tooltip="Formação Online – ISPOTEC"
              >
                <span className="sidebar-item-icon">📚</span>
                <span className="sidebar-item-label">Formação Online – ISPOTEC</span>
              </a>
            </>
          )}
        </div>

        {/* ================= COMMUNICATION ================= */}
        <div className="sidebar-section">
          <div className="sidebar-section-title">Comunicação</div>

          {isAuthenticated && (
            <Link
              to={isIfoptec ? '/ifoptec/chat-global' : '/dashboard/chat-global'}
              className={`sidebar-nav-item ${isActive('/dashboard/chat-global') || isActive('/ifoptec/chat-global') || isActive('/chat-geral') || isActive('/dashboard/chatroom') ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="Chat Room"
            >
              <span className="sidebar-item-icon">💬</span>
              <span className="sidebar-item-label">Chat Room</span>
              <span className="sidebar-item-badge">Directo</span>
            </Link>
          )}

          <Link
            to={isIfoptec ? '/ifoptec/chatbot' : '/chatbot'}
            className={`sidebar-nav-item ${isActive('/chatbot') || isActive('/ifoptec/chatbot') || isActive('/assistente-pedagogico') || isActive('/assistente-academico') || isActive('/assistente-ispotec') ? 'active' : ''}`}
            onClick={handleNavClick}
            data-tooltip="Assistente Pedagógico"
          >
            <span className="sidebar-item-icon">🤖</span>
            <span className="sidebar-item-label">Assistente Pedagógico</span>
          </Link>

          <a
            href="https://asistente-ispotec.vercel.app/"
            target="_blank"
            rel="noreferrer"
            className="sidebar-nav-item"
            style={{ color: '#4f46e5' }}
            data-tooltip={isIfoptec ? 'Consultor Inteligente' : 'Consultor Inteligente do ISPOTEC (Web Externa)'}
          >
            <span className="sidebar-item-icon">🌐</span>
            <span className="sidebar-item-label">
              {isIfoptec ? 'Consultor Inteligente ↗' : 'Consultor Inteligente do ISPOTEC ↗'}
            </span>
          </a>

          <a
            href="https://cdn.botpress.cloud/webchat/v3.5/shareable.html?configUrl=https://files.bpcontent.cloud/2026/01/25/21/20260125215138-GUF14096.json"
            target="_blank"
            rel="noreferrer"
            className="sidebar-nav-item"
            style={{ color: '#0ea5e9' }}
            data-tooltip={isIfoptec ? "Chatbot (Botpress)" : "Chatbot ISPOTEC (Botpress)"}
          >
            <span className="sidebar-item-icon">💬</span>
            <span className="sidebar-item-label">{isIfoptec ? 'Chatbot ↗' : 'Chatbot ISPOTEC ↗'}</span>
          </a>

          <button
            type="button"
            className="sidebar-nav-item"
            onClick={() => {
              if (onCloseMobile) onCloseMobile();
              if (onOpenContacts) onOpenContacts();
            }}
            data-tooltip="Contactos Oficiais"
          >
            <span className="sidebar-item-icon">📞</span>
            <span className="sidebar-item-label">Contactos</span>
          </button>
        </div>

        {/* ================= ADMINISTRATION / MANAGEMENT ================= */}
        {isAuthenticated && (
          <div className="sidebar-section">
            <div className="sidebar-section-title">
              {isAdmin ? 'Administração' : 'Comunidade & Gestão'}
            </div>

            {isAdmin ? (
              <>
                <Link
                  to="/dashboard/users-list"
                  className={`sidebar-nav-item ${isActive('/dashboard/users-list') || isActive('/users-list') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Gestão de Utilizadores"
                >
                  <span className="sidebar-item-icon">👥</span>
                  <span className="sidebar-item-label">Gestão de Utilizadores</span>
                </Link>

                <Link
                  to="/dashboard/users-pending"
                  className={`sidebar-nav-item ${isActive('/dashboard/users-pending') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Utilizadores Pendentes"
                >
                  <span className="sidebar-item-icon">⏳</span>
                  <span className="sidebar-item-label">Pendentes</span>
                </Link>

                <Link
                  to="/dashboard/groups-manage"
                  className={`sidebar-nav-item ${isActive('/dashboard/groups-manage') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Gestão de Grupos"
                >
                  <span className="sidebar-item-icon">📚</span>
                  <span className="sidebar-item-label">Disciplinas &amp; Grupos</span>
                </Link>

                <Link
                  to="/dashboard/pre-inscricoes"
                  className={`sidebar-nav-item ${isActive('/dashboard/pre-inscricoes') || isActive('/dashboard/candidaturas') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Gestão de Pré-Inscrições 2027"
                >
                  <span className="sidebar-item-icon">📋</span>
                  <span className="sidebar-item-label">Pré-Inscrições 2027</span>
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/users"
                  className={`sidebar-nav-item ${isActive('/users') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="Directório Académico"
                >
                  <span className="sidebar-item-icon">🔍</span>
                  <span className="sidebar-item-label">Directório Colegas</span>
                </Link>

                <Link
                  to="/dashboard/my-groups"
                  className={`sidebar-nav-item ${isActive('/dashboard/my-groups') ? 'active' : ''}`}
                  onClick={handleNavClick}
                  data-tooltip="As Minhas Disciplinas"
                >
                  <span className="sidebar-item-icon">📚</span>
                  <span className="sidebar-item-label">Minhas Disciplinas</span>
                </Link>
              </>
            )}

            <Link
              to="/profile"
              className={`sidebar-nav-item ${isActive('/profile') ? 'active' : ''}`}
              onClick={handleNavClick}
              data-tooltip="O Meu Perfil"
            >
              <span className="sidebar-item-icon">👤</span>
              <span className="sidebar-item-label">O Meu Perfil</span>
            </Link>
          </div>
        )}

        {/* ================= SYSTEM / SESSION ================= */}
        <div className="sidebar-section">
          <div className="sidebar-section-title">Sistema</div>

          {isAuthenticated ? (
            <button
              type="button"
              className="sidebar-nav-item"
              onClick={handleLogout}
              style={{ color: '#f87171' }}
              data-tooltip="Terminar Sessão"
            >
              <span className="sidebar-item-icon">🚪</span>
              <span className="sidebar-item-label">Terminar Sessão</span>
            </button>
          ) : (
            <>
              <Link
                to={isIfoptec ? '/ifoptec/auth/login' : '/auth/login'}
                className={`sidebar-nav-item ${isActive('/auth/login') || isActive('/ifoptec/auth/login') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Iniciar Sessão"
              >
                <span className="sidebar-item-icon">🔑</span>
                <span className="sidebar-item-label">Iniciar Sessão</span>
              </Link>
              <Link
                to={isIfoptec ? '/ifoptec/auth/register' : '/auth/register'}
                className={`sidebar-nav-item ${isActive('/auth/register') || isActive('/ifoptec/auth/register') ? 'active' : ''}`}
                onClick={handleNavClick}
                data-tooltip="Criar Conta"
              >
                <span className="sidebar-item-icon">📝</span>
                <span className="sidebar-item-label">Criar Conta</span>
              </Link>
            </>
          )}
        </div>
      </div>

      {/* User Footer Card */}
      {isAuthenticated && (
        <div className="sidebar-footer">
          <Link to="/profile" className="sidebar-user-card" onClick={handleNavClick}>
            <div className="sidebar-user-avatar">{userInitial}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.nome || 'Utilizador'}</div>
              <div className="sidebar-user-role">{roleName}</div>
            </div>
          </Link>
        </div>
      )}
    </aside>
  );
}
