import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { portfolioService } from '../services/portfolioService';
import { getFileUrl } from '../services/api';

const STATE_BADGES = {
  em_elaboracao: { label: 'Em elaboração', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
  submetido: { label: 'Submetido', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  validado: { label: 'Validado', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  em_revisao: { label: 'Em Revisão', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  aprovado: { label: 'Aprovado', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  concluido: { label: 'Concluído', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  rejeitado: { label: 'Rejeitado', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
};

const RESEARCH_CATS = new Set(['trabalho_investigativo', 'artigo', 'projectos', 'projeto']);
const EXTENSION_CATS = new Set(['trabalho_extensao']);
const COLLAB_CATS = new Set(['trabalho_grupo', 'estagio_campo', 'estagio_pratico', 'feira', 'seminario_jornada']);
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

function getStateBadge(estado) {
  return STATE_BADGES[estado] || STATE_BADGES.submetido;
}

function formatDatePt(value) {
  if (!value) return '—';
  try {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return String(value);
    return dt.toLocaleDateString('pt-PT');
  } catch {
    return String(value);
  }
}

export default function StudentEPortfolioPanel({
  user,
  enrolledModules = [],
  activeSemesterLabel = '',
  activeYearLabel = '',
  compactHeader = false,
  refreshTrigger = 0,
  onPortfolioChanged,
}) {
  const [subTab, setSubTab] = useState('investigativos'); // 'investigativos' | 'extensao' | 'perfil-academico' | 'outros'
  const [items, setItems] = useState([]);
  const [cv, setCv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cvLoading, setCvLoading] = useState(false);
  const [feedback, setFeedback] = useState({ msg: '', tipo: '' });

  // Form modal state for create/edit
  const [formModal, setFormModal] = useState(null); // { mode: 'create' | 'edit', kind: 'investigacao' | 'extensao' | 'outro', item }
  const [formState, setFormState] = useState({});
  const [ficheiro, setFicheiro] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Academic CV complementary editing
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [compDraft, setCompDraft] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const userId = user?.id || user?._id;
  const userRole = String(user?.tipo || '').toLowerCase().trim();
  const isStaff = ['admin', 'especialista', 'administrador', 'diretor', 'coordenador', 'docente'].includes(userRole);
  const isOwnerOrStudent = Boolean(userId);

  const notify = (msg, tipo = 'sucesso') => {
    setFeedback({ msg, tipo });
    setTimeout(() => setFeedback({ msg: '', tipo: '' }), 4500);
  };

  const loadAll = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [portfolioList, cvData] = await Promise.all([
        portfolioService.getByUserId(userId),
        portfolioService.getMyAcademicCv(),
      ]);
      setItems(Array.isArray(portfolioList) ? portfolioList : []);
      if (cvData) {
        setCv(cvData);
        setBioDraft(cvData.biografia?.manual || '');
        setCompDraft(Array.isArray(cvData.competencias) ? cvData.competencias.join(', ') : '');
      }
    } catch (err) {
      console.warn('[StudentEPortfolioPanel.loadAll]', err?.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshTrigger]);

  const researchItems = useMemo(
    () => items.filter((i) => RESEARCH_CATS.has(String(i.categoria || '').toLowerCase())),
    [items]
  );

  const extensionItems = useMemo(
    () => items.filter((i) => EXTENSION_CATS.has(String(i.categoria || '').toLowerCase())),
    [items]
  );

  const otherItems = useMemo(
    () =>
      items.filter((i) => {
        const c = String(i.categoria || '').toLowerCase();
        return !RESEARCH_CATS.has(c) && !EXTENSION_CATS.has(c) && !COLLAB_CATS.has(c);
      }),
    [items]
  );

  const openModal = (kind, mode = 'create', item = {}) => {
    const defaultCat =
      kind === 'investigacao'
        ? 'trabalho_investigativo'
        : kind === 'extensao'
        ? 'trabalho_extensao'
        : 'trabalho_academico';

    setFormState({
      titulo: item.titulo || '',
      descricao: item.descricao || '',
      categoria: item.categoria || defaultCat,
      disciplina_modulo: item.disciplina_modulo || enrolledModules[0]?.nome || '',
      ano_letivo: item.ano_letivo || String(new Date().getFullYear()),
      semestre: item.semestre || activeSemesterLabel || '1º Semestre',
      orientador: item.orientador || '',
      entidade_comunidade: item.entidade_comunidade || '',
      participantes: item.participantes || '',
      data_realizacao: item.data_realizacao || new Date().toISOString().substring(0, 10),
      periodo_realizacao: item.periodo_realizacao || '',
      competencias: Array.isArray(item.competencias) ? item.competencias.join(', ') : item.competencias || '',
    });
    setFicheiro(null);
    setFormModal({ mode, kind, item });
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFicheiro(null);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      notify('O ficheiro excede o limite máximo permitido de 15 MB.', 'erro');
      e.target.value = '';
      return;
    }
    setFicheiro(file);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formModal || !formState.titulo?.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        ...formState,
        ...(ficheiro ? { ficheiro } : {}),
      };
      if (formModal.mode === 'edit') {
        await portfolioService.updateItem(formModal.item.id || formModal.item._id, payload);
        notify('Registo actualizado e Perfil Académico sincronizado!');
      } else {
        await portfolioService.addItem(payload);
        notify('Trabalho registado no E-Portfólio e sincronizado com o Perfil Académico!');
      }
      setFormModal(null);
      setFicheiro(null);
      await loadAll();
      onPortfolioChanged?.();
    } catch (err) {
      notify(err?.message || 'Não foi possível guardar o registo.', 'erro');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Deseja eliminar "${item.titulo}" do E-Portfólio?`)) return;
    const ok = await portfolioService.deleteItem(item.id || item._id);
    if (ok) {
      notify('Item removido do E-Portfólio.');
      await loadAll();
      onPortfolioChanged?.();
    } else {
      notify('Erro ao eliminar item.', 'erro');
    }
  };

  const handleStaffValidate = async (item, newState) => {
    try {
      await portfolioService.updateItem(item.id || item._id, { estado: newState });
      notify(`Estado actualizado para "${STATE_BADGES[newState]?.label || newState}".`);
      await loadAll();
      onPortfolioChanged?.();
    } catch (err) {
      notify(err?.message || 'Erro ao validar trabalho.', 'erro');
    }
  };

  const handleSaveCvDetails = async (e) => {
    e.preventDefault();
    setCvLoading(true);
    try {
      const updated = await portfolioService.updateMyAcademicCv({
        biografia_manual: bioDraft,
        competencias_confirmadas: compDraft,
      });
      setCv(updated);
      setEditingBio(false);
      notify('Biografia e competências do Perfil Académico actualizadas!');
    } catch (err) {
      notify(err?.message || 'Erro ao actualizar Perfil Académico.', 'erro');
    } finally {
      setCvLoading(false);
    }
  };

  const handleToggleShare = async () => {
    setCvLoading(true);
    try {
      const nextVal = !(cv?.partilha?.link_partilha_ativo);
      const updated = await portfolioService.updateMyAcademicCv({ link_partilha_ativo: nextVal });
      setCv(updated);
      notify(
        nextVal
          ? 'Link público do Perfil Académico activado.'
          : 'Perfil Académico definido como privado.'
      );
    } catch (err) {
      notify(err?.message || 'Erro ao alterar privacidade.', 'erro');
    } finally {
      setCvLoading(false);
    }
  };

  const shareUrl =
    cv?.partilha?.link_partilha_ativo && cv?.partilha?.share_token
      ? `${window.location.origin}/perfil-academico/${cv.partilha.share_token}`
      : '';

  const renderPortfolioCards = (list, kind) => {
    if (loading) {
      return <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>⏳ A carregar registos do E-Portfólio...</div>;
    }

    if (list.length === 0) {
      return (
        <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1.75rem', textAlign: 'center', color: '#64748b' }}>
          <div style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>
            {kind === 'investigacao' ? '🔬' : kind === 'extensao' ? '🤝' : '📁'}
          </div>
          <p style={{ margin: '0 0 0.75rem', fontSize: '0.88rem' }}>
            {kind === 'investigacao'
              ? 'Ainda não registou nenhum trabalho investigativo.'
              : kind === 'extensao'
              ? 'Ainda não registou nenhum trabalho ou actividade de extensão.'
              : 'Nenhum outro registo nesta secção.'}
          </p>
          {isOwnerOrStudent && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal(kind, 'create')}>
              + {kind === 'investigacao' ? 'Registar Trabalho Investigativo' : kind === 'extensao' ? 'Registar Actividade de Extensão' : 'Adicionar Registo'}
            </button>
          )}
        </div>
      );
    }

    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: '1rem' }}>
        {list.map((item) => {
          const st = getStateBadge(item.estado);
          const hasFile = item.ficheiro && item.ficheiro !== '#';
          const fileUrl = hasFile ? getFileUrl(item.ficheiro) : '';

          return (
            <div
              key={item.id || item._id}
              style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '1.1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.75rem',
                boxShadow: '0 1px 3px rgba(15,23,42,0.04)',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}`, fontSize: '0.72rem', fontWeight: 700, padding: '0.18rem 0.55rem', borderRadius: '999px' }}>
                    {st.label}
                  </span>
                  <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                    {item.data_realizacao || formatDatePt(item.data_criacao)}
                  </span>
                </div>

                <h4 style={{ margin: '0 0 0.35rem', fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>
                  {item.titulo}
                </h4>

                {item.descricao && (
                  <p style={{ margin: '0 0 0.6rem', fontSize: '0.84rem', color: '#475569', lineHeight: 1.5, whiteSpace: 'pre-line' }}>
                    {item.descricao}
                  </p>
                )}

                <div style={{ fontSize: '0.78rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                  {item.disciplina_modulo && (
                    <div><strong>Módulo / Disciplina:</strong> {item.disciplina_modulo}</div>
                  )}
                  {(item.ano_letivo || item.semestre) && (
                    <div><strong>Período:</strong> {[item.ano_letivo, item.semestre].filter(Boolean).join(' · ')}</div>
                  )}
                  {item.orientador && (
                    <div><strong>Docente / Orientador:</strong> {item.orientador}</div>
                  )}
                  {item.entidade_comunidade && (
                    <div><strong>Entidade / Comunidade:</strong> {item.entidade_comunidade}</div>
                  )}
                  {item.periodo_realizacao && (
                    <div><strong>Período da Actividade:</strong> {item.periodo_realizacao}</div>
                  )}
                  {item.participantes && (
                    <div><strong>Participantes:</strong> {item.participantes}</div>
                  )}
                  {Array.isArray(item.competencias) && item.competencias.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.35rem' }}>
                      {item.competencias.map((c, idx) => (
                        <span key={idx} style={{ background: '#f1f5f9', color: '#334155', padding: '2px 7px', borderRadius: '6px', fontSize: '0.72rem', fontWeight: 600 }}>
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ borderTop: '1px solid #f1f5f9', paddingTop: '0.65rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem', alignItems: 'center' }}>
                {fileUrl && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-primary btn-sm"
                    style={{ fontSize: '0.76rem', padding: '0.32rem 0.65rem', textDecoration: 'none' }}
                  >
                    📎 {item.ficheiro_nome || 'Ver Documento'} ↗
                  </a>
                )}

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.76rem', padding: '0.32rem 0.65rem' }}
                  onClick={() => openModal(kind, 'edit', item)}
                >
                  ✏️ Editar
                </button>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  style={{ fontSize: '0.76rem', padding: '0.32rem 0.65rem', borderColor: '#fecaca', color: '#dc2626' }}
                  onClick={() => handleDelete(item)}
                >
                  🗑️ Apagar
                </button>

                {isStaff && (
                  <div style={{ width: '100%', display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                    <button type="button" onClick={() => handleStaffValidate(item, 'aprovado')} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', borderRadius: '5px', border: '1px solid #6ee7b7', background: '#d1fae5', color: '#065f46', fontWeight: 700, cursor: 'pointer' }}>
                      ✓ Aprovar
                    </button>
                    <button type="button" onClick={() => handleStaffValidate(item, 'concluido')} style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', borderRadius: '5px', border: '1px solid #93c5fd', background: '#dbeafe', color: '#1d4ed8', fontWeight: 700, cursor: 'pointer' }}>
                      ✓ Concluir
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <section id="e-portfolio-estudante" className="student-eportfolio-panel" style={{ scrollMarginTop: '84px' }}>
      <style>{`
        .student-eportfolio-panel {
          background: #ffffff;
          border: 1px solid var(--isp-slate-200);
          border-radius: var(--isp-radius-lg);
          padding: 1.5rem;
          margin-bottom: 2.25rem;
          box-shadow: var(--isp-shadow-sm);
        }

        .eportfolio-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem;
          margin-bottom: 1.25rem;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 0.85rem;
        }

        .eportfolio-tab-btn {
          border: 1px solid #e2e8f0;
          background: #f8fafc;
          color: #334155;
          border-radius: 9px;
          padding: 0.5rem 0.95rem;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          transition: all 0.15s ease;
        }

        .eportfolio-tab-btn.active {
          background: #0055a4;
          border-color: #0055a4;
          color: #ffffff;
        }

        .cv-section-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 1rem 1.15rem;
          margin-bottom: 0.9rem;
        }

        @media print {
          body * {
            visibility: hidden;
          }
          #printable-academic-cv, #printable-academic-cv * {
            visibility: visible;
          }
          #printable-academic-cv {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            background: #fff !important;
            border: none !important;
            padding: 1rem !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {!compactHeader && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <span className="student-menu-kicker">📁 Recursos Didáticos · E-Portfólio Digital</span>
            <h2 style={{ margin: '0.2rem 0 0.2rem', fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              E-Portfólio Digital do Estudante
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748b' }}>
              Documente trabalhos investigativos, actividades de extensão e acompanhe o seu Perfil Académico (CV) actualizado automaticamente.
            </p>
          </div>
          {activeYearLabel && activeSemesterLabel && (
            <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '0.3rem 0.75rem', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 700 }}>
              {activeYearLabel} · {activeSemesterLabel}
            </span>
          )}
        </div>
      )}

      {feedback.msg && (
        <div
          style={{
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            fontSize: '0.86rem',
            fontWeight: 600,
            background: feedback.tipo === 'erro' ? '#fef2f2' : '#ecfdf5',
            color: feedback.tipo === 'erro' ? '#991b1b' : '#065f46',
            border: `1px solid ${feedback.tipo === 'erro' ? '#fecaca' : '#a7f3d0'}`,
          }}
        >
          {feedback.msg}
        </div>
      )}

      {/* 3 Main Tabs + Legacy */}
      <div className="eportfolio-tabs">
        <button
          type="button"
          className={`eportfolio-tab-btn ${subTab === 'investigativos' ? 'active' : ''}`}
          onClick={() => setSubTab('investigativos')}
        >
          <span>🔬</span> Trabalhos Investigativos ({researchItems.length})
        </button>
        <button
          type="button"
          className={`eportfolio-tab-btn ${subTab === 'extensao' ? 'active' : ''}`}
          onClick={() => setSubTab('extensao')}
        >
          <span>🤝</span> Trabalhos de Extensão ({extensionItems.length})
        </button>
        <button
          type="button"
          className={`eportfolio-tab-btn ${subTab === 'perfil-academico' ? 'active' : ''}`}
          onClick={() => setSubTab('perfil-academico')}
        >
          <span>🎓</span> Perfil Académico (CV)
        </button>
        {otherItems.length > 0 && (
          <button
            type="button"
            className={`eportfolio-tab-btn ${subTab === 'outros' ? 'active' : ''}`}
            onClick={() => setSubTab('outros')}
          >
            <span>📂</span> Outros Registos ({otherItems.length})
          </button>
        )}
      </div>

      {/* 4.1. TRABALHOS INVESTIGATIVOS */}
      {subTab === 'investigativos' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                🔬 Trabalhos Investigativos
              </h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Registe artigos, pesquisas científicas e trabalhos de investigação ligados aos módulos do curso (PDF, DOCX ou imagem).
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('investigacao', 'create')}>
              + Novo Trabalho Investigativo
            </button>
          </div>
          {renderPortfolioCards(researchItems, 'investigacao')}
        </div>
      )}

      {/* 4.2. TRABALHOS DE EXTENSÃO */}
      {subTab === 'extensao' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                🤝 Trabalhos de Extensão
              </h3>
              <p style={{ margin: '0.15rem 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                Documente projectos comunitários, campanhas, estágios de intervenção social e relatórios/comprovativos.
              </p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('extensao', 'create')}>
              + Nova Actividade de Extensão
            </button>
          </div>
          {renderPortfolioCards(extensionItems, 'extensao')}
        </div>
      )}

      {/* 4.3. PERFIL ACADÉMICO — CV DO ESTUDANTE AUTOMATIZADO */}
      {subTab === 'perfil-academico' && (
        <div id="printable-academic-cv" style={{ background: '#ffffff', borderRadius: '12px' }}>
          <div className="no-print" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1.15rem', background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '0.85rem 1rem' }}>
            <div style={{ fontSize: '0.82rem', color: '#1e3a8a' }}>
              <strong>⚡ Actualização Automática Activa:</strong> O seu CV académico recolhe os registos validados (investigação, extensão, certificações e módulos) sem duplicação.
              {cv?.ultima_sincronizacao && (
                <span style={{ marginLeft: '0.4rem', color: '#475569' }}>
                  Última sincronização: {new Date(cv.ultima_sincronizacao).toLocaleString('pt-PT')}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHistory((v) => !v)}>
                🕒 Histórico ({cv?.historico_atualizacoes?.length || 0})
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                📄 Exportar PDF / Imprimir CV
              </button>
            </div>
          </div>

          {showHistory && (
            <div className="no-print cv-section-card" style={{ background: '#fffbeb', borderColor: '#fde68a' }}>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.9rem', color: '#92400e' }}>🕒 Histórico de Actualizações do Perfil Académico</h4>
              {(cv?.historico_atualizacoes || []).length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>Sem eventos de sincronização registados.</p>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.8rem', color: '#334155' }}>
                  {cv.historico_atualizacoes.slice(0, 10).map((h, i) => (
                    <li key={i} style={{ marginBottom: '0.25rem' }}>
                      <strong>{new Date(h.data).toLocaleString('pt-PT')}:</strong> {h.acao} — {h.detalhes}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* A. IDENTIFICAÇÃO ACADÉMICA */}
          <div className="cv-section-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderLeft: '4px solid #0055a4' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              {cv?.identificacao?.foto_perfil || user?.foto_perfil ? (
                <img
                  src={getFileUrl(cv?.identificacao?.foto_perfil || user?.foto_perfil)}
                  alt={user?.nome}
                  style={{ width: '64px', height: '64px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bfdbfe' }}
                />
              ) : (
                <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: '#0055a4', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', fontWeight: 800 }}>
                  {(user?.nome || 'E').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#0f172a' }}>
                  {cv?.identificacao?.nome || user?.nome || 'Estudante'}
                </h3>
                <div style={{ fontSize: '0.84rem', color: '#334155', marginTop: '0.15rem' }}>
                  <strong>Nº Estudante:</strong> {cv?.identificacao?.numero_estudante || user?.numero_estudante || 'Não atribuído'} ·{' '}
                  <strong>Instituição:</strong> {cv?.identificacao?.instituicao || user?.instituicao_nome || 'ISPOTEC Online'}
                </div>
                <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: '0.1rem' }}>
                  <strong>Curso:</strong> {cv?.identificacao?.curso || user?.curso || 'Não associado'} ·{' '}
                  {cv?.identificacao?.ano_curricular || user?.ano_curricular || ''} ·{' '}
                  <strong>Situação:</strong> {cv?.identificacao?.situacao_academica || 'Activo'}
                </div>
              </div>
            </div>

            <div className="no-print" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.35rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={handleToggleShare}
                disabled={cvLoading}
                style={{ fontSize: '0.78rem' }}
              >
                {cv?.partilha?.link_partilha_ativo ? '🔓 Partilha Activa (Tornar Privado)' : '🔒 Activar Link de Partilha'}
              </button>
              {shareUrl && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem' }}>
                  <a href={shareUrl} target="_blank" rel="noreferrer" style={{ color: '#0055a4' }}>
                    Abrir CV Público ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl);
                      setCopiedLink(true);
                      setTimeout(() => setCopiedLink(false), 2500);
                    }}
                    style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: '5px', padding: '0.15rem 0.45rem', cursor: 'pointer', fontSize: '0.72rem' }}
                  >
                    {copiedLink ? '✓ Copiado' : 'Copiar Link'}
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* G. BIOGRAFIA ACADÉMICA (AUTOMATIZADA + COMPLEMENTÁVEL) */}
          <div className="cv-section-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h4 style={{ margin: 0, fontSize: '0.96rem', color: '#0f172a' }}>📝 Biografia Académica</h4>
              <button
                type="button"
                className="no-print btn btn-secondary btn-sm"
                style={{ fontSize: '0.76rem', padding: '0.25rem 0.6rem' }}
                onClick={() => setEditingBio((v) => !v)}
              >
                {editingBio ? 'Cancelar' : '✏️ Complementar Biografia / Competências'}
              </button>
            </div>

            {cv?.biografia?.automatica && (
              <p style={{ margin: '0 0 0.5rem', fontSize: '0.88rem', color: '#334155', lineHeight: 1.55 }}>
                {cv.biografia.automatica}
              </p>
            )}
            {cv?.biografia?.manual && (
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#1e293b', lineHeight: 1.55, fontStyle: 'italic' }}>
                {cv.biografia.manual}
              </p>
            )}

            {editingBio && (
              <form onSubmit={handleSaveCvDetails} className="no-print" style={{ marginTop: '0.85rem', borderTop: '1px solid #e2e8f0', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                    Nota Biográfica Pessoal (complementa o resumo automático)
                  </label>
                  <textarea
                    rows="3"
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    placeholder="Descreva os seus interesses de investigação, objectivos formativos confirmados..."
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 700, display: 'block', marginBottom: '0.25rem' }}>
                    Competências Confirmadas (separadas por vírgula)
                  </label>
                  <input
                    type="text"
                    value={compDraft}
                    onChange={(e) => setCompDraft(e.target.value)}
                    placeholder="Ex: Programação Web, Metodologia Científica, Saúde Comunitária"
                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.86rem' }}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={cvLoading}>
                    {cvLoading ? 'A guardar...' : 'Guardar Perfil Académico'}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* B. FORMAÇÃO ACADÉMICA & CERTIFICAÇÕES */}
          <div className="cv-section-card">
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>🎓 Formação Académica &amp; Microcredenciais</h4>
            <div style={{ fontSize: '0.86rem', color: '#334155', marginBottom: '0.45rem' }}>
              <strong>Curso Frequentado:</strong> {cv?.formacao?.curso_frequentado || user?.curso || 'Não registado'}
            </div>
            {(cv?.formacao?.certificacoes || []).length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Ainda não existem certificações ou microcredenciais concluídas registadas na base de dados.</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.84rem', color: '#334155' }}>
                {cv.formacao.certificacoes.map((c) => (
                  <li key={c.id}>{c.titulo} ({c.tipo}) — {formatDatePt(c.data_emissao)}</li>
                ))}
              </ul>
            )}
          </div>

          {/* C. PRODUÇÃO CIENTÍFICA E INVESTIGATIVA */}
          <div className="cv-section-card">
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>🔬 Produção Científica e Investigativa</h4>
            {(cv?.producao_cientifica?.aprovados || []).length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Sem trabalhos investigativos validados/aprovados no CV.</div>
            ) : (
              <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: '#334155' }}>
                {cv.producao_cientifica.aprovados.map((r) => (
                  <li key={r.id}>
                    <strong>{r.titulo}</strong> {r.disciplina_modulo ? `· ${r.disciplina_modulo}` : ''} ({STATE_BADGES[r.estado]?.label || r.estado})
                  </li>
                ))}
              </ul>
            )}
            {(cv?.producao_cientifica?.submetidos_pendentes || []).length > 0 && (
              <div style={{ fontSize: '0.78rem', color: '#92400e', background: '#fef3c7', padding: '0.45rem 0.65rem', borderRadius: '6px' }}>
                ⏳ {cv.producao_cientifica.submetidos_pendentes.length} trabalho(s) submetido(s) a aguardar validação docente para inclusão definitiva no CV aprovado.
              </div>
            )}
          </div>

          {/* D. EXTENSÃO ACADÉMICA */}
          <div className="cv-section-card">
            <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>🤝 Extensão Académica</h4>
            {(cv?.extensao_academica?.aprovados || []).length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Sem trabalhos de extensão validados/aprovados no CV.</div>
            ) : (
              <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: '#334155' }}>
                {cv.extensao_academica.aprovados.map((ex) => (
                  <li key={ex.id}>
                    <strong>{ex.titulo}</strong> {ex.entidade_comunidade ? `· ${ex.entidade_comunidade}` : ''} ({STATE_BADGES[ex.estado]?.label || ex.estado})
                  </li>
                ))}
              </ul>
            )}
            {(cv?.extensao_academica?.submetidos_pendentes || []).length > 0 && (
              <div style={{ fontSize: '0.78rem', color: '#92400e', background: '#fef3c7', padding: '0.45rem 0.65rem', borderRadius: '6px' }}>
                ⏳ {cv.extensao_academica.submetidos_pendentes.length} actividade(s) de extensão submetida(s) a aguardar validação.
              </div>
            )}
          </div>

          {/* D2. APRENDIZAGEM COLABORATIVA INTEGRADA AO CV (Práticas, Colaborativas, Participação Científica) */}
          {[
            {
              key: 'praticas',
              title: '🛠️ Experiências Práticas (Estágios de Campo & Práticos)',
              emptyMsg: 'Sem estágios de campo ou práticos validados no CV.',
              pendingLabel: 'estágio(s)/actividade(s) em elaboração ou a aguardar validação institucional.',
              validados: cv?.experiencias_praticas?.validados || [],
              pendentes: cv?.experiencias_praticas?.registados_pendentes || [],
            },
            {
              key: 'colaborativas',
              title: '👥 Experiências Colaborativas (Trabalhos em Grupo)',
              emptyMsg: 'Sem trabalhos em grupo validados no CV.',
              pendingLabel: 'trabalho(s) colaborativo(s) registado(s)/submetido(s) sem certificação institucional.',
              validados: cv?.experiencias_colaborativas?.validados || [],
              pendentes: cv?.experiencias_colaborativas?.registados_pendentes || [],
            },
            {
              key: 'cientifica',
              title: '🎤 Participação Científica (Feiras, Seminários & Jornadas)',
              emptyMsg: 'Sem participações científicas validadas no CV.',
              pendingLabel: 'participação(ões) científica(s) registada(s)/submetida(s) a aguardar validação.',
              validados: cv?.participacao_cientifica?.validados || [],
              pendentes: cv?.participacao_cientifica?.registados_pendentes || [],
            },
          ].map((sec) => (
            <div key={sec.key} className="cv-section-card">
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>{sec.title}</h4>
              {sec.validados.length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{sec.emptyMsg}</div>
              ) : (
                <ul style={{ margin: '0 0 0.5rem', paddingLeft: '1.2rem', fontSize: '0.84rem', color: '#334155' }}>
                  {sec.validados.map((item) => (
                    <li key={item.id}>
                      <strong>{item.titulo}</strong>
                      {item.entidade_comunidade ? ` · ${item.entidade_comunidade}` : ''}
                      {item.periodo_realizacao || item.data_realizacao ? ` (${item.periodo_realizacao || item.data_realizacao})` : ''} —{' '}
                      <span style={{ color: '#065f46', fontWeight: 700 }}>{STATE_BADGES[item.estado]?.label || item.estado}</span>
                    </li>
                  ))}
                </ul>
              )}
              {sec.pendentes.length > 0 && (
                <div style={{ fontSize: '0.78rem', color: '#92400e', background: '#fef3c7', padding: '0.45rem 0.65rem', borderRadius: '6px', marginTop: '0.35rem' }}>
                  ⏳ {sec.pendentes.length} {sec.pendingLabel}{' '}
                  ({sec.pendentes.map((p) => `${p.titulo} [${STATE_BADGES[p.estado]?.label || p.estado}]`).join('; ')})
                </div>
              )}
            </div>
          ))}

          {/* E. COMPETÊNCIAS & F. EXPERIÊNCIA / PARTICIPAÇÃO */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '0.9rem' }}>
            <div className="cv-section-card" style={{ marginBottom: 0 }}>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>💡 Competências Registadas</h4>
              {(cv?.competencias || []).length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Adicione competências através dos seus trabalhos ou do botão "Complementar Biografia / Competências".</div>
              ) : (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
                  {cv.competencias.map((comp, idx) => (
                    <span key={idx} style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '0.2rem 0.6rem', borderRadius: '999px', fontSize: '0.76rem', fontWeight: 600 }}>
                      {comp}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="cv-section-card" style={{ marginBottom: 0 }}>
              <h4 style={{ margin: '0 0 0.5rem', fontSize: '0.96rem', color: '#0f172a' }}>📅 Experiência &amp; Participação Académica</h4>
              {(cv?.experiencia_participacao?.atividades_totais || []).length === 0 ? (
                <div style={{ fontSize: '0.82rem', color: '#64748b' }}>Histórico cronológico actualizado automaticamente quando as actividades são validadas.</div>
              ) : (
                <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.82rem', color: '#334155' }}>
                  {cv.experiencia_participacao.atividades_totais.map((act, idx) => (
                    <li key={idx}>
                      {act.titulo} {act.data_referencia ? `(${act.data_referencia})` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OUTROS REGISTOS (COMPATIBILIDADE LEGACY) */}
      {subTab === 'outros' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
              📂 Outros Registos Académicos
            </h3>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => openModal('outro', 'create')}>
              + Adicionar Registo
            </button>
          </div>
          {renderPortfolioCards(otherItems, 'outro')}
        </div>
      )}

      {/* MODAL CRIAR / EDITAR TRABALHO */}
      {formModal && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.55)', zIndex: 1200, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}
          onClick={() => setFormModal(null)}
        >
          <div
            style={{ background: '#fff', borderRadius: '14px', padding: '1.5rem', maxWidth: '580px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 45px rgba(0,0,0,0.2)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.1rem', color: '#0f172a' }}>
              {formModal.mode === 'edit' ? '✏️ Editar Registo' : '+ Novo Registo'}{' '}
              ({formModal.kind === 'investigacao' ? 'Trabalho Investigativo' : formModal.kind === 'extensao' ? 'Trabalho de Extensão' : 'E-Portfólio'})
            </h3>

            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Título *</label>
                <input
                  type="text"
                  required
                  value={formState.titulo || ''}
                  onChange={(e) => setFormState({ ...formState, titulo: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Descrição / Resumo</label>
                <textarea
                  rows="3"
                  value={formState.descricao || ''}
                  onChange={(e) => setFormState({ ...formState, descricao: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Disciplina / Módulo</label>
                  <input
                    type="text"
                    list="portfolio-modules-list"
                    value={formState.disciplina_modulo || ''}
                    onChange={(e) => setFormState({ ...formState, disciplina_modulo: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                  <datalist id="portfolio-modules-list">
                    {enrolledModules.map((m) => (
                      <option key={m.key} value={m.nome} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Ano Letivo</label>
                  <input
                    type="text"
                    value={formState.ano_letivo || ''}
                    onChange={(e) => setFormState({ ...formState, ano_letivo: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Semestre</label>
                  <input
                    type="text"
                    value={formState.semestre || ''}
                    onChange={(e) => setFormState({ ...formState, semestre: e.target.value })}
                    style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                  />
                </div>
              </div>

              {formModal.kind === 'investigacao' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Docente / Orientador</label>
                    <input
                      type="text"
                      value={formState.orientador || ''}
                      onChange={(e) => setFormState({ ...formState, orientador: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Data de Realização</label>
                    <input
                      type="date"
                      value={formState.data_realizacao || ''}
                      onChange={(e) => setFormState({ ...formState, data_realizacao: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                </div>
              )}

              {formModal.kind === 'extensao' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Instituição / Comunidade Envolvida</label>
                    <input
                      type="text"
                      value={formState.entidade_comunidade || ''}
                      onChange={(e) => setFormState({ ...formState, entidade_comunidade: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Período de Realização</label>
                    <input
                      type="text"
                      placeholder="Ex: Março a Maio de 2026"
                      value={formState.periodo_realizacao || ''}
                      onChange={(e) => setFormState({ ...formState, periodo_realizacao: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Participantes / Colaboradores</label>
                    <input
                      type="text"
                      value={formState.participantes || ''}
                      onChange={(e) => setFormState({ ...formState, participantes: e.target.value })}
                      style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                    />
                  </div>
                </div>
              )}

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>Competências Desenvolvidas (separadas por vírgula)</label>
                <input
                  type="text"
                  placeholder="Ex: Investigação Aplicada, Análise de Dados, Trabalho Comunitário"
                  value={formState.competencias || ''}
                  onChange={(e) => setFormState({ ...formState, competencias: e.target.value })}
                  style={{ width: '100%', padding: '0.5rem 0.7rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, display: 'block', marginBottom: '0.2rem' }}>
                  Anexar Documento / Comprovativo (PDF, DOCX, DOC, PNG, JPG — máx. 15MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp"
                  onChange={handleFileChange}
                  style={{ width: '100%', padding: '0.45rem', borderRadius: '8px', border: '1px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setFormModal(null)}>Cancelar</button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? 'A guardar...' : formModal.mode === 'edit' ? 'Guardar Alterações' : 'Submeter Registo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
