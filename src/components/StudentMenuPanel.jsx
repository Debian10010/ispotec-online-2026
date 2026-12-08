import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useInstitution } from '../context/InstitutionContext';
import { authService } from '../services/authService';
import { ensinoService } from '../services/ensinoService';
import { CURRICULOS_POR_CURSO, getInformacoesGeraisPadrao, isMestradoCourse, normalizeMestradoEstrutura } from '../services/curriculoService';
import { CURSOS_EDITAL_ISPOTEC } from '../pages/ensino/Ensino';
import { CURSOS_IFOPTEC, CURSOS_IFOPTEC_CATALOGO, homeSchoolService } from '../services/homeschoolService';
import { OFERTA_FORMATIVA_ISPOTEC_2027 } from '../services/candidaturaService';
import { planoSessaoService } from '../services/planoSessaoService';
import { tutoriaService } from '../services/tutoriaService';

const PEDAGOGICAL_RESOURCE_TABS = [
  { key: 'plano-analitico', label: 'Plano Analítico', icon: '📋' },
  { key: 'manuais', label: 'Manual de Referência', icon: '📚' },
  { key: 'guias-estudo', label: 'Guião de Estudo', icon: '📖' },
  { key: 'matriz-sessoes', label: 'Matrizes de Sessões', icon: '📅' },
  { key: 'matriz-praticas', label: 'Matrizes de Práticas', icon: '🧪' },
];

const EXAM_CATEGORIES = [
  { key: 'competencias', label: 'Exames de Competências', icon: '🏅', bg: '#eff6ff', border: '#bfdbfe', color: '#1d4ed8' },
  { key: 'normal', label: 'Exames Normais', icon: '📄', bg: '#fffbeb', border: '#fde68a', color: '#92400e' },
  { key: 'recorrencia', label: 'Exames de Recorrência', icon: '🔄', bg: '#fff1f2', border: '#fecdd3', color: '#9f1239' },
];

const IFOPTEC_COURSE_SET = new Set(CURSOS_IFOPTEC.map((c) => c.toLowerCase().trim()));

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

function parseCurricularYearNumber(text = '') {
  const n = parseLeadingNumber(text);
  // Ignore calendar years like 2026 when matching 1º..6º Ano
  return n && n >= 1 && n <= 10 ? n : null;
}

function matchesActivePeriod(itemAno, itemSemestre, activeAnoNum, activeSemNum) {
  const mAno = parseCurricularYearNumber(itemAno);
  const mSem = parseLeadingNumber(itemSemestre);

  if (activeAnoNum !== null && mAno !== null && mAno !== activeAnoNum) {
    return false;
  }

  if (activeSemNum !== null && mSem !== null) {
    if (mSem === activeSemNum) return true;
    // Map "2º Ano · 1º Semestre" -> "3º Semestre" when curricular structure numbers semesters sequentially (1..4/8)
    if (activeAnoNum && activeAnoNum >= 2 && activeSemNum <= 2 && mSem === (activeAnoNum - 1) * 2 + activeSemNum) {
      return true;
    }
    return false;
  }

  return true;
}

export default function StudentMenuPanel({ user, myGroups = [], loadingGroups = false, onAcademicContextChange }) {
  const { isIfoptec, institution } = useInstitution();
  const [liveUser, setLiveUser] = useState(user);
  const [dbCourse, setDbCourse] = useState(null);
  const [dbUCs, setDbUCs] = useState([]);
  const [allSalas, setAllSalas] = useState([]);
  const [eventosDb, setEventosDb] = useState([]);
  const [livroSumarios, setLivroSumarios] = useState(null);
  const [desempenhoData, setDesempenhoData] = useState(null);
  const [salaContentsById, setSalaContentsById] = useState({});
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

        const uid = current?.id || current?._id;
        const effectiveCourse = current?.curso || current?.cursos_associados?.[0] || '';
        const [cursosDb, ucsDb, salasData, eventosData, sumariosRes, desempenhoRes] = await Promise.all([
          effectiveCourse ? ensinoService.getCursos().catch(() => []) : Promise.resolve([]),
          effectiveCourse ? ensinoService.getUnidadesCurriculares(effectiveCourse).catch(() => []) : Promise.resolve([]),
          homeSchoolService.getSalas().catch(() => []),
          ensinoService.getEventos().catch(() => []),
          effectiveCourse ? planoSessaoService.getLivroSumarios({ curso: effectiveCourse }).catch(() => null) : Promise.resolve(null),
          uid ? tutoriaService.getDesempenhoEstudante(uid).catch(() => null) : Promise.resolve(null),
        ]);
        if (!active) return;

        setDbCourse(effectiveCourse ? findMatchingItem(cursosDb, effectiveCourse, 'titulo') : null);
        setDbUCs(Array.isArray(ucsDb) ? ucsDb : []);
        setAllSalas(Array.isArray(salasData) ? salasData : []);
        setEventosDb(Array.isArray(eventosData) ? eventosData : []);
        setLivroSumarios(sumariosRes || null);
        setDesempenhoData(desempenhoRes || null);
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
    const applyMestradoNormalization = (anos) => {
      if (!Array.isArray(anos) || anos.length === 0) return anos;
      if (!isMestradoCourse(cursoInscrito, dbCourse || exactCurriculum)) return anos;
      return normalizeMestradoEstrutura({ anos, categoria: dbCourse?.categoria, nivel: exactCurriculum?.nivel || dbCourse?.nivel }, cursoInscrito)?.anos || anos;
    };

    if (Array.isArray(dbCourse?.anos) && dbCourse.anos.length > 0) {
      return applyMestradoNormalization(dbCourse.anos);
    }
    if (exactCurriculum?.anos?.length > 0) {
      return applyMestradoNormalization(exactCurriculum.anos);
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

  const isStudentMestrado = isMestradoCourse(cursoInscrito, dbCourse || exactCurriculum);

  const duracaoCurso =
    (isStudentMestrado ? '2 anos (4 semestres)' : '') ||
    (dbCourse?.duracao_anos ? `${dbCourse.duracao_anos} anos` : '') ||
    editalCourse?.duracao ||
    ifoptecCourse?.duracao ||
    ofertaCourse?.duracao ||
    (exactCurriculum?.duracaoAnos ? `${exactCurriculum.duracaoAnos} anos` : '') ||
    'Não disponível';

  const totalAnosAcademicos = isStudentMestrado
    ? 2
    : (dbCourse?.duracao_anos ||
      exactCurriculum?.duracaoAnos ||
      parseLeadingNumber(editalCourse?.duracao || ifoptecCourse?.duracao || ofertaCourse?.duracao) ||
      null);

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

  const activeAnoNum = useMemo(() => parseCurricularYearNumber(student?.ano_curricular), [student?.ano_curricular]);
  const activeSemNum = useMemo(() => parseLeadingNumber(student?.semestre_curricular), [student?.semestre_curricular]);

  // Build deduplicated list of all modules where the student is genuinely enrolled
  const allEnrolledModules = useMemo(() => {
    const uid = String(student?.id || student?._id || '').trim();
    const isSalaOfIfoptec = (s) => {
      const inst = String(s?.instituicao_id || '').toLowerCase().trim();
      const cursoLower = String(s?.curso || '').toLowerCase().trim();
      if (inst === 'ifoptec') return true;
      if (inst === 'ispotec') return false;
      return IFOPTEC_COURSE_SET.has(cursoLower);
    };

    const salasScoped = (allSalas || []).filter((s) => {
      const itemIfoptec = isSalaOfIfoptec(s);
      return isIfoptec ? itemIfoptec : !itemIfoptec;
    });

    const findMatchingSala = (modName, modCode) => {
      const normMod = normalizeCourseName(modName);
      return (
        salasScoped.find((s) => modCode && s.codigo && String(s.codigo).toLowerCase() === String(modCode).toLowerCase()) ||
        salasScoped.find((s) => {
          const sMod = normalizeCourseName(s.modulo || s.disciplina || s.nome || '');
          return sMod && normMod && (sMod === normMod || sMod.includes(normMod) || normMod.includes(sMod));
        }) ||
        null
      );
    };

    const byKey = new Map();

    // 1) Groups from /api/groups/my
    (myGroups || []).forEach((g) => {
      const gIfoptec = isSalaOfIfoptec(g);
      if (isIfoptec ? !gIfoptec && g.instituicao_id === 'ispotec' : gIfoptec) return;

      const label = g.modulo || g.disciplina || g.nome || 'Módulo';
      const normKey = normalizeCourseName(label) || String(g.id || g._id);
      const matchedSala = findMatchingSala(label, g.codigo);

        byKey.set(normKey, {
        key: normKey,
        groupId: g.id || g._id,
        salaId: matchedSala ? (matchedSala.id || matchedSala._id) : null,
        nome: g.modulo || g.disciplina || g.nome,
        curso: matchedSala?.curso || g.curso || '',
        codigo: matchedSala?.codigo || g.codigo || '',
        ano: matchedSala?.ano || g.ano || student?.ano_curricular || '',
        semestre: matchedSala?.semestre || g.semestre || student?.semestre_curricular || '',
        docente: matchedSala?.docente || g.docente || '',
        estado: matchedSala?.estado || 'Inscrito',
      });
    });

    // 2) HomeSchoolSalas where student's ID is explicitly enrolled in membros
    if (uid) {
      salasScoped.forEach((s) => {
        const isMember = Array.isArray(s.membros) && s.membros.some((m) => String(m?.id || m?._id || m) === uid);
        if (!isMember) return;
        const label = s.modulo || s.disciplina || s.nome || 'Módulo';
        const normKey = normalizeCourseName(label) || String(s.id || s._id);
        const existing = byKey.get(normKey);
        if (existing) {
          existing.salaId = existing.salaId || s.id || s._id;
          existing.codigo = existing.codigo || s.codigo || '';
          existing.docente = existing.docente || s.docente || '';
          existing.ano = s.ano || existing.ano || '';
          existing.semestre = s.semestre || existing.semestre || '';
        } else {
          byKey.set(normKey, {
            key: normKey,
            groupId: null,
            salaId: s.id || s._id,
            nome: label,
            curso: s.curso || '',
            codigo: s.codigo || '',
            ano: s.ano || student?.ano_curricular || '',
            semestre: s.semestre || student?.semestre_curricular || '',
            docente: s.docente || '',
            estado: s.estado || 'Ativo',
          });
        }
      });
    }

    return Array.from(byKey.values());
  }, [myGroups, allSalas, student?.id, student?._id, student?.ano_curricular, student?.semestre_curricular, isIfoptec]);

  // Filter strictly to the student's active enrolled semester so other semesters are never mixed
  const enrolledModules = useMemo(() => {
    if (activeSemNum === null && activeAnoNum === null) {
      return allEnrolledModules;
    }
    return allEnrolledModules.filter((mod) =>
      matchesActivePeriod(mod.ano, mod.semestre, activeAnoNum, activeSemNum)
    );
  }, [allEnrolledModules, activeAnoNum, activeSemNum]);

  const hasActiveEnrollment = Boolean(
    enrolledModules.length > 0 || (cursoInscrito && (activeSemNum !== null || activeAnoNum !== null))
  );

  // Active semester curriculum slices only (do not expose modules from non-enrolled semesters)
  const activeSemesterCurriculum = useMemo(() => {
    if (!cursoInscrito || curriculumYears.length === 0) return [];
    if (activeSemNum === null && activeAnoNum === null) return [];

    const matched = [];
    curriculumYears.forEach((anoObj) => {
      const anoNum = parseCurricularYearNumber(anoObj.ano || anoObj.titulo);
      if (activeAnoNum !== null && anoNum !== null && anoNum !== activeAnoNum) return;

      const sems = (anoObj.semestres || []).filter((sem) =>
        matchesActivePeriod(anoObj.ano || anoObj.titulo, sem.semestre || sem.titulo, activeAnoNum, activeSemNum)
      );

      if (sems.length > 0) {
        matched.push({
          ...anoObj,
          semestres: sems,
        });
      }
    });
    return matched;
  }, [cursoInscrito, curriculumYears, activeAnoNum, activeSemNum]);

  // Fetch real classroom contents only for active-semester enrolled modules
  useEffect(() => {
    let active = true;
    const salaIds = Array.from(new Set(enrolledModules.map((m) => m.salaId).filter(Boolean)));
    if (salaIds.length === 0) {
      setSalaContentsById({});
      return () => {
        active = false;
      };
    }

    Promise.all(
      salaIds.map(async (sid) => {
        const res = await homeSchoolService.getSalaConteudos(sid).catch(() => null);
        return [sid, res?.conteudo || homeSchoolService.getSalaConteudo(sid)];
      })
    ).then((entries) => {
      if (!active) return;
      const map = {};
      entries.forEach(([sid, conteudo]) => {
        if (conteudo) map[sid] = conteudo;
      });
      setSalaContentsById(map);
    });

    return () => {
      active = false;
    };
  }, [enrolledModules]);

  // Resolve fallback classroom ID for Recursos Didáticos when student is not explicitly inside membros[]
  const defaultSalaId = useMemo(() => {
    const enrolledSala = enrolledModules.find((m) => m.salaId)?.salaId;
    if (enrolledSala) return enrolledSala;

    const salasScoped = (allSalas || []).filter((s) => {
      const inst = String(s?.instituicao_id || '').toLowerCase().trim();
      const cursoLower = String(s?.curso || '').toLowerCase().trim();
      const itemIfoptec = inst === 'ifoptec' || (inst !== 'ispotec' && IFOPTEC_COURSE_SET.has(cursoLower));
      return isIfoptec ? itemIfoptec : !itemIfoptec;
    });

    const targetCourseNorm = normalizeCourseName(cursoInscrito);
    const matchedCourseAndSem = targetCourseNorm
      ? salasScoped.find((s) => {
          const sCourse = normalizeCourseName(s?.curso || '');
          const courseMatch = sCourse && (sCourse === targetCourseNorm || sCourse.includes(targetCourseNorm) || targetCourseNorm.includes(sCourse));
          return courseMatch && matchesActivePeriod(s.ano, s.semestre, activeAnoNum, activeSemNum);
        })
      : null;

    const matchedCourse =
      matchedCourseAndSem ||
      (targetCourseNorm
        ? salasScoped.find((s) => {
            const sCourse = normalizeCourseName(s?.curso || '');
            return sCourse && (sCourse === targetCourseNorm || sCourse.includes(targetCourseNorm) || targetCourseNorm.includes(sCourse));
          })
        : null);

    const firstInstSala = matchedCourse || salasScoped[0] || null;
    if (firstInstSala) return firstInstSala.id || firstInstSala._id;
    return isIfoptec ? null : 'sala-ti-pw-2026a';
  }, [enrolledModules, allSalas, isIfoptec, cursoInscrito, activeAnoNum, activeSemNum]);

  // Filter classrooms belonging to the student's institution & enrolled course
  const courseSalas = useMemo(() => {
    const salasScoped = (allSalas || []).filter((s) => {
      const inst = String(s?.instituicao_id || '').toLowerCase().trim();
      const cursoLower = String(s?.curso || '').toLowerCase().trim();
      const itemIfoptec = inst === 'ifoptec' || (inst !== 'ispotec' && IFOPTEC_COURSE_SET.has(cursoLower));
      return isIfoptec ? itemIfoptec : !itemIfoptec;
    });
    const targetCourseNorm = normalizeCourseName(cursoInscrito);
    if (!targetCourseNorm) return [];
    return salasScoped.filter((s) => {
      const sCourse = normalizeCourseName(s?.curso || '');
      return sCourse && (sCourse === targetCourseNorm || sCourse.includes(targetCourseNorm) || targetCourseNorm.includes(sCourse));
    });
  }, [allSalas, isIfoptec, cursoInscrito]);

  // Propagate active semester & full real academic context cleanly to Dashboard parent
  useEffect(() => {
    if (typeof onAcademicContextChange !== 'function') return;
    const primarySala = enrolledModules.find((m) => m.salaId) || null;
    onAcademicContextChange({
      student,
      cursoInscrito,
      totalAnosAcademicos,
      anoIngresso,
      curriculumYears,
      dbUCs,
      courseSalas,
      allEnrolledModules,
      activeModules: enrolledModules,
      primarySalaId: primarySala?.salaId || null,
      defaultSalaId,
      primaryModuleName: primarySala?.nome || '',
      activeSemesterLabel: student?.semestre_curricular || primarySala?.semestre || '',
      activeYearLabel: student?.ano_curricular || primarySala?.ano || '',
      hasActiveEnrollment,
      salaContentsById,
      livroSumarios,
      desempenhoData,
      loadingContext: loadingAcademic || loadingGroups,
    });
  }, [
    onAcademicContextChange,
    student,
    cursoInscrito,
    totalAnosAcademicos,
    anoIngresso,
    curriculumYears,
    dbUCs,
    courseSalas,
    allEnrolledModules,
    enrolledModules,
    defaultSalaId,
    student?.semestre_curricular,
    student?.ano_curricular,
    hasActiveEnrollment,
    salaContentsById,
    livroSumarios,
    desempenhoData,
    loadingAcademic,
    loadingGroups,
  ]);

  // Real active-semester metrics (docentes, sumários, materiais, avaliações, notas)
  const activeSemesterSummary = useMemo(() => {
    const docentes = Array.from(
      new Set(
        enrolledModules
          .map((m) => String(m.docente || '').trim())
          .filter(Boolean)
      )
    );

    const moduleNameNorms = enrolledModules.map((m) => normalizeCourseName(m.nome)).filter(Boolean);
    const matchesEnrolledModuleName = (candidateName = '') => {
      const cNorm = normalizeCourseName(candidateName);
      if (!cNorm || moduleNameNorms.length === 0) return false;
      return moduleNameNorms.some((m) => m === cNorm || m.includes(cNorm) || cNorm.includes(m));
    };

    let materiaisCount = 0;
    let avaliacoesCount = 0;
    let examesCount = 0;

    enrolledModules.forEach((mod) => {
      if (!mod.salaId) return;
      const content = salaContentsById[mod.salaId] || homeSchoolService.getSalaConteudo(mod.salaId);
      if (!content) return;
      materiaisCount +=
        (Array.isArray(content.manuais) ? content.manuais.length : 0) +
        (Array.isArray(content.guiasEstudo) ? content.guiasEstudo.length : 0) +
        (Array.isArray(content.planosAnaliticosItens) ? content.planosAnaliticosItens.length : 0) +
        (Array.isArray(content.recursosDigitais) ? content.recursosDigitais.length : 0);
      avaliacoesCount +=
        (Array.isArray(content.avaliacoes) ? content.avaliacoes.length : 0) +
        (Array.isArray(content.calendarioAvaliacoes) ? content.calendarioAvaliacoes.length : 0);
      examesCount += Array.isArray(content.exames) ? content.exames.length : 0;
    });

    const sumariosSessoes = Array.isArray(livroSumarios?.sessoes)
      ? livroSumarios.sessoes.filter((s) => {
          const discOk = matchesEnrolledModuleName(s.disciplina || s.modulo || '');
          const periodOk = matchesActivePeriod(s.ano, s.semestre, activeAnoNum, activeSemNum);
          return discOk && periodOk;
        })
      : [];
    const sumariosRealizados = sumariosSessoes.filter(
      (s) => s.estado === 'realizada' || Boolean(s.sumario)
    ).length;

    const rawResultados = Array.isArray(desempenhoData?.resultados)
      ? desempenhoData.resultados
      : Array.isArray(desempenhoData?.notas)
      ? desempenhoData.notas
      : [];
    const semesterResultados = rawResultados.filter((r) => {
      const discOk = moduleNameNorms.length === 0 || matchesEnrolledModuleName(r.disciplina || r.modulo || '');
      const periodOk = matchesActivePeriod(r.ano, r.semestre, activeAnoNum, activeSemNum);
      return discOk && periodOk;
    });
    const numericGrades = semesterResultados
      .map((r) => Number(r.nota ?? r.classificacao ?? r.valor))
      .filter((n) => Number.isFinite(n));
    const mediaSemestre =
      numericGrades.length > 0
        ? (numericGrades.reduce((a, b) => a + b, 0) / numericGrades.length).toFixed(1)
        : null;

    return {
      docentes,
      materiaisCount,
      avaliacoesCount,
      examesCount,
      sumariosTotal: sumariosSessoes.length,
      sumariosRealizados,
      notasCount: numericGrades.length,
      mediaSemestre,
      hasPublishedProgress: hasRealProgressValue || semesterResultados.length > 0 || sumariosRealizados > 0,
    };
  }, [
    enrolledModules,
    salaContentsById,
    livroSumarios,
    desempenhoData,
    activeAnoNum,
    activeSemNum,
    hasRealProgressValue,
  ]);

  // Real events filtered to institution & active semester modules (no fake entries)
  const studentEvents = useMemo(() => {
    const fromApi = (eventosDb || []).filter((ev) => {
      const evInst = String(ev?.instituicao_id || '').toLowerCase().trim();
      const instOk = !evInst ? !isIfoptec : isIfoptec ? evInst === 'ifoptec' : evInst === 'ispotec';
      if (!instOk) return false;
      if (activeSemNum !== null && ev?.semestre) {
        return matchesActivePeriod(ev.ano, ev.semestre, activeAnoNum, activeSemNum);
      }
      return true;
    });

    const fromSalas = [];
    enrolledModules.forEach((mod) => {
      if (!mod.salaId) return;
      const content = salaContentsById[mod.salaId] || homeSchoolService.getSalaConteudo(mod.salaId);
      if (Array.isArray(content?.calendarioEventos)) {
        content.calendarioEventos.forEach((ev, idx) => {
          fromSalas.push({
            id: ev.id || `${mod.salaId}-ev-${idx}`,
            titulo: ev.titulo || ev.nome,
            data: ev.data,
            local: ev.local || ev.modalidade,
            tipo: ev.tipo || 'Evento do Módulo',
            modulo: mod.nome,
            salaId: mod.salaId,
          });
        });
      }
    });

    return [...fromSalas, ...fromApi];
  }, [eventosDb, enrolledModules, salaContentsById, isIfoptec, activeAnoNum, activeSemNum]);

  // Real scheduled exams strictly for student's active-semester enrolled modules, organized into 3 categories
  const studentExamsByCategory = useMemo(() => {
    const grouped = {
      competencias: [],
      normal: [],
      recorrencia: [],
    };

    enrolledModules.forEach((mod) => {
      if (!mod.salaId) return;
      const content = salaContentsById[mod.salaId] || homeSchoolService.getSalaConteudo(mod.salaId);
      if (!Array.isArray(content?.exames)) return;

      content.exames.forEach((ex, idx) => {
        const rawCat = String(ex.categoria || ex.tipo || '').toLowerCase();
        let catKey = 'normal';
        if (rawCat.includes('compet')) catKey = 'competencias';
        else if (rawCat.includes('recorr')) catKey = 'recorrencia';

        grouped[catKey].push({
          id: ex.id || `${mod.salaId}-ex-${idx}`,
          modulo: ex.modulo || mod.nome,
          salaId: mod.salaId,
          data: ex.data || '',
          hora: ex.hora || '',
          local: ex.local || ex.modalidade || '',
          epoca: ex.epoca || '',
          estado: ex.estado || 'Agendado',
        });
      });
    });

    return grouped;
  }, [enrolledModules, salaContentsById]);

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

        .student-hierarchy-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 0.75rem;
          background: linear-gradient(135deg, #0f294a 0%, #0055a4 100%);
          color: #ffffff;
          border-radius: 12px;
          padding: 1rem 1.25rem;
          margin-bottom: 1.5rem;
        }

        .student-jump-links {
          display: flex;
          flex-wrap: wrap;
          gap: 0.45rem;
        }

        .student-jump-pill {
          display: inline-flex;
          align-items: center;
          gap: 0.3rem;
          background: rgba(255, 255, 255, 0.14);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.22);
          border-radius: 999px;
          padding: 0.32rem 0.75rem;
          font-size: 0.76rem;
          font-weight: 600;
          text-decoration: none;
          transition: background 0.15s ease;
        }

        .student-jump-pill:hover {
          background: rgba(255, 255, 255, 0.25);
        }

        .student-section-block {
          margin-top: 2rem;
          padding-top: 1.5rem;
          border-top: 1px solid var(--isp-slate-200);
          scroll-margin-top: 84px;
        }

        .student-modules-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr));
          gap: 1.15rem;
        }

        .student-module-card {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 1.15rem 1.2rem;
          display: flex;
          flex-direction: column;
          gap: 0.8rem;
        }

        .student-resource-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.32rem;
          padding: 0.38rem 0.68rem;
          border-radius: 7px;
          font-size: 0.76rem;
          font-weight: 600;
          color: #0055a4;
          background: #eff6ff;
          border: 1px solid #bfdbfe;
          text-decoration: none;
          transition: all 0.15s ease;
        }

        .student-resource-btn:hover {
          background: #dbeafe;
          border-color: #93c5fd;
        }

        .student-exam-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 1rem;
        }

        @media (max-width: 960px) {
          .student-menu-grid,
          .student-exam-grid {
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

      {/* Hierarquia Principal: A. RESUMO ACADÉMICO */}
      <div className="student-hierarchy-bar">
        <div>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#93c5fd' }}>
            {institution.shortName} · {student?.ano_curricular || 'Ano Activo'} {student?.semestre_curricular ? `· ${student.semestre_curricular}` : ''}
          </div>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: '0.1rem' }}>
            📚 A. Resumo Académico do Semestre Activo
          </div>
        </div>
        <nav className="student-jump-links" aria-label="Secções do Resumo Académico">
          <a href="#menu-estudante" className="student-jump-pill">🎓 Resumo do Semestre</a>
          <a href="#meus-modulos" className="student-jump-pill">📚 Módulos do Semestre</a>
          <a href="#calendario-eventos" className="student-jump-pill">📆 Eventos</a>
          <a href="#calendario-exames" className="student-jump-pill">📝 Avaliações &amp; Exames</a>
          <a href="#recursos-didaticos" className="student-jump-pill">🧰 Recursos Didáticos</a>
          <a href="#e-portfolio-estudante" className="student-jump-pill">🗂️ E-Portfólio</a>
        </nav>
      </div>

      <div id="menu-estudante" className="student-menu-header" style={{ scrollMarginTop: '84px' }}>
        <div>
          <span className="student-menu-kicker">🎓 A. Resumo Académico · Personalizado pelo Semestre de Inscrição</span>
          <h2 id="student-menu-heading" className="student-menu-title">
            Resumo Académico ({student?.semestre_curricular || 'Semestre Activo'})
          </h2>
          <p className="student-menu-subtitle">
            Apresenta exclusivamente as disciplinas, docentes, sumários, materiais, avaliações e progresso do semestre em que está inscrito.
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
        </div>
      </div>

      {!loadingAcademic && !loadingGroups && !hasActiveEnrollment && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '12px',
            padding: '1rem 1.2rem',
            marginBottom: '1.25rem',
            color: '#92400e',
            fontSize: '0.88rem',
            lineHeight: 1.5,
          }}
        >
          <strong>Sem inscrição semestral activa identificada.</strong> O resumo académico personalizado será apresentado assim que a sua inscrição no semestre actual estiver associada na Secretaria Académica.
        </div>
      )}

      {hasActiveEnrollment && (
        <div
          className="student-card"
          style={{
            marginBottom: '1.25rem',
            background: 'linear-gradient(135deg, #f8fafc 0%, #eff6ff 100%)',
            borderColor: '#bfdbfe',
          }}
        >
          <div className="student-card-head">
            <h3 className="student-card-title">
              📌 Síntese Exclusiva do {student?.semestre_curricular || 'Semestre Activo'}
              {student?.ano_curricular ? ` (${student.ano_curricular})` : ''}
            </h3>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#1d4ed8', background: '#dbeafe', padding: '3px 10px', borderRadius: '999px' }}>
              Apenas Período Inscrito
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
              gap: '0.75rem',
            }}
          >
            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Módulos / Disciplinas</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                {loadingGroups ? '...' : enrolledModules.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                Inscritos neste semestre
              </div>
            </div>

            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Docentes do Semestre</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                {activeSemesterSummary.docentes.length}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeSemesterSummary.docentes.length > 0
                  ? activeSemesterSummary.docentes.join(', ')
                  : 'A aguardar atribuição'}
              </div>
            </div>

            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Sumários Registados</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                {activeSemesterSummary.sumariosTotal > 0
                  ? `${activeSemesterSummary.sumariosRealizados}/${activeSemesterSummary.sumariosTotal}`
                  : '0'}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                {activeSemesterSummary.sumariosTotal > 0 ? 'Aulas com sumário' : 'Sem sumários publicados'}
              </div>
            </div>

            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Materiais Disponíveis</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                {activeSemesterSummary.materiaisCount}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                Manuais, guiões e planos
              </div>
            </div>

            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Avaliações &amp; Exames</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0f172a' }}>
                {activeSemesterSummary.avaliacoesCount + activeSemesterSummary.examesCount}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                {activeSemesterSummary.avaliacoesCount} avaliações · {activeSemesterSummary.examesCount} exames
              </div>
            </div>

            <div className="student-info-item" style={{ background: '#ffffff' }}>
              <div className="student-info-label">Notas / Progresso</div>
              <div className="student-info-value" style={{ fontSize: '1.1rem', color: '#0055a4' }}>
                {activeSemesterSummary.mediaSemestre !== null
                  ? `${activeSemesterSummary.mediaSemestre} val.`
                  : hasRealProgressValue
                  ? `${Math.min(100, Math.max(0, student.progresso_academico))}%`
                  : '—'}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                {activeSemesterSummary.notasCount > 0
                  ? `${activeSemesterSummary.notasCount} classificação(ões) lançada(s)`
                  : 'Sem notas lançadas neste semestre'}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="student-menu-grid">
        {/* 3.1. IDENTIFICAÇÃO ACADÉMICA */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">🪪 Identificação Académica</h3>
            <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#0055a4', background: '#dbeafe', padding: '2px 8px', borderRadius: '999px' }}>
              {student?.instituicao_nome || institution.name}
            </span>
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
              <div className="student-info-label">Instituição</div>
              <div className="student-info-value">{student?.instituicao_nome || institution.name}</div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Ano Académico Actual</div>
              <div className="student-info-value">{student?.ano_curricular || 'Não definido'}</div>
            </div>

            <div className="student-info-item">
              <div className="student-info-label">Semestre Actual</div>
              <div className="student-info-value">{student?.semestre_curricular || 'Não definido'}</div>
            </div>

            <div className="student-info-item full">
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
              <div className="student-info-label">Disciplinas no Semestre Activo</div>
              <div className="student-info-value">
                {loadingGroups ? 'A carregar...' : `${enrolledModules.length} inscrita(s)`}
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

          {/* Disciplinas do semestre activo apenas */}
          <div className="student-progress-box">
            <div className="student-info-label">Disciplinas Inscritas no Semestre Activo</div>
            {loadingGroups ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>A carregar disciplinas...</div>
            ) : enrolledModules.length === 0 ? (
              <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                Ainda não está inscrito em disciplinas para o {student?.semestre_curricular || 'semestre actual'}.
              </div>
            ) : (
              <div className="student-status-pills">
                {enrolledModules.slice(0, 6).map((mod) => (
                  <Link
                    key={mod.key}
                    to={mod.salaId ? `/homeschool/sala/${mod.salaId}` : mod.groupId ? `/dashboard/group-view?id=${mod.groupId}` : '/homeschool'}
                    className="student-course-pill"
                  >
                    📘 {mod.nome}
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

        {/* 3.3. SUMÁRIO DO CURSO (Exclusivamente Semestre Inscrito) */}
        <div className="student-card">
          <div className="student-card-head">
            <h3 className="student-card-title">📋 Estrutura do Semestre Inscrito</h3>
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
              <div className="student-info-label">Período Activo Inscrito</div>
              <div className="student-info-value">
                {student?.ano_curricular || '—'} · {student?.semestre_curricular || 'Não definido'}
              </div>
            </div>
          </div>

          {!cursoInscrito ? (
            <div className="student-info-item">
              <div style={{ fontSize: '0.84rem', color: '#64748b' }}>
                O sumário curricular será apresentado assim que um curso for associado ao seu registo académico.
              </div>
            </div>
          ) : activeSemesterCurriculum.length === 0 ? (
            <div className="student-info-item">
              <div style={{ fontSize: '0.84rem', color: '#64748b', lineHeight: 1.5 }}>
                {activeSemNum === null && activeAnoNum === null
                  ? 'Sem inscrição semestral activa associada para apresentar as unidades curriculares deste período.'
                  : `Ainda não foram publicadas unidades curriculares para ${student?.semestre_curricular || 'este semestre'} em ${cursoInscrito}.`}
              </div>
            </div>
          ) : (
            <div className="student-semester-grid" style={{ gridTemplateColumns: '1fr' }}>
              {activeSemesterCurriculum.map((anoObj) =>
                (anoObj.semestres || []).map((sem, sIdx) => (
                  <div key={`${anoObj.ano || 'a'}-${sem.semestre || sIdx}`} className="student-semester-box">
                    <h4 className="student-semester-title">
                      {anoObj.titulo || `${anoObj.ano}.º Ano`} — {sem.titulo || `${sem.semestre}.º Semestre`} (Inscrito)
                    </h4>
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
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2. OS MEUS MÓDULOS (Exclusivamente módulos inscritos do estudante) */}
      <div id="meus-modulos" className="student-section-block">
        <div className="student-menu-header" style={{ marginBottom: '1rem' }}>
          <div>
            <span className="student-menu-kicker">📚 Recursos Pedagógicos · 2. Módulos Curriculares</span>
            <h3 className="student-menu-title" style={{ fontSize: '1.15rem' }}>
              Os Meus Módulos
            </h3>
            <p className="student-menu-subtitle">
              Acesso directo aos módulos em que está inscrito e aos respectivos recursos pedagógicos integrados no AVA.
            </p>
          </div>
          <Link
            to="/dashboard/my-groups"
            className="btn btn-secondary btn-sm"
            style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
          >
            Gerir Disciplinas →
          </Link>
        </div>

        {loadingGroups || loadingAcademic ? (
          <div style={{ fontSize: '0.88rem', color: '#64748b', padding: '1rem 0' }}>
            A carregar os seus módulos inscritos...
          </div>
        ) : enrolledModules.length === 0 ? (
          <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1.35rem', color: '#64748b', fontSize: '0.88rem' }}>
            Não foram encontrados módulos inscritos para o {student?.semestre_curricular || 'semestre actual'}.
          </div>
        ) : (
          <div className="student-modules-grid">
            {enrolledModules.map((mod) => (
              <div key={mod.key} className="student-module-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#0f172a' }}>
                      📘 {mod.nome}
                    </h4>
                    <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.2rem' }}>
                      {mod.codigo ? `Código: ${mod.codigo} · ` : ''}
                      {mod.ano || '—'} · {mod.semestre || '—'}
                    </div>
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#065f46', background: '#d1fae5', padding: '2px 8px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                    {mod.estado}
                  </span>
                </div>

                {mod.docente && (
                  <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                    <strong>Docente responsável:</strong> {mod.docente}
                  </div>
                )}

                <div>
                  <div className="student-info-label" style={{ marginBottom: '0.4rem' }}>
                    Recursos Pedagógicos do Módulo
                  </div>
                  {mod.salaId ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {PEDAGOGICAL_RESOURCE_TABS.map((resTab) => (
                        <Link
                          key={resTab.key}
                          to={`/homeschool/sala/${mod.salaId}?tab=${resTab.key}`}
                          className="student-resource-btn"
                        >
                          <span>{resTab.icon}</span>
                          <span>{resTab.label}</span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.8rem', color: '#64748b', background: '#fff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.6rem 0.75rem' }}>
                      Não existem recursos pedagógicos disponíveis para este módulo.
                    </div>
                  )}
                </div>

                {mod.groupId && (
                  <div style={{ paddingTop: '0.35rem', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end' }}>
                    <Link
                      to={`/dashboard/group-view?id=${mod.groupId}`}
                      style={{ fontSize: '0.78rem', fontWeight: 600, color: '#0055a4', textDecoration: 'none' }}
                    >
                      Aceder à Sala de Discussão →
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. CALENDÁRIO DE EVENTOS */}
      <div id="calendario-eventos" className="student-section-block">
        <div className="student-menu-header" style={{ marginBottom: '1rem' }}>
          <div>
            <span className="student-menu-kicker">📆 Recursos Pedagógicos · 3. Calendário de Eventos</span>
            <h3 className="student-menu-title" style={{ fontSize: '1.15rem' }}>
              Calendário de Eventos
            </h3>
            <p className="student-menu-subtitle">
              Eventos académicos, seminários e agendas dos seus módulos inscritos.
            </p>
          </div>
          {!isIfoptec && (
            <Link
              to="/calendario-academico"
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.8rem', padding: '0.4rem 0.85rem' }}
            >
              Ver Calendário Académico Completo →
            </Link>
          )}
        </div>

        {enrolledModules.some((m) => m.salaId) && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.9rem' }}>
            {enrolledModules
              .filter((m) => m.salaId)
              .map((mod) => (
                <Link
                  key={`ev-link-${mod.key}`}
                  to={`/homeschool/sala/${mod.salaId}?tab=calendario-eventos`}
                  className="student-resource-btn"
                >
                  <span>📆</span>
                  <span>Eventos — {mod.nome}</span>
                </Link>
              ))}
          </div>
        )}

        {studentEvents.length === 0 ? (
          <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1.2rem', color: '#64748b', fontSize: '0.86rem' }}>
            Ainda não existem eventos específicos agendados para os seus módulos.
          </div>
        ) : (
          <div className="student-modules-grid">
            {studentEvents.slice(0, 6).map((ev, idx) => (
              <div key={ev.id || ev._id || idx} className="student-module-card" style={{ gap: '0.4rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0055a4' }}>
                  📆 {ev.data || (ev.dia && ev.mes ? `${ev.dia} ${ev.mes}` : 'Data a confirmar')} {ev.tipo ? `· ${ev.tipo}` : ''}
                </div>
                <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                  {ev.titulo}
                </div>
                {(ev.modulo || ev.local) && (
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    {ev.modulo ? `${ev.modulo} · ` : ''}{ev.local || ''}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. CALENDÁRIO DE EXAMES */}
      <div id="calendario-exames" className="student-section-block">
        <div className="student-menu-header" style={{ marginBottom: '1rem' }}>
          <div>
            <span className="student-menu-kicker">📝 Recursos Pedagógicos · 4. Avaliações &amp; Exames</span>
            <h3 className="student-menu-title" style={{ fontSize: '1.15rem' }}>
              Calendário de Exames
            </h3>
            <p className="student-menu-subtitle">
              Exames de Competências, Exames Normais e Exames de Recorrência exclusivos dos módulos em que está inscrito.
            </p>
          </div>
          {enrolledModules.some((m) => m.salaId) && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
              {enrolledModules
                .filter((m) => m.salaId)
                .slice(0, 3)
                .map((mod) => (
                  <Link
                    key={`ex-link-${mod.key}`}
                    to={`/homeschool/sala/${mod.salaId}?tab=exames`}
                    className="student-resource-btn"
                  >
                    <span>📄</span>
                    <span>Exames: {mod.nome}</span>
                  </Link>
                ))}
            </div>
          )}
        </div>

        <div className="student-exam-grid">
          {EXAM_CATEGORIES.map((cat) => {
            const list = studentExamsByCategory[cat.key] || [];
            return (
              <div
                key={cat.key}
                style={{
                  background: cat.bg,
                  border: `1px solid ${cat.border}`,
                  borderRadius: '12px',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.65rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.4rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, color: cat.color }}>
                    {cat.icon} {cat.label}
                  </h4>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, background: cat.border, color: cat.color, padding: '2px 7px', borderRadius: '999px' }}>
                    {list.length}
                  </span>
                </div>

                {list.length === 0 ? (
                  <div style={{ fontSize: '0.82rem', color: '#475569', background: 'rgba(255,255,255,0.75)', borderRadius: '8px', padding: '0.75rem' }}>
                    Ainda não existem exames agendados.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {list.map((ex) => (
                      <Link
                        key={ex.id}
                        to={`/homeschool/sala/${ex.salaId}?tab=exames`}
                        style={{
                          textDecoration: 'none',
                          background: '#ffffff',
                          border: `1px solid ${cat.border}`,
                          borderRadius: '8px',
                          padding: '0.65rem 0.75rem',
                          color: '#0f172a',
                          fontSize: '0.8rem',
                        }}
                      >
                        <div style={{ fontWeight: 700, marginBottom: '0.15rem' }}>{ex.modulo}</div>
                        <div style={{ color: '#475569' }}>
                          {ex.data || 'Data a confirmar'} {ex.hora ? `· ${ex.hora}` : ''}
                        </div>
                        <div style={{ color: '#64748b', fontSize: '0.74rem', marginTop: '0.15rem' }}>
                          {ex.local || 'Modalidade a definir'} {ex.epoca ? `· ${ex.epoca}` : ''} · {ex.estado}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
