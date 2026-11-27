/**
 * Calendário Académico Institucional 2026
 * Instituto Superior Politécnico de Tecnologias (ISPOTEC)
 *
 * Fonte: Calendário Académico Institucional 2026 — Documento oficial ISPOTEC.
 *
 * Para actualizar para o ano seguinte, substitua os dados abaixo mantendo
 * a mesma estrutura: { ano, semestres, meses[], actividades[] por mês }.
 */

export const CALENDARIO_ANO = 2026;

export const DESTAQUES_ACADEMICOS = [
  {
    id: 'preparacao',
    icone: '📋',
    titulo: 'Preparação do Ano Lectivo',
    data: '5 a 16 de janeiro',
    tipo: 'institucional',
    cor: '#0055a4',
    corFundo: '#dbeafe',
  },
  {
    id: 'matriculas',
    icone: '📝',
    titulo: 'Renovação de Matrículas e Inscrições',
    data: 'Até 25 de janeiro',
    tipo: 'inscricao',
    cor: '#7c3aed',
    corFundo: '#ede9fe',
  },
  {
    id: 'abertura',
    icone: '🎓',
    titulo: 'Abertura Oficial do Ano Lectivo 2026',
    data: 'Fevereiro de 2026',
    tipo: 'marco',
    cor: '#059669',
    corFundo: '#d1fae5',
  },
  {
    id: 'segundo_trimestre',
    icone: '📅',
    titulo: 'Início das Aulas — 2.º Trimestre',
    data: '4 de maio',
    tipo: 'aulas',
    cor: '#0284c7',
    corFundo: '#e0f2fe',
  },
  {
    id: 'segundo_semestre',
    icone: '📚',
    titulo: 'Início das Aulas — 2.º Semestre',
    data: '3 de agosto',
    tipo: 'aulas',
    cor: '#d97706',
    corFundo: '#fef3c7',
  },
  {
    id: 'exames_normais_set',
    icone: '✍️',
    titulo: 'Exames Normais',
    data: '28 de setembro a 2 de outubro',
    tipo: 'avaliacao',
    cor: '#dc2626',
    corFundo: '#fee2e2',
  },
  {
    id: 'exames_recorrencia_out',
    icone: '🔁',
    titulo: 'Exames de Recorrência',
    data: '6 a 9 de outubro',
    tipo: 'avaliacao',
    cor: '#dc2626',
    corFundo: '#fee2e2',
  },
  {
    id: 'exames_normais_dez',
    icone: '✍️',
    titulo: 'Semana de Exames Normais',
    data: '1 a 4 de dezembro',
    tipo: 'avaliacao',
    cor: '#dc2626',
    corFundo: '#fee2e2',
  },
  {
    id: 'exames_recorrencia_dez',
    icone: '🔁',
    titulo: 'Semana de Exames de Recorrência',
    data: '7 a 11 de dezembro',
    tipo: 'avaliacao',
    cor: '#dc2626',
    corFundo: '#fee2e2',
  },
  {
    id: 'inscricoes_2027',
    icone: '📌',
    titulo: 'Abertura das Inscrições para 2027',
    data: '21 de dezembro',
    tipo: 'inscricao',
    cor: '#7c3aed',
    corFundo: '#ede9fe',
  },
  {
    id: 'encerramento',
    icone: '🏁',
    titulo: 'Encerramento do Ano Académico',
    data: '31 de dezembro',
    tipo: 'institucional',
    cor: '#374151',
    corFundo: '#f3f4f6',
  },
];

/**
 * Calendário completo organizado por mês e semestre.
 * Baseado no Calendário Académico Institucional 2026 do ISPOTEC.
 */
export const CALENDARIO_MESES = [
  {
    mes: 'Janeiro',
    numero: 1,
    semestre: 1,
    descricaoMes: 'Preparação do ano lectivo, renovação de matrículas e planificação institucional',
    actividades: [
      { n: 1, actividade: 'Preparação do Calendário Académico Institucional 2026', data: '5 a 9 de janeiro' },
      { n: 2, actividade: 'Preparação e distribuição do serviço docente', data: '5 a 16 de janeiro' },
      { n: 3, actividade: 'Renovação de matrículas e inscrições de estudantes em continuação', data: 'Até 25 de janeiro' },
      { n: 4, actividade: 'Preparação e distribuição de horários lectivos', data: '12 a 23 de janeiro' },
      { n: 5, actividade: 'Recepção e integração de novos estudantes (Praxe Académica)', data: '26 a 30 de janeiro' },
    ],
  },
  {
    mes: 'Fevereiro',
    numero: 2,
    semestre: 1,
    descricaoMes: 'Abertura oficial do ano lectivo e início das actividades académicas',
    actividades: [
      { n: 6, actividade: 'Abertura oficial do ano lectivo 2026', data: 'Fevereiro de 2026' },
      { n: 7, actividade: 'Início das aulas do 1.º semestre', data: '2 de fevereiro' },
      { n: 8, actividade: 'Seminário de boas-vindas e orientação académica', data: '2 a 6 de fevereiro' },
      { n: 9, actividade: 'Constituição dos órgãos académicos (associações de estudantes)', data: 'Fevereiro' },
    ],
  },
  {
    mes: 'Março',
    numero: 3,
    semestre: 1,
    descricaoMes: 'Actividades académicas, científicas e comunitárias do 1.º semestre',
    actividades: [
      { n: 10, actividade: 'Actividades académicas e aulas regulares', data: 'Março' },
      { n: 11, actividade: 'Jornadas científicas e seminários departamentais', data: 'Março' },
      { n: 12, actividade: 'Actividades de extensão e serviço à comunidade', data: 'Março' },
      { n: 13, actividade: 'Avaliação contínua — 1.ª frequência', data: '23 a 27 de março' },
    ],
  },
  {
    mes: 'Abril',
    numero: 4,
    semestre: 1,
    descricaoMes: 'Avaliações intercalares, jornadas académicas e actividades institucionais',
    actividades: [
      { n: 14, actividade: 'Avaliações intercalares do 1.º semestre', data: 'Abril' },
      { n: 15, actividade: 'Jornadas Académicas e Científicas ISPOTEC', data: 'Abril' },
      { n: 16, actividade: 'Actividades comunitárias e de extensão universitária', data: 'Abril' },
      { n: 17, actividade: 'Avaliação contínua — 2.ª frequência', data: '20 a 24 de abril' },
      { n: 18, actividade: 'Encerramento do 1.º trimestre', data: 'Fim de abril' },
    ],
  },
  {
    mes: 'Maio',
    numero: 5,
    semestre: 1,
    descricaoMes: 'Início do 2.º trimestre e prosseguimento do 1.º semestre',
    actividades: [
      { n: 19, actividade: 'Início das aulas do 2.º trimestre', data: '4 de maio' },
      { n: 20, actividade: 'Continuação das actividades académicas do 1.º semestre', data: 'Maio' },
      { n: 21, actividade: 'Seminários pedagógicos e formação contínua', data: 'Maio' },
      { n: 22, actividade: 'Avaliação contínua do 2.º trimestre', data: '25 a 29 de maio' },
    ],
  },
  {
    mes: 'Junho',
    numero: 6,
    semestre: 1,
    descricaoMes: 'Actividades científicas, pedagógicas e comunitárias',
    actividades: [
      { n: 23, actividade: 'Actividades científicas e pedagógicas', data: 'Junho' },
      { n: 24, actividade: 'Avaliação do 1.º semestre — Exames normais', data: 'Junho' },
      { n: 25, actividade: 'Actividades de extensão comunitária', data: 'Junho' },
      { n: 26, actividade: 'Avaliação do 1.º semestre — Exames de recorrência', data: 'Fim de junho' },
    ],
  },
  {
    mes: 'Julho',
    numero: 7,
    semestre: 1,
    descricaoMes: 'Actividades de formação, estágios e preparação do 2.º semestre',
    actividades: [
      { n: 27, actividade: 'Período de estágios curriculares e práticas profissionais', data: 'Julho' },
      { n: 28, actividade: 'Preparação e planificação do 2.º semestre', data: 'Julho' },
      { n: 29, actividade: 'Actividades de formação e actualização docente', data: 'Julho' },
      { n: 30, actividade: 'Preparação de horários do 2.º semestre', data: 'Julho' },
    ],
  },
  {
    mes: 'Agosto',
    numero: 8,
    semestre: 2,
    descricaoMes: 'Início do 2.º semestre e arranque das actividades académicas',
    actividades: [
      { n: 31, actividade: 'Início das aulas do 2.º semestre', data: '3 de agosto' },
      { n: 32, actividade: 'Seminário de início do 2.º semestre', data: '3 a 7 de agosto' },
      { n: 33, actividade: 'Actividades académicas regulares', data: 'Agosto' },
      { n: 34, actividade: 'Recepção de novos ingressantes do 2.º semestre', data: 'Agosto' },
    ],
  },
  {
    mes: 'Setembro',
    numero: 9,
    semestre: 2,
    descricaoMes: 'Actividades académicas e exames normais do 1.º trimestre do 2.º semestre',
    actividades: [
      { n: 35, actividade: 'Continuação das actividades académicas do 2.º semestre', data: 'Setembro' },
      { n: 36, actividade: 'Avaliações intercalares do 2.º semestre', data: 'Setembro' },
      { n: 37, actividade: 'Jornadas científicas e académicas', data: 'Setembro' },
      { n: 38, actividade: 'Exames normais do 2.º semestre — 1.º trimestre', data: '28 de setembro a 2 de outubro' },
    ],
  },
  {
    mes: 'Outubro',
    numero: 10,
    semestre: 2,
    descricaoMes: 'Exames de recorrência e prosseguimento das actividades do 2.º semestre',
    actividades: [
      { n: 39, actividade: 'Exames de recorrência do 2.º semestre — 1.º trimestre', data: '6 a 9 de outubro' },
      { n: 40, actividade: 'Continuação das actividades académicas', data: 'Outubro' },
      { n: 41, actividade: 'Actividades institucionais e comunitárias', data: 'Outubro' },
      { n: 42, actividade: 'Avaliação contínua do 2.º trimestre do 2.º semestre', data: 'Outubro' },
    ],
  },
  {
    mes: 'Novembro',
    numero: 11,
    semestre: 2,
    descricaoMes: 'Actividades científicas, comunitárias e preparação dos exames finais',
    actividades: [
      { n: 43, actividade: 'Actividades científicas e académicas do 2.º semestre', data: 'Novembro' },
      { n: 44, actividade: 'Jornadas e seminários de encerramento do semestre', data: 'Novembro' },
      { n: 45, actividade: 'Actividades de extensão e serviço comunitário', data: 'Novembro' },
      { n: 46, actividade: 'Avaliação contínua — última frequência do 2.º semestre', data: 'Novembro' },
    ],
  },
  {
    mes: 'Dezembro',
    numero: 12,
    semestre: 2,
    descricaoMes: 'Exames finais, encerramento do ano académico e abertura das inscrições para 2027',
    actividades: [
      { n: 47, actividade: 'Semana de exames normais do 2.º semestre', data: '1 a 4 de dezembro' },
      { n: 48, actividade: 'Semana de exames de recorrência do 2.º semestre', data: '7 a 11 de dezembro' },
      { n: 49, actividade: 'Lançamento das notas e resultados finais', data: '12 a 18 de dezembro' },
      { n: 50, actividade: 'Abertura das inscrições para o ano lectivo 2027', data: '21 de dezembro' },
      { n: 51, actividade: 'Cerimónia de encerramento do ano académico 2026', data: '29 de dezembro' },
      { n: 52, actividade: 'Encerramento oficial do ano académico 2026', data: '31 de dezembro' },
    ],
  },
];

export default {
  ano: CALENDARIO_ANO,
  destaques: DESTAQUES_ACADEMICOS,
  meses: CALENDARIO_MESES,
};
