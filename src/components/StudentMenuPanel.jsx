import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useInstitution } from '../context/InstitutionContext';
import { authService } from '../services/authService';
import { ensinoService } from '../services/ensinoService';
import { CURRICULOS_POR_CURSO, getInformacoesGeraisPadrao } from '../services/curriculoService';
import { CURSOS_EDITAL_ISPOTEC } from '../pages/ensino/Ensino';
import { CURSOS_IFOPTEC_CATALOGO } from '../services/homeschoolService';
import { OFERTA_FORMATIVA_ISPOTEC_2027 } from '../services/candidaturaService';

function normalizeCourseName(name = '') {
  return String(name)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/^(licenciatura|mestrado|pos-graduacao|curso)\s+(em|de)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findMatchingItem(list = [], cursoNome = '', nameKey = 'nome') {
  if (!cursoNome || !Array.isArray(list)) return null;
  const targetFull = String(cursoNome).toLowerCase().trim();
  const targetNorm = normalizeCourseName(cursoNome);

  return (
    list.find((item) => String(item?.[nameKey] || '').toLowerCase().trim() === targetFull) ||
    list.find((item) => normalizeCourseName(item?.[nameKey] || '') === targetNorm) ||
    list.find((item) => {
      const candidate = normalizeCourseName(item?.[nameKey] || '');
      return candidate && targetNorm && (candidate.includes(targetNorm) || targetNorm.includes(candidate));
    }) ||
    null
  );
}

function findExactCurriculum(cursoNome = '') {
  if (!cursoNome) return null;
  if (CURRICULOS_POR_CURSO[cursoNome]) {
    return CURRICULOS_POR_CURSO[cursoNome];
  }
  const targetNorm = normalizeCourseName(cursoNome);
  const matchedKey = Object.keys(CURRICULOS_POR_CURSO).find((key) => {
    const keyNorm = normalizeCourseName(key);
    return keyNorm === targetNorm || keyNorm.includes(targetNorm) || targetNorm.includes(keyNorm);
  });
  return matchedKey ? CURRICULOS_POR_CURSO[matchedKey] : null;
}

function parseLeadingNumber(text = '') {
  const match = String(text).match(/\d+/);
  return match ? Number(match[0]) : null;
}

export default function StudentMenuPanel({ user, myGroups = [], loadingGroups = false }) {
  const { isIfoptec } = useInstitution();
  const [liveUser, setLiveUser] = useState(user);
  const [dbCourse, setDbCourse] = useState(null);
  const [dbUCs, setDbUCs] = useState([]);
  const [loadingAcademic, setLoadingAcademic] = useState(true);
  const [selectedYearIdx, setSelectedYearIdx] = useState(0);
  const [showAllCompetencies, setShowAllCompetencies] = useState(false);

  const student = liveUser || user;
  const cursoInscrito = student?.curso || student?.cursos_associados?.[0] || '';

  useEffect(() => {
    let active = true;

    async function loadStudentAcademicData() {
      setLoadingAcademic(true);
      try {
        const freshUser = await authService.getMe();
        if (!active) return;

        const current = freshUser || user;
        if (freshUser) {
          setLiveUser(freshUser);
        }

        const effectiveCourse = current?.curso || current?.cursos_associados?.[0] || '';
        if (effectiveCourse) {
          const [cursosDb, ucsDb] = await Promise.all([
            ensinoService.getCursos().catch(() => []),
            ensinoService.getUnidadesCurriculares(effectiveCourse).catch(() => []),
          ]);
          if (!active) return;

          setDbCourse(findMatchingItem(cursosDb, effectiveCourse, 'titulo'));
          setDbUCs(Array.isArray(ucsDb) ? ucsDb : []);
        } else {
          setDbCourse(null);
          setDbUCs([]);
        }
      } catch {
        // Fallback silently to existing session data
      } finally {
        if (active) setLoadingAcademic(false);
      }
    }

    loadStudentAcademicData();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const editalCourse = useMemo(
    () => (isIfoptec ? null : findMatchingItem(CURSOS_EDITAL_ISPOTEC, cursoInscrito, 'nome')),
    [cursoInscrito, isIfoptec]
  );

  const ifoptecCourse = useMemo(
    () => (isIfoptec ? findMatchingItem(CURSOS_IFOPTEC_CATALOGO, cursoInscrito, 'nome') : null),
    [cursoInscrito, isIfoptec]
  );

  const ofertaCourse = useMemo(
    () => (isIfoptec ? null : findMatchingItem(OFERTA_FORMATIVA_ISPOTEC_2027, cursoInscrito, 'nome')),
    [cursoInscrito, isIfoptec]
  );

  const exactCurriculum = useMemo(
    () => findExactCurriculum(cursoInscrito),
    [cursoInscrito]
  );

  const infoGerais = useMemo(
    () => (cursoInscrito ? getInformacoesGeraisPadrao(cursoInscrito, isIfoptec) : null),
    [cursoInscrito, isIfoptec]
  );

  // Build organized curricular structure from real DB data first, then official curriculum
  const curriculumYears = useMemo(() => {
    if (Array.isArray(dbCourse?.anos) && dbCourse.anos.length > 0) {
      return dbCourse.anos;
    }
    if (exactCurriculum?.anos?.length > 0) {
      return exactCurriculum.anos;
    }
    if (dbUCs.length > 0) {
      const groupedBySemestre = dbUCs.reduce((acc, uc) => {
        const semLabel = uc.semestre ? `${uc.semestre} Semestre` : 'Unidades Curriculares';
        if (!acc[semLabel]) acc[semLabel] = [];
        acc[semLabel].push({
          id: uc.id || uc._id,
          nome: uc.uc,
          codigo: uc.tipo || 'UC',
          docente: uc.docente || '',
          cargaHoraria: uc.creditos ? `${uc.creditos} Créditos` : '',
        });
        return acc;
      }, {});
      return [
        {
          ano: 1,
          titulo: 'Plano Curricular',
          semestres: Object.entries(groupedBySemestre).map(([titulo, modulos], idx) => ({
            semestre: idx + 1,
            titulo,
            modulos,
          })),
        },
      ];
    }
    if (Array.isArray(ifoptecCourse?.disciplinas) && ifoptecCourse.disciplinas.length > 0) {
      return [
        {
          ano: 1,
          titulo: 'Disciplinas Principais',
          semestres: [
            {
              semestre: 1,
              titulo: 'Estrutura Formativa',
              modulos: ifoptecCourse.disciplinas.map((nome, idx) => ({
                id: `ifop-${idx}`,
                nome,
                codigo: `MOD-${idx + 1}`,
              })),
            },
          ],
        },
      ];
    }
    return [];
  }, [dbCourse, exactCurriculum, dbUCs, ifoptecCourse]);

  // Keep selected year index aligned with student's current year if available
  useEffect(() => {
    if (curriculumYears.length === 0) {
      setSelectedYearIdx(0);
      return;
    }
    const anoNum = parseLeadingNumber(student?.ano_curricular);
    if (anoNum && anoNum >= 1 && anoNum <= curriculumYears.length) {
      setSelectedYearIdx(anoNum - 1);
    } else {
      setSelectedYearIdx(0);
    }
  }, [curriculumYears.length, student?.ano_curricular]);

  // Derived real academic fields
  const regimeOuModalidade =
    student?.regime ||
    student?.modalidade ||
    editalCourse?.regime ||
    (ofertaCourse
      ? `${ofertaCourse.regimes?.join(' / ') || ''}${ofertaCourse.modalidades?.length ? ` • ${ofertaCourse.modalidades.join(', ')}` : ''}`
      : '') ||
    'Não disponível';

  const anoIngresso =
    student?.ano_ingresso ||
    (student?.data_registo ? String(new Date(student.data_registo).getFullYear()) : 'Não disponível');

  const areaFormacao =
    editalCourse?.departamento ||
    (dbCourse?.categoria ? dbCourse.categoria.toUpperCase() : '') ||
    ifoptecCourse?.grau ||
    exactCurriculum?.nivel ||
    (student?.nivel_academico ? student.nivel_academico.replace(/_/g, ' ') : '') ||
    'Não disponível';

  const descricaoCurso =
    dbCourse?.descricao ||
    editalCourse?.descricao ||
    ifoptecCourse?.descricao ||
    (cursoInscrito
      ? 'Descrição resumida deste curso ainda não se encontra registada na base académica.'
      : 'Nenhum curso foi ainda associado à sua conta de estudante.');

  const objectivosCurso =
    editalCourse?.objectivo ||
    (cursoInscrito && infoGerais?.manualCurso?.descricao) ||
    'Objectivos gerais indisponíveis para o registo actual.';

  const competenciasLista = useMemo(() => {
    if (!cursoInscrito) return [];
    const fromEdital = editalCourse?.aplicacao || [];
    const fromIfoptec = ifoptecCourse?.saidasProfissionais || [];
    const fromMatriz = infoGerais?.matrizCompetencias?.competenciasEspecificas || [];
    const merged = [...fromEdital, ...fromIfoptec];
    return merged.length > 0 ? merged : fromMatriz;
  }, [cursoInscrito, editalCourse, ifoptecCourse, infoGerais]);

  const duracaoCurso =
    (dbCourse?.duracao_anos ? `${dbCourse.duracao_anos} anos` : '') ||
    editalCourse?.duracao ||
    ifoptecCourse?.duracao ||
    ofertaCourse?.duracao ||
    (exactCurriculum?.duracaoAnos ? `${exactCurriculum.duracaoAnos} anos` : '') ||
    'Não disponível';

  const totalAnosAcademicos =
    dbCourse?.duracao_anos ||
    exactCurriculum?.duracaoAnos ||
    parseLeadingNumber(editalCourse?.duracao || ifoptecCourse?.duracao || ofertaCourse?.duracao) ||
    null;

  const totalDisciplinasCurriculares = useMemo(() => {
    if (dbUCs.length > 0) return dbUCs.length;
    return curriculumYears.reduce(
      (sum, ano) =>
        sum +
        (ano.semestres || []).reduce((sSum, sem) => sSum + (sem.modulos?.length || 0), 0),
      0
    );
  }, [dbUCs, curriculumYears]);

  // Real progress only if backend provides explicit progress fields
  const hasRealProgressValue =
    typeof student?.progresso_academico === 'number' && !Number.isNaN(student.progresso_academico);

  const activeYearData = curriculumYears[selectedYearIdx] || curriculumYears[0] || null;
  const visibleCompetencies = showAllCompetencies ? competenciasLista : competenciasLista.slice(0, 4);

  return (
    <section className="student-menu-panel" aria-labelledby="student-menu-heading">
      <style>{`
        .student-menu-panel {
          background: #ffffff;
          border: 1px solid var(--isp-slate-200);
          border-radius: var(--isp-radius-lg);
          padding: 1.5rem;
          margin-bottom: 2.25rem;
          box-shadow: var(--isp-shadow-sm);
        }

        .student-menu-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 1rem;
          padding-bottom: 1rem;
          margin-bottom: 1.25rem;
          border-bottom: 1px solid var(--isp-slate-100);
        }

        .student-menu-kicker {
          display: inline-flex;
          align-items: center;
          gap: 0.35rem;
          font-size: 0.74rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: #0055a4;
          background: #eff6ff;
          border: 1px solid #dbeafe;
          padding: 0.25rem 0.7rem;
          border-radius: 999px;
          margin-bottom: 0.45rem;
        }

        .student-menu-title {
          font-size: 1.3rem;
          font-weight: 800;
          color: var(--isp-slate-900);
          margin: 0 0 0.2rem;
        }

        .student-menu-subtitle {
          font-size: 0.88rem;
          color: var(--isp-slate-500);
          margin: 0;
        }

        .student-menu-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 1.25rem;
        }

        .student-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 1.2rem 1.25rem;
          display: flex;
          flex-direction: column;
          gap: 0.85rem;
        }

        .student-card-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0.5rem;
          padding-bottom: 0.6rem;
          border-bottom: 1px solid #e2e8f0;
        }

        .student-card-title {
          font-size: 0.98rem;
          font-weight: 700;
          color: #0f172a;
          margin: 0;
          display: flex;
          align-items: center;
          gap: 0.45rem;
        }

        .student-info-list {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 0.75rem;
        }

        .student-info-item {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0.65rem 0.8rem;
        }

        .student-info-item.full {
          grid-column: 1 / -1;
        }

        .student-info-label {
          font-size: 0.72rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          color: #64748b;
          margin-bottom: 0.2rem;
        }

        .student-info-value {
          font-size: 0.88rem;
          font-weight: 600;
          color: #0f172a;
          line-height: 1.35;
          word-break: break-word;
        }

        .student-status-pills {
          display: flex;
          flex-wrap: wrap;
          gap: 0.45rem;
          margin-top: 0.35rem;
        }

        .student-course-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          font-size: 0.78rem;
          font-weight: 600;
          padding: 0.28rem 0.65rem;
          border-radius: 6px;
          background: #eff6ff;
          color: #1d4ed8;
          border: 1px solid #bfdbfe;
          text-decoration: none;
        }

        .student-course-pill:hover {
          background: #dbeafe;
        }

        .student-progress-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0.75rem 0.9rem;
        }

        .student-progress-bar-bg {
          width: 100%;
          height: 8px;
          border-radius: 999px;
          background: #e2e8f0;
          overflow: hidden;
          margin: 0.45rem 0;
        }

        .student-progress-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #0055a4, #10b981);
        }

        .student-comp-list {
          margin: 0;
          padding-left: 1.1rem;
          font-size: 0.84rem;
          color: #334155;
          line-height: 1.5;
        }

        .student-comp-list li {
          margin-bottom: 0.25rem;
        }

        .student-year-tabs {
          display: flex;
          flex-wrap: wrap;
          gap: 0.4rem;
        }

        .student-year-tab {
          padding: 0.35rem 0.75rem;
          border-radius: 999px;
          border: 1px solid #cbd5e1;
          background: #ffffff;
          color: #475569;
          font-size: 0.78rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.15s ease;
        }

        .student-year-tab.active {
          background: #0055a4;
          color: #ffffff;
          border-color: #0055a4;
        }

        .student-semester-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(min(100%, 220px), 1fr));
          gap: 0.75rem;
        }

        .student-semester-box {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 0.75rem 0.85rem;
        }

        .student-semester-title {
          font-size: 0.8rem;
          font-weight: 700;
          color: #0055a4;
          margin: 0 0 0.5rem;
          padding-bottom: 0.35rem;
          border-bottom: 1px solid #f1f5f9;
        }

        .student-uc-item {
          font-size: 0.8rem;
          color: #334155;
          padding: 0.3rem 0;
          border-bottom: 1px dashed #f1f5f9;
          display: flex;
          justify-content: space-between;
          gap: 0.5rem;
        }

        .student-uc-item:last-child {
          border-bottom: none;
        }

        @media (max-width: 960px) {
          .student-menu-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .student-menu-panel {
            padding: 1rem;
          }
          .student-card {
            padding: 1rem;
          }
          .student-info-list {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div className="student-menu-header">
        <div>
          <span className="student-menu-kicker">🎓 Área Académica Pessoal</span>
          <h2 id="student-menu-heading" className="student-menu-title">
            Menu do Estudante
          </h2>
          <p className="student-menu-subtitle">
            Consulte a sua identificação académica, o resumo do curso inscrito e a sua situação formativa actual.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link
            to="/dashboard/my-groups"
            className="btn btn-primary btn-sm"
            style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}
          >
            📚 Minhas Disciplinas
          </Link>
          <Link
            to="/profile"
            className="btn btn-secondary btn-sm"
            style={{ fontSize: '0.82rem', padding: '0.45rem 0.9rem' }}
          >
            👤 O Meu Perfil
          </Link>
        </div>
      </div>

      <div className="student-menu-grid">
        {/* 3.1. IDENTIFICAÇÃO ACADÉMICA */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">🪪 Identificação Académica</h3>
            {student?.instituicao_nome && (
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0055a4', background: '#dbeafe', padding: '2px 8px', borderRadius: '999px' }}>
                {student.instituicao_nome}
              </span>
            )}
          </div>

          <div className="student-info-list">
            <div className="student-info-item full">
              <div className="student-info-label">Nome do Estudante</div>
              <div className="student-info-value">{student?.nome || 'Não disponível'}</div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Número de Estudante</div>
              <div className="student-info-value">
                {loadingAcademic && !student?.numero_estudante
                  ? 'A carregar...'
                  : student?.numero_estudante || 'Não atribuído'}
              </div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Ano de Ingresso</div>
              <div className="student-info-value">{anoIngresso}</div>
            </div>

            <div className="student-info-item full">
              <div className="student-info-label">Curso Inscrito</div>
              <div className="student-info-value">
                {cursoInscrito || 'Curso ainda não associado à conta'}
              </div>
              {Array.isArray(student?.cursos_associados) && student.cursos_associados.length > 1 && (
                <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.25rem' }}>
                  Outros cursos associados: {student.cursos_associados.filter((c) => c !== cursoInscrito).join(', ')}
                </div>
              )}
            </div>

            <div className="student-info-item full">
              <div className="student-info-label">Regime / Modalidade de Formação</div>
              <div className="student-info-value">{regimeOuModalidade}</div>
            </div>
          </div>
        </div>

        {/* 3.4. SITUAÇÃO ACADÉMICA DO ESTUDANTE */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">📊 Situação Académica Actual</h3>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#065f46', background: '#d1fae5', padding: '2px 8px', borderRadius: '999px' }}>
              {student?.status === 'aprovado' ? 'Activo' : student?.status || 'Activo'}
            </span>
          </div>

          <div className="student-info-list">
            <div className="student-info-item">
              <div className="student-info-label">Ano Académico Actual</div>
              <div className="student-info-value">
                {loadingAcademic && !student?.ano_curricular
                  ? 'A carregar...'
                  : student?.ano_curricular || 'Não definido'}
              </div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Semestre Actual</div>
              <div className="student-info-value">
                {loadingAcademic && !student?.semestre_curricular
                  ? 'A carregar...'
                  : student?.semestre_curricular || 'Não definido'}
              </div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Disciplinas em Curso</div>
              <div className="student-info-value">
                {loadingGroups ? 'A carregar...' : `${myGroups.length} inscrita(s)`}
              </div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Concluídas / Pendentes</div>
              <div className="student-info-value" style={{ fontSize: '0.82rem', color: '#475569' }}>
                {student?.disciplinas_concluidas !== undefined || student?.disciplinas_pendentes !== undefined
                  ? `${student?.disciplinas_concluidas ?? '—'} concluídas · ${student?.disciplinas_pendentes ?? '—'} pendentes`
                  : 'Sem registo lançado'}
              </div>
            </div>
          </div>

          {/* Disciplinas em curso reais */}
          <div className="student-progress-box">
            <div className="student-info-label">Disciplinas Actualmente Inscritas</div>
            {loadingGroups ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>A carregar disciplinas...</div>
            ) : myGroups.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                Ainda não está inscrito em disciplinas ou grupos de estudo.
              </div>
            ) : (
              <div className="student-status-pills">
                {myGroups.slice(0, 6).map((g) => (
                  <Link
                    key={g.id || g._id}
                    to={`/dashboard/group-view?id=${g.id || g._id}`}
                    className="student-course-pill"
                  >
                    📘 {g.disciplina || g.nome}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Progresso Académico (apenas com dados reais) */}
          <div className="student-progress-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="student-info-label" style={{ marginBottom: 0 }}>Progresso Académico</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0055a4' }}>
                {hasRealProgressValue
                  ? `${Math.min(100, Math.max(0, student.progresso_academico))}%`
                  : student?.ano_curricular && totalAnosAcademicos
                  ? `${student.ano_curricular} de ${totalAnosAcademicos} anos`
                  : 'A aguardar dados'}
              </span>
            </div>
            {hasRealProgressValue ? (
              <div className="student-progress-bar-bg">
                <div
                  className="student-progress-bar-fill"
                  style={{ width: `${Math.min(100, Math.max(0, student.progresso_academico))}%` }}
                />
              </div>
            ) : (
              <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.35rem', lineHeight: 1.4 }}>
                Percentagem global de conclusão disponível após o lançamento das avaliações na Secretaria Académica.
              </div>
            )}
          </div>
        </div>

        {/* 3.2. INFORMAÇÃO SIMPLIFICADA DO CURSO */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">🎓 Informação Simplificada do Curso</h3>
            <Link to={isIfoptec ? '/ifoptec/cursos' : '/ensino'} style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0055a4', textDecoration: 'none' }}>
              {isIfoptec ? 'Ver Cursos →' : 'Ver Ensino →'}
            </Link>
          </div>

          {!cursoInscrito ? (
            <div className="student-info-item">
              <div className="student-info-value" style={{ color: '#64748b', fontWeight: 500 }}>
                Não foi possível apresentar detalhes do curso porque a sua conta ainda não possui um curso associado.
              </div>
            </div>
          ) : (
            <>
              <div className="student-info-list">
                <div className="student-info-item full">
                  <div className="student-info-label">Nome do Curso</div>
                  <div className="student-info-value">{cursoInscrito}</div>
                </div>
                <div className="student-info-item full">
                  <div className="student-info-label">Área de Formação / Departamento</div>
                  <div className="student-info-value">{areaFormacao}</div>
                </div>
              </div>

              <div className="student-info-item">
                <div className="student-info-label">Breve Descrição</div>
                <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>{descricaoCurso}</div>
              </div>

              <div className="student-info-item">
                <div className="student-info-label">Objectivos Gerais</div>
                <div style={{ fontSize: '0.84rem', color: '#334155', lineHeight: 1.5 }}>{objectivosCurso}</div>
              </div>

              <div className="student-info-item">
                <div className="student-info-label">Principais Competências</div>
                {competenciasLista.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                    Competências não disponíveis para este curso.
                  </div>
                ) : (
                  <>
                    <ul className="student-comp-list">
                      {visibleCompetencies.map((comp, idx) => (
                        <li key={idx}>{comp}</li>
                      ))}
                    </ul>
                    {competenciasLista.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCompetencies((prev) => !prev)}
                        style={{
                          marginTop: '0.4rem',
                          background: 'none',
                          border: 'none',
                          color: '#0055a4',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {showAllCompetencies ? 'Ver menos ▲' : `Ver todas (${competenciasLista.length}) ▼`}
                      </button>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* 3.3. SUMÁRIO DO CURSO */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">📋 Sumário do Curso &amp; Estrutura Curricular</h3>
            <Link to={isIfoptec ? '/ifoptec/homeschool' : '/homeschool'} style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0055a4', textDecoration: 'none' }}>
              Abrir AVA →
            </Link>
          </div>

          <div className="student-info-list">
            <div className="student-info-item">
              <div className="student-info-label">Duração do Curso</div>
              <div className="student-info-value">{duracaoCurso}</div>
            </div>
            <div className="student-info-item">
              <div className="student-info-label">Anos Académicos / UCs</div>
              <div className="student-info-value">
                {totalAnosAcademicos ? `${totalAnosAcademicos} anos` : 'Não especificado'}
                {totalDisciplinasCurriculares > 0 ? ` · ${totalDisciplinasCurriculares} unidades` : ''}
              </div>
            </div>
          </div>

          {!cursoInscrito ? (
            <div className="student-info-item">
              <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                O sumário curricular será apresentado assim que um curso for associado ao seu registo académico.
              </div>
            </div>
          ) : curriculumYears.length === 0 ? (
            <div className="student-info-item">
              <div style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.5 }}>
                O plano curricular detalhado para <strong>{cursoInscrito}</strong> ainda não foi publicado nesta área.
              </div>
            </div>
          ) : (
            <>
              {curriculumYears.length > 1 && (
                <div className="student-year-tabs" role="tablist" aria-label="Anos académicos do curso">
                  {curriculumYears.map((anoObj, idx) => (
                    <button
                      key={anoObj.ano || idx}
                      type="button"
                      role="tab"
                      aria-selected={selectedYearIdx === idx}
                      className={`student-year-tab ${selectedYearIdx === idx ? 'active' : ''}`}
                      onClick={() => setSelectedYearIdx(idx)}
                    >
                      {anoObj.titulo || `${anoObj.ano}.º Ano`}
                    </button>
                  ))}
                </div>
              )}

              {activeYearData && (
                <div className="student-semester-grid">
                  {(activeYearData.semestres || []).map((sem, sIdx) => (
                    <div key={sem.semestre || sIdx} className="student-semester-box">
                      <h4 className="student-semester-title">{sem.titulo || `${sem.semestre}.º Semestre`}</h4>
                      {(sem.modulos || []).map((mod, mIdx) => (
                        <div key={mod.id || mIdx} className="student-uc-item">
                          <span>{mod.nome}</span>
                          {(mod.codigo || mod.cargaHoraria) && (
                            <span style={{ color: '#64748b', fontSize: '0.73rem', whiteSpace: 'nowrap' }}>
                              {mod.codigo || mod.cargaHoraria}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
