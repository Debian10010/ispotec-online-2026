import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { portfolioService } from '../services/portfolioService';
import { getFileUrl } from '../services/api';

const COLLAB_CATEGORIES = [
  {
    key: 'trabalho_grupo',
    label: 'Trabalho em Grupo',
    icon: '👥',
    accent: '#2563eb',
    bg: '#eff6ff',
    shortDesc: 'Trabalhos desenvolvidos em equipa com colegas e docentes.',
    fields: [
      { name: 'titulo', label: 'Título do trabalho', required: true, placeholder: 'Ex: Sistema de Gestão Clínica em Equipa' },
      { name: 'disciplina_modulo', label: 'Disciplina ou módulo relacionado', isModuleSelect: true, placeholder: 'Ex: Programação Web' },
      { name: 'participantes', label: 'Nome dos participantes', placeholder: 'Ex: Ana Silva, João Mário, Carla Luís' },
      { name: 'funcao_estudante', label: 'Função desempenhada pelo estudante', placeholder: 'Ex: Líder técnico / Desenvolvimento Frontend' },
      { name: 'orientador', label: 'Docente responsável (quando aplicável)', placeholder: 'Ex: Prof. Dr. António Silva' },
      { name: 'data_realizacao', label: 'Data de realização', type: 'date' },
      { name: 'competencias', label: 'Competências desenvolvidas (separadas por vírgula)', placeholder: 'Ex: Trabalho em equipa, Git, Análise de Requisitos' },
      { name: 'descricao', label: 'Descrição do trabalho', type: 'textarea', placeholder: 'Descreva o contexto e execução em equipa...' },
      { name: 'resultados_alcancados', label: 'Resultados alcançados', type: 'textarea', placeholder: 'Entregas, métricas ou aprendizagens obtidas...' },
    ],
    fileLabel: 'Upload de documentos, relatórios ou comprovativos (PDF, DOCX, imagem)',
  },
  {
    key: 'estagio_campo',
    label: 'Estágios de Campo',
    icon: '🌿',
    accent: '#059669',
    bg: '#ecfdf5',
    shortDesc: 'Experiências e actividades práticas em contexto real de terreno.',
    fields: [
      { name: 'titulo', label: 'Nome da actividade ou estágio', required: true, placeholder: 'Ex: Levantamento Epidemiológico Comunitário' },
      { name: 'entidade_comunidade', label: 'Instituição ou local de realização', placeholder: 'Ex: Centro de Saúde da Polana' },
      { name: 'area_atuacao', label: 'Área de actuação', placeholder: 'Ex: Saúde Comunitária / Levantamento Técnico' },
      { name: 'periodo_realizacao', label: 'Período de realização', placeholder: 'Ex: Março a Maio de 2026' },
      { name: 'data_realizacao', label: 'Data de referência', type: 'date' },
      { name: 'orientador', label: 'Responsável ou supervisor', placeholder: 'Ex: Dr.ª Helena Mabunda' },
      { name: 'competencias', label: 'Competências adquiridas (separadas por vírgula)', placeholder: 'Ex: Trabalho de terreno, Triagem, Relatório técnico' },
      { name: 'descricao', label: 'Descrição das actividades desenvolvidas', type: 'textarea', placeholder: 'Detalhe as tarefas realizadas no terreno...' },
      { name: 'resultados_alcancados', label: 'Resultados e experiências obtidas', type: 'textarea', placeholder: 'Impacto e experiência prática adquirida...' },
    ],
    fileLabel: 'Upload de relatórios e comprovativos de campo (PDF, DOCX, imagem)',
  },
  {
    key: 'estagio_pratico',
    label: 'Estágios Práticos',
    icon: '🛠️',
    accent: '#0284c7',
    bg: '#f0f9ff',
    shortDesc: 'Vivência prática em contexto profissional e técnico.',
    fields: [
      { name: 'titulo', label: 'Designação do estágio', required: true, placeholder: 'Ex: Estágio Curricular em Infraestrutura Web' },
      { name: 'entidade_comunidade', label: 'Instituição de acolhimento', placeholder: 'Ex: TechMoz Soluções Digitais' },
      { name: 'area_atuacao', label: 'Área de formação', placeholder: 'Ex: Tecnologias de Informação / Enfermagem' },
      { name: 'periodo_realizacao', label: 'Período de realização', placeholder: 'Ex: 01/04/2026 a 30/06/2026' },
      { name: 'data_realizacao', label: 'Data de referência', type: 'date' },
      { name: 'orientador', label: 'Supervisor ou orientador', placeholder: 'Ex: Eng. Manuel Cossa' },
      { name: 'competencias', label: 'Competências técnicas adquiridas (separadas por vírgula)', placeholder: 'Ex: Administração de servidores, Diagnóstico clínico' },
      { name: 'descricao', label: 'Actividades desenvolvidas', type: 'textarea', placeholder: 'Descreva os procedimentos e rotinas praticadas...' },
      { name: 'resultados_alcancados', label: 'Experiência profissional desenvolvida', type: 'textarea', placeholder: 'Conhecimentos aplicados e entregas profissionais...' },
    ],
    fileLabel: 'Upload de relatórios e documentos comprovativos (PDF, DOCX, imagem)',
  },
  {
    key: 'feira',
    label: 'Feiras',
    icon: '🎪',
    accent: '#d97706',
    bg: '#fffbeb',
    shortDesc: 'Participação em feiras académicas, tecnológicas e científicas.',
    fields: [
      { name: 'titulo', label: 'Nome da feira', required: true, placeholder: 'Ex: Feira Nacional de Inovação ISPOTEC 2026' },
      { name: 'entidade_comunidade', label: 'Instituição organizadora', placeholder: 'Ex: ISPOTEC / Ministério da Ciência' },
      { name: 'local_realizacao', label: 'Local', placeholder: 'Ex: Campus Central ISPOTEC' },
      { name: 'data_realizacao', label: 'Data', type: 'date' },
      { name: 'tipo_participacao', label: 'Tipo de participação', placeholder: 'Ex: Expositor, Apresentador de Protótipo' },
      { name: 'tema_trabalho', label: 'Projecto ou trabalho apresentado', placeholder: 'Ex: Plataforma de Telemedicina Rural' },
      { name: 'competencias', label: 'Competências desenvolvidas (separadas por vírgula)', placeholder: 'Ex: Prototipagem, Comunicação pública, Empreendedorismo' },
      { name: 'descricao', label: 'Descrição da experiência', type: 'textarea', placeholder: 'Descreva a participação, público e feedback recebido...' },
    ],
    fileLabel: 'Fotografias e documentos comprovativos (JPG, PNG, PDF)',
  },
  {
    key: 'seminario_jornada',
    label: 'Seminários / Jornadas Científicas',
    icon: '🎤',
    accent: '#7c3aed',
    bg: '#f5f3ff',
    shortDesc: 'Seminários, congressos, conferências e jornadas científicas.',
    fields: [
      { name: 'titulo', label: 'Nome do evento', required: true, placeholder: 'Ex: IV Jornadas Científicas ISPOTEC' },
      { name: 'entidade_comunidade', label: 'Organização responsável', placeholder: 'Ex: Direcção de Investigação ISPOTEC' },
      { name: 'tema_trabalho', label: 'Tema', placeholder: 'Ex: Inteligência Artificial Aplicada ao Ensino Superior' },
      { name: 'local_realizacao', label: 'Local', placeholder: 'Ex: Auditório Principal ISPOTEC / Online' },
      { name: 'data_realizacao', label: 'Data', type: 'date' },
      { name: 'tipo_participacao', label: 'Tipo de participação', placeholder: 'Ex: Orador, Participante, Co-autor' },
      { name: 'funcao_estudante', label: 'Papel desempenhado pelo estudante', placeholder: 'Ex: Moderador / Apresentação oral' },
      { name: 'disciplina_modulo', label: 'Trabalhos apresentados (quando aplicável)', placeholder: 'Ex: Artigo sobre Redes Seguras' },
      { name: 'competencias', label: 'Competências adquiridas (separadas por vírgula)', placeholder: 'Ex: Investigação científica, Oratória académica' },
      { name: 'resultados_alcancados', label: 'Principais conhecimentos adquiridos', type: 'textarea', placeholder: 'Síntese das aprendizagens e conclusões do evento...' },
    ],
    fileLabel: 'Certificados e comprovativos (PDF, JPG, PNG, DOCX)',
  },
];

const CATEGORY_MAP = Object.fromEntries(COLLAB_CATEGORIES.map((c) => [c.key, c]));
const COLLAB_KEY_SET = new Set(COLLAB_CATEGORIES.map((c) => c.key));

const STATE_BADGES = {
  em_elaboracao: { label: 'Em elaboração', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
  submetido: { label: 'Submetido', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  validado: { label: 'Validado', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  aprovado: { label: 'Validado / Aprovado', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  concluido: { label: 'Concluído', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  em_revisao: { label: 'Em Revisão', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  rejeitado: { label: 'Rejeitado', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
};

const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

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

function getSortTimestamp(item) {
  const ref = item.data_realizacao || item.data_criacao || '';
  const ts = Date.parse(ref);
  return Number.isNaN(ts) ? 0 : ts;
}

export default function CollaborativeLearningPanel({
  user,
  enrolledModules = [],
  activeSemesterLabel = '',
  activeYearLabel = '',
  portfolioItems = null,
  onActivitiesChange,
}) {
  const [internalItems, setInternalItems] = useState([]);
  const [loading, setLoading] = useState(!Array.isArray(portfolioItems));
  const [selectedCategory, setSelectedCategory] = useState('todas');
  const [selectedStateFilter, setSelectedStateFilter] = useState('todos');
  const [formModal, setFormModal] = useState(null); // { mode: 'create' | 'edit', categoryKey, item }
  const [detailModal, setDetailModal] = useState(null);
  const [formState, setFormState] = useState({});
  const [ficheiro, setFicheiro] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ msg: '', tipo: '' });

  const userId = user?.id || user?._id;
  const userRole = String(user?.tipo || '').toLowerCase().trim();
  const isStaff = ['admin', 'especialista', 'administrador', 'diretor', 'coordenador', 'docente'].includes(userRole);

  const notify = (msg, tipo = 'sucesso') => {
    setFeedback({ msg, tipo });
    setTimeout(() => setFeedback({ msg: '', tipo: '' }), 4500);
  };

  const loadItems = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const list = await portfolioService.getByUserId(userId);
      setInternalItems(Array.isArray(list) ? list : []);
    } catch (err) {
      console.warn('[CollaborativeLearningPanel.loadItems]', err?.message);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (Array.isArray(portfolioItems)) {
      setInternalItems(portfolioItems);
      setLoading(false);
    } else {
      loadItems();
    }
  }, [portfolioItems, loadItems]);

  const collabItems = useMemo(() => {
    return (internalItems || [])
      .filter((it) => COLLAB_KEY_SET.has(String(it.categoria || '').toLowerCase()))
      .sort((a, b) => getSortTimestamp(b) - getSortTimestamp(a));
  }, [internalItems]);

  const countByCategory = useMemo(() => {
    const counts = {};
    COLLAB_CATEGORIES.forEach((c) => {
      counts[c.key] = 0;
    });
    collabItems.forEach((it) => {
      const k = String(it.categoria || '').toLowerCase();
      if (counts[k] !== undefined) counts[k] += 1;
    });
    return counts;
  }, [collabItems]);

  const filteredItems = useMemo(() => {
    return collabItems.filter((it) => {
      if (selectedCategory !== 'todas' && String(it.categoria).toLowerCase() !== selectedCategory) return false;
      if (selectedStateFilter !== 'todos') {
        const est = String(it.estado || 'submetido').toLowerCase();
        if (selectedStateFilter === 'validado') {
          if (est !== 'validado' && est !== 'aprovado') return false;
        } else if (est !== selectedStateFilter) {
          return false;
        }
      }
      return true;
    });
  }, [collabItems, selectedCategory, selectedStateFilter]);

  const openModal = (categoryKey, mode = 'create', item = {}) => {
    const cat = CATEGORY_MAP[categoryKey] || COLLAB_CATEGORIES[0];
    setFormState({
      categoria: cat.key,
      titulo: item.titulo || '',
      descricao: item.descricao || '',
      disciplina_modulo: item.disciplina_modulo || (cat.key === 'trabalho_grupo' ? enrolledModules[0]?.nome || '' : ''),
      ano_letivo: item.ano_letivo || String(new Date().getFullYear()),
      ano_curricular: item.ano_curricular || activeYearLabel || user?.ano_curricular || '',
      semestre: item.semestre || activeSemesterLabel || user?.semestre_curricular || '',
      curso: item.curso || user?.curso || '',
      orientador: item.orientador || '',
      entidade_comunidade: item.entidade_comunidade || '',
      participantes: item.participantes || '',
      funcao_estudante: item.funcao_estudante || '',
      area_atuacao: item.area_atuacao || '',
      local_realizacao: item.local_realizacao || '',
      tipo_participacao: item.tipo_participacao || '',
      tema_trabalho: item.tema_trabalho || '',
      resultados_alcancados: item.resultados_alcancados || '',
      data_realizacao: item.data_realizacao || new Date().toISOString().substring(0, 10),
      periodo_realizacao: item.periodo_realizacao || '',
      competencias: Array.isArray(item.competencias) ? item.competencias.join(', ') : item.competencias || '',
      estado: item.estado === 'em_elaboracao' ? 'em_elaboracao' : 'submetido',
    });
    setFicheiro(null);
    setFormModal({ mode, categoryKey: cat.key, item });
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

  const triggerSync = async () => {
    if (typeof onActivitiesChange === 'function') {
      await onActivitiesChange();
    } else {
      await loadItems();
    }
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
        notify('Actividade actualizada e integrada automaticamente no Perfil Académico (CV)!');
      } else {
        await portfolioService.addItem(payload);
        notify('Experiência registada em Aprendizagem Colaborativa e sincronizada com o Perfil Académico!');
      }
      setFormModal(null);
      setFicheiro(null);
      await triggerSync();
    } catch (err) {
      notify(err?.message || 'Não foi possível guardar a actividade.', 'erro');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Deseja eliminar o registo "${item.titulo}" da Aprendizagem Colaborativa?`)) return;
    const ok = await portfolioService.deleteItem(item.id || item._id);
    if (ok) {
      notify('Registo eliminado e histórico do Perfil Académico actualizado.');
      await triggerSync();
    } else {
      notify('Erro ao eliminar registo.', 'erro');
    }
  };

  const handleStaffValidate = async (item, newState) => {
    try {
      await portfolioService.updateItem(item.id || item._id, { estado: newState });
      notify(`Estado actualizado para "${STATE_BADGES[newState]?.label || newState}".`);
      await triggerSync();
    } catch (err) {
      notify(err?.message || 'Erro ao validar actividade.', 'erro');
    }
  };

  const activeCategoryConfig = formModal ? CATEGORY_MAP[formModal.categoryKey] || COLLAB_CATEGORIES[0] : null;

  return (
    <section
      id="aprendizagem-colaborativa"
      aria-labelledby="aprendizagem-colaborativa-heading"
      style={{
        background: '#ffffff',
        border: '1px solid var(--isp-slate-200)',
        borderRadius: 'var(--isp-radius-lg)',
        padding: '1.75rem',
        marginBottom: '2rem',
        boxShadow: 'var(--isp-shadow-sm)',
        scrollMarginTop: '84px',
      }}
    >
      {/* Cabeçalho */}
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
              fontSize: '0.73rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: '#059669',
              background: '#ecfdf5',
              border: '1px solid #a7f3d0',
              padding: '0.22rem 0.65rem',
              borderRadius: '999px',
              marginBottom: '0.45rem',
            }}
          >
            🤝 Aprendizagem Colaborativa · Ligada ao Perfil Académico (CV)
          </span>
          <h2
            id="aprendizagem-colaborativa-heading"
            style={{ fontSize: '1.28rem', fontWeight: 800, color: '#0f172a', margin: 0 }}
          >
            Aprendizagem Colaborativa
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            Registe as suas experiências académicas, práticas, científicas e profissionais, construindo um percurso de aprendizagem e desenvolvimento de competências.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary btn-sm"
          style={{ padding: '0.5rem 0.95rem', fontSize: '0.84rem' }}
          onClick={() =>
            openModal(selectedCategory !== 'todas' ? selectedCategory : 'trabalho_grupo', 'create')
          }
        >
          ➕ Registar Experiência
        </button>
      </div>

      {feedback.msg && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '0.7rem 1rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            background: feedback.tipo === 'erro' ? '#fee2e2' : '#d1fae5',
            color: feedback.tipo === 'erro' ? '#991b1b' : '#065f46',
            border: `1px solid ${feedback.tipo === 'erro' ? '#fca5a5' : '#a7f3d0'}`,
          }}
        >
          {feedback.msg}
        </div>
      )}

      {/* 5 Cartões das Categorias Principais */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '0.9rem',
          marginBottom: '1.25rem',
        }}
      >
        {COLLAB_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat.key;
          const count = countByCategory[cat.key] || 0;
          return (
            <div
              key={cat.key}
              style={{
                background: isActive ? cat.bg : '#f8fafc',
                border: `1px solid ${isActive ? cat.accent : '#e2e8f0'}`,
                borderTop: `3px solid ${cat.accent}`,
                borderRadius: '12px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.65rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span
                    style={{
                      width: '34px',
                      height: '34px',
                      borderRadius: '9px',
                      background: cat.bg,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.1rem',
                    }}
                  >
                    {cat.icon}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: cat.accent,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      padding: '2px 8px',
                      borderRadius: '999px',
                    }}
                  >
                    {count} {count === 1 ? 'registo' : 'registos'}
                  </span>
                </div>
                <h3 style={{ margin: '0 0 0.25rem', fontSize: '0.96rem', fontWeight: 700, color: '#0f172a' }}>
                  {cat.label}
                </h3>
                <p style={{ margin: 0, fontSize: '0.78rem', color: '#475569', lineHeight: 1.4 }}>
                  {cat.shortDesc}
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', paddingTop: '0.45rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  onClick={() => setSelectedCategory(isActive ? 'todas' : cat.key)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: cat.accent,
                    cursor: 'pointer',
                  }}
                >
                  {isActive ? 'Ver todas' : 'Consultar →'}
                </button>
                <button
                  type="button"
                  onClick={() => openModal(cat.key, 'create')}
                  style={{
                    background: cat.bg,
                    border: `1px solid ${cat.accent}40`,
                    borderRadius: '6px',
                    padding: '0.22rem 0.55rem',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    color: cat.accent,
                    cursor: 'pointer',
                  }}
                >
                  + Registar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filtros de categoria e estado */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setSelectedCategory('todas')}
            style={{
              padding: '0.32rem 0.75rem',
              borderRadius: '999px',
              border: '1px solid',
              borderColor: selectedCategory === 'todas' ? '#0f172a' : '#e2e8f0',
              background: selectedCategory === 'todas' ? '#0f172a' : '#fff',
              color: selectedCategory === 'todas' ? '#fff' : '#334155',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Todas ({collabItems.length})
          </button>
          {COLLAB_CATEGORIES.map((c) => (
            <button
              key={`pill-${c.key}`}
              type="button"
              onClick={() => setSelectedCategory(c.key)}
              style={{
                padding: '0.32rem 0.75rem',
                borderRadius: '999px',
                border: '1px solid',
                borderColor: selectedCategory === c.key ? c.accent : '#e2e8f0',
                background: selectedCategory === c.key ? c.accent : '#fff',
                color: selectedCategory === c.key ? '#fff' : '#334155',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {c.icon} {c.label} ({countByCategory[c.key] || 0})
            </button>
          ))}
        </div>

        <select
          aria-label="Filtrar por estado da actividade"
          className="form-select"
          value={selectedStateFilter}
          onChange={(e) => setSelectedStateFilter(e.target.value)}
          style={{ width: 'auto', minWidth: '175px', padding: '0.35rem 0.65rem', fontSize: '0.8rem' }}
        >
          <option value="todos">Todos os estados</option>
          <option value="em_elaboracao">Em elaboração</option>
          <option value="submetido">Submetido</option>
          <option value="validado">Validado / Aprovado</option>
          <option value="concluido">Concluído</option>
        </select>
      </div>

      {/* Lista Cronológica */}
      {loading ? (
        <div style={{ padding: '1.5rem 0', fontSize: '0.86rem', color: '#64748b' }}>
          A carregar registos de Aprendizagem Colaborativa...
        </div>
      ) : filteredItems.length === 0 ? (
        <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1.35rem', color: '#64748b', fontSize: '0.86rem' }}>
          Ainda não existem registos nesta categoria ou filtro. Utilize <strong>➕ Registar Experiência</strong> para documentar trabalhos em grupo, estágios, feiras ou seminários e enriquecer o seu Perfil Académico.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.9rem' }}>
          {filteredItems.map((item) => {
            const cat = CATEGORY_MAP[item.categoria] || COLLAB_CATEGORIES[0];
            const badge = STATE_BADGES[item.estado] || STATE_BADGES.submetido;
            const hasFile = item.ficheiro && item.ficheiro !== '#';

            return (
              <div
                key={item.id || item._id}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderLeft: `4px solid ${cat.accent}`,
                  borderRadius: '10px',
                  padding: '1rem 1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '0.55rem',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 700, color: cat.accent }}>
                      {cat.icon} {cat.label}
                    </span>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <h4 style={{ margin: '0 0 0.25rem', fontSize: '0.96rem', fontWeight: 700, color: '#0f172a' }}>
                    {item.titulo}
                  </h4>

                  <div style={{ fontSize: '0.76rem', color: '#64748b', marginBottom: '0.35rem' }}>
                    {formatDatePt(item.data_realizacao || item.data_criacao)}
                    {item.periodo_realizacao ? ` · ${item.periodo_realizacao}` : ''}
                    {item.entidade_comunidade ? ` · ${item.entidade_comunidade}` : ''}
                    {item.disciplina_modulo ? ` · ${item.disciplina_modulo}` : ''}
                  </div>

                  {item.descricao && (
                    <p style={{ margin: '0 0 0.4rem', fontSize: '0.82rem', color: '#334155', lineHeight: 1.45 }}>
                      {item.descricao.length > 130 ? `${item.descricao.slice(0, 130)}...` : item.descricao}
                    </p>
                  )}

                  {Array.isArray(item.competencias) && item.competencias.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.3rem', marginTop: '0.35rem' }}>
                      {item.competencias.slice(0, 4).map((c, idx) => (
                        <span
                          key={idx}
                          style={{
                            fontSize: '0.7rem',
                            background: '#ffffff',
                            border: '1px solid #cbd5e1',
                            color: '#334155',
                            padding: '1px 7px',
                            borderRadius: '999px',
                          }}
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.45rem', paddingTop: '0.5rem', borderTop: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      onClick={() => setDetailModal(item)}
                      style={{ background: 'none', border: 'none', padding: 0, fontSize: '0.76rem', fontWeight: 700, color: '#0055a4', cursor: 'pointer' }}
                    >
                      👁️ Consultar
                    </button>
                    {hasFile && (
                      <a
                        href={getFileUrl(item.ficheiro)}
                        target="_blank"
                        rel="noreferrer"
                        style={{ fontSize: '0.76rem', fontWeight: 700, color: '#059669', textDecoration: 'none' }}
                      >
                        📎 Comprovativo
                      </a>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {isStaff && item.estado !== 'validado' && item.estado !== 'aprovado' && (
                      <button
                        type="button"
                        onClick={() => handleStaffValidate(item, 'validado')}
                        style={{ fontSize: '0.72rem', fontWeight: 700, background: '#d1fae5', color: '#065f46', border: '1px solid #6ee7b7', borderRadius: '6px', padding: '0.2rem 0.5rem', cursor: 'pointer' }}
                      >
                        ✓ Validar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openModal(cat.key, 'edit', item)}
                      style={{ fontSize: '0.72rem', fontWeight: 600, background: '#fff', color: '#334155', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '0.2rem 0.5rem', cursor: 'pointer' }}
                    >
                      ✏️ Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      style={{ fontSize: '0.72rem', fontWeight: 600, background: '#fff', color: '#dc2626', border: '1px solid #fecaca', borderRadius: '6px', padding: '0.2rem 0.5rem', cursor: 'pointer' }}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Registo / Edição */}
      {formModal && activeCategoryConfig && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => !submitting && setFormModal(null)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '640px',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '1.5rem',
              boxShadow: '0 20px 50px rgba(0,0,0,0.2)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', paddingBottom: '0.75rem', borderBottom: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                {activeCategoryConfig.icon} {formModal.mode === 'edit' ? 'Editar' : 'Registar'} {activeCategoryConfig.label}
              </h3>
              <button
                type="button"
                onClick={() => !submitting && setFormModal(null)}
                style={{ background: 'none', border: 'none', fontSize: '1.15rem', cursor: 'pointer', color: '#64748b' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ display: 'grid', gap: '0.85rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                  Categoria
                </label>
                <select
                  className="form-select"
                  value={formState.categoria || activeCategoryConfig.key}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setFormState((s) => ({ ...s, categoria: nextKey }));
                    setFormModal((m) => (m ? { ...m, categoryKey: nextKey } : m));
                  }}
                >
                  {COLLAB_CATEGORIES.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.icon} {c.label}
                    </option>
                  ))}
                </select>
              </div>

              {activeCategoryConfig.fields.map((field) => (
                <div key={field.name}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                    {field.label} {field.required ? '*' : ''}
                  </label>
                  {field.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      className="form-input"
                      placeholder={field.placeholder}
                      value={formState[field.name] || ''}
                      onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                    />
                  ) : field.isModuleSelect && enrolledModules.length > 0 ? (
                    <>
                      <input
                        list="collab-modules-datalist"
                        type="text"
                        className="form-input"
                        placeholder={field.placeholder}
                        value={formState[field.name] || ''}
                        onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                      />
                      <datalist id="collab-modules-datalist">
                        {enrolledModules.map((m) => (
                          <option key={m.key} value={m.nome} />
                        ))}
                      </datalist>
                    </>
                  ) : (
                    <input
                      type={field.type || 'text'}
                      required={Boolean(field.required)}
                      className="form-input"
                      placeholder={field.placeholder}
                      value={formState[field.name] || ''}
                      onChange={(e) => setFormState((s) => ({ ...s, [field.name]: e.target.value }))}
                    />
                  )}
                </div>
              ))}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.7rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                    Ano Curricular
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formState.ano_curricular || ''}
                    onChange={(e) => setFormState((s) => ({ ...s, ano_curricular: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                    Semestre
                  </label>
                  <input
                    type="text"
                    className="form-input"
                    value={formState.semestre || ''}
                    onChange={(e) => setFormState((s) => ({ ...s, semestre: e.target.value }))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                    Estado do Registo
                  </label>
                  <select
                    className="form-select"
                    value={formState.estado || 'submetido'}
                    onChange={(e) => setFormState((s) => ({ ...s, estado: e.target.value }))}
                  >
                    <option value="em_elaboracao">Em elaboração</option>
                    <option value="submetido">Submetido para validação</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.25rem' }}>
                  {activeCategoryConfig.fileLabel}
                </label>
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                  className="form-input"
                  onChange={handleFileChange}
                />
                {formModal.mode === 'edit' && formModal.item?.ficheiro && formModal.item.ficheiro !== '#' && !ficheiro && (
                  <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '0.3rem' }}>
                    Ficheiro actual: {formModal.item.ficheiro_nome || 'Anexo guardado'} (envie um novo para substituir)
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => !submitting && setFormModal(null)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? 'A guardar...' : formModal.mode === 'edit' ? 'Guardar Alterações' : 'Registar Actividade'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Consultar Detalhes */}
      {detailModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setDetailModal(null)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '14px',
              width: '100%',
              maxWidth: '580px',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '1.5rem',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {(() => {
              const cat = CATEGORY_MAP[detailModal.categoria] || COLLAB_CATEGORIES[0];
              const badge = STATE_BADGES[detailModal.estado] || STATE_BADGES.submetido;
              return (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', marginBottom: '0.9rem' }}>
                    <div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: cat.accent }}>
                        {cat.icon} {cat.label}
                      </div>
                      <h3 style={{ margin: '0.2rem 0 0', fontSize: '1.15rem', color: '#0f172a' }}>{detailModal.titulo}</h3>
                    </div>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: badge.bg,
                        color: badge.color,
                        border: `1px solid ${badge.border}`,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gap: '0.5rem', fontSize: '0.84rem', color: '#334155', marginBottom: '1rem' }}>
                    {detailModal.curso && <div><strong>Curso:</strong> {detailModal.curso}</div>}
                    {(detailModal.ano_curricular || detailModal.semestre) && (
                      <div><strong>Período Curricular:</strong> {[detailModal.ano_curricular, detailModal.semestre].filter(Boolean).join(' · ')}</div>
                    )}
                    {detailModal.disciplina_modulo && <div><strong>Disciplina / Trabalho Apresentado:</strong> {detailModal.disciplina_modulo}</div>}
                    {detailModal.entidade_comunidade && <div><strong>Instituição / Organização:</strong> {detailModal.entidade_comunidade}</div>}
                    {detailModal.area_atuacao && <div><strong>Área de Actuação / Formação:</strong> {detailModal.area_atuacao}</div>}
                    {detailModal.local_realizacao && <div><strong>Local:</strong> {detailModal.local_realizacao}</div>}
                    {detailModal.periodo_realizacao && <div><strong>Período:</strong> {detailModal.periodo_realizacao}</div>}
                    {detailModal.data_realizacao && <div><strong>Data:</strong> {formatDatePt(detailModal.data_realizacao)}</div>}
                    {detailModal.participantes && <div><strong>Participantes:</strong> {detailModal.participantes}</div>}
                    {detailModal.funcao_estudante && <div><strong>Papel / Função:</strong> {detailModal.funcao_estudante}</div>}
                    {detailModal.tipo_participacao && <div><strong>Tipo de Participação:</strong> {detailModal.tipo_participacao}</div>}
                    {detailModal.tema_trabalho && <div><strong>Tema / Projecto:</strong> {detailModal.tema_trabalho}</div>}
                    {detailModal.orientador && <div><strong>Supervisor / Docente:</strong> {detailModal.orientador}</div>}
                    {detailModal.descricao && (
                      <div>
                        <strong>Descrição:</strong>
                        <div style={{ marginTop: '0.2rem', whiteSpace: 'pre-line' }}>{detailModal.descricao}</div>
                      </div>
                    )}
                    {detailModal.resultados_alcancados && (
                      <div>
                        <strong>Resultados / Aprendizagens:</strong>
                        <div style={{ marginTop: '0.2rem', whiteSpace: 'pre-line' }}>{detailModal.resultados_alcancados}</div>
                      </div>
                    )}
                    {Array.isArray(detailModal.competencias) && detailModal.competencias.length > 0 && (
                      <div><strong>Competências:</strong> {detailModal.competencias.join(', ')}</div>
                    )}
                    {detailModal.validado_por_nome && (
                      <div style={{ background: '#ecfdf5', padding: '0.5rem 0.7rem', borderRadius: '8px', color: '#065f46' }}>
                        <strong>Validado por:</strong> {detailModal.validado_por_nome}
                        {detailModal.observacoes_validacao ? ` — "${detailModal.observacoes_validacao}"` : ''}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.75rem', borderTop: '1px solid #e2e8f0' }}>
                    {detailModal.ficheiro && detailModal.ficheiro !== '#' ? (
                      <a
                        href={getFileUrl(detailModal.ficheiro)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-primary btn-sm"
                      >
                        📎 Abrir Comprovativo / Documento ↗
                      </a>
                    ) : (
                      <span style={{ fontSize: '0.78rem', color: '#64748b' }}>Sem ficheiro anexado</span>
                    )}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setDetailModal(null)}>
                      Fechar
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </section>
  );
}
