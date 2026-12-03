import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { CURSOS_IFOPTEC } from '../services/homeschoolService';

export const INSTITUTIONS_DATA = {
  ispotec: {
    id: 'ispotec',
    name: 'ISPOTEC Online',
    shortName: 'ISPOTEC',
    fullName: 'Instituto Superior Politécnico e de Tecnologias',
    level: 'Ensino Superior Politécnico',
    tagline: 'Plataforma de aprendizagem colaborativa e gestão académica',
    slogan: 'Inovação, Ciência e Excelência no Ensino Superior',
    badge: '🎓 Ensino Superior',
    logo: '/assets/img/logo-ispotec.png',
    homeUrl: '/',
    primaryColor: '#0055a4',
    secondaryColor: '#003366',
    accentColor: '#10b981',
    gradient: 'linear-gradient(135deg, #0055a4 0%, #003366 50%, #004080 100%)',
    contacts: {
      phones: ['878787442', '877906666', '873045610'],
      whatsapp: '258878787442',
      email: 'ispotec.politecnica@gmail.com',
      locations: ['Moçambique']
    }
  },
  ifoptec: {
    id: 'ifoptec',
    name: 'IFOPTEC Online',
    shortName: 'IFOPTEC',
    fullName: 'Instituto de Formação Politécnica e de Tecnologias',
    level: 'Ensino Técnico Médio & Curta Duração',
    tagline: 'Formar • Inovar • Transformar — O seu futuro começa aqui!',
    slogan: 'Qualificação Hoje, Mais Oportunidades Amanhã!',
    badge: '🏥 Ensino Médio & Saúde',
    logo: '/assets/img/logo-ifoptec.png',
    homeUrl: '/ifoptec',
    primaryColor: '#02529c',
    secondaryColor: '#002f5e',
    accentColor: '#0ea5e9',
    gradient: 'linear-gradient(135deg, #02529c 0%, #002f5e 50%, #0b63b6 100%)',
    contacts: {
      phones: ['840726974', '870726974', '869700700'],
      whatsapp: '258840726974',
      email: 'ifoptec.politecnica@gmail.com',
      locations: [
        { nome: 'Polo Matola-Rio', endereco: 'Rua da Mozal' },
        { nome: 'Polo Marracuene', endereco: 'Rua da Facim — Edifício Tanga | Ricatla' }
      ]
    }
  }
};

const InstitutionContext = createContext(null);

const IFOPTEC_COURSE_SET = new Set(CURSOS_IFOPTEC.map((c) => c.toLowerCase().trim()));

function resolveUserInstitutionId(user) {
  if (!user) return null;
  const explicitId = String(user.instituicao_id || '').toLowerCase().trim();
  const instName = String(user.instituicao_nome || '').toLowerCase();
  const cursoPrincipal = String(user.curso || '').toLowerCase().trim();
  const cursosAssoc = Array.isArray(user.cursos_associados)
    ? user.cursos_associados.map((c) => String(c || '').toLowerCase().trim())
    : [];
  const nivel = String(user.nivel_academico || '').toLowerCase().trim();

  if (
    explicitId === 'ifoptec' ||
    instName.includes('ifoptec') ||
    IFOPTEC_COURSE_SET.has(cursoPrincipal) ||
    cursosAssoc.some((c) => IFOPTEC_COURSE_SET.has(c)) ||
    nivel === 'tecnico_medio' ||
    nivel === 'curta_duracao'
  ) {
    return 'ifoptec';
  }
  return 'ispotec';
}

export function InstitutionProvider({ children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, isEstudante } = useAuth();

  // Estudantes autenticados ficam exclusivamente vinculados à instituição da sua matrícula
  const isLockedInstitution = Boolean(isAuthenticated && isEstudante);
  const lockedInstitutionId = useMemo(
    () => (isLockedInstitution ? resolveUserInstitutionId(user) : null),
    [isLockedInstitution, user]
  );

  // Detect institution from route or saved preference
  const isIfoptecRoute = location.pathname.startsWith('/ifoptec');

  const [activeId, setActiveId] = useState(() => {
    if (isIfoptecRoute) return 'ifoptec';
    try {
      const saved = localStorage.getItem('ispotec_active_institution');
      if (saved && INSTITUTIONS_DATA[saved]) return saved;
    } catch (_) {}
    return 'ispotec';
  });

  // Synchronize activeId when student institution is locked or route changes
  useEffect(() => {
    if (isLockedInstitution && lockedInstitutionId) {
      if (activeId !== lockedInstitutionId) {
        setActiveId(lockedInstitutionId);
      }
      try {
        localStorage.setItem('ispotec_active_institution', lockedInstitutionId);
      } catch (_) {}

      // Prevent locked students from crossing between /ifoptec/* and ISPOTEC-only entry routes
      if (lockedInstitutionId === 'ispotec' && isIfoptecRoute) {
        if (location.pathname.startsWith('/ifoptec/feed')) navigate('/dashboard/feed', { replace: true });
        else if (location.pathname.startsWith('/ifoptec/chat-global')) navigate('/dashboard/chat-global', { replace: true });
        else if (location.pathname.startsWith('/ifoptec/homeschool') || location.pathname.startsWith('/ifoptec/ava')) navigate('/homeschool', { replace: true });
        else if (location.pathname.startsWith('/ifoptec/ensino')) navigate('/ensino', { replace: true });
        else if (location.pathname.startsWith('/ifoptec/chatbot')) navigate('/chatbot', { replace: true });
        else navigate('/dashboard', { replace: true });
      } else if (lockedInstitutionId === 'ifoptec' && (location.pathname === '/' || location.pathname === '/dashboard')) {
        navigate('/ifoptec/dashboard', { replace: true });
      }
      return;
    }

    if (isIfoptecRoute && activeId !== 'ifoptec') {
      setActiveId('ifoptec');
      try {
        localStorage.setItem('ispotec_active_institution', 'ifoptec');
      } catch (_) {}
    } else if (location.pathname === '/' && activeId === 'ifoptec' && !localStorage.getItem('ispotec_active_institution')) {
      setActiveId('ispotec');
    }
  }, [location.pathname, isIfoptecRoute, isLockedInstitution, lockedInstitutionId, activeId, navigate]);

  const switchInstitution = (institutionId) => {
    if (isLockedInstitution) {
      return;
    }
    const validId = INSTITUTIONS_DATA[institutionId] ? institutionId : 'ispotec';
    setActiveId(validId);
    try {
      localStorage.setItem('ispotec_active_institution', validId);
    } catch (_) {}

    if (validId === 'ifoptec') {
      if (location.pathname.startsWith('/dashboard/feed')) {
        navigate('/ifoptec/feed');
      } else if (location.pathname.startsWith('/dashboard/chat-global')) {
        navigate('/ifoptec/chat-global');
      } else if (location.pathname.startsWith('/dashboard')) {
        navigate('/ifoptec/dashboard');
      } else if (location.pathname.startsWith('/homeschool') || location.pathname.startsWith('/ava')) {
        navigate('/ifoptec/homeschool');
      } else if (location.pathname.startsWith('/ensino')) {
        navigate('/ifoptec/ensino');
      } else if (location.pathname.startsWith('/chatbot')) {
        navigate('/ifoptec/chatbot');
      } else if (location.pathname.startsWith('/auth/login')) {
        navigate('/ifoptec/auth/login');
      } else if (location.pathname.startsWith('/auth/register')) {
        navigate('/ifoptec/auth/register');
      } else if (!location.pathname.startsWith('/ifoptec')) {
        navigate('/ifoptec');
      }
    } else {
      if (location.pathname.startsWith('/ifoptec/feed')) {
        navigate('/dashboard/feed');
      } else if (location.pathname.startsWith('/ifoptec/chat-global')) {
        navigate('/dashboard/chat-global');
      } else if (location.pathname.startsWith('/ifoptec/dashboard')) {
        navigate('/dashboard');
      } else if (location.pathname.startsWith('/ifoptec/homeschool') || location.pathname.startsWith('/ifoptec/ava')) {
        navigate('/homeschool');
      } else if (location.pathname.startsWith('/ifoptec/ensino')) {
        navigate('/ensino');
      } else if (location.pathname.startsWith('/ifoptec/chatbot')) {
        navigate('/chatbot');
      } else if (location.pathname.startsWith('/ifoptec/auth/login')) {
        navigate('/auth/login');
      } else if (location.pathname.startsWith('/ifoptec/auth/register')) {
        navigate('/auth/register');
      } else if (location.pathname.startsWith('/ifoptec')) {
        navigate('/');
      }
    }
  };

  const effectiveId = isLockedInstitution && lockedInstitutionId ? lockedInstitutionId : activeId;

  const institution = useMemo(() => {
    return INSTITUTIONS_DATA[effectiveId] || INSTITUTIONS_DATA.ispotec;
  }, [effectiveId]);

  const effectiveIsIfoptec = isLockedInstitution
    ? effectiveId === 'ifoptec'
    : (effectiveId === 'ifoptec' || isIfoptecRoute);

  const value = {
    institution,
    activeId: effectiveId,
    isIfoptec: effectiveIsIfoptec,
    isIspotec: !effectiveIsIfoptec,
    isLockedInstitution,
    switchInstitution,
    availableInstitutions: isLockedInstitution
      ? [INSTITUTIONS_DATA[effectiveId] || INSTITUTIONS_DATA.ispotec]
      : Object.values(INSTITUTIONS_DATA)
  };

  return (
    <InstitutionContext.Provider value={value}>
      {children}
    </InstitutionContext.Provider>
  );
}

export function useInstitution() {
  const context = useContext(InstitutionContext);
  if (!context) {
    throw new Error('useInstitution must be used within an InstitutionProvider');
  }
  return context;
}
