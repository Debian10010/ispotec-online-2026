import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { portfolioService } from '../../services/portfolioService';

export default function PublicAcademicProfile() {
  const { token } = useParams();
  const [cv, setCv] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setErrorMsg('');
      try {
        const data = await portfolioService.getPublicAcademicCv(token);
        if (active) setCv(data);
      } catch (err) {
        if (active) {
          setErrorMsg(err?.message || 'Este Perfil Académico é privado ou não está disponível.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [token]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '4rem 1rem', textAlign: 'center', color: '#64748b' }}>
        A carregar Perfil Académico partilhado...
      </div>
    );
  }

  if (errorMsg || !cv) {
    return (
      <div className="container" style={{ padding: '4rem 1rem', maxWidth: '640px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: '0.75rem' }}>🔒</div>
        <h2 style={{ margin: '0 0 0.5rem', color: '#0f172a' }}>Perfil Académico Indisponível</h2>
        <p style={{ color: '#64748b', marginBottom: '1.5rem' }}>{errorMsg}</p>
        <Link to="/" className="btn btn-primary">← Voltar ao Início</Link>
      </div>
    );
  }

  const id = cv.identificacao || {};
  const pesquisa = cv.producao_cientifica?.aprovados || [];
  const extensao = cv.extensao_academica?.aprovados || [];
  const praticas = cv.experiencias_praticas?.validados || [];
  const colaborativas = cv.experiencias_colaborativas?.validados || [];
  const cientifica = cv.participacao_cientifica?.validados || [];
  const certs = cv.formacao?.certificacoes || [];

  return (
    <div className="container" style={{ maxWidth: '940px', margin: '2rem auto', padding: '0 1rem 3rem' }}>
      <div style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '14px', padding: '2rem', boxShadow: '0 4px 14px rgba(15,23,42,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', borderBottom: '2px solid #0055a4', paddingBottom: '1.25rem', marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {id.foto_perfil ? (
              <img src={id.foto_perfil} alt={id.nome} style={{ width: '68px', height: '68px', borderRadius: '50%', objectFit: 'cover', border: '2px solid #bfdbfe' }} />
            ) : (
              <div style={{ width: '68px', height: '68px', borderRadius: '50%', background: '#0055a4', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.6rem', fontWeight: 800 }}>
                {(id.nome || 'E').charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', color: '#0055a4' }}>
                Currículo Académico Verificado · {id.instituicao}
              </div>
              <h1 style={{ margin: '0.15rem 0', fontSize: '1.5rem', color: '#0f172a' }}>{id.nome}</h1>
              <div style={{ fontSize: '0.88rem', color: '#475569' }}>
                {id.curso || 'Curso não especificado'} {id.ano_curricular ? `· ${id.ano_curricular}` : ''} {id.semestre_curricular ? `· ${id.semestre_curricular}` : ''}
              </div>
            </div>
          </div>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            🖨️ Imprimir / PDF
          </button>
        </div>

        {(cv.biografia?.manual || cv.biografia?.automatica) && (
          <section style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.45rem' }}>📝 Biografia Académica</h3>
            <p style={{ margin: 0, color: '#334155', lineHeight: 1.6, fontSize: '0.92rem' }}>
              {cv.biografia.manual || cv.biografia.automatica}
            </p>
          </section>
        )}

        <section style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.5rem' }}>🔬 Produção Científica e Investigativa Validada ({pesquisa.length})</h3>
          {pesquisa.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Sem trabalhos investigativos validados para exibição pública.</p>
          ) : (
            <ul style={{ paddingLeft: '1.2rem', color: '#334155', fontSize: '0.9rem' }}>
              {pesquisa.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                  <strong>{item.titulo}</strong> {item.disciplina_modulo ? `(${item.disciplina_modulo})` : ''} {item.data_realizacao ? `— ${item.data_realizacao}` : ''}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.5rem' }}>🤝 Extensão Académica Validada ({extensao.length})</h3>
          {extensao.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Sem actividades de extensão validadas para exibição pública.</p>
          ) : (
            <ul style={{ paddingLeft: '1.2rem', color: '#334155', fontSize: '0.9rem' }}>
              {extensao.map((item) => (
                <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                  <strong>{item.titulo}</strong> {item.entidade_comunidade ? `— ${item.entidade_comunidade}` : ''} {item.periodo_realizacao ? `(${item.periodo_realizacao})` : ''}
                </li>
              ))}
            </ul>
          )}
        </section>

        {(praticas.length > 0 || colaborativas.length > 0 || cientifica.length > 0) && (
          <section style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.5rem' }}>🌱 Aprendizagem Colaborativa &amp; Experiências Validadas</h3>
            <ul style={{ paddingLeft: '1.2rem', color: '#334155', fontSize: '0.9rem' }}>
              {[...praticas, ...colaborativas, ...cientifica].map((item) => (
                <li key={item.id} style={{ marginBottom: '0.4rem' }}>
                  <strong>{item.titulo}</strong> {item.entidade_comunidade ? `— ${item.entidade_comunidade}` : ''} {item.periodo_realizacao || item.data_realizacao ? `(${item.periodo_realizacao || item.data_realizacao})` : ''}
                </li>
              ))}
            </ul>
          </section>
        )}

        <section style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.5rem' }}>🎖️ Certificações &amp; Microcredenciais ({certs.length})</h3>
          {certs.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.88rem' }}>Sem certificações registadas.</p>
          ) : (
            <ul style={{ paddingLeft: '1.2rem', color: '#334155', fontSize: '0.9rem' }}>
              {certs.map((c) => (
                <li key={c.id}>{c.titulo} ({c.tipo})</li>
              ))}
            </ul>
          )}
        </section>

        {Array.isArray(cv.competencias) && cv.competencias.length > 0 && (
          <section>
            <h3 style={{ fontSize: '1rem', color: '#003366', marginBottom: '0.5rem' }}>💡 Competências</h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {cv.competencias.map((comp, idx) => (
                <span key={idx} style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '0.25rem 0.65rem', borderRadius: '999px', fontSize: '0.8rem', fontWeight: 600 }}>
                  {comp}
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
