import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DESTAQUES_ACADEMICOS } from '../data/calendarioAcademico2026';
import { DIGITAL_LAB_CATEGORIES } from './laboratorio/LaboratorioVirtual';

export default function Home() {
  const { isAuthenticated } = useAuth();

  // Utilizadores autenticados (Estudante, Docente, Admin) são encaminhados directamente para o Dashboard
  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <>
      <style>{`
        .hero {
            background: linear-gradient(135deg, #002855 0%, #003d7a 52%, #0055a4 100%);
            color: #ffffff;
            padding: 3.75rem 1.5rem 3.5rem;
            position: relative;
            overflow: hidden;
            border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }
        .hero-content {
            max-width: 760px;
            margin: 0 auto;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
        }
        .hero-logo-wrap {
            width: 108px;
            height: 108px;
            border-radius: 24px;
            background: rgba(255, 255, 255, 0.96);
            padding: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1.35rem;
            box-shadow: 0 10px 28px rgba(0, 15, 38, 0.24);
        }
        .hero-logo {
            width: 100%;
            height: 100%;
            object-fit: contain;
            display: block;
        }
        .hero-title {
            font-size: 2.6rem;
            font-weight: 800;
            letter-spacing: 0.06em;
            margin: 0 0 1.1rem;
            line-height: 1.1;
            color: #ffffff;
        }
        .hero-academic-divider {
            width: 56px;
            height: 3px;
            border-radius: 999px;
            background: rgba(255, 255, 255, 0.35);
            margin: 0 auto 1.25rem;
        }
        .hero-academic-title {
            font-size: 1.4rem;
            font-weight: 600;
            margin: 0 0 0.6rem;
            line-height: 1.35;
            color: #f0f7ff;
            letter-spacing: -0.01em;
        }
        .hero-academic-desc {
            font-size: 1.02rem;
            line-height: 1.6;
            color: rgba(255, 255, 255, 0.86);
            max-width: 600px;
            margin: 0 auto;
            font-weight: 400;
        }

        /* Academic Highlights Section */
        .academic-highlights-section {
            margin: 0 0 2.75rem;
        }
        .academic-highlights-header {
            text-align: center;
            margin-bottom: 1.5rem;
        }
        .academic-highlights-kicker {
            font-size: 0.8rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.08em;
            color: #0055a4;
            margin: 0 0 0.35rem;
        }
        .academic-highlights-sub {
            font-size: 1.25rem;
            font-weight: 700;
            color: #0f172a;
            margin: 0;
        }
        .academic-highlights-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
            gap: 1rem;
            margin-bottom: 1.75rem;
        }
        .academic-highlight-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 1.05rem 1.2rem;
            display: flex;
            align-items: flex-start;
            gap: 0.85rem;
            box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
            transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .academic-highlight-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(15, 23, 42, 0.07);
            border-color: #cbd5e1;
        }
        .academic-calendar-cta {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.55rem;
            background: #0055a4;
            color: #ffffff;
            padding: 0.85rem 2rem;
            border-radius: 999px;
            text-decoration: none;
            font-weight: 700;
            font-size: 0.96rem;
            box-shadow: 0 4px 14px rgba(0, 85, 164, 0.25);
            transition: transform 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease;
        }
        .academic-calendar-cta:hover {
            background: #004080;
            color: #ffffff;
            transform: translateY(-2px);
            box-shadow: 0 8px 20px rgba(0, 85, 164, 0.32);
        }

        /* Digital Laboratories Section */
        .digital-labs-section {
            margin: 3rem 0 1rem;
        }
        .digital-labs-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(min(100%, 270px), 1fr));
            gap: 1.25rem;
        }
        .digital-lab-card {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 1.35rem;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
            transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .digital-lab-card:hover {
            transform: translateY(-3px);
            box-shadow: 0 10px 22px rgba(15, 23, 42, 0.08);
            border-color: #cbd5e1;
        }
        .digital-lab-head {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            margin-bottom: 0.75rem;
        }
        .digital-lab-icon {
            width: 44px;
            height: 44px;
            border-radius: 10px;
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.35rem;
            flex-shrink: 0;
        }
        .digital-lab-title {
            font-size: 1.02rem;
            font-weight: 700;
            color: #0f172a;
            margin: 0 0 0.2rem;
            line-height: 1.25;
        }
        .digital-lab-tag {
            display: inline-block;
            font-size: 0.72rem;
            font-weight: 600;
            color: #065f46;
            background: #d1fae5;
            padding: 0.15rem 0.55rem;
            border-radius: 999px;
        }
        .digital-lab-desc {
            color: #475569;
            font-size: 0.87rem;
            line-height: 1.55;
            margin: 0 0 1.1rem;
        }
        .digital-lab-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.45rem;
            width: 100%;
            padding: 0.65rem 1rem;
            border-radius: 8px;
            background: #0055a4;
            color: #ffffff;
            text-decoration: none;
            font-size: 0.86rem;
            font-weight: 600;
            transition: background-color 0.2s ease, transform 0.2s ease;
            box-sizing: border-box;
        }
        .digital-lab-link:hover {
            background: #004080;
            color: #ffffff;
        }
        
        /* Features Section */
        .features {
            padding: 3.5rem 0;
        }
        .features-title {
            text-align: center;
            font-size: 1.65rem;
            font-weight: 700;
            color: var(--text-dark);
            margin-bottom: 0.5rem;
        }
        .features-subtitle {
            text-align: center;
            color: var(--text-muted);
            margin-bottom: 2.5rem;
        }
        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(min(100%, 270px), 1fr));
            gap: 1.25rem;
        }
        .feature-card {
            background: var(--white);
            border-radius: var(--radius);
            padding: 1.75rem;
            box-shadow: var(--shadow);
            transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;
            border: 1px solid #e2e8f0;
            position: relative;
            overflow: hidden;
        }
        .feature-card:hover {
            transform: translateY(-3px);
            box-shadow: var(--shadow-lg);
            border-color: #cbd5e1;
        }
        .feature-icon {
            width: 54px;
            height: 54px;
            border-radius: var(--radius-sm);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.6rem;
            margin-bottom: 1.1rem;
        }
        .feature-icon.blue { background: linear-gradient(135deg, #dbeafe, #bfdbfe); }
        .feature-icon.green { background: linear-gradient(135deg, #d1fae5, #a7f3d0); }
        .feature-icon.purple { background: linear-gradient(135deg, #ede9fe, #ddd6fe); }
        .feature-icon.orange { background: linear-gradient(135deg, #fef3c7, #fde68a); }
        .feature-icon.pink { background: linear-gradient(135deg, #fce7f3, #fbcfe8); }
        .feature-icon.cyan { background: linear-gradient(135deg, #cffafe, #a5f3fc); }
        .feature-title {
            font-size: 1.08rem;
            font-weight: 600;
            color: var(--text-dark);
            margin-bottom: 0.45rem;
        }
        .feature-desc {
            color: var(--text-muted);
            font-size: 0.9rem;
            line-height: 1.6;
        }
        
        /* Stats Section */
        .stats {
            background: linear-gradient(135deg, #f8fafc, #f1f5f9);
            padding: 2.75rem 0;
            border-top: 1px solid var(--border-color);
            border-bottom: 1px solid var(--border-color);
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
            gap: 1.5rem;
            text-align: center;
            max-width: 800px;
            margin: 0 auto;
            padding: 0 1rem;
        }
        .stat-item {
            padding: 0.75rem;
        }
        .stat-number {
            font-size: 2.25rem;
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
            padding: 3.5rem 1rem;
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
                padding: 2.75rem 1.25rem 2.5rem;
            }
            .hero-logo-wrap {
                width: 86px;
                height: 86px;
                border-radius: 20px;
                padding: 10px;
                margin-bottom: 1.1rem;
            }
            .hero-title {
                font-size: 2rem;
                margin-bottom: 0.9rem;
            }
            .hero-academic-title {
                font-size: 1.15rem;
            }
            .hero-academic-desc {
                font-size: 0.94rem;
            }
            .academic-highlights-sub {
                font-size: 1.12rem;
            }
            .academic-calendar-cta {
                width: 100%;
                max-width: 340px;
                padding: 0.85rem 1.25rem;
                font-size: 0.92rem;
            }
            .features {
                padding: 2.5rem 0;
            }
            .features-title {
                font-size: 1.35rem;
            }
            .feature-card {
                padding: 1.35rem;
            }
            .stat-number {
                font-size: 1.9rem;
            }
        }
      `}</style>

      {/* Hero Section — Identidade Institucional e Informações Académicas */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-logo-wrap">
            <img src="/assets/img/logo-ispotec.png" alt="Logótipo oficial do ISPOTEC" className="hero-logo" />
          </div>
          <h1 className="hero-title">ISPOTEC</h1>
          <div className="hero-academic-divider" aria-hidden="true" />
          <h2 className="hero-academic-title">Informações Académicas — Ano Lectivo 2026</h2>
          <p className="hero-academic-desc">
            Calendário Académico Institucional 2026 do Instituto Superior Politécnico de Tecnologias (ISPOTEC).
          </p>
        </div>
      </section>

      <div className="container" style={{ paddingTop: '2.25rem' }}>
        {/* ============================================================ */}
        {/* SECÇÃO: DESTAQUES DO CALENDÁRIO ACADÉMICO 2026                */}
        {/* ============================================================ */}
        <section className="academic-highlights-section">
          <div className="academic-highlights-header">
            <p className="academic-highlights-kicker">Datas Chave</p>
            <h3 className="academic-highlights-sub">Marcos Principais do Ano Lectivo 2026</h3>
          </div>

          <div className="academic-highlights-grid">
            {DESTAQUES_ACADEMICOS.map((d) => (
              <div
                key={d.id}
                className="academic-highlight-card"
                style={{ borderLeft: `4px solid ${d.cor}` }}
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

          <div style={{ textAlign: 'center' }}>
            <Link to="/calendario-academico" className="academic-calendar-cta">
              📅 Consultar Calendário Académico Completo →
            </Link>
            <p style={{ color: '#64748b', fontSize: '0.8rem', marginTop: '0.6rem', marginBottom: 0 }}>
              Acesso público · Sem necessidade de autenticação · Organizado por mês e semestre
            </p>
          </div>
        </section>

        {/* Core Academic Modules Section (Ensino, Extensão, Investigação, Tecnologia & Inovação, Ambiente Virtual e Aprendizagem) */}
        <section style={{ margin: '0 0 1.25rem 0' }}>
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

        {/* Laboratórios Digitais Section */}
        <section className="digital-labs-section" aria-labelledby="digital-labs-heading">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <span style={{
              fontSize: '0.78rem',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px',
              color: '#065f46',
              background: '#d1fae5',
              padding: '0.35rem 0.85rem',
              borderRadius: '20px',
              display: 'inline-block',
              marginBottom: '0.5rem'
            }}>
              Simulação &amp; Prática Virtual
            </span>
            <h2 id="digital-labs-heading" className="features-title" style={{ margin: '0 0 0.5rem 0' }}>
              Laboratórios Digitais
            </h2>
            <p className="features-subtitle" style={{ margin: 0 }}>
              Ambientes virtuais de simulação clínica, anatomia 3D, experimentação científica e realidade virtual
            </p>
          </div>

          <div className="digital-labs-grid">
            {DIGITAL_LAB_CATEGORIES.flatMap((cat) => cat.platforms).map((lab) => (
              <div key={lab.name} className="digital-lab-card">
                <div>
                  <div className="digital-lab-head">
                    <div className="digital-lab-icon">{lab.icon}</div>
                    <div>
                      <h3 className="digital-lab-title">{lab.name}</h3>
                      <span className="digital-lab-tag">{lab.category}</span>
                    </div>
                  </div>
                  <p className="digital-lab-desc">{lab.description}</p>
                </div>

                <a
                  href={lab.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="digital-lab-link"
                >
                  <span>Aceder ao Laboratório</span>
                  <span>↗</span>
                </a>
              </div>
            ))}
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
