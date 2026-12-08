import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';

const SITUACAO_LABELS = {
  em_curso: { label: 'Em curso', bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  concluida: { label: 'Concluída', bg: '#dcfce7', color: '#166534', border: '#86efac' },
  aprovada: { label: 'Aprovada', bg: '#d1fae5', color: '#065f46', border: '#6ee7b7' },
  reprovada: { label: 'Reprovada', bg: '#fee2e2', color: '#991b1b', border: '#fca5a5' },
  em_atraso: { label: 'Em atraso', bg: '#fef3c7', color: '#92400e', border: '#fde68a' },
  nao_realizada: { label: 'Não realizada', bg: '#f1f5f9', color: '#475569', border: '#cbd5e1' },
};

const CRITERIO_LABELS = {
  modulo: 'Módulo / Disciplina',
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

function resolveModuleSituacao(mod, student, tutoriaAlertas = [], desempenhoData = null) {
  const modNorm = normalizeText(mod.nome);
  const rawEstado = normalizeText(mod.estado || '');

  // Verificar lista explícita de cadeiras em atraso no registo do estudante
  const overdueList = Array.isArray(student?.cadeiras_em_atraso) ? student.cadeiras_em_atraso : [];
  if (overdueList.some((c) => normalizeText(c) === modNorm || modNorm.includes(normalizeText(c)))) {
    return 'em_atraso';
  }

  // Verificar alertas pedagógicos reais de tutoria sobre esta cadeira
  const hasOverdueAlert = tutoriaAlertas.some((al) => {
    if (al?.resolvido) return false;
    const text = normalizeText(`${al?.criterio || ''} ${al?.mensagem || ''}`);
    return text.includes('atraso') && modNorm && text.includes(modNorm);
  });
  if (hasOverdueAlert) return 'em_atraso';

  // Verificar resultados/notas lançadas
  const resultados = Array.isArray(desempenhoData?.resultados) ? desempenhoData.resultados : [];
  const matchedResult = resultados.find((r) => {
    const rName = normalizeText(r.disciplina || r.modulo || r.titulo || '');
    return rName && modNorm && (rName === modNorm || rName.includes(modNorm) || modNorm.includes(rName));
  });
  if (matchedResult) {
    const nota = Number(matchedResult.nota ?? matchedResult.avaliacao ?? matchedResult.classificacao);
    if (Number.isFinite(nota)) {
      return nota >= 10 ? 'aprovada' : 'reprovada';
    }
  }

  if (rawEstado.includes('aprov')) return 'aprovada';
  if (rawEstado.includes('reprov')) return 'reprovada';
  if (rawEstado.includes('conclu')) return 'concluida';
  if (rawEstado.includes('atras')) return 'em_atraso';
  if (rawEstado.includes('nao') || rawEstado.includes('pendente')) return 'nao_realizada';
  return 'em_curso';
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
    courseSalas = [],
    allEnrolledModules = [],
    salaContentsById = {},
    livroSumarios = null,
    desempenhoData = null,
    loadingContext = false,
  } = studentContext;

  // Compilar apenas registos académicos reais do estudante/curso inscrito
  const academicRecords = useMemo(() => {
    const records = [];
    const enrolledByNorm = new Map();
    const tutoriaAlertas = Array.isArray(desempenhoData?.tutoria?.alertas)
      ? desempenhoData.tutoria.alertas
      : [];

    const fallbackAnoLetivo =
      extractCalendarYear(student?.ano_letivo) ||
      extractCalendarYear(student?.ano_ingresso) ||
      extractCalendarYear(anoIngresso) ||
      extractCalendarYear(desempenhoData?.tutoria?.ano_lectivo) ||
      extractCalendarYear(student?.data_registo) ||
      String(new Date().getFullYear());

    // 1. Módulos/Cadeiras efectivamente inscritos pelo estudante
    (allEnrolledModules || []).forEach((mod) => {
      const modNorm = normalizeText(mod.nome);
      const calYear = extractCalendarYear(mod.ano) || fallbackAnoLetivo;
      const curYear =
        extractLeadingNum(mod.ano) && extractLeadingNum(mod.ano) <= 10
          ? formatCurricularYearLabel(mod.ano)
          : student?.ano_curricular
          ? formatCurricularYearLabel(student.ano_curricular)
          : '';
      const semLabel = mod.semestre ? formatSemesterLabel(mod.semestre) : '';
      const situacao = resolveModuleSituacao(mod, student, tutoriaAlertas, desempenhoData);

      const rec = {
        id: `mod-${mod.key || mod.nome}`,
        criterio: 'modulo',
        titulo: mod.nome,
        cadeira: mod.nome,
        codigo: mod.codigo || '',
        anoLetivo: calYear,
        anoCurricular: curYear,
        semestre: semLabel,
        docente: mod.docente || '',
        situacao,
        detalheEstado: SITUACAO_LABELS[situacao]?.label || mod.estado || 'Em curso',
        descricao: mod.codigo ? `Código ${mod.codigo}` : cursoInscrito || 'Disciplina inscrita',
        to: mod.salaId
          ? `/homeschool/sala/${mod.salaId}`
          : mod.groupId
          ? `/dashboard/group-view?id=${mod.groupId}`
          : null,
      };
      records.push(rec);
      if (modNorm) enrolledByNorm.set(modNorm, rec);
    });

    // 2. Unidades curriculares do curso inscrito (apenas do curso efectivo do estudante)
    if (cursoInscrito && Array.isArray(curriculumYears)) {
      curriculumYears.forEach((anoObj) => {
        const anoCurLabel = formatCurricularYearLabel(anoObj.ano || anoObj.titulo);
        (anoObj.semestres || []).forEach((sem) => {
          const semLabel = formatSemesterLabel(sem.semestre || sem.titulo);
          (sem.modulos || []).forEach((uc, idx) => {
            const ucNorm = normalizeText(uc.nome);
            if (!ucNorm) return;
            const existing = enrolledByNorm.get(ucNorm);
            if (existing) {
              if (!existing.anoCurricular) existing.anoCurricular = anoCurLabel;
              if (!existing.semestre) existing.semestre = semLabel;
              if (!existing.docente && uc.docente) existing.docente = uc.docente;
              return;
            }
            const situacao = resolveModuleSituacao(
              { nome: uc.nome, estado: 'nao_realizada' },
              student,
              tutoriaAlertas,
              desempenhoData
            );
            records.push({
              id: `uc-${uc.id || ucNorm}-${idx}`,
              criterio: 'modulo',
              titulo: uc.nome,
              cadeira: uc.nome,
              codigo: uc.codigo || '',
              anoLetivo: fallbackAnoLetivo,
              anoCurricular: anoCurLabel,
              semestre: semLabel,
              docente: uc.docente || '',
              situacao: situacao === 'em_curso' ? 'nao_realizada' : situacao,
              detalheEstado: SITUACAO_LABELS[situacao === 'em_curso' ? 'nao_realizada' : situacao]?.label || 'Não realizada',
              descricao: uc.cargaHoraria ? `Plano curricular (${uc.cargaHoraria})` : 'Unidade curricular do plano do curso',
              to: null,
            });
          });
        });
      });
    }

    // 2.5 Salas virtuais do curso inscrito (quando ainda não ligadas por membros)
    (courseSalas || []).forEach((s) => {
      const sMod = s.modulo || s.disciplina || s.nome || '';
      const sNorm = normalizeText(sMod);
      if (!sNorm || enrolledByNorm.has(sNorm)) return;
      const rec = {
        id: `sala-${s.id || s._id || sNorm}`,
        criterio: 'modulo',
        titulo: sMod,
        cadeira: sMod,
        codigo: s.codigo || '',
        anoLetivo: extractCalendarYear(s.ano || s.dataInicio) || fallbackAnoLetivo,
        anoCurricular:
          extractLeadingNum(s.ano) && extractLeadingNum(s.ano) <= 10
            ? formatCurricularYearLabel(s.ano)
            : student?.ano_curricular
            ? formatCurricularYearLabel(student.ano_curricular)
            : '',
        semestre: s.semestre ? formatSemesterLabel(s.semestre) : '',
        docente: s.docente || '',
        situacao: 'nao_realizada',
        detalheEstado: 'Sala do Curso',
        descricao: s.codigo ? `Código ${s.codigo}` : s.nome || cursoInscrito,
        to: `/homeschool/sala/${s.id || s._id}`,
      };
      records.push(rec);
      enrolledByNorm.set(sNorm, rec);
    });

    // 3. Registos reais das salas do estudante (Avaliações, Exames, Recursos Didáticos)
    Object.entries(salaContentsById || {}).forEach(([salaId, content]) => {
      const modInfo = (allEnrolledModules || []).find((m) => String(m.salaId) === String(salaId));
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
        const sit = rawEst.includes('conclu') || rawEst.includes('realiz') ? 'concluida' : 'em_curso';
        records.push({
          id: `av-${salaId}-${av.id || idx}`,
          criterio: 'avaliacao',
          titulo: avTitle,
          cadeira: av.modulo || cadeira,
          anoLetivo: extractCalendarYear(av.data) || anoLetivo,
          anoCurricular,
          semestre,
          docente,
          situacao: sit,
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
          anoLetivo: extractCalendarYear(recItem.data) || anoLetivo,
          anoCurricular,
          semestre,
          docente: recItem.autor || docente,
          situacao: 'em_curso',
          detalheEstado: recItem._kind,
          descricao: recItem.descricao || '',
          to: `/homeschool/sala/${salaId}?tab=${recItem._tab}`,
        });
      });
    });

    // 4. Sumários reais de sessões das disciplinas inscritas
    if (Array.isArray(livroSumarios?.sessoes) && enrolledByNorm.size > 0) {
      livroSumarios.sessoes.forEach((sessao, idx) => {
        const discNorm = normalizeText(sessao.disciplina || sessao.modulo || '');
        const matchedMod = Array.from(enrolledByNorm.values()).find(
          (m) => normalizeText(m.cadeira) === discNorm || discNorm.includes(normalizeText(m.cadeira))
        );
        if (!matchedMod) return;
        const realizada = sessao.estado === 'realizada' || Boolean(sessao.sumario);
        records.push({
          id: `sum-${sessao.id || sessao._id || idx}`,
          criterio: 'sumario',
          titulo: sessao.tema || sessao.titulo || `Sessão ${sessao.numero_sessao || idx + 1}`,
          cadeira: matchedMod.cadeira,
          anoLetivo: extractCalendarYear(sessao.data) || matchedMod.anoLetivo,
          anoCurricular: matchedMod.anoCurricular,
          semestre: sessao.semestre ? formatSemesterLabel(sessao.semestre) : matchedMod.semestre,
          docente: sessao.docente_nome || matchedMod.docente || '',
          situacao: realizada ? 'concluida' : 'em_curso',
          detalheEstado: realizada ? 'Sumário registado' : 'Sessão pendente',
          descricao: sessao.sumario || sessao.observacoes || '',
          to: matchedMod.to ? `${matchedMod.to}?tab=matriz-sessoes` : null,
        });
      });
    }

    // 5. Trabalhos académicos, E-Portfólio e Aprendizagem Colaborativa do próprio estudante
    (portfolioItems || []).forEach((item) => {
      const est = normalizeText(item.estado || '');
      const sit =
        est === 'concluido' || est === 'aprovado' || est === 'validado'
          ? 'concluida'
          : est === 'rejeitado'
          ? 'reprovada'
          : 'em_curso';
      records.push({
        id: `work-${item.id || item._id}`,
        criterio: 'trabalho',
        titulo: item.titulo,
        cadeira: item.disciplina_modulo || item.tema_trabalho || '',
        anoLetivo: extractCalendarYear(item.ano_letivo || item.data_realizacao || item.data_criacao) || fallbackAnoLetivo,
        anoCurricular: item.ano_curricular ? formatCurricularYearLabel(item.ano_curricular) : '',
        semestre: item.semestre ? formatSemesterLabel(item.semestre) : '',
        docente: item.orientador || '',
        situacao: sit,
        detalheEstado: item.estado ? item.estado.replace(/_/g, ' ') : 'submetido',
        descricao: item.descricao || item.entidade_comunidade || '',
        to: '#e-portfolio-estudante',
      });
    });

    return records;
  }, [
    allEnrolledModules,
    curriculumYears,
    courseSalas,
    cursoInscrito,
    anoIngresso,
    salaContentsById,
    livroSumarios,
    desempenhoData,
    portfolioItems,
    student,
  ]);

  // Opções dinâmicas estritamente baseadas nos registos reais disponíveis do estudante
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
    (courseSalas || []).forEach((s) => {
      const y = extractCalendarYear(s.ano || s.dataInicio);
      if (y) yearSet.add(y);
    });
    if (desempenhoData?.tutoria?.ano_lectivo) {
      const y = extractCalendarYear(desempenhoData.tutoria.ano_lectivo);
      if (y) yearSet.add(y);
    }
    if (yearSet.size === 0) {
      yearSet.add(String(currentCalYear));
    }
    const anosLetivos = Array.from(yearSet).sort().reverse();

    const curYearsSet = new Set(
      [
        ...(curriculumYears || []).map((a) => formatCurricularYearLabel(a.ano || a.titulo)),
        ...academicRecords.map((r) => r.anoCurricular),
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
        ...academicRecords.map((r) => r.semestre),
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

    // Cadeiras dinâmicas filtradas pelo ano curricular / semestre seleccionados (ou todas do curso)
    const scopedByPeriod = academicRecords.filter((r) => {
      if (draftFilters.anoCurricular && r.anoCurricular && r.anoCurricular !== draftFilters.anoCurricular) {
        return false;
      }
      if (draftFilters.semestre && r.semestre && r.semestre !== draftFilters.semestre) {
        return false;
      }
      return true;
    });
    const sourceForCadeiras = scopedByPeriod.some((r) => r.cadeira) ? scopedByPeriod : academicRecords;
    const cadeiras = Array.from(new Set(sourceForCadeiras.map((r) => r.cadeira).filter(Boolean))).sort();

    const docentes = Array.from(new Set(academicRecords.map((r) => r.docente).filter(Boolean))).sort();

    // Apenas estados realmente suportados pelos registos do estudante
    const situacaoOrder = ['em_curso', 'concluida', 'aprovada', 'reprovada', 'em_atraso', 'nao_realizada'];
    const presentSituacoes = new Set(academicRecords.map((r) => r.situacao).filter(Boolean));
    const situacoes = situacaoOrder.filter((s) => presentSituacoes.has(s));

    const presentCriterios = Array.from(new Set(academicRecords.map((r) => r.criterio).filter(Boolean)));

    return { anosLetivos, anosCurriculares, semestres, cadeiras, docentes, situacoes, presentCriterios };
  }, [
    academicRecords,
    curriculumYears,
    courseSalas,
    totalAnosAcademicos,
    anoIngresso,
    student?.data_registo,
    student?.ano_curricular,
    student?.semestre_curricular,
    desempenhoData?.tutoria?.ano_lectivo,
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
      if (appliedFilters.situacao !== 'todas' && rec.situacao !== appliedFilters.situacao) return false;
      if (appliedFilters.criterio !== 'todos' && rec.criterio !== appliedFilters.criterio) return false;
      if (appliedFilters.docente && rec.docente !== appliedFilters.docente) return false;
      if (cadeiraNorm) {
        const cMatch = normalizeText(rec.cadeira);
        if (!cMatch.includes(cadeiraNorm)) return false;
      }
      if (kw) {
        const blob = normalizeText(
          `${rec.titulo} ${rec.cadeira} ${rec.codigo || ''} ${rec.docente} ${rec.descricao} ${rec.detalheEstado}`
        );
        if (!blob.includes(kw)) return false;
      }
      return true;
    });
  }, [academicRecords, appliedFilters]);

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

  const hasOverdueRecords = filterOptions.situacoes.includes('em_atraso');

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
              marginBottom: '0.4rem',
            }}
          >
            🔎 Pesquisa Académica Inteligente
          </span>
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
          {hasOverdueRecords && (
            <button
              type="button"
              className="btn btn-warning btn-sm"
              style={{ fontSize: '0.76rem', padding: '0.35rem 0.7rem' }}
              onClick={() => applyQuickPreset({ situacao: 'em_atraso' })}
            >
              ⚠️ Cadeiras em Atraso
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
          <div style={{ gridColumn: 'span 1' }}>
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

          {/* D. Cadeira / Disciplina (Dropdown Dinâmico) */}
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
              <option value="">Todas as cadeiras</option>
              {filterOptions.cadeiras.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* E. Situação da Cadeira */}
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

          {/* F. Outros critérios: Tipo */}
          {filterOptions.presentCriterios.length > 0 && (
            <div>
              <label htmlFor="acad-criterio" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                Tipo de Registo
              </label>
              <select
                id="acad-criterio"
                className="form-select"
                value={draftFilters.criterio}
                onChange={(e) => setDraftFilters((f) => ({ ...f, criterio: e.target.value }))}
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

          {/* F. Outros critérios: Docente */}
          {filterOptions.docentes.length > 0 && (
            <div>
              <label htmlFor="acad-docente" style={{ display: 'block', fontSize: '0.73rem', fontWeight: 700, color: '#475569', marginBottom: '0.25rem' }}>
                Docente / Orientador
              </label>
              <select
                id="acad-docente"
                className="form-select"
                value={draftFilters.docente}
                onChange={(e) => setDraftFilters((f) => ({ ...f, docente: e.target.value }))}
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
              Não foram encontrados resultados para os critérios seleccionados. Experimente limpar ou ajustar os filtros acima.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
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
                      padding: '0.9rem 1rem',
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
                      <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#0f172a' }}>{rec.titulo}</div>
                      {rec.cadeira && rec.cadeira !== rec.titulo && (
                        <div style={{ fontSize: '0.78rem', color: '#334155', marginTop: '0.15rem' }}>
                          📘 {rec.cadeira}
                        </div>
                      )}
                      <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '0.2rem' }}>
                        {[rec.anoLetivo, rec.anoCurricular, rec.semestre].filter(Boolean).join(' · ') || 'Período institucional'}
                      </div>
                      {rec.docente && (
                        <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '0.15rem' }}>
                          👨‍🏫 {rec.docente}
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
