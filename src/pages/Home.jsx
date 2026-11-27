import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useInstitution } from '../context/InstitutionContext';
import TabelaCursosPropinasIspotec from '../components/TabelaCursosPropinasIspotec';
import { DESTAQUES_ACADEMICOS } from '../data/calendarioAcademico2026';

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const { switchInstitution } = useInstitution();

  // Utilizadores autenticados (Estudante, Docente, Admin) são encaminhados directamente para o Dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <>
      <style>{`
        .hero {
            background: linear-gradient(135deg, var(--primary-blue) 0%, #003366 50%, #004080 100%);
            color: white;
            padding: 4rem 1rem;
            position: relative;
            overflow: hidden;
        }
        .hero::before {
            content: '';
            position: absolute;
            top: -50%;
            right: -20%;
            width: 60%;
            height: 200%;
            background: radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 70%);
            pointer-events: none;
        }
        .hero::after {
            content: '';
            position: absolute;
            bottom: -30%;
            left: -10%;
            width: 40%;
            height: 150%;
            background: radial-gradient(circle, rgba(16, 185, 129, 0.15) 0%, transparent 60%);
            pointer-events: none;
        }
        .hero-content {
            max-width: 800px;
            margin: 0 auto;
            text-align: center;
            position: relative;
            z-index: 1;
        }
        .hero-logo {
            width: 100px;
            height: 100px;
            margin-bottom: 1.5rem;
            filter: drop-shadow(0 4px 20px rgba(0,0,0,0.3));
            animation: float 3s ease-in-out infinite;
        }
        @keyframes float {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
        }
        .hero-title {
            font-size: 2.5rem;
            font-weight: 700;
            margin: 0 0 0.5rem;
            line-height: 1.2;
        }
        .hero-subtitle {
            font-size: 1.1rem;
            opacity: 0.9;
            margin-bottom: 1.5rem;
            font-weight: 400;
        }
        .hero-badge {
            display: inline-block;
            background: rgba(16, 185, 129, 0.2);
            border: 1px solid rgba(16, 185, 129, 0.4);
            padding: 0.4rem 1rem;
            border-radius: 20px;
            font-size: 0.85rem;
            margin-bottom: 1.5rem;
        }
        .hero-buttons {
            display: flex;
            gap: 1rem;
            justify-content: center;
            flex-wrap: wrap;
        }
        .hero-btn {
            padding: 0.9rem 2rem;
            border-radius: 30px;
            font-size: 1rem;
            font-weight: 600;
            text-decoration: none;
            transition: all 0.3s;
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
        }
        .hero-btn-primary {
            background: linear-gradient(135deg, var(--accent-green), #059669);
            color: white;
            box-shadow: 0 4px 15px rgba(16, 185, 129, 0.4);
        }
        .hero-btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(16, 185, 129, 0.5);
            color: white;
        }
        .hero-btn-secondary {
            background: rgba(255,255,255,0.15);
            color: white;
            border: 2px solid rgba(255,255,255,0.3);
        }
        .hero-btn-secondary:hover {
            background: rgba(255,255,255,0.25);
            border-color: rgba(255,255,255,0.5);
            color: white;
        }
        
        /* Logged in user */
        .hero-user {
            margin-top: 1rem;
        }
        .hero-user-name {
            font-size: 1.5rem;
            font-weight: 600;
            margin-bottom: 1rem;
        }
        .hero-user-avatar {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--accent-green), #059669);
            color: white;
            font-size: 2rem;
            font-weight: 700;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1rem;
            border: 4px solid rgba(255,255,255,0.3);
        }
        
        /* Features Section */
        .features {
            padding: 4rem 0;
        }
        .features-title {
            text-align: center;
            font-size: 1.75rem;
            font-weight: 700;
            color: var(--text-dark);
            margin-bottom: 0.5rem;
        }
        .features-subtitle {
            text-align: center;
            color: var(--text-muted);
            margin-bottom: 3rem;
        }
        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 1.5rem;
        }
        .feature-card {
            background: var(--white);
            border-radius: var(--radius);
            padding: 2rem;
            box-shadow: var(--shadow);
            transition: all 0.3s;
            border: 1px solid transparent;
            position: relative;
            overflow: hidden;
        }
        .feature-card::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 4px;
            background: linear-gradient(90deg, var(--secondary-blue), var(--accent-green));
            opacity: 0;
            transition: opacity 0.3s;
        }
        .feature-card:hover {
            transform: translateY(-5px);
            box-shadow: var(--shadow-lg);
            border-color: var(--border-color);
        }
        .feature-card:hover::before {
            opacity: 1;
        }
        .feature-icon {
            width: 60px;
            height: 60px;
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.75rem;
            margin-bottom: 1.25rem;
        }
        .feature-icon.blue { background: linear-gradient(135deg, #dbeafe, #bfdbfe); }
        .feature-icon.green { background: linear-gradient(135deg, #d1fae5, #a7f3d0); }
        .feature-icon.purple { background: linear-gradient(135deg, #ede9fe, #ddd6fe); }
        .feature-icon.orange { background: linear-gradient(135deg, #fef3c7, #fde68a); }
        .feature-icon.pink { background: linear-gradient(135deg, #fce7f3, #fbcfe8); }
        .feature-icon.cyan { background: linear-gradient(135deg, #cffafe, #a5f3fc); }
        .feature-title {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--text-dark);
            margin-bottom: 0.5rem;
        }
        .feature-desc {
            color: var(--text-muted);
            font-size: 0.9rem;
            line-height: 1.6;
        }
        
        /* Stats Section */
        .stats {
            background: linear-gradient(135deg, #f8fafc, #f1f5f9);
            padding: 3rem 0;
            border-top: 1px solid var(--border-color);
            border-bottom: 1px solid var(--border-color);
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 2rem;
            text-align: center;
            max-width: 800px;
            margin: 0 auto;
            padding: 0 1rem;
        }
        .stat-item {
            padding: 1rem;
        }
        .stat-number {
            font-size: 2.5rem;
            font-weight: 700;
            color: var(--secondary-blue);
            line-height: 1;
        }
        .stat-label {
            color: var(--text-muted);
            font-size: 0.9rem;
            margin-top: 0.5rem;
        }
        
        /* CTA Section */
        .cta {
            text-align: center;
            padding: 4rem 1rem;
        }
        .cta-title {
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--text-dark);
            margin-bottom: 0.5rem;
        }
        .cta-text {
            color: var(--text-muted);
            margin-bottom: 1.5rem;
        }
        
        @media (max-width: 768px) {
            .hero {
                padding: 3rem 1rem;
            }
            .hero-title {
                font-size: 1.75rem;
            }
            .hero-subtitle {
                font-size: 1rem;
            }
            .hero-logo {
                width: 80px;
                height: 80px;
            }
            .hero-btn {
                padding: 0.75rem 1.5rem;
                font-size: 0.9rem;
            }
            .features {
                padding: 2.5rem 0;
            }
            .features-title {
                font-size: 1.4rem;
            }
            .feature-card {
                padding: 1.5rem;
            }
            .stat-number {
                font-size: 2rem;
            }
        }
      `}</style>

      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <img src="/assets/img/logo-ispotec.png" alt="ISPOTEC" className="hero-logo" />

          {/* New Multi-Institution Announcement Pill */}
          <div style={{ marginBottom: '1.25rem' }}>
            <Link
              to="/ifoptec"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(255,255,255,0.18)',
                border: '1px solid rgba(255,255,255,0.35)',
                padding: '0.45rem 1.15rem',
                borderRadius: '25px',
                color: '#fef08a',
                fontWeight: 700,
                fontSize: '0.84rem',
                textDecoration: 'none',
                backdropFilter: 'blur(6px)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
              }}
              title="Aceder ao IFOPTEC Online — Ensino Médio e de Saúde"
            >
              <span>🏥 Portal Integrado IFOPTEC (Cursos Médios &amp; Saúde)</span>
              <span>→</span>
            </Link>
          </div>
          
          {!isAuthenticated ? (
            <>
              <div className="hero-badge">🎓 Rede Social Académica</div>
              <h1 className="hero-title">ISPOTEC Online</h1>
              <p className="hero-subtitle">Plataforma de aprendizagem colaborativa do Instituto Superior Politécnico e de Tecnologias</p>
              
              <div className="hero-buttons">
                <Link to="/calendario-academico" className="hero-btn hero-btn-primary" style={{ background: 'linear-gradient(135deg, #0284c7, #0055a4)', boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)' }}>
                  📅 Calendário Académico →
                </Link>
                <Link to="/consultar-candidatura" className="hero-btn hero-btn-secondary">
                  🔍 Consultar Candidatura
                </Link>
                <Link to="/auth/login" className="hero-btn hero-btn-secondary">
                  Entrar
                </Link>
                <Link to="/ifoptec" className="hero-btn hero-btn-secondary" style={{ background: 'rgba(14, 165, 233, 0.25)', borderColor: 'rgba(14, 165, 233, 0.5)' }}>
                  Aceder ao IFOPTEC ↗
                </Link>
              </div>
            </>
          ) : (
            <div className="hero-user">
              <div className="hero-user-avatar">
                {(user?.nome ? user.nome.charAt(0) : 'U').toUpperCase()}
              </div>
              <p className="hero-user-name">Olá, {user?.nome}! 👋</p>
              <div className="hero-buttons">
                <Link to="/dashboard" className="hero-btn hero-btn-primary">
                  Ir para Dashboard →
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="container" style={{ paddingTop: '2.5rem' }}>
        {/* ============================================================ */}
        {/* SECÇÃO: INFORMAÇÕES ACADÉMICAS — ANO LETIVO 2026             */}
        {/* Visível apenas para visitantes não autenticados               */}
        {/* ============================================================ */}
        {!isAuthenticated && (
          <section style={{ margin: '0 0 2.5rem 0' }}>
            {/* Título da Secção */}
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <span style={{
                fontSize: '0.78rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                color: '#0055a4',
                background: '#dbeafe',
                padding: '0.35rem 0.85rem',
                borderRadius: '20px',
                display: 'inline-block',
                marginBottom: '0.6rem',
              }}>
                📅 Documento Oficial ISPOTEC
              </span>
              <h2 style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a', margin: '0 0 0.4rem' }}>
                Informações Académicas — Ano Lectivo 2026
              </h2>
              <p style={{ color: '#64748b', fontSize: '0.92rem', margin: '0 0 0.5rem' }}>
                Calendário Académico Institucional 2026 do Instituto Superior Politécnico de Tecnologias (ISPOTEC)
              </p>
            </div>

            {/* Cartões de Destaques Académicos */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
              gap: '1rem',
              marginBottom: '2rem',
            }}>
              {DESTAQUES_ACADEMICOS.map((d) => (
                <div
                  key={d.id}
                  style={{
                    background: '#fff',
                    border: `1px solid ${d.corFundo}`,
                    borderLeft: `4px solid ${d.cor}`,
                    borderRadius: '12px',
                    padding: '1.1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.85rem',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 6px 18px rgba(0,0,0,0.08)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.04)'; }}
                >
                  <div style={{
                    width: '40px',
                    height: '40px',
                    background: d.corFundo,
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    flexShrink: 0,
                  }}>
                    {d.icone}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.88rem', marginBottom: '0.2rem', lineHeight: 1.3 }}>
                      {d.titulo}
                    </div>
                    <div style={{ color: d.cor, fontWeight: 600, fontSize: '0.82rem' }}>
                      📆 {d.data}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Botão de acesso ao calendário completo */}
            <div style={{ textAlign: 'center', margin: '1.5rem 0' }}>
              <Link
                to="/calendario-academico"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  background: 'linear-gradient(135deg, #0055a4, #0284c7)',
                  color: '#fff',
                  padding: '0.9rem 2.2rem',
                  borderRadius: '30px',
                  textDecoration: 'none',
                  fontWeight: 700,
                  fontSize: '1rem',
                  boxShadow: '0 6px 20px rgba(0,85,164,0.35)',
                  transition: 'all 0.25s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 10px 28px rgba(0,85,164,0.45)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 6px 20px rgba(0,85,164,0.35)'; }}
              >
                📅 CONSULTAR CALENDÁRIO COMPLETO →
              </Link>
              <p style={{ color: '#94a3b8', fontSize: '0.78rem', marginTop: '0.6rem' }}>
                Acesso público · Sem necessidade de autenticação · Organizado por mês e semestre
              </p>
            </div>
          </section>
        )}

        {/* Tabela Oficial de Cursos e Propinas ISPOTEC (Inscrições 2027) - Visível apenas para visitantes */}
        {!isAuthenticated && <TabelaCursosPropinasIspotec />}

        {/* Core Academic Modules Section (Ensino, Extensão, Investigação, Tecnologia & Inovação, Ambiente Virtual e Aprendizagem) */}
        <section style={{ margin: '1.5rem 0 1rem 0' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <span style={{
              fontSize: '0.78rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: 'var(--isp-blue-600)',
              background: 'var(--isp-blue-50)',
              padding: '0.35rem 0.85rem',
              borderRadius: '20px',
              display: 'inline-block',
              marginBottom: '0.5rem'
            }}>
              Estrutura Institucional
            </span>
            <h2 className="features-title" style={{ margin: '0 0 0.5rem 0' }}>
              Módulos Centrais ISPOTEC &amp; IFOPTEC
            </h2>
            <p className="features-subtitle" style={{ margin: 0 }}>
              Ensino de excelência, extensão comunitária, investigação científica, inovação tecnológica e formação técnica
            </p>
          </div>

          <div className="enterprise-module-grid">
            {/* IFOPTEC Card in the Grid */}
            <Link to="/ifoptec" className="enterprise-module-card" style={{ borderColor: '#0284c7', background: 'linear-gradient(180deg, #f0f9ff 0%, #ffffff 100%)' }}>
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>🏥</div>
                <span className="module-card-badge" style={{ background: '#0284c7', color: '#fff' }}>IFOPTEC Online</span>
              </div>
              <h3 className="module-card-title">IFOPTEC (Ensino Médio &amp; Saúde)</h3>
              <p className="module-card-desc">Cursos Técnicos Médios de 3 anos e Curta Duração de 6 meses (Medicina Geral, Enfermagem, Farmácia, Socorrismo).</p>
              <div className="module-card-footer">
                <span style={{ color: '#0284c7', fontWeight: 700 }}>Conhecer IFOPTEC</span>
                <span>→</span>
              </div>
            </Link>

            <Link to="/ensino" className="enterprise-module-card">
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>🎓</div>
                <span className="module-card-badge" style={{ background: '#eff6ff', color: '#1d4ed8' }}>8 Secções</span>
              </div>
              <h3 className="module-card-title">Ensino</h3>
              <p className="module-card-desc">Projetos Educativos e Curriculares, Bibliotecas Digitais, Laboratórios, Estatísticas Académicas e Eventos Científicos.</p>
              <div className="module-card-footer">
                <span>Conhecer Ensino</span>
                <span>→</span>
              </div>
            </Link>

            <Link to="/extensao" className="enterprise-module-card">
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#d1fae5', color: '#059669' }}>🤝</div>
                <span className="module-card-badge" style={{ background: '#ecfdf5', color: '#059669' }}>6 Centros de Práticas</span>
              </div>
              <h3 className="module-card-title">Extensão</h3>
              <p className="module-card-desc">Centros de Práticas Médicas, Empresariais, Conflitos, Tecnológicas, Psicológicas e Saúde Pública associados aos cursos.</p>
              <div className="module-card-footer">
                <span>Conhecer Extensão</span>
                <span>→</span>
              </div>
            </Link>

            <Link to="/investigacao" className="enterprise-module-card">
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#ede9fe', color: '#7c3aed' }}>🔬</div>
                <span className="module-card-badge" style={{ background: '#f5f3ff', color: '#7c3aed' }}>6 Laboratórios</span>
              </div>
              <h3 className="module-card-title">Investigação</h3>
              <p className="module-card-desc">Laboratórios científicos de Farmacologia, Exames Médicos, Microbiologia, Saúde Digital, IA e Medicina Dentária.</p>
              <div className="module-card-footer">
                <span>Conhecer Investigação</span>
                <span>→</span>
              </div>
            </Link>

            <Link to="/tecnologia-inovacao" className="enterprise-module-card">
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#e0f2fe', color: '#0284c7' }}>💡</div>
                <span className="module-card-badge" style={{ background: '#f0f9ff', color: '#0284c7' }}>5 Áreas</span>
              </div>
              <h3 className="module-card-title">Inovação & Tecnologia</h3>
              <p className="module-card-desc">Projectos Tecnológicos, Laboratório de Inovação, Desenvolvimento de Competências, Exposição de Protótipos e Parcerias Empresariais.</p>
              <div className="module-card-footer">
                <span>Conhecer Inovação & Tecnologia</span>
                <span>→</span>
              </div>
            </Link>

            <Link to="/homeschool" className="enterprise-module-card">
              <div className="module-card-top">
                <div className="module-card-icon" style={{ background: '#fef3c7', color: '#d97706' }}>🏫</div>
                <span className="module-card-badge" style={{ background: '#fffbeb', color: '#d97706' }}>Híbrido</span>
              </div>
              <h3 className="module-card-title">Ambiente Virtual de Aprendizagem</h3>
              <p className="module-card-desc">Ambiente oficial de aprendizagem híbrida e salas de aula virtuais. Acompanhe aulas teóricas e práticas, planos e laboratórios digitais.</p>
              <div className="module-card-footer">
                <span>Aceder ao Ambiente Virtual</span>
                <span>→</span>
              </div>
            </Link>
          </div>
        </section>

        {/* Features Section */}
        <section className="features">
          <h2 className="features-title">Recursos &amp; Ferramentas da Plataforma</h2>
          <p className="features-subtitle">Tecnologia para potenciar o seu percurso académico</p>
          
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon blue">👥</div>
              <h3 className="feature-title">Grupos de Estudo</h3>
              <p className="feature-desc">Participe em grupos por disciplina, partilhe materiais e colabore com colegas em projetos.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon green">💼</div>
              <h3 className="feature-title">Portfólio Académico</h3>
              <p className="feature-desc">Crie e partilhe o seu portfólio com trabalhos, projetos e certificações.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon purple">🤖</div>
              <h3 className="feature-title">Assistente Pedagógico</h3>
              <p className="feature-desc">Tire dúvidas de estudo, metodologia e pesquisas com apoio oficial 24/7.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon orange">💬</div>
              <h3 className="feature-title">Chat em Tempo Real</h3>
              <p className="feature-desc">Converse com colegas e docentes através de chat individual ou em grupo.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon pink">📰</div>
              <h3 className="feature-title">Feed de Publicações</h3>
              <p className="feature-desc">Acompanhe as últimas publicações, artigos e discussões da comunidade.</p>
            </div>
            
            <div className="feature-card">
              <div className="feature-icon cyan">🔍</div>
              <h3 className="feature-title">Encontrar Colegas</h3>
              <p className="feature-desc">Pesquise e conecte-se com estudantes, docentes e especialistas.</p>
            </div>
          </div>
        </section>
      </div>

      {/* Stats Section */}
      <section className="stats">
        <div className="stats-grid">
          <div className="stat-item">
            <div className="stat-number">100%</div>
            <div className="stat-label">Gratuito</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">24/7</div>
            <div className="stat-label">Disponível</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">🔒</div>
            <div className="stat-label">Seguro</div>
          </div>
          <div className="stat-item">
            <div className="stat-number">📱</div>
            <div className="stat-label">Mobile-friendly</div>
          </div>
        </div>
      </section>

      <div className="container">
        {/* CTA Section */}
        {!isAuthenticated && (
          <section className="cta">
            <h2 className="cta-title">Pronto para começar?</h2>
            <p className="cta-text">Junte-se à comunidade ISPOTEC &amp; IFOPTEC e potencialize a sua aprendizagem</p>
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/auth/register" className="btn btn-success" style={{ padding: '0.9rem 2.5rem', fontSize: '1rem' }}>
                Criar Conta Grátis
              </Link>
            </div>
          </section>
        )}
      </div>
    </>
  );
}
