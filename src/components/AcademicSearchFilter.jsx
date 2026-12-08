import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';

const SITUACAO_LABELS = {
  regular: { label: 'Regular', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  em_curso: { label: 'Em curso', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  aprovado: { label: 'Aprovado', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  reprovado: { label: 'Reprovado', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  em_atraso: { label: 'Em atraso', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  futura: { label: 'Por frequentar', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
};

const CRITERIO_LABELS = {
  modulo: 'Disciplina / Cadeira',
  avaliacao: 'Avaliação / Exame',
  trabalho: 'Trabalho Académico / Portfólio',
  sumario: 'Sumário de Aula',
  recurso: 'Recurso Didático',
};

const INITIAL_FILTERS = {
  keyword: '',
  anoLetivo: '',
  anoCurricular: '',
  semestre: '',
  cadeira: '',
  situacao: 'todas',
  criterio: 'todos',
  docente: '',
};

function normalizeText(val = '') {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCourseKey(val = '') {
  return normalizeText(val).replace(/^(licenciatura|mestrado|pos-graduacao|curso)\s+(em|de)\s+/i, '').trim();
}

function extractLeadingNum(val = '') {
  const m = String(val || '').match(/\d+/);
  return m ? Number(m[0]) : null;
}

function extractCalendarYear(val = '') {
  const m = String(val || '').match(/\b(20\d{2})\b/);
  return m ? m[1] : '';
}

function formatCurricularYearLabel(val = '') {
  const n = extractLeadingNum(val);
  if (n && n >= 1 && n <= 10) return `${n}.º Ano`;
  return String(val || '').trim();
}

function formatSemesterLabel(val = '') {
  const n = extractLeadingNum(val);
  if (n && n >= 1 && n <= 12) return `${n}.º Semestre`;
  return String(val || '').trim();
}

function getLinearSemesterIndex(anoVal, semVal) {
  const s = extractLeadingNum(semVal);
  const a = extractLeadingNum(anoVal);
  const yearNum = a && a >= 1 && a <= 10 ? a : null;
  if (!s) return yearNum ? (yearNum - 1) * 2 + 1 : null;
  if (s > 2) return s; // Semestres sequenciais (3.º, 4.º...)
  if (yearNum) return (yearNum - 1) * 2 + s;
  return s;
}

function belongsToStudentCourse(candidateCurso = '', studentCursoNorm = '') {
  if (!studentCursoNorm) return false;
  const cNorm = normalizeCourseKey(candidateCurso);
  if (!cNorm) return true; // Quando item não traz campo curso explícito, validar pela lista curricular
  return cNorm === studentCursoNorm || cNorm.includes(studentCursoNorm) || studentCursoNorm.includes(cNorm);
}

function findMatchingGradeRecord(discNorm, desempenhoData = null, student = null) {
  if (!discNorm) return null;

  const resultados = Array.isArray(desempenhoData?.resultados) ? desempenhoData.resultados : [];
  for (const r of resultados) {
    const rName = normalizeText(r.disciplina || r.modulo || r.titulo || '');
    if (rName && (rName === discNorm || rName.includes(discNorm) || discNorm.includes(rName))) {
      const nota = Number(r.nota ?? r.avaliacao ?? r.classificacao);
      return {
        nota: Number.isFinite(nota) ? nota : null,
        estado: r.estado || r.situacao || '',
      };
    }
  }

  const avaliacoes = Array.isArray(desempenhoData?.avaliacoes) ? desempenhoData.avaliacoes : [];
  for (const av of avaliacoes) {
    const aName = normalizeText(av.unidade_id?.titulo || av.disciplina || av.modulo || av.comentario || '');
    if (aName && (aName === discNorm || aName.includes(discNorm) || discNorm.includes(aName))) {
      const nota = Number(av.nota);
      return {
        nota: Number.isFinite(nota) ? nota : null,
        estado: av.tipo || '',
      };
    }
  }

  if (Array.isArray(student?.historico_notas)) {
    for (const h of student.historico_notas) {
      const hName = normalizeText(h.disciplina || h.cadeira || h.modulo || '');
      if (hName && (hName === discNorm || hName.includes(discNorm) || discNorm.includes(hName))) {
        const nota = Number(h.nota ?? h.nota_final);
        return {
          nota: Number.isFinite(nota) ? nota : null,
          estado: h.situacao || h.estado || '',
        };
      }
    }
  }

  return null;
}

function classifyCourseDiscipline({
  nome,
  anoCurricular,
  semestre,
  rawEstado = '',
  isEnrolled = false,
  studentLinearSem = null,
  student,
  tutoriaAlertas = [],
  desempenhoData = null,
  hasPastEvaluationHistory = false,
}) {
  const discNorm = normalizeText(nome);
  const modLinearSem = getLinearSemesterIndex(anoCurricular, semestre);
  const isPastPeriod = Boolean(studentLinearSem && modLinearSem && modLinearSem < studentLinearSem);
  const isCurrentPeriod = Boolean(studentLinearSem && modLinearSem && modLinearSem === studentLinearSem);
  const isFuturePeriod = Boolean(studentLinearSem && modLinearSem && modLinearSem > studentLinearSem);

  const overdueList = Array.isArray(student?.cadeiras_em_atraso) ? student.cadeiras_em_atraso : [];
  const explicitlyOverdue = overdueList.some((c) => {
    const cn = normalizeText(c);
    return cn && discNorm && (cn === discNorm || discNorm.includes(cn) || cn.includes(discNorm));
  });

  const hasOverdueAlert = tutoriaAlertas.some((al) => {
    if (al?.resolvido) return false;
    const text = normalizeText(`${al?.criterio || ''} ${al?.mensagem || ''}`);
    return text.includes('atraso') && discNorm && text.includes(discNorm);
  });

  const gradeInfo = findMatchingGradeRecord(discNorm, desempenhoData, student);
  const notaFinal = gradeInfo?.nota ?? null;
  const combinedEstado = normalizeText(`${rawEstado} ${gradeInfo?.estado || ''}`);

  // Dispensas / Equivalências contam como concluídas com aproveitamento
  if (combinedEstado.includes('dispens') || combinedEstado.includes('equivalen')) {
    return {
      situacao: 'aprovado',
      notaFinal,
      isOverduePending: false,
      detalheEstado: combinedEstado.includes('equivalen') ? 'Equivalência (Aprovado)' : 'Dispensado (Aprovado)',
    };
  }

  if (explicitlyOverdue || hasOverdueAlert || combinedEstado.includes('atras')) {
    return {
      situacao: 'em_atraso',
      notaFinal,
      isOverduePending: true,
      detalheEstado: 'Em atraso',
    };
  }

  if (notaFinal !== null) {
    if (notaFinal >= 10) {
      return {
        situacao: 'aprovado',
        notaFinal,
        isOverduePending: false,
        detalheEstado: `Aprovado (${notaFinal} val.)`,
      };
    }
    return {
      situacao: 'reprovado',
      notaFinal,
      isOverduePending: isPastPeriod,
      detalheEstado: `Reprovado (${notaFinal} val.)`,
    };
  }

  if (combinedEstado.includes('aprov') || combinedEstado.includes('conclu')) {
    return {
      situacao: 'aprovado',
      notaFinal: null,
      isOverduePending: false,
      detalheEstado: 'Aprovado',
    };
  }

  if (combinedEstado.includes('reprov')) {
    return {
      situacao: 'reprovado',
      notaFinal: null,
      isOverduePending: isPastPeriod,
      detalheEstado: 'Reprovado',
    };
  }

  // Período actual: nunca marcar como em atraso por ainda não possuir nota
  if (isCurrentPeriod || (isEnrolled && !isPastPeriod)) {
    return {
      situacao: 'em_curso',
      notaFinal: null,
      isOverduePending: false,
      detalheEstado: 'Em curso',
    };
  }

  // Período anterior já encerrado sem aprovação registada (quando existe histórico de progresso/inscrição anterior)
  if (isPastPeriod && (isEnrolled || hasPastEvaluationHistory)) {
    return {
      situacao: 'em_atraso',
      notaFinal: null,
      isOverduePending: true,
      detalheEstado: 'Pendente de período anterior',
    };
  }

  if (isFuturePeriod) {
    return {
      situacao: 'futura',
      notaFinal: null,
      isOverduePending: false,
      detalheEstado: 'Semestre subsequente',
    };
  }

  return {
    situacao: isEnrolled ? 'em_curso' : 'futura',
    notaFinal: null,
    isOverduePending: false,
    detalheEstado: isEnrolled ? 'Em curso' : 'Plano curricular do curso',
  };
}

export default function AcademicSearchFilter({ studentContext = {}, portfolioItems = [] }) {
  const [draftFilters, setDraftFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [hasSearched, setHasSearched] = useState(false);

  const {
    student = null,
    cursoInscrito = '',
    totalAnosAcademicos = null,
    anoIngresso = '',
    curriculumYears = [],
    dbUCs = [],
    courseSalas = [],
    allEnrolledModules = [],
    salaContentsById = {},
    livroSumarios = null,
    desempenhoData = null,
    loadingContext = false,
  } = studentContext;

  const studentCursoNorm = useMemo(() => normalizeCourseKey(cursoInscrito), [cursoInscrito]);
  const studentLinearSem = useMemo(
    () => getLinearSemesterIndex(student?.ano_curricular, student?.semestre_curricular),
    [student?.ano_curricular, student?.semestre_curricular]
  );

  // Compilar apenas disciplinas e registos académicos reais pertencentes ao curso do estudante
  const { academicRecords, courseDisciplines } = useMemo(() => {
    const records = [];
    const discMap = new Map(); // Deduplicação estrita de cadeiras do curso por nome normalizado
    const tutoriaAlertas = Array.isArray(desempenhoData?.tutoria?.alertas)
      ? desempenhoData.tutoria.alertas
      : [];

    const hasPastEvaluationHistory = Boolean(
      (Array.isArray(desempenhoData?.resultados) && desempenhoData.resultados.length > 0) ||
        (Array.isArray(desempenhoData?.avaliacoes) && desempenhoData.avaliacoes.length > 0) ||
        Number(student?.disciplinas_concluidas || 0) > 0 ||
        Number(student?.disciplinas_pendentes || 0) > 0
    );

    const fallbackAnoLetivo =
      extractCalendarYear(student?.ano_letivo) ||
      extractCalendarYear(student?.ano_ingresso) ||
      extractCalendarYear(anoIngresso) ||
      extractCalendarYear(desempenhoData?.tutoria?.ano_lectivo) ||
      extractCalendarYear(student?.data_registo) ||
      String(new Date().getFullYear());

    const upsertDiscipline = (data) => {
      const name = String(data.nome || '').trim();
      const norm = normalizeText(name);
      if (!norm) return;

      const existing = discMap.get(norm);
      if (existing) {
        existing.anoCurricular = existing.anoCurricular || data.anoCurricular;
        existing.semestre = existing.semestre || data.semestre;
        existing.anoLetivo = existing.anoLetivo || data.anoLetivo;
        existing.docente = existing.docente || data.docente;
        existing.codigo = existing.codigo || data.codigo;
        existing.to = existing.to || data.to;
        existing.isEnrolled = existing.isEnrolled || Boolean(data.isEnrolled);
        if (data.rawEstado && data.rawEstado !== 'Disponível') {
          existing.rawEstado = data.rawEstado;
        }
      } else {
        discMap.set(norm, {
          norm,
          nome: name,
          codigo: data.codigo || '',
          curso: cursoInscrito,
          anoLetivo: data.anoLetivo || fallbackAnoLetivo,
          anoCurricular: data.anoCurricular || '',
          semestre: data.semestre || '',
          docente: data.docente || '',
          rawEstado: data.rawEstado || '',
          isEnrolled: Boolean(data.isEnrolled),
          to: data.to || null,
        });
      }
    };

    // 1. Estrutura curricular oficial do curso inscrito
    if (cursoInscrito && Array.isArray(curriculumYears)) {
      curriculumYears.forEach((anoObj) => {
        const anoCurLabel = formatCurricularYearLabel(anoObj.ano || anoObj.titulo);
        (anoObj.semestres || []).forEach((sem) => {
          const semLabel = formatSemesterLabel(sem.semestre || sem.titulo);
          (sem.modulos || []).forEach((uc) => {
            upsertDiscipline({
              nome: uc.nome,
              codigo: uc.codigo || '',
              anoCurricular: anoCurLabel,
              semestre: semLabel,
              docente: uc.docente || '',
              rawEstado: uc.estado || '',
            });
          });
        });
      });
    }

    // 2. Unidades curriculares da base de dados para este curso
    (dbUCs || []).forEach((uc) => {
      if (uc.curso && !belongsToStudentCourse(uc.curso, studentCursoNorm)) return;
      upsertDiscipline({
        nome: uc.uc || uc.nome,
        codigo: uc.tipo || '',
        semestre: uc.semestre ? formatSemesterLabel(uc.semestre) : '',
        docente: uc.docente || '',
      });
    });

    // 3. Salas virtuais do curso inscrito
    (courseSalas || []).forEach((s) => {
      if (s.curso && !belongsToStudentCourse(s.curso, studentCursoNorm)) return;
      const sMod = s.modulo || s.disciplina || s.nome || '';
      upsertDiscipline({
        nome: sMod,
        codigo: s.codigo || '',
        anoLetivo: extractCalendarYear(s.ano || s.dataInicio) || fallbackAnoLetivo,
        anoCurricular:
          extractLeadingNum(s.ano) && extractLeadingNum(s.ano) <= 10
            ? formatCurricularYearLabel(s.ano)
            : '',
        semestre: s.semestre ? formatSemesterLabel(s.semestre) : '',
        docente: s.docente || '',
        to: `/homeschool/sala/${s.id || s._id}`,
      });
    });

    // 4. Módulos/grupos efectivamente inscritos (somente se pertencerem ao curso do estudante)
    (allEnrolledModules || []).forEach((mod) => {
      const normMod = normalizeText(mod.nome);
      const belongsByCurso = mod.curso ? belongsToStudentCourse(mod.curso, studentCursoNorm) : discMap.has(normMod) || !cursoInscrito;
      if (!belongsByCurso) return;

      upsertDiscipline({
        nome: mod.nome,
        codigo: mod.codigo || '',
        anoLetivo: extractCalendarYear(mod.ano) || fallbackAnoLetivo,
        anoCurricular:
          extractLeadingNum(mod.ano) && extractLeadingNum(mod.ano) <= 10
            ? formatCurricularYearLabel(mod.ano)
            : student?.ano_curricular
            ? formatCurricularYearLabel(student.ano_curricular)
            : '',
        semestre: mod.semestre ? formatSemesterLabel(mod.semestre) : '',
        docente: mod.docente || '',
        rawEstado: mod.estado || 'Inscrito',
        isEnrolled: true,
        to: mod.salaId
          ? `/homeschool/sala/${mod.salaId}`
          : mod.groupId
          ? `/dashboard/group-view?id=${mod.groupId}`
          : null,
      });
    });

    // Classificar cada disciplina deduplicada com as regras académicas reais
    const classifiedDisciplines = Array.from(discMap.values()).map((disc) => {
      const classification = classifyCourseDiscipline({
        nome: disc.nome,
        anoCurricular: disc.anoCurricular,
        semestre: disc.semestre,
        rawEstado: disc.rawEstado,
        isEnrolled: disc.isEnrolled,
        studentLinearSem,
        student,
        tutoriaAlertas,
        desempenhoData,
        hasPastEvaluationHistory,
      });

      const rec = {
        id: `disc-${disc.norm}`,
        criterio: 'modulo',
        titulo: disc.nome,
        cadeira: disc.nome,
        curso: disc.curso || cursoInscrito,
        codigo: disc.codigo,
        anoLetivo: disc.anoLetivo,
        anoCurricular: disc.anoCurricular,
        semestre: disc.semestre,
        docente: disc.docente,
        situacao: classification.situacao,
        notaFinal: classification.notaFinal,
        isOverduePending: classification.isOverduePending,
        detalheEstado: classification.detalheEstado,
        descricao: disc.codigo ? `Código ${disc.codigo}` : disc.curso || 'Disciplina do curso',
        to: disc.to,
      };
      records.push(rec);
      return rec;
    });

    // 5. Registos reais das salas do estudante (Avaliações, Exames, Recursos Didáticos)
    Object.entries(salaContentsById || {}).forEach(([salaId, content]) => {
      const modInfo = (allEnrolledModules || []).find((m) => String(m.salaId) === String(salaId));
      if (modInfo?.curso && !belongsToStudentCourse(modInfo.curso, studentCursoNorm)) return;

      const cadeira = modInfo?.nome || '';
      const anoLetivo = extractCalendarYear(modInfo?.ano) || fallbackAnoLetivo;
      const anoCurricular =
        extractLeadingNum(modInfo?.ano) && extractLeadingNum(modInfo?.ano) <= 10
          ? formatCurricularYearLabel(modInfo?.ano)
          : student?.ano_curricular
          ? formatCurricularYearLabel(student.ano_curricular)
          : '';
      const semestre = modInfo?.semestre ? formatSemesterLabel(modInfo.semestre) : '';
      const docente = modInfo?.docente || '';

      [
        ...(Array.isArray(content?.avaliacoes) ? content.avaliacoes : []).map((a) => ({ ...a, _sub: 'Avaliação' })),
        ...(Array.isArray(content?.exames) ? content.exames : []).map((a) => ({ ...a, _sub: 'Exame' })),
      ].forEach((av, idx) => {
        const avTitle = av.titulo || av.nome || av.modulo || `${av._sub} ${idx + 1}`;
        const rawEst = normalizeText(av.estado || '');
        const sit = rawEst.includes('aprov') || rawEst.includes('conclu') || rawEst.includes('realiz') ? 'aprovado' : 'em_curso';
        records.push({
          id: `av-${salaId}-${av.id || idx}`,
          criterio: 'avaliacao',
          titulo: avTitle,
          cadeira: av.modulo || cadeira,
          curso: cursoInscrito,
          anoLetivo: extractCalendarYear(av.data) || anoLetivo,
          anoCurricular,
          semestre,
          docente,
          situacao: sit,
          notaFinal: Number.isFinite(Number(av.nota)) ? Number(av.nota) : null,
          isOverduePending: false,
          detalheEstado: `${av._sub} · ${av.estado || 'Agendada'}`,
          descricao: [av.data, av.hora, av.local || av.modalidade].filter(Boolean).join(' · '),
          to: `/homeschool/sala/${salaId}?tab=${av._sub === 'Exame' ? 'exames' : 'avaliacoes'}`,
        });
      });

      [
        ...(Array.isArray(content?.manuais) ? content.manuais : []).map((r) => ({ ...r, _tab: 'manuais', _kind: 'Manual' })),
        ...(Array.isArray(content?.guiasEstudo) ? content.guiasEstudo : []).map((r) => ({ ...r, _tab: 'guias-estudo', _kind: 'Guião' })),
        ...(Array.isArray(content?.linksVirtuais) ? content.linksVirtuais : []).map((r) => ({ ...r, _tab: 'links-virtuais', _kind: 'Vídeo/Link' })),
        ...(Array.isArray(content?.microcredenciais) ? content.microcredenciais : []).map((r) => ({ ...r, _tab: 'microcredenciais', _kind: 'Microcredencial' })),
      ].forEach((recItem, idx) => {
        records.push({
          id: `rec-${salaId}-${recItem._tab}-${recItem.id || idx}`,
          criterio: 'recurso',
          titulo: recItem.titulo || recItem.nome || recItem._kind,
          cadeira,
          curso: cursoInscrito,
          anoLetivo: extractCalendarYear(recItem.data) || anoLetivo,
          anoCurricular,
          semestre,
          docente: recItem.autor || docente,
          situacao: 'em_curso',
          notaFinal: null,
          isOverduePending: false,
          detalheEstado: recItem._kind,
          descricao: recItem.descricao || '',
          to: `/homeschool/sala/${salaId}?tab=${recItem._tab}`,
        });
      });
    });

    // 6. Sumários reais das disciplinas do curso
    if (Array.isArray(livroSumarios?.sessoes) && classifiedDisciplines.length > 0) {
      livroSumarios.sessoes.forEach((sessao, idx) => {
        const discNorm = normalizeText(sessao.disciplina || sessao.modulo || '');
        const matchedDisc = classifiedDisciplines.find(
          (m) => normalizeText(m.cadeira) === discNorm || discNorm.includes(normalizeText(m.cadeira))
        );
        if (!matchedDisc) return;
        const realizada = sessao.estado === 'realizada' || Boolean(sessao.sumario);
        records.push({
          id: `sum-${sessao.id || sessao._id || idx}`,
          criterio: 'sumario',
          titulo: sessao.tema || sessao.titulo || `Sessão ${sessao.numero_sessao || idx + 1}`,
          cadeira: matchedDisc.cadeira,
          curso: cursoInscrito,
          anoLetivo: extractCalendarYear(sessao.data) || matchedDisc.anoLetivo,
          anoCurricular: matchedDisc.anoCurricular,
          semestre: sessao.semestre ? formatSemesterLabel(sessao.semestre) : matchedDisc.semestre,
          docente: sessao.docente_nome || matchedDisc.docente || '',
          situacao: realizada ? 'aprovado' : 'em_curso',
          notaFinal: null,
          isOverduePending: false,
          detalheEstado: realizada ? 'Sumário registado' : 'Sessão pendente',
          descricao: sessao.sumario || sessao.observacoes || '',
          to: matchedDisc.to ? `${matchedDisc.to}?tab=matriz-sessoes` : null,
        });
      });
    }

    // 7. Trabalhos académicos e experiências do próprio estudante
    (portfolioItems || []).forEach((item) => {
      const est = normalizeText(item.estado || '');
      const sit =
        est === 'concluido' || est === 'aprovado' || est === 'validado'
          ? 'aprovado'
          : est === 'rejeitado'
          ? 'reprovado'
          : 'em_curso';
      records.push({
        id: `work-${item.id || item._id}`,
        criterio: 'trabalho',
        titulo: item.titulo,
        cadeira: item.disciplina_modulo || item.tema_trabalho || '',
        curso: item.curso || cursoInscrito,
        anoLetivo: extractCalendarYear(item.ano_letivo || item.data_realizacao || item.data_criacao) || fallbackAnoLetivo,
        anoCurricular: item.ano_curricular ? formatCurricularYearLabel(item.ano_curricular) : '',
        semestre: item.semestre ? formatSemesterLabel(item.semestre) : '',
        docente: item.orientador || '',
        situacao: sit,
        notaFinal: null,
        isOverduePending: false,
        detalheEstado: item.estado ? item.estado.replace(/_/g, ' ') : 'submetido',
        descricao: item.descricao || item.entidade_comunidade || '',
        to: '#e-portfolio-estudante',
      });
    });

    return { academicRecords: records, courseDisciplines: classifiedDisciplines };
  }, [
    allEnrolledModules,
    curriculumYears,
    dbUCs,
    courseSalas,
    cursoInscrito,
    studentCursoNorm,
    studentLinearSem,
    anoIngresso,
    salaContentsById,
    livroSumarios,
    desempenhoData,
    portfolioItems,
    student,
  ]);

  // Classificação académica geral do estudante baseada no percurso completo
  const overallStanding = useMemo(() => {
    const overdueList = courseDisciplines.filter((d) => d.situacao === 'em_atraso' || d.isOverduePending);
    const hasPendingCount = Number(student?.disciplinas_pendentes || 0) > 0 && overdueList.length === 0 && Number(studentLinearSem || 1) > 1;
    const isRegular = overdueList.length === 0 && !hasPendingCount;
    return {
      isRegular,
      overdueCount: overdueList.length || (hasPendingCount ? Number(student.disciplinas_pendentes) : 0),
    };
  }, [courseDisciplines, student?.disciplinas_pendentes, studentLinearSem]);

  // Opções dinâmicas estritamente baseadas nos registos reais do curso do estudante
  const filterOptions = useMemo(() => {
    const yearSet = new Set();
    const currentCalYear = new Date().getFullYear();
    const startCalYear = Number(extractCalendarYear(anoIngresso || student?.data_registo));

    if (Number.isFinite(startCalYear) && startCalYear >= 2018 && startCalYear <= currentCalYear) {
      for (let y = startCalYear; y <= currentCalYear; y += 1) {
        yearSet.add(String(y));
      }
    }

    academicRecords.forEach((r) => {
      if (r.anoLetivo) yearSet.add(r.anoLetivo);
    });
    if (desempenhoData?.tutoria?.ano_lectivo) {
      const y = extractCalendarYear(desempenhoData.tutoria.ano_lectivo);
      if (y) yearSet.add(y);
    }
    if (yearSet.size === 0) yearSet.add(String(currentCalYear));
    const anosLetivos = Array.from(yearSet).sort().reverse();

    const curYearsSet = new Set(
      [
        ...(curriculumYears || []).map((a) => formatCurricularYearLabel(a.ano || a.titulo)),
        ...courseDisciplines.map((d) => d.anoCurricular),
        student?.ano_curricular ? formatCurricularYearLabel(student.ano_curricular) : '',
      ].filter(Boolean)
    );
    if (totalAnosAcademicos && Number(totalAnosAcademicos) >= 1 && Number(totalAnosAcademicos) <= 6) {
      for (let idx = 1; idx <= Number(totalAnosAcademicos); idx += 1) {
        curYearsSet.add(`${idx}.º Ano`);
      }
    }
    const anosCurriculares = Array.from(curYearsSet).sort(
      (a, b) => (extractLeadingNum(a) || 99) - (extractLeadingNum(b) || 99)
    );

    const semSet = new Set(
      [
        ...(curriculumYears || []).flatMap((a) =>
          (a.semestres || []).map((s) => formatSemesterLabel(s.semestre || s.titulo))
        ),
        ...courseDisciplines.map((d) => d.semestre),
        student?.semestre_curricular ? formatSemesterLabel(student.semestre_curricular) : '',
      ].filter(Boolean)
    );
    if (semSet.size <= 1) {
      semSet.add('1.º Semestre');
      semSet.add('2.º Semestre');
    }
    const semestres = Array.from(semSet).sort(
      (a, b) => (extractLeadingNum(a) || 99) - (extractLeadingNum(b) || 99)
    );

    // Cadeiras exclusivamente do curso inscrito (considerando ano curricular/semestre + mantendo cadeiras em atraso acessíveis)
    const scopedDisciplines = courseDisciplines.filter((d) => {
      if (d.situacao === 'em_atraso' || d.isOverduePending) return true;
      if (draftFilters.anoCurricular && d.anoCurricular && d.anoCurricular !== draftFilters.anoCurricular) {
        return false;
      }
      if (draftFilters.semestre && d.semestre && d.semestre !== draftFilters.semestre) {
        return false;
      }
      return true;
    });
    const cadeiraSource = scopedDisciplines.length > 0 ? scopedDisciplines : courseDisciplines;
    const cadeiras = Array.from(new Set(cadeiraSource.map((d) => d.cadeira).filter(Boolean))).sort();

    const docentes = Array.from(new Set(academicRecords.map((r) => r.docente).filter(Boolean))).sort();
    const presentCriterios = Array.from(new Set(academicRecords.map((r) => r.criterio).filter(Boolean)));

    const presentSituacoes = new Set(academicRecords.map((r) => r.situacao));
    const situacoes = [];
    if (overallStanding.isRegular) situacoes.push('regular');
    if (overallStanding.overdueCount > 0 || presentSituacoes.has('em_atraso')) situacoes.push('em_atraso');
    if (presentSituacoes.has('em_curso')) situacoes.push('em_curso');
    if (presentSituacoes.has('aprovado')) situacoes.push('aprovado');
    if (presentSituacoes.has('reprovado')) situacoes.push('reprovado');
    // Garantir opções aplicáveis quando há registos académicos do curso
    if (!overallStanding.isRegular && !situacoes.includes('regular')) {
      situacoes.unshift('regular');
    }
    if (!situacoes.includes('em_atraso')) situacoes.push('em_atraso');

    return { anosLetivos, anosCurriculares, semestres, cadeiras, docentes, situacoes, presentCriterios };
  }, [
    academicRecords,
    courseDisciplines,
    curriculumYears,
    totalAnosAcademicos,
    anoIngresso,
    student?.data_registo,
    student?.ano_curricular,
    student?.semestre_curricular,
    desempenhoData?.tutoria?.ano_lectivo,
    overallStanding,
    draftFilters.anoCurricular,
    draftFilters.semestre,
  ]);

  const filteredResults = useMemo(() => {
    const kw = normalizeText(appliedFilters.keyword);
    const cadeiraNorm = normalizeText(appliedFilters.cadeira);

    return academicRecords.filter((rec) => {
      if (appliedFilters.anoLetivo && rec.anoLetivo !== appliedFilters.anoLetivo) return false;
      if (appliedFilters.anoCurricular && rec.anoCurricular !== appliedFilters.anoCurricular) return false;
      if (appliedFilters.semestre && rec.semestre !== appliedFilters.semestre) return false;
      if (appliedFilters.criterio !== 'todos' && rec.criterio !== appliedFilters.criterio) return false;
      if (appliedFilters.docente && rec.docente !== appliedFilters.docente) return false;

      if (appliedFilters.situacao !== 'todas') {
        if (appliedFilters.situacao === 'regular') {
          // Estudante com cadeiras em atraso não é classificado como totalmente regular
          if (!overallStanding.isRegular) return false;
          if (rec.situacao !== 'em_curso' && rec.situacao !== 'aprovado') return false;
        } else if (appliedFilters.situacao === 'em_atraso') {
          if (rec.situacao !== 'em_atraso' && !rec.isOverduePending) return false;
        } else if (rec.situacao !== appliedFilters.situacao) {
          return false;
        }
      }

      if (cadeiraNorm) {
        const cMatch = normalizeText(rec.cadeira);
        if (!cMatch.includes(cadeiraNorm)) return false;
      }

      if (kw) {
        const blob = normalizeText(
          `${rec.titulo} ${rec.cadeira} ${rec.curso || ''} ${rec.codigo || ''} ${rec.docente} ${rec.descricao} ${rec.detalheEstado}`
        );
        if (!blob.includes(kw)) return false;
      }

      return true;
    });
  }, [academicRecords, appliedFilters, overallStanding.isRegular]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setAppliedFilters({ ...draftFilters });
    setHasSearched(true);
  };

  const handleReset = () => {
    setDraftFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setHasSearched(false);
  };

  const applyQuickPreset = (patch) => {
    const next = { ...INITIAL_FILTERS, ...patch };
    setDraftFilters(next);
    setAppliedFilters(next);
    setHasSearched(true);
  };

  return (
    <section
      id="pesquisa-academica"
      aria-labelledby="pesquisa-academica-heading"
      style={{
        background: '#ffffff',
        border: '1px solid var(--isp-slate-200)',
        borderRadius: 'var(--isp-radius-lg)',
        padding: '1.5rem 1.75rem',
        marginBottom: '2rem',
        boxShadow: 'var(--isp-shadow-sm)',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '0.85rem',
          marginBottom: '1.1rem',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                fontSize: '0.73rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: '#0055a4',
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                padding: '0.22rem 0.65rem',
                borderRadius: '999px',
              }}
            >
              🔎 Pesquisa Académica Inteligente
            </span>
            {cursoInscrito && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  color: overallStanding.isRegular ? '#065f46' : '#92400e',
                  background: overallStanding.isRegular ? '#d1fae5' : '#fef3c7',
                  border: `1px solid ${overallStanding.isRegular ? '#6ee7b7' : '#fde68a'}`,
                  padding: '0.22rem 0.65rem',
                  borderRadius: '999px',
                }}
              >
                {overallStanding.isRegular
                  ? '✓ Situação Geral: Regular'
                  : `⚠️ Situação Geral: ${overallStanding.overdueCount} disciplina(s) em atraso`}
              </span>
            )}
          </div>
          <h2
            id="pesquisa-academica-heading"
            style={{ fontSize: '1.22rem', fontWeight: 800, color: '#0f172a', margin: 0 }}
          >
            Pesquisar Informações Académicas
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#64748b', margin: '0.25rem 0 0' }}>
            Consulte e filtre as suas informações académicas por ano letivo, semestre, cadeira, situação académica e outros critérios.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {student?.semestre_curricular && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
              onClick={() =>
                applyQuickPreset({
                  semestre: formatSemesterLabel(student.semestre_curricular),
                  anoCurricular: student.ano_curricular ? formatCurricularYearLabel(student.ano_curricular) : '',
                })
              }
            >
              📅 Semestre Actual
            </button>
          )}
          {overallStanding.overdueCount > 0 && (
            <button
              type="button"
              className="btn btn-warning btn-sm"
              style={{ fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
              onClick={() => applyQuickPreset({ situacao: 'em_atraso' })}
            >
              ⚠️ Ver Cadeiras em Atraso ({overallStanding.overdueCount})
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: '0.75rem',
            marginBottom: '0.9rem',
          }}
        >
          {/* Palavra-chave */}
          <div>
            <label htmlFor="acad-kw" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Palavra-chave
            </label>
            <input
              id="acad-kw"
              type="text"
              className="form-input"
              placeholder="Cadeira, docente, sumário, trabalho..."
              value={draftFilters.keyword}
              onChange={(e) => setDraftFilters((f) => ({ ...f, keyword: e.target.value }))}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            />
          </div>

          {/* A. Ano Letivo */}
          <div>
            <label htmlFor="acad-ano-letivo" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Ano Letivo
            </label>
            <select
              id="acad-ano-letivo"
              className="form-select"
              value={draftFilters.anoLetivo}
              onChange={(e) => {
                const next = { ...draftFilters, anoLetivo: e.target.value };
                setDraftFilters(next);
                if (hasSearched) setAppliedFilters(next);
              }}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            >
              <option value="">Todos os anos</option>
              {filterOptions.anosLetivos.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* B. Ano Curricular */}
          <div>
            <label htmlFor="acad-ano-curricular" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Ano Curricular
            </label>
            <select
              id="acad-ano-curricular"
              className="form-select"
              value={draftFilters.anoCurricular}
              onChange={(e) => {
                const next = { ...draftFilters, anoCurricular: e.target.value };
                setDraftFilters(next);
                if (hasSearched) setAppliedFilters(next);
              }}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            >
              <option value="">Todos os anos</option>
              {filterOptions.anosCurriculares.map((ac) => (
                <option key={ac} value={ac}>
                  {ac}
                </option>
              ))}
            </select>
          </div>

          {/* C. Semestre */}
          <div>
            <label htmlFor="acad-semestre" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Semestre
            </label>
            <select
              id="acad-semestre"
              className="form-select"
              value={draftFilters.semestre}
              onChange={(e) => {
                const next = { ...draftFilters, semestre: e.target.value };
                setDraftFilters(next);
                if (hasSearched) setAppliedFilters(next);
              }}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            >
              <option value="">Todos os semestres</option>
              {filterOptions.semestres.map((sem) => (
                <option key={sem} value={sem}>
                  {sem}
                </option>
              ))}
            </select>
          </div>

          {/* D. Cadeira / Disciplina (Exclusivamente do curso inscrito) */}
          <div>
            <label htmlFor="acad-cadeira" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Cadeira / Disciplina
            </label>
            <select
              id="acad-cadeira"
              className="form-select"
              value={draftFilters.cadeira}
              onChange={(e) => {
                const next = { ...draftFilters, cadeira: e.target.value };
                setDraftFilters(next);
                if (hasSearched) setAppliedFilters(next);
              }}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            >
              <option value="">Todas as cadeiras do curso</option>
              {filterOptions.cadeiras.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* E. Situação Académica */}
          <div>
            <label htmlFor="acad-situacao" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
              Situação Académica
            </label>
            <select
              id="acad-situacao"
              className="form-select"
              value={draftFilters.situacao}
              onChange={(e) => {
                const next = { ...draftFilters, situacao: e.target.value };
                setDraftFilters(next);
                if (hasSearched) setAppliedFilters(next);
              }}
              style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
            >
              <option value="todas">Todas</option>
              {filterOptions.situacoes.map((sitKey) => (
                <option key={sitKey} value={sitKey}>
                  {SITUACAO_LABELS[sitKey]?.label || sitKey}
                </option>
              ))}
            </select>
          </div>

          {/* F. Tipo de Registo */}
          {filterOptions.presentCriterios.length > 1 && (
            <div>
              <label htmlFor="acad-criterio" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                Tipo de Registo
              </label>
              <select
                id="acad-criterio"
                className="form-select"
                value={draftFilters.criterio}
                onChange={(e) => {
                  const next = { ...draftFilters, criterio: e.target.value };
                  setDraftFilters(next);
                  if (hasSearched) setAppliedFilters(next);
                }}
                style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
              >
                <option value="todos">Todos os critérios</option>
                {filterOptions.presentCriterios.map((cKey) => (
                  <option key={cKey} value={cKey}>
                    {CRITERIO_LABELS[cKey] || cKey}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* F. Docente */}
          {filterOptions.docentes.length > 0 && (
            <div>
              <label htmlFor="acad-docente" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                Docente / Orientador
              </label>
              <select
                id="acad-docente"
                className="form-select"
                value={draftFilters.docente}
                onChange={(e) => {
                  const next = { ...draftFilters, docente: e.target.value };
                  setDraftFilters(next);
                  if (hasSearched) setAppliedFilters(next);
                }}
                style={{ padding: '0.48rem 0.7rem', fontSize: '0.85rem' }}
              >
                <option value="">Todos os docentes</option>
                {filterOptions.docentes.map((doc) => (
                  <option key={doc} value={doc}>
                    {doc}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0.5rem 1.15rem', fontSize: '0.85rem' }}>
              🔍 Pesquisar
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={handleReset}
            >
              Limpar filtros
            </button>
          </div>

          {hasSearched && (
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: filteredResults.length > 0 ? '#0055a4' : '#64748b',
                background: filteredResults.length > 0 ? '#eff6ff' : '#f1f5f9',
                padding: '0.3rem 0.75rem',
                borderRadius: '999px',
              }}
            >
              {filteredResults.length} {filteredResults.length === 1 ? 'resultado encontrado' : 'resultados encontrados'}
            </span>
          )}
        </div>
      </form>

      {hasSearched && (
        <div style={{ marginTop: '1.2rem', borderTop: '1px solid var(--isp-slate-200)', paddingTop: '1rem' }}>
          {loadingContext ? (
            <div style={{ fontSize: '0.86rem', color: '#64748b' }}>A consultar registos académicos...</div>
          ) : !cursoInscrito && academicRecords.length === 0 ? (
            <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1rem', fontSize: '0.86rem', color: '#64748b' }}>
              A sua conta ainda não possui um curso ou matrícula semestral associada para apresentar resultados.
            </div>
          ) : filteredResults.length === 0 ? (
            <div style={{ background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '10px', padding: '1rem', fontSize: '0.86rem', color: '#64748b' }}>
              {appliedFilters.situacao === 'regular' && !overallStanding.isRegular
                ? `O seu percurso académico regista ${overallStanding.overdueCount} disciplina(s) em atraso ou pendente(s) de períodos anteriores, não se encontrando em situação totalmente Regular.`
                : 'Não foram encontradas disciplinas ou registos académicos para os critérios seleccionados.'}
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(270px, 1fr))',
                gap: '0.85rem',
              }}
            >
              {filteredResults.slice(0, 24).map((rec) => {
                const badge = SITUACAO_LABELS[rec.situacao] || SITUACAO_LABELS.em_curso;
                return (
                  <div
                    key={rec.id}
                    style={{
                      background: '#f8fafc',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.95rem 1.05rem',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '0.45rem',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem', marginBottom: '0.35rem', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', color: '#475569' }}>
                          {CRITERIO_LABELS[rec.criterio] || rec.criterio}
                        </span>
                        <span
                          style={{
                            fontSize: '0.7rem',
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

                      <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0f172a' }}>{rec.titulo}</div>

                      {rec.curso && (
                        <div style={{ fontSize: '0.76rem', color: '#0055a4', fontWeight: 600, marginTop: '0.15rem' }}>
                          🎓 {rec.curso}
                        </div>
                      )}

                      {rec.cadeira && rec.cadeira !== rec.titulo && (
                        <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '0.15rem' }}>
                          📘 {rec.cadeira}
                        </div>
                      )}

                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.2rem' }}>
                        {[rec.anoCurricular, rec.semestre, rec.anoLetivo ? `Ano Letivo ${rec.anoLetivo}` : ''].filter(Boolean).join(' · ') || 'Período institucional'}
                      </div>

                      {rec.notaFinal !== null && rec.notaFinal !== undefined && (
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: rec.notaFinal >= 10 ? '#065f46' : '#991b1b', marginTop: '0.2rem' }}>
                          📊 Nota Final: {rec.notaFinal} valores
                        </div>
                      )}

                      {rec.docente && (
                        <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.15rem' }}>
                          👨‍🏫 Docente: {rec.docente}
                        </div>
                      )}

                      {rec.descricao && (
                        <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.25rem', lineHeight: 1.4 }}>
                          {rec.descricao.length > 110 ? `${rec.descricao.slice(0, 110)}...` : rec.descricao}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.45rem', borderTop: '1px solid #e2e8f0' }}>
                      <span style={{ fontSize: '0.72rem', color: '#64748b' }}>{rec.detalheEstado}</span>
                      {rec.to && (
                        rec.to.startsWith('#') ? (
                          <a href={rec.to} style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0055a4', textDecoration: 'none' }}>
                            Abrir →
                          </a>
                        ) : (
                          <Link to={rec.to} style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0055a4', textDecoration: 'none' }}>
                            Abrir →
                          </Link>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {filteredResults.length > 24 && (
            <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.75rem' }}>
              A apresentar os primeiros 24 resultados. Refine os filtros para uma pesquisa mais específica.
            </div>
          )}
        </div>
      )}
    </section>
  );
}
