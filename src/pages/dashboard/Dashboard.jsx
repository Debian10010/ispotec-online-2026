import React, { useState, useEffect, useCallback } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useInstitution } from '../../context/InstitutionContext';
import { userService } from '../../services/userService';
import { groupService } from '../../services/groupService';
import { postService } from '../../services/postService';
import { portfolioService } from '../../services/portfolioService';
import AcademicSearchFilter from '../../components/AcademicSearchFilter';
import StudentMenuPanel from '../../components/StudentMenuPanel';
import CollaborativeLearningPanel from '../../components/CollaborativeLearningPanel';
import StudentEPortfolioPanel from '../../components/StudentEPortfolioPanel';
import { ScrollReveal, MagneticButton } from '../../components/MotionPrimitives';

export default function Dashboard() {
  const { user, isAdmin, isEstudante } = useAuth();
  const { isIfoptec, institution } = useInstitution();
  const [stats, setStats] = useState({
    usersAprovados: 0,
    usersPendentes: 0,
    totalGrupos: 0,
    totalPosts: 0
  });
  const [myGroupsList, setMyGroupsList] = useState([]);
  const [studentContext, setStudentContext] = useState({
    activeModules: [],
    primarySalaId: null,
    primaryModuleName: '',
    activeSemesterLabel: '',
    activeYearLabel: '',
    hasActiveEnrollment: false,
  });
  const [selectedResourceSalaId, setSelectedResourceSalaId] = useState('');
  const [studentPortfolioItems, setStudentPortfolioItems] = useState([]);
  const [portfolioRefreshKey, setPortfolioRefreshKey] = useState(0);
  const [recentPosts, setRecentPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadStudentPortfolioItems = useCallback(async () => {
    const uid = user?.id || user?._id;
    if (!uid || !isEstudante) return;
    const list = await portfolioService.getByUserId(uid);
    setStudentPortfolioItems(Array.isArray(list) ? list : []);
    setPortfolioRefreshKey((k) => k + 1);
  }, [user?.id, user?._id, isEstudante]);

  useEffect(() => {
    loadStudentPortfolioItems();
  }, [loadStudentPortfolioItems]);

  useEffect(() => {
    async function loadDashboardData() {
      try {
        setLoading(true);
        const recentFeed = await postService.getGlobalFeed(4, 0);

        let userCounts = { aprovados: 0, pendentes: 0 };
        let totalPosts = 0;
        let groups = [];
        if (isAdmin) {
          const [postsCount, allGroups, counts] = await Promise.all([
            postService.getTotalPostsCount(),
            groupService.getAllGroups(),
            userService.getCounts(),
          ]);
          totalPosts = postsCount || 0;
          groups = allGroups || [];
          userCounts = counts || { aprovados: 0, pendentes: 0 };
        }

        let myGroups = [];
        try {
          myGroups = await groupService.getMyGroups();
        } catch {
          myGroups = [];
        }

        setStats({
          usersAprovados: userCounts.aprovados || 0,
          usersPendentes: userCounts.pendentes || 0,
          totalGrupos: groups.length || 0,
          totalPosts: totalPosts || 0
        });
        setMyGroupsList(myGroups || []);
        setRecentPosts(recentFeed || []);
      } catch (err) {
        console.error('Erro ao carregar dados do dashboard:', err);
      } finally {
        setLoading(false);
      }
    }

    loadDashboardData();
  }, [isAdmin]);

  const location = useLocation();

  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.replace('#', '');
    const timer = setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
    return () => clearTimeout(timer);
  }, [location.hash, loading]);

  const roleType = user?.tipo || 'estudante';
  const roleLabel = roleType.charAt(0).toUpperCase() + roleType.slice(1);
  const todayFormatted = new Intl.DateTimeFormat('pt-PT', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).format(new Date());

  return (
    <div className="dashboard-container">
      <style>{`
        .dashboard-hero-banner {
          background: linear-gradient(135deg, var(--isp-navy-950) 0%, var(--isp-navy-800) 100%);
          color: var(--isp-white);
          border-radius: var(--isp-radius-lg);
          padding: 2rem 2.25rem;
          margin-bottom: 2rem;
          box-shadow: var(--isp-shadow-md);
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 1.5rem;
          border: 1px solid rgba(255, 255, 255, 0.08);
        }

        .dashboard-hero-right {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 0.5rem;
        }

        .dashboard-twocol-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr));
          gap: 1.5rem;
          margin-bottom: 2rem;
        }

        @media (max-width: 768px) {
          .dashboard-hero-banner {
            padding: 1.25rem 1rem !important;
            flex-direction: column;
            align-items: flex-start !important;
            gap: 1rem !important;
          }

          .dashboard-hero-banner h1 {
            font-size: 1.45rem !important;
          }

          .dashboard-hero-right {
            width: 100%;
            align-items: flex-start !important;
          }

          .dashboard-hero-right .btn {
            width: 100%;
            justify-content: center;
          }

          .dashboard-twocol-grid {
            grid-template-columns: 1fr;
            gap: 1rem;
          }
        }
      `}</style>

      {/* ========================================================
          1. PAGE TITLE & INSTITUTIONAL HEADER BANNER
          ======================================================== */}
      <div className="dashboard-hero-banner">
        <div>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            marginBottom: '0.5rem',
            flexWrap: 'wrap'
          }}>
            <span style={{
              fontSize: '0.8rem',
              fontWeight: '600',
              color: 'var(--isp-slate-400)',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}>
              Portal Académico {institution.shortName}
            </span>
            <span style={{ color: 'var(--isp-slate-600)' }}>•</span>
            <span className={`isp-role-badge isp-role-${roleType}`}>
              {roleLabel}
            </span>
          </div>

          <h1 style={{
            fontSize: '1.85rem',
            fontWeight: '800',
            letterSpacing: '-0.5px',
            margin: '0 0 0.35rem 0',
            color: 'var(--isp-white)'
          }}>
            Olá, {user?.nome || 'Utilizador'}!
          </h1>
          <p style={{
            margin: 0,
            fontSize: '0.95rem',
            color: 'var(--isp-slate-300)',
            maxWidth: '650px',
            lineHeight: '1.5'
          }}>
            {isIfoptec
              ? 'Acesso integrado aos cursos técnicos médios e de curta duração do IFOPTEC, ambiente virtual de aprendizagem e ferramentas académicas.'
              : 'Acesso integrado aos 4 módulos académicos (Ensino, Extensão, Investigação e Grupo de Estudos), ferramentas de comunicação e serviços institucionais.'}
          </p>
        </div>

        <div className="dashboard-hero-right">
          <div style={{
            fontSize: '0.8rem',
            color: 'var(--isp-slate-400)',
            textTransform: 'capitalize'
          }}>
            📅 {todayFormatted}
          </div>
          <MagneticButton
            as={Link}
            to={isIfoptec ? '/ifoptec/chat-global' : '/dashboard/chat-global'}
            state={isEstudante ? { chatMode: 'curso', curso: user?.curso || user?.cursos_associados?.[0] || '' } : undefined}
            className="btn btn-primary"
            style={{
              padding: '0.55rem 1.15rem',
              fontSize: '0.88rem',
              borderRadius: 'var(--isp-radius-md)'
            }}
          >
            {isEstudante ? '👥 Grupo do Curso' : '💬 Abrir Chat Room'}
          </MagneticButton>
        </div>
      </div>

      {/* ========================================================
          1B. PESQUISA ACADÉMICA (IMEDIATAMENTE APÓS CABEÇALHO DO ESTUDANTE)
          ======================================================== */}
      {Boolean(user && isEstudante) && (
        <ScrollReveal variant="fade-up" repeat={false}>
          <AcademicSearchFilter
            studentContext={studentContext}
            portfolioItems={studentPortfolioItems}
          />
        </ScrollReveal>
      )}

      {/* ========================================================
          PENDING ACTIONS (WHERE APPLICABLE - ADMIN ONLY)
          ======================================================== */}
      {isAdmin && stats.usersPendentes > 0 && (
        <div style={{
          background: 'var(--isp-amber-50)',
          border: '1px solid var(--isp-amber-100)',
          borderRadius: 'var(--isp-radius-md)',
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ fontSize: '1.4rem' }}>⚠️</span>
            <div>
              <strong style={{ color: 'var(--isp-amber-600)', display: 'block', fontSize: '0.95rem' }}>
                Utilizadores Aguardando Validação
              </strong>
              <span style={{ color: 'var(--isp-slate-700)', fontSize: '0.88rem' }}>
                Existem <strong>{stats.usersPendentes}</strong> registos pendentes de aprovação no sistema.
              </span>
            </div>
          </div>
          <Link
            to="/dashboard/users-pending"
            className="btn btn-warning"
            style={{ padding: '0.45rem 1rem', fontSize: '0.85rem' }}
          >
            Rever Pendentes →
          </Link>
        </div>
      )}

      {/* ========================================================
          2. KPI CARDS (ADMIN ONLY)
          ======================================================== */}
      {isAdmin && (
        <div className="kpi-grid">
          <div className="kpi-card kpi-card-blue">
            <div className="kpi-icon-box">👥</div>
            <div className="kpi-data">
              <div className="kpi-value">{loading ? '...' : stats.usersAprovados}</div>
              <div className="kpi-label">Utilizadores Aprovados</div>
            </div>
          </div>

          <div className="kpi-card kpi-card-orange">
            <div className="kpi-icon-box">⏳</div>
            <div className="kpi-data">
              <div className="kpi-value">{loading ? '...' : stats.usersPendentes}</div>
              <div className="kpi-label">Pendentes de Validação</div>
            </div>
          </div>

          <div className="kpi-card kpi-card-green">
            <div className="kpi-icon-box">📚</div>
            <div className="kpi-data">
              <div className="kpi-value">{loading ? '...' : stats.totalGrupos}</div>
              <div className="kpi-label">Grupos &amp; Disciplinas</div>
            </div>
          </div>

          <div className="kpi-card kpi-card-purple">
            <div className="kpi-icon-box">📝</div>
            <div className="kpi-data">
              <div className="kpi-value">{loading ? '...' : stats.totalPosts}</div>
              <div className="kpi-label">Publicações Académicas</div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          2B. A. RESUMO ACADÉMICO + B. RECURSOS DIDÁTICOS + C. E-PORTFÓLIO (ESTUDANTE)
          ======================================================== */}
      {Boolean(user && isEstudante) && (() => {
        const salasComId = (studentContext.activeModules || []).filter((m) => m.salaId);
        const effectiveSalaId =
          (selectedResourceSalaId && salasComId.some((m) => String(m.salaId) === String(selectedResourceSalaId))
            ? selectedResourceSalaId
            : studentContext.primarySalaId || studentContext.defaultSalaId || (!isIfoptec ? 'sala-ti-pw-2026a' : null)) || null;
        const selectedModObj = salasComId.find((m) => String(m.salaId) === String(effectiveSalaId)) || null;
        const salaBaseUrl = effectiveSalaId
          ? `/homeschool/sala/${effectiveSalaId}`
          : (isIfoptec ? '/ifoptec/homeschool' : '/homeschool');

        const recursosDidaticosCards = [
          {
            key: 'laboratorios-digitais',
            title: 'Laboratórios Digitais',
            subtitle: 'Laboratório Virtual, simulações e práticas técnicas',
            icon: '🧪',
            accent: '#0284c7',
            bg: '#f0f9ff',
            badge: 'Simulação & Prática',
            to: effectiveSalaId ? `${salaBaseUrl}?tab=recursos-digitais` : salaBaseUrl,
          },
          {
            key: 'video-aulas',
            title: 'Vídeo Aulas',
            subtitle: 'Links virtuais de aulas gravadas e sessões lectivas',
            icon: '🎬',
            accent: '#dc2626',
            bg: '#fef2f2',
            badge: 'Links Virtuais',
            to: effectiveSalaId ? `${salaBaseUrl}?tab=links-virtuais` : salaBaseUrl,
          },
          {
            key: 'recursos-virtuais',
            title: 'Recursos Virtuais',
            subtitle: 'Recursos digitais, manuais interactivos e guias',
            icon: '💻',
            accent: '#7c3aed',
            bg: '#f5f3ff',
            badge: 'Biblioteca Digital',
            to: effectiveSalaId ? `${salaBaseUrl}?tab=recursos-digitais` : salaBaseUrl,
          },
          {
            key: 'micro-credenciais',
            title: 'Micro Credenciais',
            subtitle: 'Certificações modulares e badges académicos',
            icon: '🏅',
            accent: '#d97706',
            bg: '#fffbeb',
            badge: 'Certificação Modular',
            to: effectiveSalaId ? `${salaBaseUrl}?tab=microcredenciais` : '/ensino/micro-credenciais',
          },
          {
            key: 'sala-virtual',
            title: 'Sala Virtual',
            subtitle: 'Videoconferência em tempo real e sala do módulo',
            icon: '🎓',
            accent: '#059669',
            bg: '#ecfdf5',
            badge: 'Videoconferência',
            to: effectiveSalaId ? `${salaBaseUrl}?tab=videoconferencia` : salaBaseUrl,
          },
          {
            key: 'e-portfolio',
            title: 'E-Portfólio',
            subtitle: 'Trabalhos investigativos, extensão e Perfil Académico (CV)',
            icon: '🗂️',
            accent: '#0055a4',
            bg: '#eff6ff',
            badge: 'Registo Académico',
            anchor: '#e-portfolio-estudante',
            extraTo: effectiveSalaId ? `${salaBaseUrl}?tab=e-portfolio` : null,
            extraLabel: 'Abrir no AVA →',
          },
        ];

        return (
          <>
            <StudentMenuPanel
              user={user}
              myGroups={myGroupsList}
              loadingGroups={loading}
              onAcademicContextChange={setStudentContext}
            />

            {/* B. RECURSOS DIDÁTICOS (Substitui Módulos Académicos para Estudantes) */}
            <section
              id="recursos-didaticos"
              style={{
                marginBottom: '2rem',
                background: '#ffffff',
                border: '1px solid var(--isp-slate-200)',
                borderRadius: 'var(--isp-radius-lg)',
                padding: '1.75rem',
                boxShadow: 'var(--isp-shadow-sm)',
                scrollMarginTop: '84px',
              }}
              aria-labelledby="recursos-didaticos-heading"
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-end',
                  flexWrap: 'wrap',
                  gap: '1rem',
                  marginBottom: '1.25rem',
                  paddingBottom: '1rem',
                  borderBottom: '1px solid var(--isp-slate-200)',
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#0055a4',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '0.25rem 0.65rem',
                      borderRadius: '999px',
                      marginBottom: '0.45rem',
                    }}
                  >
                    🧰 B. Recursos Didáticos · Acesso Centralizado
                  </span>
                  <h2
                    id="recursos-didaticos-heading"
                    style={{ fontSize: '1.28rem', fontWeight: 800, color: '#0f172a', margin: 0 }}
                  >
                    Recursos Didáticos do Estudante
                  </h2>
                  <p style={{ fontSize: '0.86rem', color: '#64748b', margin: '0.25rem 0 0' }}>
                    {selectedModObj
                      ? `Ligado à sala activa: ${selectedModObj.nome} (${studentContext.activeSemesterLabel || selectedModObj.semestre || 'Semestre Activo'}).`
                      : 'Acesso rápido aos laboratórios, vídeo aulas, recursos digitais, microcredenciais, sala virtual e E-Portfólio.'}
                  </p>
                </div>

                {salasComId.length > 1 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', minWidth: '230px' }}>
                    <label
                      htmlFor="recurso-sala-selector"
                      style={{ fontSize: '0.73rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}
                    >
                      Sala / Disciplina de Referência
                    </label>
                    <select
                      id="recurso-sala-selector"
                      className="form-select"
                      value={effectiveSalaId || ''}
                      onChange={(e) => setSelectedResourceSalaId(e.target.value)}
                      style={{ padding: '0.45rem 0.7rem', fontSize: '0.84rem' }}
                    >
                      {salasComId.map((m) => (
                        <option key={m.key} value={m.salaId}>
                          {m.nome}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                  gap: '1rem',
                }}
              >
                {recursosDidaticosCards.map((card) => {
                  const baseCardStyle = {
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderTop: `3px solid ${card.accent}`,
                    borderRadius: '12px',
                    padding: '1.15rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    textDecoration: 'none',
                    color: 'inherit',
                    cursor: 'pointer',
                    transition: 'transform 0.15s ease, box-shadow 0.15s ease',
                  };

                  const cardBody = (
                    <>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
                          <span
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '10px',
                              background: card.bg,
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '1.2rem',
                            }}
                          >
                            {card.icon}
                          </span>
                          <span
                            style={{
                              fontSize: '0.7rem',
                              fontWeight: 700,
                              color: card.accent,
                              background: card.bg,
                              padding: '2px 8px',
                              borderRadius: '999px',
                            }}
                          >
                            {card.badge}
                          </span>
                        </div>
                        <h3 style={{ margin: '0 0 0.3rem', fontSize: '1rem', fontWeight: 700, color: '#0f172a' }}>
                          {card.title}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.45 }}>
                          {card.subtitle}
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 700, color: card.accent }}>
                          {card.anchor ? 'Abrir Secção →' : 'Aceder →'}
                        </span>
                        {card.extraTo && (
                          <Link
                            to={card.extraTo}
                            onClick={(e) => e.stopPropagation()}
                            style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textDecoration: 'none' }}
                          >
                            {card.extraLabel}
                          </Link>
                        )}
                      </div>
                    </>
                  );

                  if (card.anchor) {
                    const scrollToPortfolio = (e) => {
                      if (e) e.preventDefault();
                      document.getElementById('e-portfolio-estudante')?.scrollIntoView({ behavior: 'smooth' });
                    };
                    return (
                      <div
                        key={card.key}
                        role="button"
                        tabIndex={0}
                        style={baseCardStyle}
                        onClick={scrollToPortfolio}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') scrollToPortfolio(e);
                        }}
                      >
                        {cardBody}
                      </div>
                    );
                  }

                  return (
                    <Link key={card.key} to={card.to} style={baseCardStyle}>
                      {cardBody}
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* 5. APRENDIZAGEM COLABORATIVA (Trabalho em Grupo, Estágios, Feiras, Seminários) */}
            <CollaborativeLearningPanel
              user={user}
              enrolledModules={studentContext.activeModules}
              activeSemesterLabel={studentContext.activeSemesterLabel}
              activeYearLabel={studentContext.activeYearLabel}
              portfolioItems={studentPortfolioItems}
              onActivitiesChange={loadStudentPortfolioItems}
            />

            {/* C. E-PORTFÓLIO DIGITAL + PERFIL ACADÉMICO (CV) */}
            <StudentEPortfolioPanel
              user={user}
              enrolledModules={studentContext.activeModules}
              activeSemesterLabel={studentContext.activeSemesterLabel}
              activeYearLabel={studentContext.activeYearLabel}
              refreshTrigger={portfolioRefreshKey}
              onPortfolioChanged={loadStudentPortfolioItems}
            />
          </>
        );
      })()}

      {/* ========================================================
          3. 4 MAIN ACADEMIC MODULES (Oculto para Estudantes; substituído por Recursos Didáticos)
          ======================================================== */}
      {(!user || !isEstudante) && (
      <div style={{ marginBottom: '2.5rem' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '1.25rem'
        }}>
          <div>
            <h2 style={{
              fontSize: '1.28rem',
              fontWeight: '700',
              color: 'var(--isp-slate-900)',
              margin: '0 0 0.25rem 0'
            }}>
              Módulos Académicos
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--isp-slate-500)' }}>
              {isIfoptec
                ? 'Formação técnica média e de saúde do Instituto de Formação Politécnica e de Tecnologias'
                : 'Pilares formativos e científicos do Instituto Superior Politécnico e de Tecnologias'}
            </p>
          </div>
        </div>

        <div className="enterprise-module-grid">
          {isIfoptec ? (
            <>
              <Link to="/ifoptec/cursos" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                    🩺
                  </div>
                  <span className="module-card-badge" style={{ background: '#f0f9ff', color: '#0284c7' }}>
                    IFOPTEC
                  </span>
                </div>
                <h3 className="module-card-title">Cursos Médios &amp; Saúde</h3>
                <p className="module-card-desc">
                  Cursos Técnicos Médios de 3 anos e Curta Duração de 6 meses (Medicina Geral, Enfermagem, Farmácia, Socorrismo).
                </p>
                <div className="module-card-footer">
                  <span>Ver Cursos IFOPTEC</span>
                  <span>→</span>
                </div>
              </Link>

              <Link to="/ifoptec/ensino" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                    🎓
                  </div>
                  <span className="module-card-badge" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                    Ensino Técnico
                  </span>
                </div>
                <h3 className="module-card-title">Ensino</h3>
                <p className="module-card-desc">
                  Planos pedagógicos, unidades curriculares, bibliotecas digitais e acompanhamento escolar do IFOPTEC.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>

              <Link to="/ifoptec/homeschool" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                    🏫
                  </div>
                  <span className="module-card-badge" style={{ background: '#fffbeb', color: '#d97706' }}>
                    Híbrido
                  </span>
                </div>
                <h3 className="module-card-title">Ambiente Virtual de Aprendizagem</h3>
                <p className="module-card-desc">
                  Ambiente de aprendizagem híbrida e salas de aula virtuais para os cursos técnicos médios e de saúde.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>
            </>
          ) : (
            <>
              {/* Ensino */}
              <Link to="/ensino" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
                    🎓
                  </div>
                  <span className="module-card-badge" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                    8 Secções
                  </span>
                </div>
                <h3 className="module-card-title">Ensino</h3>
                <p className="module-card-desc">
                  Projetos Educativos, Projetos Curriculares, Bibliotecas Digitais, Laboratórios, Estatística Académica e Pedagógica, Calendário e Eventos Científicos.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>

              {/* Extensão */}
              <Link to="/extensao" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#d1fae5', color: '#059669' }}>
                    🤝
                  </div>
                  <span className="module-card-badge" style={{ background: '#ecfdf5', color: '#059669' }}>
                    6 Centros de Práticas
                  </span>
                </div>
                <h3 className="module-card-title">Extensão</h3>
                <p className="module-card-desc">
                  Centros de Práticas Médicas, Empresariais, Resolução de Conflitos, Tecnológicas, Psicológicas e de Saúde Pública com os respetivos Projetos e Parceiros.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>

              {/* Investigação */}
              <Link to="/investigacao" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>
                    🔬
                  </div>
                  <span className="module-card-badge" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
                    6 Laboratórios
                  </span>
                </div>
                <h3 className="module-card-title">Investigação</h3>
                <p className="module-card-desc">
                  Laboratórios de Farmacologia, Exames Médicos, Microbiologia e Anatomia Patológica, Saúde Digital, Tecnologia e Inteligência Artificial e Medicina Dentária.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>

              {/* Tecnologia e Inovação */}
              <Link to="/tecnologia-inovacao" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>
                    💡
                  </div>
                  <span className="module-card-badge" style={{ background: '#f0f9ff', color: '#0284c7' }}>
                    5 Áreas
                  </span>
                </div>
                <h3 className="module-card-title">Inovação & Tecnologia</h3>
                <p className="module-card-desc">
                  Projectos Tecnológicos, Laboratório de Inovação, Desenvolvimento de Competências, Exposição de Protótipos e Parcerias Empresariais.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>

              {/* Ambiente Virtual e Aprendizagem */}
              <Link to="/homeschool" className="enterprise-module-card">
                <div className="module-card-top">
                  <div className="module-card-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
                    🏫
                  </div>
                  <span className="module-card-badge" style={{ background: '#fffbeb', color: '#d97706' }}>
                    Híbrido
                  </span>
                </div>
                <h3 className="module-card-title">Ambiente Virtual de Aprendizagem</h3>
                <p className="module-card-desc">
                  Ambiente oficial de aprendizagem híbrida e salas de aula virtuais. Acompanhe aulas teóricas e práticas, sumários, manuais, guias e tutoria.
                </p>
                <div className="module-card-footer">
                  <span>Aceder ao Módulo</span>
                  <span>→</span>
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
      )}

      {/* ========================================================
          4. RECENT ACTIVITIES / REAL CONTENT & QUICK SHORTCUTS
          ======================================================== */}
      <div className="dashboard-twocol-grid">
        {/* Atividades Recentes */}
        <div style={{
          background: 'var(--isp-white)',
          border: '1px solid var(--isp-slate-200)',
          borderRadius: 'var(--isp-radius-lg)',
          padding: '1.5rem',
          boxShadow: 'var(--isp-shadow-sm)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid var(--isp-slate-100)'
          }}>
            <h3 style={{
              fontSize: '1.05rem',
              fontWeight: '700',
              color: 'var(--isp-slate-900)',
              margin: 0
            }}>
              📰 Publicações Recentes
            </h3>
            <Link
              to="/dashboard/feed"
              style={{
                fontSize: '0.84rem',
                fontWeight: '600',
                color: 'var(--isp-blue-600)',
                textDecoration: 'none'
              }}
            >
              Ver Todas →
            </Link>
          </div>

          {loading ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--isp-slate-400)' }}>
              A carregar publicações...
            </div>
          ) : recentPosts.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--isp-slate-400)' }}>
              Ainda não existem publicações disponíveis.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {recentPosts.map((post) => (
                <div
                  key={post.id}
                  style={{
                    padding: '0.85rem',
                    background: 'var(--isp-slate-50)',
                    borderRadius: 'var(--isp-radius-md)',
                    border: '1px solid var(--isp-slate-200)'
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '0.35rem'
                  }}>
                    <strong style={{ fontSize: '0.92rem', color: 'var(--isp-slate-900)' }}>
                      {post.titulo}
                    </strong>
                    <span style={{
                      fontSize: '0.7rem',
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: '#e0e7ff',
                      color: '#4338ca'
                    }}>
                      {post.tipo || 'Post'}
                    </span>
                  </div>
                  <p style={{
                    fontSize: '0.84rem',
                    color: 'var(--isp-slate-600)',
                    margin: '0 0 0.4rem 0',
                    lineHeight: '1.4',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}>
                    {post.conteudo}
                  </p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--isp-slate-400)' }}>
                    Por {post.nome || 'Autor'} {post.data_criacao && `• ${new Date(post.data_criacao).toLocaleDateString('pt-PT')}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ferramentas e Comunicação Rápida */}
        <div style={{
          background: 'var(--isp-white)',
          border: '1px solid var(--isp-slate-200)',
          borderRadius: 'var(--isp-radius-lg)',
          padding: '1.5rem',
          boxShadow: 'var(--isp-shadow-sm)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: '1rem',
            paddingBottom: '0.75rem',
            borderBottom: '1px solid var(--isp-slate-100)'
          }}>
            <h3 style={{
              fontSize: '1.05rem',
              fontWeight: '700',
              color: 'var(--isp-slate-900)',
              margin: 0
            }}>
              ⚡ Atalhos &amp; Comunicação
            </h3>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <Link
              to={isIfoptec ? '/ifoptec/chat-global' : '/dashboard/chat-global'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem',
                background: 'var(--isp-blue-50)',
                border: '1px solid var(--isp-blue-100)',
                borderRadius: 'var(--isp-radius-md)',
                textDecoration: 'none',
                color: 'var(--isp-slate-900)',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '1.5rem' }}>💬</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--isp-blue-700)' }}>
                  Chat Room {institution.shortName}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--isp-slate-600)' }}>
                  Canal de comunicação instantânea para toda a comunidade académica
                </div>
              </div>
              <span style={{ color: 'var(--isp-blue-600)', fontWeight: 'bold' }}>→</span>
            </Link>

            {!isIfoptec && (
              <Link
                to="/tecnologia-inovacao"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.85rem',
                  padding: '0.85rem',
                  background: '#f0f9ff',
                  border: '1px solid #bae6fd',
                  borderRadius: 'var(--isp-radius-md)',
                  textDecoration: 'none',
                  color: 'var(--isp-slate-900)',
                  transition: 'all 0.2s'
                }}
              >
                <span style={{ fontSize: '1.5rem' }}>💡</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: '700', fontSize: '0.92rem', color: '#0369a1' }}>
                    Inovação & Tecnologia
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--isp-slate-600)' }}>
                    Projectos tecnológicos, laboratório de inovação e protótipos
                  </div>
                </div>
                <span style={{ color: '#0284c7', fontWeight: 'bold' }}>→</span>
              </Link>
            )}

            <Link
              to={isIfoptec ? '/ifoptec/chatbot' : '/chatbot'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem',
                background: 'var(--isp-purple-50)',
                border: '1px solid var(--isp-purple-100)',
                borderRadius: 'var(--isp-radius-md)',
                textDecoration: 'none',
                color: 'var(--isp-slate-900)',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '1.5rem' }}>🤖</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--isp-purple-600)' }}>
                  Assistente Pedagógico
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--isp-slate-600)' }}>
                  Orientação académica, pedagógica e de estudo em tempo real
                </div>
              </div>
              <span style={{ color: 'var(--isp-purple-600)', fontWeight: 'bold' }}>→</span>
            </Link>

            <Link
              to="/users"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem',
                background: 'var(--isp-slate-50)',
                border: '1px solid var(--isp-slate-200)',
                borderRadius: 'var(--isp-radius-md)',
                textDecoration: 'none',
                color: 'var(--isp-slate-900)',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '1.5rem' }}>🔍</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--isp-slate-800)' }}>
                  Directório de Colegas &amp; Docentes
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--isp-slate-600)' }}>
                  Pesquise contactos institucionais e colegas de curso
                </div>
              </div>
              <span style={{ color: 'var(--isp-slate-400)', fontWeight: 'bold' }}>→</span>
            </Link>

            <Link
              to="/profile"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.85rem',
                padding: '0.85rem',
                background: 'var(--isp-slate-50)',
                border: '1px solid var(--isp-slate-200)',
                borderRadius: 'var(--isp-radius-md)',
                textDecoration: 'none',
                color: 'var(--isp-slate-900)',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ fontSize: '1.5rem' }}>👤</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '700', fontSize: '0.92rem', color: 'var(--isp-slate-800)' }}>
                  O Meu Perfil &amp; Portfólio
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--isp-slate-600)' }}>
                  Edite dados pessoais, competências e certificados
                </div>
              </div>
              <span style={{ color: 'var(--isp-slate-400)', fontWeight: 'bold' }}>→</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
