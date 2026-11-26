import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extensaoService } from '../../services/extensaoService';
import { getFileUrl } from '../../services/api';
import AttachmentDisplay from '../../components/AttachmentDisplay';

// ── Fallback dos logótipos e cores dos centros ──────────────────────────────
const LOGOS_CENTROS = {
  CRC: '/assets/img/extensao/logo-crc.jpg',
  CPE: '/assets/img/extensao/logo-cpe.jpg',
  CETODEH: '/assets/img/extensao/logo-cetodeh.jpg',
  CTODH: '/assets/img/extensao/logo-cetodeh.jpg',
  'CUM-ISPOTEC': '/assets/img/extensao/logo-clinica-universitaria.jpg',
  CMU: '/assets/img/extensao/logo-clinica-universitaria.jpg',
  CUM: '/assets/img/extensao/logo-clinica-universitaria.jpg',
};

function resolveLogo(c) {
  if (c.logo_url) return c.logo_url;
  const sigla = (c.sigla || '').toUpperCase();
  if (LOGOS_CENTROS[sigla]) return LOGOS_CENTROS[sigla];
  const slug = (c.slug || '').toLowerCase();
  if (slug.includes('crc') || slug.includes('conflito')) return LOGOS_CENTROS.CRC;
  if (slug.includes('cpe') || slug.includes('empresarial')) return LOGOS_CENTROS.CPE;
  if (slug.includes('cetodeh') || slug.includes('terapia') || slug.includes('habilidade')) return LOGOS_CENTROS.CETODEH;
  if (slug.includes('clinica') || slug.includes('m-dico') || slug.includes('medico') || slug.includes('cmu')) return LOGOS_CENTROS['CUM-ISPOTEC'];
  return null;
}

// ── Resolução aprimorada de logótipos para projetos de extensão ─────────────
export const LOGO_PRESETS_EXTENSAO = [
  { label: 'CRC (Direito)', url: '/assets/img/extensao/logo-crc.jpg' },
  { label: 'CUM (Saúde/Clínica)', url: '/assets/img/extensao/logo-clinica-universitaria.jpg' },
  { label: 'CETODEH (Terapia)', url: '/assets/img/extensao/logo-cetodeh.jpg' },
  { label: 'CPE (Empresarial)', url: '/assets/img/extensao/logo-cpe.jpg' },
];

function resolveProjectLogo(p, centros = []) {
  if (p.logo_url) return p.logo_url;
  if (p.imagem_url) return p.imagem_url;
  const pCenter = String(p.centro_id || '').toLowerCase().trim();
  const centro = centros.find(c => {
    const cSlug = String(c.slug || '').toLowerCase().trim();
    const cSigla = String(c.sigla || '').toLowerCase().trim();
    const cId = String(c.id || c._id || '').toLowerCase().trim();
    return cSlug === pCenter || cSigla === pCenter || cId === pCenter;
  });
  if (centro) {
    return resolveLogo(centro);
  }
  if (pCenter.includes('crc') || pCenter.includes('conflito') || pCenter.includes('direito')) return LOGOS_CENTROS.CRC;
  if (pCenter.includes('cpe') || pCenter.includes('empresa') || pCenter.includes('gestao')) return LOGOS_CENTROS.CPE;
  if (pCenter.includes('cetodeh') || pCenter.includes('terapia') || pCenter.includes('habilidade')) return LOGOS_CENTROS.CETODEH;
  if (pCenter.includes('clinica') || pCenter.includes('medico') || pCenter.includes('saude') || pCenter.includes('cmu')) return LOGOS_CENTROS['CUM-ISPOTEC'];
  return null;
}

// ── Cores por centro (fallback por sigla) ─────────────────────────────────────
const CENTRO_CORES = {
  CRC:    { cor: '#dc2626', corBg: '#fef2f2', corBorder: '#fecaca' },
  CUM:    { cor: '#dc2626', corBg: '#fef2f2', corBorder: '#fecaca' },
  'CUM-ISPOTEC': { cor: '#dc2626', corBg: '#fef2f2', corBorder: '#fecaca' },
  CMU:    { cor: '#dc2626', corBg: '#fef2f2', corBorder: '#fecaca' },
  CETODEH:{ cor: '#7c3aed', corBg: '#f5f3ff', corBorder: '#ddd6fe' },
  CTODH:  { cor: '#7c3aed', corBg: '#f5f3ff', corBorder: '#ddd6fe' },
  CPE:    { cor: '#0369a1', corBg: '#eff6ff', corBorder: '#bfdbfe' },
};

function getCentroColors(c) {
  const sigla = (c.sigla || '').toUpperCase();
  return CENTRO_CORES[sigla] || { cor: c.cor || '#059669', corBg: c.corBg || '#ecfdf5', corBorder: '#a7f3d0' };
}

// ── Shared Empty State ────────────────────────────────────────────────────────
function EmptyState({ mensagem = "Não existem registos disponíveis.", canAdd, onAdd, btnText = "+ Adicionar Registo" }) {
  return (
    <div style={{ textAlign: 'center', padding: '3.5rem 1.5rem', background: '#fff', borderRadius: '12px', border: '1px dashed #cbd5e1', margin: '1.5rem 0' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: '0.6rem' }}>📂</div>
      <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#1e293b', margin: '0 0 0.35rem' }}>{mensagem}</h3>
      <p style={{ fontSize: '0.88rem', color: '#64748b', margin: '0 0 1rem' }}>
        {canAdd ? 'Utilize o botão para adicionar o primeiro registo na base de dados.' : 'Ainda não foram registados dados pelos docentes ou administração.'}
      </p>
      {canAdd && onAdd && (
        <button onClick={onAdd} className="btn-add-action-green" style={{ display: 'inline-flex' }}>
          {btnText}
        </button>
      )}
    </div>
  );
}

// ── Attachment Badge ──────────────────────────────────────────────────────────
function AttachmentBadge({ url, nome }) {
  return <AttachmentDisplay url={url} nome={nome} primaryColor="#059669" />;
}

// ── Utilitário para estruturar a informação dos centros ────────────────────────
function parseCentroInfo(descricao = '') {
  if (!descricao) return { missao: '', visao: '', valores: [], iniciativas: [], servicosExtra: [], textoLivre: '' };

  const sections = {
    missao: '',
    visao: '',
    valores: [],
    iniciativas: [],
    servicosExtra: [],
    textoLivre: '',
  };

  // Seções por regex simples
  const lines = descricao.split(/\r?\n/).map(l => l.trim());
  let currentSec = 'inicio';
  let buffer = [];

  for (let line of lines) {
    if (!line) continue;
    const lower = line.toLowerCase();

    if (/^miss[ãa]o/i.test(line)) {
      if (currentSec === 'inicio' && buffer.length) sections.textoLivre = buffer.join(' ');
      currentSec = 'missao';
      buffer = [];
      const clean = line.replace(/^miss[ãa]o[:\s-]*/i, '').trim();
      if (clean) buffer.push(clean);
      continue;
    }
    if (/^vis[ãa]o/i.test(line)) {
      if (currentSec === 'missao') sections.missao = buffer.join(' ');
      currentSec = 'visao';
      buffer = [];
      const clean = line.replace(/^vis[ãa]o[:\s-]*/i, '').trim();
      if (clean) buffer.push(clean);
      continue;
    }
    if (/^valores/i.test(line)) {
      if (currentSec === 'visao') sections.visao = buffer.join(' ');
      if (currentSec === 'missao') sections.missao = buffer.join(' ');
      currentSec = 'valores';
      buffer = [];
      continue;
    }
    if (/^(principais iniciativas|iniciativas|principais actividades|actividades|objectivos|metodologia)/i.test(line)) {
      if (currentSec === 'visao') sections.visao = buffer.join(' ');
      if (currentSec === 'missao') sections.missao = buffer.join(' ');
      currentSec = 'iniciativas';
      buffer = [];
      continue;
    }
    if (/^(nossos servi[çc]os|servi[çc]os)/i.test(line)) {
      if (currentSec === 'visao') sections.visao = buffer.join(' ');
      if (currentSec === 'missao') sections.missao = buffer.join(' ');
      currentSec = 'servicos';
      buffer = [];
      continue;
    }

    if (currentSec === 'valores') {
      const val = line.replace(/^[•\-\*]\s*/, '').replace(/;$/, '').trim();
      if (val) sections.valores.push(val);
    } else if (currentSec === 'servicos') {
      const s = line.replace(/^[•\-\*]\s*/, '').trim();
      if (s) sections.servicosExtra.push(s);
    } else if (currentSec === 'iniciativas') {
      const ini = line.replace(/^[•\-\*]\s*/, '').trim();
      if (ini && ini.length > 5) sections.iniciativas.push(ini);
    } else {
      buffer.push(line);
    }
  }

  if (currentSec === 'missao' && !sections.missao) sections.missao = buffer.join(' ');
  if (currentSec === 'visao' && !sections.visao) sections.visao = buffer.join(' ');
  if (currentSec === 'inicio' && !sections.textoLivre) sections.textoLivre = buffer.join(' ');

  return sections;
}

// ── Centro Card Profissional ──────────────────────────────────────────────────
function CentroCard({ c, projetos, canEdit, canDelete, onViewProjects, onDelete, onEdit }) {
  const [expandido, setExpandido] = useState(false);
  const { cor, corBg, corBorder } = getCentroColors(c);
  const cId = c.slug || c.id || c._id;
  const cRealId = c.id || c._id;
  const logoUrl = resolveLogo(c);
  const projetosCount = projetos.filter(p => p.centro_id === cId || p.centro_id === cRealId).length;
  
  // Informação estruturada
  const info = parseCentroInfo(c.descricao);
  const servicos = (c.servicos && c.servicos.length > 0) ? c.servicos : info.servicosExtra;

  return (
    <div style={{
      background: '#fff', borderRadius: '16px', overflow: 'hidden',
      boxShadow: '0 4px 18px rgba(0,0,0,0.06)', border: `1px solid ${corBorder}`,
      display: 'flex', flexDirection: 'column', transition: 'all 0.25s ease',
    }}
    onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-3px)'; e.currentTarget.style.boxShadow = '0 12px 28px rgba(0,0,0,0.11)'; }}
    onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 4px 18px rgba(0,0,0,0.06)'; }}
    >
      {/* Header com Logotipo e Título */}
      <div style={{ background: `linear-gradient(135deg, ${corBg} 0%, #ffffff 100%)`, padding: '1.5rem', borderBottom: `1px solid ${corBorder}`, position: 'relative' }}>
        {/* Admin actions */}
        {(canEdit || canDelete) && (
          <div style={{ position: 'absolute', top: '0.85rem', right: '0.85rem', display: 'flex', gap: '0.35rem' }}>
            {canEdit && (
              <button onClick={() => onEdit(c)} title="Editar" style={{ background: '#fff', border: `1px solid ${corBorder}`, borderRadius: '6px', padding: '0.3rem 0.55rem', fontSize: '0.74rem', fontWeight: 600, color: '#475569', cursor: 'pointer' }}>✏️</button>
            )}
            {canDelete && (
              <button onClick={() => onDelete(cRealId)} title="Eliminar" style={{ background: '#fee2e2', border: '1px solid #fecaca', borderRadius: '6px', padding: '0.3rem 0.55rem', fontSize: '0.74rem', fontWeight: 600, color: '#991b1b', cursor: 'pointer' }}>🗑️</button>
            )}
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
          <div style={{ width: '74px', height: '74px', borderRadius: '14px', overflow: 'hidden', background: '#fff', border: `2px solid ${corBorder}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 10px rgba(0,0,0,0.07)' }}>
            {logoUrl ? (
              <img src={logoUrl} alt={c.sigla} style={{ width: '100%', height: '100%', objectFit: 'contain', padding: '4px' }} onError={e => { e.target.style.display = 'none'; e.target.nextSibling.style.display = 'flex'; }} />
            ) : null}
            <div style={{ display: logoUrl ? 'none' : 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', fontSize: '1.9rem' }}>{c.icone || '🏢'}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0, paddingRight: (canEdit || canDelete) ? '3.5rem' : '0' }}>
            {c.sigla && (
              <span style={{ display: 'inline-block', background: cor, color: '#fff', fontSize: '0.72rem', fontWeight: 800, padding: '0.2rem 0.65rem', borderRadius: '20px', letterSpacing: '0.5px', marginBottom: '0.35rem' }}>
                {c.sigla}
              </span>
            )}
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0f172a', margin: 0, lineHeight: 1.3 }}>{c.nome}</h3>
            {c.curso && <p style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, margin: '0.2rem 0 0' }}>🎓 {c.curso}</p>}
          </div>
        </div>
      </div>

      {/* Body: Informações Organizadas */}
      <div style={{ padding: '1.25rem 1.5rem', flex: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        
        {/* Missão */}
        {info.missao && (
          <div style={{ background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', borderLeft: `3px solid ${cor}` }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: cor, textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '0.25rem' }}>
              🎯 Missão
            </span>
            <p style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.55, margin: 0 }}>
              {!expandido && info.missao.length > 220
                ? `${info.missao.slice(0, 210).trim()}...`
                : info.missao}
            </p>
          </div>
        )}

        {/* Visão (se expandido ou se não tiver missão) */}
        {info.visao && (expandido || !info.missao) && (
          <div style={{ background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', borderLeft: '3px solid #64748b' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '0.25rem' }}>
              🔭 Visão
            </span>
            <p style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.55, margin: 0 }}>
              {info.visao}
            </p>
          </div>
        )}

        {/* Valores */}
        {info.valores.length > 0 && (
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '0.4rem' }}>
              ⭐ Valores Institucionais
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {info.valores.map((v, i) => (
                <span key={i} style={{ background: '#f1f5f9', color: '#334155', borderRadius: '6px', fontSize: '0.74rem', padding: '0.2rem 0.55rem', fontWeight: 500 }}>
                  {v}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Serviços / Áreas de Atuação */}
        {servicos && servicos.length > 0 && (
          <div>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '0.4rem' }}>
              🛠️ Serviços &amp; Práticas
            </span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem' }}>
              {(expandido ? servicos : servicos.slice(0, 6)).map((s, i) => (
                <span key={i} style={{ background: corBg, color: cor, border: `1px solid ${corBorder}`, borderRadius: '20px', fontSize: '0.73rem', fontWeight: 600, padding: '0.2rem 0.65rem' }}>
                  ✓ {s}
                </span>
              ))}
              {!expandido && servicos.length > 6 && (
                <span onClick={() => setExpandido(true)} style={{ background: '#f1f5f9', color: '#64748b', borderRadius: '20px', fontSize: '0.72rem', padding: '0.2rem 0.6rem', cursor: 'pointer', fontWeight: 600 }}>
                  +{servicos.length - 6} mais
                </span>
              )}
            </div>
          </div>
        )}

        {/* Iniciativas quando expandido */}
        {expandido && info.iniciativas.length > 0 && (
          <div style={{ background: '#f0fdf4', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid #bbf7d0' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.5px', display: 'block', marginBottom: '0.4rem' }}>
              🚀 Principais Ações &amp; Metodologia
            </span>
            <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', color: '#14532d', lineHeight: 1.55 }}>
              {info.iniciativas.slice(0, 5).map((ini, i) => (
                <li key={i} style={{ marginBottom: '0.3rem' }}>{ini}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Detalhes de Contacto e Coordenação */}
        <div style={{ background: '#f8fafc', padding: '0.75rem 1rem', borderRadius: '8px', display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: 'auto' }}>
          {c.coordenador && (
            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
              <strong>👤 Coordenação:</strong> {c.coordenador}
            </div>
          )}
          {c.contacto && (
            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
              <strong>📞 Contacto:</strong> {c.contacto}
            </div>
          )}
          {c.localizacao && (
            <div style={{ fontSize: '0.78rem', color: '#475569' }}>
              <strong>📍 Localização:</strong> {c.localizacao}
            </div>
          )}
        </div>

        {/* Botão Ver Mais / Ver Menos */}
        {(info.visao || info.iniciativas.length > 0 || servicos.length > 6) && (
          <button
            onClick={() => setExpandido(!expandido)}
            style={{ background: 'transparent', border: 'none', color: cor, fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', padding: '0.2rem 0', textAlign: 'center' }}
          >
            {expandido ? '▲ Recolher detalhes' : '▼ Ver estrutura completa (Visão, Metodologia e Iniciativas)'}
          </button>
        )}
      </div>

      {/* Footer */}
      <div style={{ padding: '0.85rem 1.5rem', background: corBg, borderTop: `1px solid ${corBorder}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600 }}>
          📋 <strong style={{ color: '#0f172a' }}>{projetosCount}</strong> {projetosCount === 1 ? 'projeto comunitário' : 'projetos comunitários'}
        </span>
        <button
          onClick={() => onViewProjects(cId)}
          style={{ background: cor, color: '#fff', border: 'none', borderRadius: '8px', padding: '0.45rem 1rem', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', transition: 'opacity 0.2s' }}
          onMouseEnter={e => e.currentTarget.style.opacity = '0.9'}
          onMouseLeave={e => e.currentTarget.style.opacity = '1'}
        >
          Ver Projetos →
        </button>
      </div>
    </div>
  );
}

export default function Extensao() {
  const { user, canAdd, canEdit, canDelete, isAdmin, isAuthenticated } = useAuth();
  const canAdminManage = Boolean(
    isAdmin || (user && (user.tipo === 'admin' || user.tipo === 'especialista' || user.isAdmin))
  );
  const canUserAdd = Boolean(isAuthenticated && (canAdminManage || canAdd));
  const canUserEdit = Boolean(isAuthenticated && (canAdminManage || canEdit));
  const canUserDelete = Boolean(isAuthenticated && (canAdminManage || canDelete));

  const [searchParams, setSearchParams] = useSearchParams();
  const currentTab = searchParams.get('tab') || 'centros';
  const selectedCenterId = searchParams.get('center') || 'all';

  const [centros, setCentros] = useState([]);
  const [projetos, setProjetos] = useState([]);
  const [parceiros, setParceiros] = useState([]);
  const [loading, setLoading] = useState(true);

  // Edit Modals State
  const [editingCentro, setEditingCentro] = useState(null);
  const [editingProjeto, setEditingProjeto] = useState(null);
  const [editingParceiro, setEditingParceiro] = useState(null);
  const [editFile, setEditFile] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const [showAddCentro, setShowAddCentro] = useState(false);
  const [showAddProjectFor, setShowAddProjectFor] = useState(null);
  const [showAddPartnerFor, setShowAddPartnerFor] = useState(null);

  const [file, setFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [novoCentro, setNovoCentro] = useState({ slug: '', nome: '', sigla: '', curso: '', area: '', descricao: '', coordenador: '', logo_url: '', email: '', localizacao: '', servicos: '' });
  const [novoProjeto, setNovoProjeto] = useState({ titulo: '', descricao: '', impacto: '', estado: 'Em Curso', dataInicio: '2025', logo_url: '' });
  const [novoParceiro, setNovoParceiro] = useState({ nome: '', tipo: '', contribuicao: '', logoIcon: '🤝' });

  const showNotification = (msg, type = 'success') => {
    setFeedback({ msg, type });
    setTimeout(() => setFeedback(null), 4000);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [cData, pData, parcData] = await Promise.all([
        extensaoService.getCentros(),
        extensaoService.getProjetos(selectedCenterId),
        extensaoService.getParceiros(selectedCenterId),
      ]);
      setCentros(cData);
      setProjetos(pData);
      setParceiros(parcData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedCenterId]);

  const setTab = (tab, center = selectedCenterId) => {
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (center && center !== 'all') {
      params.set('center', center);
    }
    setSearchParams(params);
  };

  const setCenterFilter = (centerId) => {
    const params = new URLSearchParams(searchParams);
    if (centerId === 'all') {
      params.delete('center');
    } else {
      params.set('center', centerId);
    }
    setSearchParams(params);
  };

  // ── CENTROS CRUD
  const handleAddCentro = async (e) => {
    e.preventDefault();
    if (!novoCentro.nome) return;
    setSubmitting(true);
    try {
      const slug = novoCentro.slug || (novoCentro.sigla ? novoCentro.sigla.toLowerCase() : novoCentro.nome.toLowerCase().replace(/[^a-z0-9]/g, '-'));
      const servicosArr = typeof novoCentro.servicos === 'string'
        ? novoCentro.servicos.split(',').map(s => s.trim()).filter(Boolean)
        : novoCentro.servicos;

      const saved = await extensaoService.createCentro({
        ...novoCentro,
        slug,
        servicos: servicosArr,
      });
      showNotification('Centro de práticas criado com sucesso.', 'success');
      setCentros([...centros, saved]);
      setNovoCentro({ slug: '', nome: '', sigla: '', curso: '', area: '', descricao: '', coordenador: '', logo_url: '', email: '', localizacao: '', servicos: '' });
      setShowAddCentro(false);
    } catch (err) {
      showNotification(err.message || 'Erro ao criar centro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditCentro = async (e) => {
    e.preventDefault();
    if (!editingCentro) return;
    setSubmitting(true);
    try {
      const cId = editingCentro.id || editingCentro._id;
      const servicosArr = typeof editingCentro.servicos === 'string'
        ? editingCentro.servicos.split(',').map(s => s.trim()).filter(Boolean)
        : (editingCentro.servicos || []);

      const updated = await extensaoService.updateCentro(cId, {
        ...editingCentro,
        servicos: servicosArr,
      });
      setCentros(centros.map(c => ((c.id === cId || c._id === cId) ? updated : c)));
      setEditingCentro(null);
      showNotification('Centro atualizado com sucesso.', 'success');
    } catch (err) {
      showNotification(err.message || 'Erro ao atualizar centro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCentro = async (id) => {
    if (!window.confirm('Tem a certeza que deseja eliminar este centro de práticas?')) return;
    try {
      const ok = await extensaoService.deleteCentro(id);
      if (ok) {
        showNotification('Centro eliminado com sucesso.', 'success');
        setCentros(centros.filter(c => (c.id !== id && c._id !== id)));
      } else {
        showNotification('Não foi possível eliminar o registo.', 'error');
      }
    } catch {
      showNotification('Não foi possível eliminar o registo.', 'error');
    }
  };

  // ── PROJETOS CRUD
  const handleAddProject = async (centroId, e) => {
    e.preventDefault();
    if (!novoProjeto.titulo) return;
    setSubmitting(true);
    try {
      let anexoData = {};
      if (file) {
        const uploaded = await extensaoService.uploadAnexo(file);
        anexoData = { anexo_url: uploaded.url, anexo_nome: uploaded.nome };
      }

      // Se logo_url não foi definido manualmente, resolve o logotipo do centro
      let finalLogo = novoProjeto.logo_url;
      if (!finalLogo && centroId && centroId !== 'all') {
        const targetCentro = centros.find(c => c.slug === centroId || c.id === centroId || c._id === centroId);
        if (targetCentro) {
          finalLogo = resolveLogo(targetCentro);
        }
      }

      const saved = await extensaoService.createProjeto({
        ...novoProjeto,
        logo_url: finalLogo || undefined,
        centro_id: centroId && centroId !== 'all' ? centroId : 'geral',
        ...anexoData,
      });
      showNotification('Projeto comunitário criado com sucesso.', 'success');
      setProjetos([saved, ...projetos]);
      setNovoProjeto({ titulo: '', descricao: '', impacto: '', estado: 'Em Curso', dataInicio: '2025', logo_url: '' });
      setFile(null);
      setShowAddProjectFor(null);
    } catch (err) {
      showNotification(err.message || 'Erro ao criar projeto.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditProjeto = async (e) => {
    e.preventDefault();
    if (!editingProjeto) return;
    setSubmitting(true);
    try {
      const pId = editingProjeto.id || editingProjeto._id;
      let anexoData = {};
      if (editFile) {
        const uploaded = await extensaoService.uploadAnexo(editFile);
        anexoData = { anexo_url: uploaded.url, anexo_nome: uploaded.nome };
      }
      const updated = await extensaoService.updateProjeto(pId, {
        ...editingProjeto,
        ...anexoData,
      });
      setProjetos(projetos.map(p => ((p.id === pId || p._id === pId) ? updated : p)));
      setEditingProjeto(null);
      setEditFile(null);
      showNotification('Projeto comunitário atualizado com sucesso.', 'success');
    } catch (err) {
      showNotification(err.message || 'Erro ao atualizar projeto.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProject = async (projId) => {
    if (!window.confirm('Tem a certeza que deseja eliminar este projeto comunitário?')) return;
    try {
      const ok = await extensaoService.deleteProjeto(projId);
      if (ok) {
        showNotification('Projeto comunitário eliminado com sucesso.', 'success');
        setProjetos(projetos.filter(p => (p.id !== projId && p._id !== projId)));
      } else {
        showNotification('Não foi possível eliminar o registo.', 'error');
      }
    } catch {
      showNotification('Não foi possível eliminar o registo.', 'error');
    }
  };

  // ── PARCEIROS CRUD
  const handleAddPartner = async (centroId, e) => {
    e.preventDefault();
    if (!novoParceiro.nome) return;
    setSubmitting(true);
    try {
      let anexoData = {};
      if (file) {
        const uploaded = await extensaoService.uploadAnexo(file);
        anexoData = { anexo_url: uploaded.url, anexo_nome: uploaded.nome };
      }
      const saved = await extensaoService.createParceiro({
        ...novoParceiro,
        centro_id: centroId && centroId !== 'all' ? centroId : 'geral',
        ...anexoData,
      });
      showNotification('Parceiro institucional adicionado com sucesso.', 'success');
      setParceiros([saved, ...parceiros]);
      setNovoParceiro({ nome: '', tipo: '', contribuicao: '', logoIcon: '🤝' });
      setFile(null);
      setShowAddPartnerFor(null);
    } catch (err) {
      showNotification(err.message || 'Erro ao adicionar parceiro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEditParceiro = async (e) => {
    e.preventDefault();
    if (!editingParceiro) return;
    setSubmitting(true);
    try {
      const parcId = editingParceiro.id || editingParceiro._id;
      let anexoData = {};
      if (editFile) {
        const uploaded = await extensaoService.uploadAnexo(editFile);
        anexoData = { anexo_url: uploaded.url, anexo_nome: uploaded.nome };
      }
      const updated = await extensaoService.updateParceiro(parcId, {
        ...editingParceiro,
        ...anexoData,
      });
      setParceiros(parceiros.map(p => ((p.id === parcId || p._id === parcId) ? updated : p)));
      setEditingParceiro(null);
      setEditFile(null);
      showNotification('Parceiro institucional atualizado com sucesso.', 'success');
    } catch (err) {
      showNotification(err.message || 'Erro ao atualizar parceiro.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePartner = async (partnerId) => {
    if (!window.confirm('Tem a certeza que deseja eliminar este parceiro?')) return;
    try {
      const ok = await extensaoService.deleteParceiro(partnerId);
      if (ok) {
        showNotification('Parceiro eliminado com sucesso.', 'success');
        setParceiros(parceiros.filter(p => (p.id !== partnerId && p._id !== partnerId)));
      } else {
        showNotification('Não foi possível eliminar o registo.', 'error');
      }
    } catch {
      showNotification('Não foi possível eliminar o registo.', 'error');
    }
  };

  const filteredCentros = selectedCenterId === 'all'
    ? centros
    : centros.filter(c => (c.slug === selectedCenterId || c.id === selectedCenterId || c._id === selectedCenterId));

  return (
    <>
      <style>{`
        .ext-container { padding-top: 1.5rem; padding-bottom: 3rem; }
        .ext-hero {
          background: linear-gradient(135deg, #059669 0%, #064e3b 100%);
          color: #fff; padding: 2.5rem 1.75rem; border-radius: 14px;
          margin-bottom: 2rem; box-shadow: 0 6px 20px rgba(5, 150, 105, 0.25);
          position: relative; overflow: hidden;
        }
        .ext-hero::after {
          content: ''; position: absolute; right: -40px; bottom: -40px;
          width: 200px; height: 200px; background: rgba(255, 255, 255, 0.06);
          border-radius: 50%; pointer-events: none;
        }
        .ext-badge-top {
          display: inline-flex; align-items: center; gap: 0.4rem;
          background: rgba(255, 255, 255, 0.2); color: #fff;
          padding: 0.35rem 0.9rem; border-radius: 20px; font-size: 0.78rem;
          font-weight: 700; margin-bottom: 0.75rem; letter-spacing: 0.5px;
          text-transform: uppercase;
        }
        .ext-hero h1 { font-size: 1.95rem; font-weight: 800; margin: 0 0 0.6rem; line-height: 1.25; }
        .ext-hero p { margin: 0; opacity: 0.93; font-size: 0.98rem; max-width: 860px; line-height: 1.6; }

        .ext-tabs {
          display: flex; gap: 0.5rem; border-bottom: 2px solid #e2e8f0;
          margin-bottom: 2rem; overflow-x: auto; padding-bottom: 2px;
        }
        .ext-tab-btn {
          padding: 0.75rem 1.25rem; font-size: 0.95rem; font-weight: 600;
          color: #64748b; border: none; background: none; cursor: pointer;
          border-bottom: 3px solid transparent; transition: all 0.2s; white-space: nowrap;
        }
        .ext-tab-btn:hover { color: #059669; }
        .ext-tab-btn.active { color: #059669; border-bottom-color: #059669; font-weight: 700; }

        .ext-filter-bar {
          display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 1.75rem;
          align-items: center; background: #ffffff; padding: 0.75rem 1rem;
          border-radius: 12px; border: 1px solid #e2e8f0;
        }
        .filter-btn-pill {
          padding: 0.35rem 0.85rem; border-radius: 20px; font-size: 0.8rem;
          font-weight: 600; border: 1px solid #e2e8f0; background: #f8fafc;
          color: #475569; cursor: pointer; transition: all 0.15s;
        }
        .filter-btn-pill:hover { background: #e2e8f0; }
        .filter-btn-pill.active { background: #059669; color: #fff; border-color: #059669; }

        .btn-add-action-green {
          background: #059669; color: #fff; border: none; border-radius: 8px;
          padding: 0.45rem 0.95rem; font-size: 0.82rem; font-weight: 600; cursor: pointer;
          display: inline-flex; align-items: center; gap: 0.4rem; transition: background 0.15s;
        }
        .btn-add-action-green:hover { background: #047857; }
        .btn-edit-action {
          background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; border-radius: 6px;
          padding: 0.25rem 0.55rem; font-size: 0.76rem; font-weight: 600; cursor: pointer;
          display: inline-flex; align-items: center; gap: 0.3rem; transition: all 0.15s;
        }
        .btn-edit-action:hover { background: #e2e8f0; color: #0f172a; }
        .btn-del-action {
          background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; border-radius: 6px;
          padding: 0.25rem 0.55rem; font-size: 0.76rem; font-weight: 600; cursor: pointer;
          display: inline-flex; align-items: center; gap: 0.3rem; transition: all 0.15s;
        }
        .btn-del-action:hover { background: #fca5a5; }

        .ext-inline-form {
          background: #f0fdf4; border: 1px solid #a7f3d0; border-radius: 10px;
          padding: 1.25rem; margin-bottom: 1.25rem; display: grid; gap: 0.85rem;
        }
        .ext-input {
          width: 100%; padding: 0.5rem 0.75rem; border: 1px solid #cbd5e1;
          border-radius: 6px; font-size: 0.85rem; box-sizing: border-box;
        }

        .centros-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
          gap: 1.5rem; margin-bottom: 2.5rem;
        }
        .centro-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 14px;
          overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);
          display: flex; flex-direction: column; justify-content: space-between;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .centro-card:hover { transform: translateY(-3px); box-shadow: 0 10px 20px -3px rgba(0,0,0,0.08); }
        .centro-card-header { padding: 1.5rem 1.5rem 1rem; border-bottom: 1px solid #f1f5f9; }
        .centro-card-body { padding: 1.25rem 1.5rem; flex: 1; }
        .centro-card-footer { padding: 1rem 1.5rem; background: #f8fafc; border-top: 1px solid #f1f5f9; }

        .projects-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.35rem;
        }
        .project-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px;
          padding: 1.35rem; display: flex; flex-direction: column; justify-content: space-between;
          box-shadow: 0 4px 10px rgba(0,0,0,0.04); transition: transform 0.2s, box-shadow 0.2s;
        }
        .project-card:hover { transform: translateY(-3px); box-shadow: 0 10px 20px rgba(0,0,0,0.08); }
        .project-logo-box {
          width: 58px; height: 58px; border-radius: 12px;
          background: #ffffff; border: 1.5px solid #e2e8f0;
          box-shadow: 0 2px 6px rgba(0,0,0,0.06);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden; flex-shrink: 0; padding: 4px;
        }
        .project-logo-img {
          width: 100%; height: 100%; object-fit: contain;
          transition: transform 0.2s ease;
        }
        .project-card:hover .project-logo-img {
          transform: scale(1.06);
        }
        .project-logo-fallback {
          width: 100%; height: 100%; display: flex;
          align-items: center; justify-content: center;
          font-size: 1.65rem; background: #f8fafc; border-radius: 8px;
        }
        .project-title { font-size: 1rem; font-weight: 700; color: #1e293b; margin: 0 0 0.45rem; }
        .project-desc { font-size: 0.85rem; color: #64748b; line-height: 1.55; margin-bottom: 0.85rem; }
        .project-impact {
          background: #ecfdf5; border: 1px solid #d1fae5; color: #065f46;
          border-radius: 6px; padding: 0.45rem 0.65rem; font-size: 0.78rem; font-weight: 600; margin-bottom: 0.75rem;
        }

        .ext-modal-backdrop {
          position: fixed; top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.65); backdrop-filter: blur(4px);
          display: flex; align-items: center; justify-content: center;
          z-index: 1000; padding: 1.25rem;
        }
        .ext-modal-card {
          background: #ffffff; border-radius: 14px; width: 100%; max-width: 640px;
          max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.25);
          display: flex; flex-direction: column; animation: modalFadeIn 0.2s ease-out;
        }
        @keyframes modalFadeIn {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .ext-modal-header {
          padding: 1.25rem 1.5rem; border-bottom: 1px solid #e2e8f0;
          display: flex; justify-content: space-between; align-items: center;
          background: #f8fafc;
        }
        .ext-modal-body {
          padding: 1.5rem; display: flex; flex-direction: column; gap: 1rem;
        }
        .ext-modal-footer {
          padding: 1rem 1.5rem; border-top: 1px solid #e2e8f0; background: #f8fafc;
          display: flex; justify-content: flex-end; gap: 0.75rem;
        }
        .preset-badge-btn {
          padding: 0.25rem 0.6rem; border-radius: 6px; font-size: 0.75rem;
          font-weight: 600; border: 1px solid #cbd5e1; background: #fff;
          color: #334155; cursor: pointer; transition: all 0.15s;
        }
        .preset-badge-btn:hover {
          background: #059669; color: #fff; border-color: #059669;
        }
        .ext-toast-banner {
          position: fixed; top: 1.5rem; right: 1.5rem; z-index: 1100;
          padding: 0.85rem 1.25rem; border-radius: 10px; font-size: 0.88rem;
          font-weight: 600; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.15);
          display: flex; align-items: center; gap: 0.5rem;
          animation: modalFadeIn 0.2s ease-out;
        }
        .toast-success { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
        .toast-error { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }

        .partners-grid {
          display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
          gap: 1.25rem;
        }
        .partner-card {
          background: #ffffff; border: 1px solid #e2e8f0; border-radius: 10px;
          padding: 1.25rem; display: flex; gap: 1rem; align-items: flex-start;
        }
        .partner-logo-box {
          width: 48px; height: 48px; border-radius: 10px; background: #ecfdf5;
          display: flex; align-items: center; justify-content: center; font-size: 1.5rem; flex-shrink: 0;
        }
      `}</style>

      <div className="ext-container">
        {/* Hero Banner */}
        <div className="ext-hero">
          <div className="ext-badge-top">🤝 Extensão &amp; Responsabilidade Social ISPOTEC</div>
          <h1>Centros de Práticas &amp; Extensão Comunitária</h1>
          <p>
            Plataforma institucional de ligação entre a formação académica e a sociedade.
            Projetos comunitários, estágios práticos supervisionados e parcerias com o tecido social e produtivo.
          </p>
        </div>

        {/* Tab Navigation */}
        <div className="ext-tabs">
          <button className={`ext-tab-btn ${currentTab === 'centros' ? 'active' : ''}`} onClick={() => setTab('centros')}>
            🏢 Centros de Práticas
          </button>
          <button className={`ext-tab-btn ${currentTab === 'projetos' ? 'active' : ''}`} onClick={() => setTab('projetos')}>
            📋 Projetos Comunitários
          </button>
          <button className={`ext-tab-btn ${currentTab === 'parceiros' ? 'active' : ''}`} onClick={() => setTab('parceiros')}>
            🤝 Rede de Parceiros
          </button>
        </div>

        {/* Filter Bar */}
        <div className="ext-filter-bar">
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#334155' }}>Filtrar Centro:</span>
          <button
            className={`filter-btn-pill ${selectedCenterId === 'all' ? 'active' : ''}`}
            onClick={() => setCenterFilter('all')}
          >
            Todos os Centros
          </button>
          {centros.map(c => {
            const cId = c.slug || c.id || c._id;
            return (
              <button
                key={cId}
                className={`filter-btn-pill ${selectedCenterId === cId ? 'active' : ''}`}
                onClick={() => setCenterFilter(cId)}
              >
                {c.icone || '🏢'} {c.sigla || c.nome}
              </button>
            );
          })}
        </div>

        {feedback && (
          <div className={`ext-toast-banner ${feedback.type === 'error' ? 'toast-error' : 'toast-success'}`}>
            <span>{feedback.type === 'error' ? '⚠️' : '✅'}</span>
            <span>{feedback.msg}</span>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '3.5rem', color: '#64748b' }}>A carregar dados da extensão universitária...</div>
        ) : currentTab === 'centros' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Centros de Práticas Registados</h2>
              {canUserAdd && (
                <button className="btn-add-action-green" onClick={() => setShowAddCentro(!showAddCentro)}>
                  {showAddCentro ? '✕ Cancelar' : '+ Adicionar Centro'}
                </button>
              )}
            </div>

            {canUserAdd && showAddCentro && (
              <form className="ext-inline-form" onSubmit={handleAddCentro}>
                <h3 style={{ margin: 0, fontSize: '0.95rem', color: '#047857' }}>Novo Centro de Práticas</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Nome do Centro *"
                    value={novoCentro.nome}
                    onChange={e => setNovoCentro({ ...novoCentro, nome: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Sigla (ex: CPM)"
                    value={novoCentro.sigla}
                    onChange={e => setNovoCentro({ ...novoCentro, sigla: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Curso Associado"
                    value={novoCentro.curso}
                    onChange={e => setNovoCentro({ ...novoCentro, curso: e.target.value })}
                  />
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Coordenador"
                    value={novoCentro.coordenador}
                    onChange={e => setNovoCentro({ ...novoCentro, coordenador: e.target.value })}
                  />
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>Logótipo do Centro:</label>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {LOGO_PRESETS_EXTENSAO.map(preset => (
                        <button
                          key={preset.url}
                          type="button"
                          className="preset-badge-btn"
                          onClick={() => setNovoCentro({ ...novoCentro, logo_url: preset.url })}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="URL do Logótipo (ex: /assets/img/extensao/logo-crc.jpg)"
                    value={novoCentro.logo_url}
                    onChange={e => setNovoCentro({ ...novoCentro, logo_url: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Email de contacto"
                    value={novoCentro.email}
                    onChange={e => setNovoCentro({ ...novoCentro, email: e.target.value })}
                  />
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Localização no campus"
                    value={novoCentro.localizacao}
                    onChange={e => setNovoCentro({ ...novoCentro, localizacao: e.target.value })}
                  />
                </div>
                <input
                  type="text"
                  className="ext-input"
                  placeholder="Serviços (separados por vírgula: Mediação, Arbitragem, Consultoria)"
                  value={novoCentro.servicos}
                  onChange={e => setNovoCentro({ ...novoCentro, servicos: e.target.value })}
                />
                <textarea
                  className="ext-input"
                  rows="2"
                  placeholder="Descrição das actividades do centro..."
                  value={novoCentro.descricao}
                  onChange={e => setNovoCentro({ ...novoCentro, descricao: e.target.value })}
                />
                <div>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Salvar Centro'}
                  </button>
                </div>
              </form>
            )}

            {filteredCentros.length === 0 ? (
              <EmptyState canAdd={canUserAdd} onAdd={() => setShowAddCentro(true)} btnText="+ Adicionar Centro" />
            ) : (
              <div className="centros-grid">
                {filteredCentros.map(c => {
                  const cId = c.slug || c.id || c._id;
                  const cRealId = c.id || c._id;
                  return (
                    <CentroCard
                      key={cId}
                      c={c}
                      projetos={projetos}
                      canEdit={canUserEdit}
                      canDelete={canUserDelete}
                      onViewProjects={(id) => setTab('projetos', id)}
                      onDelete={handleDeleteCentro}
                      onEdit={(centro) => {
                        setEditingCentro({
                          ...centro,
                          servicos: Array.isArray(centro.servicos) ? centro.servicos.join(', ') : (centro.servicos || '')
                        });
                      }}
                    />
                  );
                })}
              </div>
            )}
          </div>
        ) : currentTab === 'projetos' ? (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Projetos Comunitários de Extensão</h2>
              {canUserAdd && (
                <button className="btn-add-action-green" onClick={() => setShowAddProjectFor(selectedCenterId)}>
                  + Adicionar Projeto Comunitário
                </button>
              )}
            </div>

            {canUserAdd && showAddProjectFor && (
              <form className="ext-inline-form" onSubmit={(e) => handleAddProject(showAddProjectFor, e)}>
                <h3 style={{ margin: 0, fontSize: '0.95rem', color: '#047857' }}>Novo Projeto Comunitário</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Título do Projeto *"
                    value={novoProjeto.titulo}
                    onChange={e => setNovoProjeto({ ...novoProjeto, titulo: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Impacto / Alcance (ex: 500 munícipes)"
                    value={novoProjeto.impacto}
                    onChange={e => setNovoProjeto({ ...novoProjeto, impacto: e.target.value })}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                      Estado do Projeto:
                    </label>
                    <select
                      className="ext-input"
                      value={novoProjeto.estado}
                      onChange={e => setNovoProjeto({ ...novoProjeto, estado: e.target.value })}
                    >
                      <option value="Em Curso">Em Curso</option>
                      <option value="Concluído">Concluído</option>
                      <option value="Planeamento">Planeamento</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#475569', marginBottom: '0.2rem' }}>
                      Ano / Data de Início:
                    </label>
                    <input
                      type="text"
                      className="ext-input"
                      placeholder="Ex: 2025"
                      value={novoProjeto.dataInicio}
                      onChange={e => setNovoProjeto({ ...novoProjeto, dataInicio: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                    <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
                      🖼️ Logótipo do Projeto (Opcional - selecione um preset ou insira URL):
                    </label>
                    <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                      {LOGO_PRESETS_EXTENSAO.map(preset => (
                        <button
                          key={preset.url}
                          type="button"
                          className="preset-badge-btn"
                          onClick={() => setNovoProjeto({ ...novoProjeto, logo_url: preset.url })}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="URL do Logótipo (ex: /assets/img/extensao/logo-crc.jpg)"
                    value={novoProjeto.logo_url}
                    onChange={e => setNovoProjeto({ ...novoProjeto, logo_url: e.target.value })}
                  />
                </div>

                <textarea
                  className="ext-input"
                  rows="2"
                  placeholder="Descrição da ação comunitária..."
                  value={novoProjeto.descricao}
                  onChange={e => setNovoProjeto({ ...novoProjeto, descricao: e.target.value })}
                />
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    📎 Documento / Relatório do Projeto (PDF, DOCX, XLS, PPT)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                    onChange={e => setFile(e.target.files[0])}
                    style={{ fontSize: '0.82rem' }}
                  />
                  {file && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#059669' }}>✓ {file.name}</span>}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Salvar Projeto'}
                  </button>
                  <button type="button" onClick={() => setShowAddProjectFor(null)} className="btn-edit-action">
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {projetos.length === 0 ? (
              <EmptyState canAdd={canUserAdd} onAdd={() => setShowAddProjectFor(selectedCenterId)} btnText="+ Adicionar Projeto" />
            ) : (
              <div className="projects-grid">
                {projetos.map(p => {
                  const pId = p.id || p._id;
                  const projectLogo = resolveProjectLogo(p, centros);
                  const centroObj = centros.find(c => {
                    const cSlug = String(c.slug || '').toLowerCase().trim();
                    const cSigla = String(c.sigla || '').toLowerCase().trim();
                    const pCenter = String(p.centro_id || '').toLowerCase().trim();
                    const cId = String(c.id || c._id || '').toLowerCase().trim();
                    return cSlug === pCenter || cSigla === pCenter || cId === pCenter;
                  });
                  const centroColors = centroObj ? getCentroColors(centroObj) : { cor: '#059669', corBg: '#ecfdf5', corBorder: '#a7f3d0' };

                  return (
                    <div key={pId} className="project-card">
                      <div>
                        {/* Header com Logótipo Oficial Aprimorado e Identificação do Centro */}
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.9rem', marginBottom: '0.85rem' }}>
                          <div className="project-logo-box">
                            {projectLogo ? (
                              <img
                                src={projectLogo}
                                alt={p.titulo}
                                className="project-logo-img"
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                  if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                                }}
                              />
                            ) : null}
                            <div className="project-logo-fallback" style={{ display: projectLogo ? 'none' : 'flex' }}>
                              {centroObj?.icone || '📋'}
                            </div>
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                              {centroObj && (
                                <span style={{
                                  display: 'inline-block',
                                  fontSize: '0.7rem',
                                  fontWeight: 800,
                                  color: centroColors.cor,
                                  background: centroColors.corBg,
                                  border: `1px solid ${centroColors.corBorder}`,
                                  borderRadius: '12px',
                                  padding: '0.15rem 0.55rem',
                                  letterSpacing: '0.3px'
                                }}>
                                  {centroObj.sigla || centroObj.nome}
                                </span>
                              )}
                              <span style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                color: p.estado === 'Concluído' ? '#0369a1' : '#047857',
                                background: p.estado === 'Concluído' ? '#e0f2fe' : '#dcfce7',
                                padding: '0.15rem 0.55rem',
                                borderRadius: '12px',
                              }}>
                                ● {p.estado || 'Em Curso'}
                              </span>
                            </div>
                            <h4 className="project-title" style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#1e293b', lineHeight: 1.35 }}>
                              {p.titulo}
                            </h4>
                          </div>
                        </div>

                        <p className="project-desc">{p.descricao}</p>
                        {p.impacto && <div className="project-impact">🎯 {p.impacto}</div>}
                        <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 500, margin: '0.4rem 0' }}>
                          📅 Início: <strong style={{ color: '#334155' }}>{p.dataInicio || '2025'}</strong>
                        </div>
                        <AttachmentBadge url={p.anexo_url} nome={p.anexo_nome} />
                      </div>
                      {(canUserEdit || canUserDelete) && (
                        <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', marginTop: '0.75rem', borderTop: '1px solid #f1f5f9', paddingTop: '0.5rem' }}>
                          {canUserEdit && (
                            <button className="btn-edit-action" onClick={() => setEditingProjeto(p)}>
                              ✏️ Editar
                            </button>
                          )}
                          {canUserDelete && (
                            <button className="btn-del-action" onClick={() => handleDeleteProject(pId)}>
                              🗑️ Eliminar
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1e293b', margin: 0 }}>Rede de Parceiros Institucionais</h2>
              {canUserAdd && (
                <button className="btn-add-action-green" onClick={() => setShowAddPartnerFor(selectedCenterId)}>
                  + Adicionar Parceiro
                </button>
              )}
            </div>

            {canUserAdd && showAddPartnerFor && (
              <form className="ext-inline-form" onSubmit={(e) => handleAddPartner(showAddPartnerFor, e)}>
                <h3 style={{ margin: 0, fontSize: '0.95rem', color: '#047857' }}>Novo Parceiro</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Nome da Entidade Parceira *"
                    value={novoParceiro.nome}
                    onChange={e => setNovoParceiro({ ...novoParceiro, nome: e.target.value })}
                    required
                  />
                  <input
                    type="text"
                    className="ext-input"
                    placeholder="Tipo (Hospital, ONG, Empresa)"
                    value={novoParceiro.tipo}
                    onChange={e => setNovoParceiro({ ...novoParceiro, tipo: e.target.value })}
                  />
                </div>
                <textarea
                  className="ext-input"
                  rows="2"
                  placeholder="Contribuição / Cooperação institucional..."
                  value={novoParceiro.contribuicao}
                  onChange={e => setNovoParceiro({ ...novoParceiro, contribuicao: e.target.value })}
                />
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: '0.25rem' }}>
                    📎 Protocolo / Acordo de Parceria (PDF, DOCX)
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                    onChange={e => setFile(e.target.files[0])}
                    style={{ fontSize: '0.82rem' }}
                  />
                  {file && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#059669' }}>✓ {file.name}</span>}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Salvar Parceiro'}
                  </button>
                  <button type="button" onClick={() => setShowAddPartnerFor(null)} className="btn-edit-action">
                    Cancelar
                  </button>
                </div>
              </form>
            )}

            {parceiros.length === 0 ? (
              <EmptyState canAdd={canUserAdd} onAdd={() => setShowAddPartnerFor(selectedCenterId)} btnText="+ Adicionar Parceiro" />
            ) : (
              <div className="partners-grid">
                {parceiros.map(parc => {
                  const parcId = parc.id || parc._id;
                  return (
                    <div key={parcId} className="partner-card">
                      <div className="partner-logo-box">{parc.logoIcon || '🤝'}</div>
                      <div style={{ flex: 1 }}>
                        <h4 style={{ margin: '0 0 0.2rem', fontSize: '0.98rem', fontWeight: 700, color: '#1e293b' }}>{parc.nome}</h4>
                        <span style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 600 }}>{parc.tipo}</span>
                        <p style={{ fontSize: '0.84rem', color: '#64748b', margin: '0.4rem 0' }}>{parc.contribuicao}</p>
                        <AttachmentBadge url={parc.anexo_url} nome={parc.anexo_nome} />
                        {(canUserEdit || canUserDelete) && (
                          <div style={{ marginTop: '0.65rem', display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', borderTop: '1px solid #f1f5f9', paddingTop: '0.45rem' }}>
                            {canUserEdit && (
                              <button className="btn-edit-action" onClick={() => setEditingParceiro(parc)}>
                                ✏️ Editar
                              </button>
                            )}
                            {canUserDelete && (
                              <button className="btn-del-action" onClick={() => handleDeletePartner(parcId)}>
                                🗑️ Eliminar
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── MODAL DE EDIÇÃO: CENTRO DE PRÁTICAS ─────────────────────── */}
        {editingCentro && (
          <div className="ext-modal-backdrop" onClick={() => setEditingCentro(null)}>
            <div className="ext-modal-card" onClick={e => e.stopPropagation()}>
              <div className="ext-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  ✏️ Editar Centro de Práticas
                </h3>
                <button
                  onClick={() => setEditingCentro(null)}
                  style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b' }}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveEditCentro}>
                <div className="ext-modal-body">
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Nome do Centro *
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.nome || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, nome: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Sigla
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.sigla || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, sigla: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Curso Associado
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.curso || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, curso: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Área de Atuação
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.area || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, area: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Coordenador
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.coordenador || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, coordenador: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Contacto Telefónico
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.contacto || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, contacto: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Email
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.email || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Localização no Campus
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingCentro.localizacao || ''}
                        onChange={e => setEditingCentro({ ...editingCentro, localizacao: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                        🖼️ URL do Logótipo:
                      </label>
                      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                        {LOGO_PRESETS_EXTENSAO.map(preset => (
                          <button
                            key={preset.url}
                            type="button"
                            className="preset-badge-btn"
                            onClick={() => setEditingCentro({ ...editingCentro, logo_url: preset.url })}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      className="ext-input"
                      value={editingCentro.logo_url || ''}
                      onChange={e => setEditingCentro({ ...editingCentro, logo_url: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      Serviços &amp; Práticas (separados por vírgula)
                    </label>
                    <input
                      type="text"
                      className="ext-input"
                      value={editingCentro.servicos || ''}
                      onChange={e => setEditingCentro({ ...editingCentro, servicos: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      Descrição Completa (Missão, Visão e Metodologia)
                    </label>
                    <textarea
                      className="ext-input"
                      rows="4"
                      value={editingCentro.descricao || ''}
                      onChange={e => setEditingCentro({ ...editingCentro, descricao: e.target.value })}
                    />
                  </div>
                </div>
                <div className="ext-modal-footer">
                  <button type="button" className="btn-edit-action" onClick={() => setEditingCentro(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Guardar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL DE EDIÇÃO: PROJETO COMUNITÁRIO ─────────────────────── */}
        {editingProjeto && (
          <div className="ext-modal-backdrop" onClick={() => setEditingProjeto(null)}>
            <div className="ext-modal-card" onClick={e => e.stopPropagation()}>
              <div className="ext-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  ✏️ Editar Projeto Comunitário
                </h3>
                <button
                  onClick={() => setEditingProjeto(null)}
                  style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b' }}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveEditProjeto}>
                <div className="ext-modal-body">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      Título do Projeto *
                    </label>
                    <input
                      type="text"
                      className="ext-input"
                      value={editingProjeto.titulo || ''}
                      onChange={e => setEditingProjeto({ ...editingProjeto, titulo: e.target.value })}
                      required
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Centro de Práticas Associado
                      </label>
                      <select
                        className="ext-input"
                        value={editingProjeto.centro_id || ''}
                        onChange={e => setEditingProjeto({ ...editingProjeto, centro_id: e.target.value })}
                      >
                        <option value="geral">Geral / Sem centro específico</option>
                        {centros.map(c => {
                          const cId = c.slug || c.id || c._id;
                          return (
                            <option key={cId} value={cId}>
                              {c.sigla ? `[${c.sigla}] ` : ''}{c.nome}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Impacto / Alcance
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        placeholder="Ex: 500 munícipes beneficiados"
                        value={editingProjeto.impacto || ''}
                        onChange={e => setEditingProjeto({ ...editingProjeto, impacto: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Estado do Projeto
                      </label>
                      <select
                        className="ext-input"
                        value={editingProjeto.estado || 'Em Curso'}
                        onChange={e => setEditingProjeto({ ...editingProjeto, estado: e.target.value })}
                      >
                        <option value="Em Curso">Em Curso</option>
                        <option value="Concluído">Concluído</option>
                        <option value="Planeamento">Planeamento</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Ano / Data de Início
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        placeholder="Ex: 2025"
                        value={editingProjeto.dataInicio || ''}
                        onChange={e => setEditingProjeto({ ...editingProjeto, dataInicio: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <label style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                        🖼️ Logótipo do Projeto (URL ou Preset):
                      </label>
                      <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                        {LOGO_PRESETS_EXTENSAO.map(preset => (
                          <button
                            key={preset.url}
                            type="button"
                            className="preset-badge-btn"
                            onClick={() => setEditingProjeto({ ...editingProjeto, logo_url: preset.url })}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      className="ext-input"
                      placeholder="Ex: /assets/img/extensao/logo-crc.jpg"
                      value={editingProjeto.logo_url || ''}
                      onChange={e => setEditingProjeto({ ...editingProjeto, logo_url: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      Descrição da Ação Comunitária
                    </label>
                    <textarea
                      className="ext-input"
                      rows="3"
                      value={editingProjeto.descricao || ''}
                      onChange={e => setEditingProjeto({ ...editingProjeto, descricao: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      📎 Substituir Documento / Relatório (opcional)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                      onChange={e => setEditFile(e.target.files[0])}
                      style={{ fontSize: '0.82rem' }}
                    />
                    {editFile && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#059669' }}>✓ {editFile.name}</span>}
                    {editingProjeto.anexo_url && !editFile && (
                      <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#64748b' }}>
                        Ficheiro atual: {editingProjeto.anexo_nome || 'Documento associado'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="ext-modal-footer">
                  <button type="button" className="btn-edit-action" onClick={() => setEditingProjeto(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Guardar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ── MODAL DE EDIÇÃO: PARCEIRO INSTITUCIONAL ─────────────────── */}
        {editingParceiro && (
          <div className="ext-modal-backdrop" onClick={() => setEditingParceiro(null)}>
            <div className="ext-modal-card" onClick={e => e.stopPropagation()}>
              <div className="ext-modal-header">
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#0f172a' }}>
                  ✏️ Editar Parceiro Institucional
                </h3>
                <button
                  onClick={() => setEditingParceiro(null)}
                  style={{ background: 'transparent', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748b' }}
                >
                  ✕
                </button>
              </div>
              <form onSubmit={handleSaveEditParceiro}>
                <div className="ext-modal-body">
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Nome da Entidade Parceira *
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingParceiro.nome || ''}
                        onChange={e => setEditingParceiro({ ...editingParceiro, nome: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Tipo
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        placeholder="Ex: Hospital, ONG, Empresa"
                        value={editingParceiro.tipo || ''}
                        onChange={e => setEditingParceiro({ ...editingParceiro, tipo: e.target.value })}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Centro de Práticas Associado
                      </label>
                      <select
                        className="ext-input"
                        value={editingParceiro.centro_id || ''}
                        onChange={e => setEditingParceiro({ ...editingParceiro, centro_id: e.target.value })}
                      >
                        <option value="geral">Geral / Toda a Extensão</option>
                        {centros.map(c => {
                          const cId = c.slug || c.id || c._id;
                          return (
                            <option key={cId} value={cId}>
                              {c.sigla ? `[${c.sigla}] ` : ''}{c.nome}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                        Ícone Representativo
                      </label>
                      <input
                        type="text"
                        className="ext-input"
                        value={editingParceiro.logoIcon || '🤝'}
                        onChange={e => setEditingParceiro({ ...editingParceiro, logoIcon: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      Contribuição / Cooperação Institucional
                    </label>
                    <textarea
                      className="ext-input"
                      rows="3"
                      value={editingParceiro.contribuicao || ''}
                      onChange={e => setEditingParceiro({ ...editingParceiro, contribuicao: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#334155', marginBottom: '0.2rem' }}>
                      📎 Substituir Protocolo / Acordo (opcional)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png"
                      onChange={e => setEditFile(e.target.files[0])}
                      style={{ fontSize: '0.82rem' }}
                    />
                    {editFile && <span style={{ marginLeft: '0.5rem', fontSize: '0.8rem', color: '#059669' }}>✓ {editFile.name}</span>}
                    {editingParceiro.anexo_url && !editFile && (
                      <div style={{ marginTop: '0.25rem', fontSize: '0.75rem', color: '#64748b' }}>
                        Ficheiro atual: {editingParceiro.anexo_nome || 'Protocolo associado'}
                      </div>
                    )}
                  </div>
                </div>
                <div className="ext-modal-footer">
                  <button type="button" className="btn-edit-action" onClick={() => setEditingParceiro(null)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-add-action-green" disabled={submitting}>
                    {submitting ? 'A guardar...' : 'Guardar Alterações'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
