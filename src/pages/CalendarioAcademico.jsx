import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CALENDARIO_ANO, CALENDARIO_MESES, DESTAQUES_ACADEMICOS } from '../data/calendarioAcademico2026';
import { ScrollReveal, TextReveal } from '../components/MotionPrimitives';

const TIPO_BADGE = {
  marco: { bg: '#d1fae5', cor: '#065f46', label: 'Marco Académico' },
  aulas: { bg: '#dbeafe', cor: '#1e40af', label: 'Início de Aulas' },
  avaliacao: { bg: '#fee2e2', cor: '#991b1b', label: 'Avaliação / Exame' },
  inscricao: { bg: '#ede9fe', cor: '#5b21b6', label: 'Inscrição' },
  institucional: { bg: '#f3f4f6', cor: '#374151', label: 'Institucional' },
};

export default function CalendarioAcademico() {
  const [mesFiltro, setMesFiltro] = useState('todos');
  const [semestreFiltro, setSemestreFiltro] = useState('todos');

  const mesesFiltrados = CALENDARIO_MESES.filter((m) => {
    if (semestreFiltro !== 'todos' && String(m.semestre) !== semestreFiltro) return false;
    if (mesFiltro !== 'todos' && String(m.numero) !== mesFiltro) return false;
    return true;
  });

  return (
    <>
      <style>{`
        .cal-page { max-width: 1100px; margin: 0 auto; padding: 2rem 1rem 4rem; }
        .cal-header {
          background: linear-gradient(135deg, #091e3a 0%, #0055a4 100%);
          color: #fff;
          border-radius: 18px;
          padding: 2.5rem 2rem 2rem;
          margin-bottom: 2.5rem;
          box-shadow: 0 10px 30px rgba(0,85,164,0.25);
          text-align: center;
        }
        .cal-header-badge {
          display: inline-block;
          background: rgba(255,255,255,0.15);
          border: 1px solid rgba(255,255,255,0.3);
          padding: 0.3rem 1rem;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 1px;
          margin-bottom: 0.9rem;
        }
        .cal-header h1 {
          font-size: 2rem;
          font-weight: 800;
          margin: 0 0 0.5rem;
        }
        .cal-header p {
          color: #cbd5e1;
          font-size: 0.95rem;
          margin: 0;
        }
        .cal-filtros {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          margin-bottom: 2rem;
          align-items: center;
        }
        .cal-filtros label {
          font-size: 0.82rem;
          font-weight: 600;
          color: #334155;
        }
        .cal-filtros select {
          padding: 0.5rem 0.9rem;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          font-size: 0.88rem;
          background: #fff;
          color: #0f172a;
          cursor: pointer;
        }
        .cal-filtros select:focus {
          outline: none;
          border-color: #0055a4;
          box-shadow: 0 0 0 3px rgba(0,85,164,0.15);
        }
        .cal-semestre-titulo {
          font-size: 1.1rem;
          font-weight: 800;
          color: #fff;
          background: linear-gradient(90deg, #0055a4, #0284c7);
          border-radius: 10px;
          padding: 0.65rem 1.25rem;
          margin: 2rem 0 1.2rem;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .cal-mes-bloco {
          background: #fff;
          border: 1px solid #e2e8f0;
          border-radius: 14px;
          margin-bottom: 1.4rem;
          overflow: hidden;
          box-shadow: 0 2px 10px rgba(0,0,0,0.04);
        }
        .cal-mes-header {
          background: linear-gradient(90deg, #f8fafc, #f1f5f9);
          border-bottom: 1px solid #e2e8f0;
          padding: 0.9rem 1.4rem;
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 0.5rem;
        }
        .cal-mes-titulo {
          font-size: 1.05rem;
          font-weight: 700;
          color: #0f172a;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .cal-mes-desc {
          font-size: 0.8rem;
          color: #64748b;
          font-style: italic;
        }
        .cal-mes-semestre-badge {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 0.2rem 0.65rem;
          border-radius: 12px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }
        .cal-tabela-wrapper { overflow-x: auto; }
        .cal-tabela {
          width: 100%;
          border-collapse: collapse;
          font-size: 0.88rem;
        }
        .cal-tabela thead th {
          background: #f8fafc;
          padding: 0.65rem 1.1rem;
          font-size: 0.75rem;
          font-weight: 700;
          color: #64748b;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          text-align: left;
          border-bottom: 1px solid #e2e8f0;
        }
        .cal-tabela tbody tr:hover { background: #f8fafc; }
        .cal-tabela tbody tr:last-child td { border-bottom: none; }
        .cal-tabela tbody td {
          padding: 0.75rem 1.1rem;
          border-bottom: 1px solid #f1f5f9;
          color: #334155;
          line-height: 1.4;
        }
        .cal-tabela .num-col {
          font-size: 0.75rem;
          font-weight: 700;
          color: #94a3b8;
          width: 42px;
          text-align: center;
        }
        .cal-tabela .data-col {
          font-weight: 600;
          color: #0055a4;
          white-space: nowrap;
          min-width: 170px;
        }
        .cal-vazio {
          text-align: center;
          padding: 3rem 1rem;
          color: #64748b;
          font-size: 0.95rem;
        }
        .cal-legenda {
          display: flex;
          gap: 0.75rem;
          flex-wrap: wrap;
          margin-bottom: 2rem;
        }
        .cal-legenda-item {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.78rem;
          font-weight: 600;
          padding: 0.25rem 0.65rem;
          border-radius: 12px;
        }
        .cal-back-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.4rem;
          font-size: 0.85rem;
          font-weight: 600;
          color: #0055a4;
          text-decoration: none;
          margin-bottom: 1.5rem;
          padding: 0.4rem 0.8rem;
          border-radius: 8px;
          transition: background 0.15s;
        }
        .cal-back-btn:hover { background: #eff6ff; }
        @media (max-width: 600px) {
          .cal-header h1 { font-size: 1.5rem; }
          .cal-header { padding: 1.8rem 1rem 1.5rem; }
          .cal-tabela { font-size: 0.82rem; }
          .cal-tabela tbody td { padding: 0.6rem 0.75rem; }
          .cal-tabela .data-col { min-width: 130px; }
        }
      `}</style>

      <div className="cal-page">
        {/* Back Button */}
        <Link to="/" className="cal-back-btn">
          ← Voltar à Página Inicial
        </Link>

        {/* Page Header */}
        <ScrollReveal variant="fade-down" className="cal-header" repeat={false}>
          <div className="cal-header-badge">📅 Documento Oficial</div>
          <TextReveal text={`Calendário Académico ${CALENDARIO_ANO}`} as="h1" repeat={false} />
          <p>Instituto Superior Politécnico de Tecnologias (ISPOTEC) — Ano Lectivo {CALENDARIO_ANO}</p>
        </ScrollReveal>

        {/* Filtros */}
        <div className="cal-filtros">
          <div>
            <label htmlFor="filtro-semestre">Semestre: </label>
            <select
              id="filtro-semestre"
              value={semestreFiltro}
              onChange={(e) => { setSemestreFiltro(e.target.value); setMesFiltro('todos'); }}
            >
              <option value="todos">Todos os Semestres</option>
              <option value="1">1.º Semestre</option>
              <option value="2">2.º Semestre</option>
            </select>
          </div>
          <div>
            <label htmlFor="filtro-mes">Mês: </label>
            <select
              id="filtro-mes"
              value={mesFiltro}
              onChange={(e) => setMesFiltro(e.target.value)}
            >
              <option value="todos">Todos os Meses</option>
              {CALENDARIO_MESES.map((m) => (
                <option key={m.numero} value={String(m.numero)}>{m.mes}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Legenda */}
        <div className="cal-legenda">
          {Object.entries(TIPO_BADGE).map(([key, val]) => (
            <span key={key} className="cal-legenda-item" style={{ background: val.bg, color: val.cor }}>
              {val.label}
            </span>
          ))}
        </div>

        {/* Meses agrupados por semestre */}
        {mesesFiltrados.length === 0 ? (
          <div className="cal-vazio">
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>📭</div>
            <p>Nenhuma actividade encontrada para os filtros seleccionados.</p>
          </div>
        ) : (
          <>
            {/* Semestre 1 */}
            {mesesFiltrados.some((m) => m.semestre === 1) && (
              <>
                {semestreFiltro === 'todos' && (
                  <div className="cal-semestre-titulo">
                    📘 1.º Semestre — Janeiro a Julho de {CALENDARIO_ANO}
                  </div>
                )}
                {mesesFiltrados.filter((m) => m.semestre === 1).map((mes) => (
                  <CalMesBloco key={mes.numero} mes={mes} />
                ))}
              </>
            )}

            {/* Semestre 2 */}
            {mesesFiltrados.some((m) => m.semestre === 2) && (
              <>
                {semestreFiltro === 'todos' && (
                  <div className="cal-semestre-titulo" style={{ background: 'linear-gradient(90deg, #064e3b, #059669)' }}>
                    📗 2.º Semestre — Agosto a Dezembro de {CALENDARIO_ANO}
                  </div>
                )}
                {mesesFiltrados.filter((m) => m.semestre === 2).map((mes) => (
                  <CalMesBloco key={mes.numero} mes={mes} />
                ))}
              </>
            )}
          </>
        )}

        {/* Nota de rodapé */}
        <div style={{
          marginTop: '3rem',
          padding: '1.2rem 1.5rem',
          background: '#f8fafc',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          fontSize: '0.82rem',
          color: '#64748b',
          lineHeight: 1.6,
        }}>
          <strong>ℹ️ Nota:</strong> Este calendário é baseado no Calendário Académico Institucional {CALENDARIO_ANO} do ISPOTEC.
          As datas estão sujeitas a alterações por deliberação dos órgãos competentes da instituição.
          Para informações actualizadas, contacte os serviços académicos do ISPOTEC.
        </div>
      </div>
    </>
  );
}

function CalMesBloco({ mes }) {
  const semBadgeStyle = mes.semestre === 1
    ? { background: '#dbeafe', color: '#1e40af' }
    : { background: '#d1fae5', color: '#065f46' };

  const mesIcones = {
    1: '❄️', 2: '🌸', 3: '🌱', 4: '☀️', 5: '🌼', 6: '🏖️',
    7: '☀️', 8: '📚', 9: '✍️', 10: '🍂', 11: '🌧️', 12: '🎓',
  };

  return (
    <div className="cal-mes-bloco">
      <div className="cal-mes-header">
        <div>
          <div className="cal-mes-titulo">
            <span>{mesIcones[mes.numero] || '📅'}</span>
            <span>{mes.mes} de {CALENDARIO_ANO}</span>
          </div>
          <div className="cal-mes-desc">{mes.descricaoMes}</div>
        </div>
        <span className="cal-mes-semestre-badge" style={semBadgeStyle}>
          {mes.semestre}.º Semestre
        </span>
      </div>
      <div className="cal-tabela-wrapper">
        <table className="cal-tabela">
          <thead>
            <tr>
              <th className="num-col">Nº</th>
              <th>Actividade Académica / Institucional</th>
              <th>Data</th>
            </tr>
          </thead>
          <tbody>
            {mes.actividades.map((act) => (
              <tr key={act.n}>
                <td className="num-col">{act.n}</td>
                <td>{act.actividade}</td>
                <td className="data-col">{act.data}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
