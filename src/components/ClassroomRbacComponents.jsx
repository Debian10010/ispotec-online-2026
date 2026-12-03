import React, { useState } from 'react';
import { getFileUrl } from '../services/api';
import { homeSchoolService } from '../services/homeschoolService';

/**
 * Resolve permissões efectivas do utilizador autenticado na Sala de Aula Virtual.
 * Espelha exactamente as regras validadas pelo backend RBAC.
 */
export function getFrontendClassroomPermissions(user) {
  const role = String(user?.tipo || user?.role || user?.perfil || '').toLowerCase().trim();
  const email = String(user?.email || '').toLowerCase().trim();

  const isAdmin = Boolean(
    user &&
      (['admin', 'especialista', 'administrador', 'diretor'].includes(role) ||
        user?.is_admin === true ||
        user?.is_admin === 1 ||
        user?.isAdmin === true ||
        email === 'admin@ispotec.online' ||
        email === 'admin@ispotec.ac.mz')
  );

  if (isAdmin) {
    return {
      role: 'admin',
      label: 'Administrador',
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: true,
      canDownload: true,
      canViewAllDrafts: true,
      canEditLabVirtualUrl: true,
    };
  }

  if (role === 'coordenador') {
    return {
      role: 'coordenador',
      label: 'Coordenador',
      canView: true,
      canCreate: true,
      canEdit: true,
      canDelete: false,
      canDownload: true,
      canViewAllDrafts: true,
      canEditLabVirtualUrl: false,
    };
  }

  if (role === 'docente') {
    return {
      role: 'docente',
      label: 'Docente',
      canView: true,
      canCreate: true,
      canEdit: false,
      canDelete: false,
      canDownload: true,
      canViewAllDrafts: true,
      canEditLabVirtualUrl: false,
    };
  }

  return {
    role: 'estudante',
    label: 'Estudante',
    canView: true,
    canCreate: false,
    canEdit: false,
    canDelete: false,
    canDownload: true,
    canViewAllDrafts: false,
    canEditLabVirtualUrl: false,
  };
}

function formatDateTimePt(value) {
  if (!value) return '';
  try {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return String(value);
    return dt.toLocaleString('pt-PT', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(value);
  }
}

export function ClassroomRecordsSection({
  title,
  icon,
  description,
  items = [],
  perms,
  createLabel = '+ Criar',
  emptyMessage = 'Nenhum registo disponibilizado ainda nesta secção.',
  onCreateClick,
  onViewClick,
  onEditClick,
  onDeleteClick,
  isItemEditable,
}) {
  const visibleItems = perms?.canViewAllDrafts
    ? items
    : items.filter((item) => item?.estado !== 'Rascunho' && item?.estado !== 'Arquivado');

  return (
    <div style={{ marginTop: '1.25rem' }}>
      <div className="content-header-bar">
        <div>
          <h3 className="content-header-title" style={{ fontSize: '1.05rem', margin: 0 }}>
            <span>{icon}</span> {title}
          </h3>
          {description && (
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#64748b' }}>
              {description}
            </p>
          )}
        </div>
        {perms?.canCreate && (
          <button type="button" className="btn-action-add" onClick={onCreateClick}>
            {createLabel}
          </button>
        )}
      </div>

      {visibleItems.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '1.75rem 1rem', color: '#94a3b8', background: '#f8fafc', borderRadius: '10px', border: '1px dashed #cbd5e1' }}>
          <div style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>{icon}</div>
          <p style={{ margin: 0, fontSize: '0.88rem' }}>{emptyMessage}</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {visibleItems.map((item) => {
            const titleText = item.titulo || item.nome || 'Sem título';
            const attachmentHref = item.ficheiro_url && item.ficheiro_url !== '#' ? getFileUrl(item.ficheiro_url) : '';
            const externalHref = item.link_externo || item.url || item.link || '';
            const allowDownload = item.permitir_download !== false;
            const canEditThis = Boolean(perms?.canEdit && (typeof isItemEditable === 'function' ? isItemEditable(item) : true));

            return (
              <div className="item-box" key={item.id}>
                <div className="item-header">
                  <div>
                    <h4 className="item-title" style={{ margin: 0 }}>{titleText}</h4>
                    <div className="item-meta" style={{ marginTop: '0.35rem', display: 'flex', flexWrap: 'wrap', gap: '0.45rem' }}>
                      {(item.modulo || item.disciplina) && (
                        <span>📘 {item.modulo || item.disciplina}</span>
                      )}
                      {item.ano_academico && <span>🎓 {item.ano_academico}</span>}
                      {item.categoria && <span>🏷️ {item.categoria}</span>}
                      {item.turno && <span>⏰ {item.turno}</span>}
                      {item.hora && <span>🕒 {item.hora}</span>}
                      {item.local && <span>📍 {item.local}</span>}
                      {item.data && <span>📅 {item.data}</span>}
                      {item.criado_por_nome && (
                        <span>✍️ Publicado por: <strong>{item.criado_por_nome}</strong></span>
                      )}
                      {item.estado && (
                        <span className={`badge-estado badge-${String(item.estado).toLowerCase().replace(/\s+/g, '-')}`}>
                          {item.estado}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.descricao && <p className="item-desc" style={{ marginTop: '0.5rem' }}>{item.descricao}</p>}

                {item.atualizado_em && (
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.4rem' }}>
                    Última actualização: {formatDateTimePt(item.atualizado_em)}
                    {item.atualizado_por_nome ? ` por ${item.atualizado_por_nome}` : ''}
                  </div>
                )}

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.85rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem' }}
                    onClick={() => onViewClick(item)}
                  >
                    👁️ Visualizar
                  </button>

                  {attachmentHref && allowDownload && perms?.canDownload && (
                    <a
                      href={attachmentHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={item.ficheiro_nome || undefined}
                      className="btn btn-primary"
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.8rem', textDecoration: 'none' }}
                    >
                      ⬇️ Descarregar {item.ficheiro_nome ? `(${item.ficheiro_nome})` : 'Documento'}
                    </a>
                  )}

                  {externalHref && externalHref !== '#' && (
                    <a
                      href={externalHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', textDecoration: 'none' }}
                    >
                      🔗 Abrir Link ↗
                    </a>
                  )}

                  {canEditThis && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', borderColor: '#f59e0b', color: '#b45309' }}
                      onClick={() => onEditClick(item)}
                    >
                      ✏️ Editar
                    </button>
                  )}

                  {perms?.canDelete && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', borderColor: '#ef4444', color: '#dc2626' }}
                      onClick={() => onDeleteClick(item)}
                    >
                      🗑️ Apagar
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ClassroomRecordDetailModal({ item, sectionLabel, onClose }) {
  if (!item) return null;
  const attachmentHref = item.ficheiro_url && item.ficheiro_url !== '#' ? getFileUrl(item.ficheiro_url) : '';
  const externalHref = item.link_externo || item.url || item.link || '';

  return (
    <div className="modal-backdrop-hs" onClick={onClose}>
      <div className="modal-card-hs" style={{ maxWidth: '640px' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#0055a4' }}>
              {sectionLabel}
            </div>
            <h3 style={{ margin: '0.2rem 0 0', color: '#0f172a' }}>{item.titulo || item.nome}</h3>
          </div>
          <button type="button" className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem' }} onClick={onClose}>✕</button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.6rem', background: '#f8fafc', padding: '0.85rem', borderRadius: '8px', marginBottom: '1rem', fontSize: '0.84rem' }}>
          <div><strong>Disciplina / Módulo:</strong> {item.modulo || item.disciplina || '—'}</div>
          <div><strong>Ano Académico:</strong> {item.ano_academico || '—'}</div>
          <div><strong>Data de Publicação:</strong> {item.data || '—'}</div>
          <div><strong>Estado:</strong> {item.estado || 'Publicado'}</div>
          {item.categoria && <div><strong>Categoria:</strong> {item.categoria}</div>}
          {item.turno && <div><strong>Turno:</strong> {item.turno}</div>}
          {item.hora && <div><strong>Hora:</strong> {item.hora}</div>}
          {item.local && <div><strong>Local / Modalidade:</strong> {item.local}</div>}
          {item.criado_por_nome && (
            <div><strong>Responsável:</strong> {item.criado_por_nome}{item.criado_por_perfil ? ` (${item.criado_por_perfil})` : ''}</div>
          )}
          {item.atualizado_em && (
            <div><strong>Última Actualização:</strong> {formatDateTimePt(item.atualizado_em)}</div>
          )}
        </div>

        {item.descricao && (
          <div style={{ marginBottom: '1rem', fontSize: '0.9rem', color: '#334155', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
            <strong>Descrição:</strong>
            <p style={{ margin: '0.3rem 0 0' }}>{item.descricao}</p>
          </div>
        )}

        {item.orientacoes && (
          <div style={{ marginBottom: '1rem', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', fontSize: '0.88rem' }}>
            <strong>Orientações:</strong>
            <p style={{ margin: '0.25rem 0 0', whiteSpace: 'pre-line' }}>{item.orientacoes}</p>
          </div>
        )}

        {item.exercicios && (
          <div style={{ marginBottom: '1rem', background: '#f0fdf4', padding: '0.75rem', borderRadius: '8px', fontSize: '0.88rem' }}>
            <strong>Exercícios / Actividades:</strong>
            <p style={{ margin: '0.25rem 0 0', whiteSpace: 'pre-line' }}>{item.exercicios}</p>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', marginTop: '1rem' }}>
          {attachmentHref && item.permitir_download !== false && (
            <a href={attachmentHref} target="_blank" rel="noopener noreferrer" download={item.ficheiro_nome || undefined} className="btn btn-primary">
              ⬇️ Descarregar Anexo ({item.ficheiro_nome || 'Ficheiro'})
            </a>
          )}
          {externalHref && externalHref !== '#' && (
            <a href={externalHref} target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
              🔗 Abrir Link Externo ↗
            </a>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

export function ClassroomRecordFormModal({
  mode = 'create',
  sectionConfig,
  initialData = {},
  sala,
  submitting = false,
  onSubmit,
  onClose,
}) {
  const [form, setForm] = useState({
    titulo: initialData.titulo || initialData.nome || '',
    descricao: initialData.descricao || '',
    modulo: initialData.modulo || sala?.modulo || sala?.disciplina || '',
    disciplina: initialData.disciplina || sala?.disciplina || sala?.modulo || '',
    ano_academico: initialData.ano_academico || sala?.ano || String(new Date().getFullYear()),
    data: initialData.data || new Date().toISOString().substring(0, 10),
    categoria: initialData.categoria || sectionConfig?.defaultCategoria || '',
    turno: initialData.turno || '',
    hora: initialData.hora || '',
    local: initialData.local || '',
    link_externo: initialData.link_externo || initialData.url || initialData.link || '',
    ficheiro_nome: initialData.ficheiro_nome || '',
    ficheiro_url: initialData.ficheiro_url || '',
    ficheiro_tipo: initialData.ficheiro_tipo || '',
    estado: initialData.estado || 'Publicado',
    permitir_download: initialData.permitir_download !== false,
    ...initialData,
  });

  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const uploaded = await homeSchoolService.uploadSalaAnexo(file);
      if (uploaded?.url) {
        setForm((prev) => ({
          ...prev,
          ficheiro_url: uploaded.caminho || uploaded.url,
          ficheiro_nome: uploaded.nome || file.name,
          ficheiro_tipo: uploaded.mimetype || file.type || '',
        }));
      }
    } catch (err) {
      setUploadError(err?.message || 'Erro ao carregar ficheiro.');
    } finally {
      setUploading(false);
    }
  };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      ...form,
      nome: form.titulo,
      url: form.link_externo || form.url || '',
      link: form.link_externo || form.link || '',
    });
  };

  return (
    <div className="modal-backdrop-hs" onClick={onClose}>
      <div className="modal-card-hs" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
        <form onSubmit={handleFormSubmit}>
          <h3 style={{ margin: '0 0 1rem', color: '#0f172a' }}>
            {mode === 'edit' ? `✏️ Editar Registo — ${sectionConfig?.label}` : `+ Novo Registo — ${sectionConfig?.label}`}
          </h3>

          <div className="form-group-hs">
            <label>Título *</label>
            <input
              type="text"
              className="form-input-hs"
              required
              value={form.titulo}
              onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            />
          </div>

          <div className="form-group-hs">
            <label>Descrição</label>
            <textarea
              className="form-input-hs"
              rows="3"
              value={form.descricao}
              onChange={(e) => setForm({ ...form, descricao: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.75rem' }}>
            <div className="form-group-hs">
              <label>Disciplina / Módulo</label>
              <input
                type="text"
                className="form-input-hs"
                value={form.modulo}
                onChange={(e) => setForm({ ...form, modulo: e.target.value, disciplina: e.target.value })}
              />
            </div>

            <div className="form-group-hs">
              <label>Ano Académico</label>
              <input
                type="text"
                className="form-input-hs"
                value={form.ano_academico}
                onChange={(e) => setForm({ ...form, ano_academico: e.target.value })}
              />
            </div>

            <div className="form-group-hs">
              <label>Data de Publicação</label>
              <input
                type="date"
                className="form-input-hs"
                value={form.data}
                onChange={(e) => setForm({ ...form, data: e.target.value })}
              />
            </div>
          </div>

          {Array.isArray(sectionConfig?.categories) && sectionConfig.categories.length > 0 && (
            <div className="form-group-hs">
              <label>Categoria</label>
              <select
                className="form-input-hs"
                value={form.categoria}
                onChange={(e) => setForm({ ...form, categoria: e.target.value })}
              >
                {sectionConfig.categories.map((c) => (
                  <option key={c.value} value={c.value}>{c.label}</option>
                ))}
              </select>
            </div>
          )}

          {sectionConfig?.showScheduleFields && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem' }}>
              <div className="form-group-hs">
                <label>Hora</label>
                <input type="text" className="form-input-hs" placeholder="ex: 08:00 - 10:00" value={form.hora} onChange={(e) => setForm({ ...form, hora: e.target.value })} />
              </div>
              <div className="form-group-hs">
                <label>Turno / Época</label>
                <input type="text" className="form-input-hs" placeholder="ex: Manhã / Normal" value={form.turno} onChange={(e) => setForm({ ...form, turno: e.target.value })} />
              </div>
              <div className="form-group-hs">
                <label>Local / Modalidade</label>
                <input type="text" className="form-input-hs" placeholder="ex: Sala 2 / Online" value={form.local} onChange={(e) => setForm({ ...form, local: e.target.value })} />
              </div>
            </div>
          )}

          <div className="form-group-hs">
            <label>Anexar Documento (PDF, Word, Excel ou Imagem)</label>
            <input
              type="file"
              className="form-input-hs"
              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp"
              onChange={handleFileUpload}
              disabled={uploading}
            />
            {uploading && <div style={{ fontSize: '0.78rem', color: '#0055a4', marginTop: '0.3rem' }}>⏳ A carregar ficheiro...</div>}
            {uploadError && <div style={{ fontSize: '0.78rem', color: '#dc2626', marginTop: '0.3rem' }}>⚠️ {uploadError}</div>}
            {form.ficheiro_nome && (
              <div style={{ fontSize: '0.78rem', color: '#047857', marginTop: '0.3rem' }}>
                📎 Anexo actual: <strong>{form.ficheiro_nome}</strong>
              </div>
            )}
          </div>

          <div className="form-group-hs">
            <label>Link Externo (opcional)</label>
            <input
              type="url"
              className="form-input-hs"
              placeholder="https://..."
              value={form.link_externo}
              onChange={(e) => setForm({ ...form, link_externo: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', alignItems: 'center' }}>
            <div className="form-group-hs">
              <label>Estado</label>
              <select className="form-input-hs" value={form.estado} onChange={(e) => setForm({ ...form, estado: e.target.value })}>
                <option value="Publicado">Publicado</option>
                <option value="Actualizado">Actualizado</option>
                <option value="Rascunho">Rascunho</option>
                <option value="Arquivado">Arquivado</option>
              </select>
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.84rem', fontWeight: 600, color: '#334155', marginTop: '1rem' }}>
              <input
                type="checkbox"
                checked={form.permitir_download}
                onChange={(e) => setForm({ ...form, permitir_download: e.target.checked })}
              />
              Permitir download por estudantes
            </label>
          </div>

          <div className="modal-btns-hs">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
            <button type="submit" className="btn btn-primary" disabled={submitting || uploading}>
              {submitting ? 'A guardar...' : mode === 'edit' ? 'Guardar Alterações' : 'Publicar Conteúdo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ClassroomConfirmDeleteModal({ item, onConfirm, onClose, deleting = false }) {
  if (!item) return null;
  return (
    <div className="modal-backdrop-hs" onClick={onClose}>
      <div className="modal-card-hs" style={{ maxWidth: '460px' }} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 0.75rem', color: '#dc2626' }}>🗑️ Confirmar Eliminação</h3>
        <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.5 }}>
          Tem a certeza absoluta de que deseja eliminar permanentemente{' '}
          <strong>{item.titulo || item.nome || 'este conteúdo'}</strong>?
          Esta operação será registada no histórico de auditoria e não poderá ser revertida.
        </p>
        <div className="modal-btns-hs">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={deleting}>Cancelar</button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ background: '#dc2626', borderColor: '#dc2626' }}
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'A eliminar...' : 'Confirmar Eliminação'}
          </button>
        </div>
      </div>
    </div>
  );
}
