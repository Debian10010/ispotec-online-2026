import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { getFileUrl } from '../services/api';

const LightboxContext = createContext({
  openLightbox: () => {},
  closeLightbox: () => {},
});

export function useLightbox() {
  return useContext(LightboxContext);
}

function normalizeImages(items) {
  if (!Array.isArray(items)) {
    if (typeof items === 'string' && items.trim()) {
      return [{ url: items.trim(), alt: 'Fotografia', caption: '' }];
    }
    if (items && items.url) {
      return [{
        url: items.url,
        alt: items.alt || items.legenda || items.nome || 'Fotografia',
        caption: items.legenda || items.caption || '',
      }];
    }
    return [];
  }

  return items
    .map((entry) => {
      if (typeof entry === 'string') {
        return { url: entry, alt: 'Fotografia', caption: '' };
      }
      if (entry && entry.url) {
        return {
          url: entry.url,
          alt: entry.alt || entry.legenda || entry.nome || 'Fotografia',
          caption: entry.legenda || entry.caption || '',
        };
      }
      return null;
    })
    .filter(Boolean);
}

export function LightboxProvider({ children }) {
  const [state, setState] = useState(null); // { images: [], index: 0 }
  const closeBtnRef = useRef(null);
  const previousFocusRef = useRef(null);
  const touchStartXRef = useRef(null);

  const openLightbox = useCallback((items, startIndex = 0) => {
    const normalized = normalizeImages(items);
    if (normalized.length === 0) return;
    previousFocusRef.current = document.activeElement;
    const safeIdx = Math.max(0, Math.min(startIndex, normalized.length - 1));
    setState({ images: normalized, index: safeIdx });
  }, []);

  const closeLightbox = useCallback(() => {
    setState(null);
  }, []);

  const goPrev = useCallback(() => {
    setState((prev) => {
      if (!prev || prev.images.length <= 1) return prev;
      return {
        ...prev,
        index: prev.index > 0 ? prev.index - 1 : prev.images.length - 1,
      };
    });
  }, []);

  const goNext = useCallback(() => {
    setState((prev) => {
      if (!prev || prev.images.length <= 1) return prev;
      return {
        ...prev,
        index: prev.index < prev.images.length - 1 ? prev.index + 1 : 0,
      };
    });
  }, []);

  // Body scroll lock & keyboard accessibility
  useEffect(() => {
    if (!state) {
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
      return undefined;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 30);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [state, closeLightbox, goPrev, goNext]);

  const handleTouchStart = (e) => {
    if (e.touches && e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null || !e.changedTouches || e.changedTouches.length === 0) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) < 45) return;
    if (deltaX > 0) goPrev();
    else goNext();
  };

  const current = state ? state.images[state.index] || state.images[0] : null;
  const fullSrc = current
    ? (current.url.startsWith('http') || current.url.startsWith('data:') || current.url.startsWith('/')
      ? (current.url.startsWith('/uploads/') ? getFileUrl(current.url) : current.url)
      : getFileUrl(current.url))
    : '';

  return (
    <LightboxContext.Provider value={{ openLightbox, closeLightbox }}>
      {children}

      {state && current && (
        <div
          className="isp-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Visualizador de imagens em ecrã inteiro"
          onClick={closeLightbox}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Top Bar */}
          <div className="isp-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
            <span className="isp-lightbox-counter">
              {state.images.length > 1
                ? `${state.index + 1} / ${state.images.length}`
                : '1 / 1 · Visualização'}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              className="isp-lightbox-close"
              onClick={closeLightbox}
              aria-label="Fechar visualizador de imagens"
              title="Fechar (ESC)"
            >
              ✕
            </button>
          </div>

          {/* Stage */}
          <div className="isp-lightbox-stage" onClick={(e) => e.stopPropagation()}>
            {state.images.length > 1 && (
              <button
                type="button"
                className="isp-lightbox-nav prev"
                onClick={goPrev}
                aria-label="Imagem anterior"
                title="Anterior (Seta Esquerda)"
              >
                ◀
              </button>
            )}

            <img
              src={fullSrc}
              alt={current.alt || 'Imagem ampliada'}
              className="isp-lightbox-img"
              draggable={false}
            />

            {state.images.length > 1 && (
              <button
                type="button"
                className="isp-lightbox-nav next"
                onClick={goNext}
                aria-label="Próxima imagem"
                title="Seguinte (Seta Direita)"
              >
                ▶
              </button>
            )}
          </div>

          {/* Caption & Thumbnails */}
          <div onClick={(e) => e.stopPropagation()}>
            {current.caption && (
              <div className="isp-lightbox-bottom">{current.caption}</div>
            )}

            {state.images.length > 1 && (
              <div className="isp-lightbox-thumbs">
                {state.images.map((img, idx) => {
                  const thumbSrc = img.url.startsWith('/uploads/')
                    ? getFileUrl(img.url)
                    : img.url.startsWith('http') || img.url.startsWith('/') || img.url.startsWith('data:')
                      ? img.url
                      : getFileUrl(img.url);
                  return (
                    <button
                      key={`${img.url}-${idx}`}
                      type="button"
                      className={`isp-lightbox-thumb-btn ${idx === state.index ? 'active' : ''}`}
                      onClick={() => setState((prev) => (prev ? { ...prev, index: idx } : prev))}
                      aria-label={`Ver imagem ${idx + 1}`}
                    >
                      <img
                        src={thumbSrc}
                        alt=""
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </LightboxContext.Provider>
  );
}
