import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';

/**
 * Check user's prefers-reduced-motion media query safely.
 */
export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Check whether current pointer supports hover & fine pointing (disabled on touch).
 */
function supportsMagneticHover() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion();
}

/* ==========================================================================
   1. SCROLL REVEAL OBSERVER (Declarative Component + Global Attribute Observer)
   ========================================================================== */

export function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  repeat = true,
  as: Tag = 'div',
  className = '',
  style = {},
  ...rest
}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) {
      setIsVisible(true);
      return undefined;
    }

    if (typeof window.IntersectionObserver !== 'function') {
      setIsVisible(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setIsVisible(true);
      if (!repeat) return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
            setIsVisible(true);
            if (!repeat) observer.unobserve(entry.target);
          } else if (repeat && entry.boundingClientRect.top > window.innerHeight) {
            setIsVisible(false);
          }
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -24px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [repeat]);

  return (
    <Tag
      ref={ref}
      data-reveal={variant}
      className={`${className} ${isVisible ? 'is-visible' : ''}`.trim()}
      style={{ ...style, '--reveal-delay': `${delay}ms` }}
      {...rest}
    >
      {children}
    </Tag>
  );
}

/**
 * Progressive word-by-word animated text reveal (accessible to screen readers).
 */
export function TextReveal({
  text,
  as: Tag = 'h2',
  delay = 0,
  repeat = true,
  className = '',
  style = {},
}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(() => prefersReducedMotion());

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
      setIsVisible(true);
      return undefined;
    }

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      setIsVisible(true);
      if (!repeat) return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
            setIsVisible(true);
            if (!repeat) observer.unobserve(entry.target);
          } else if (repeat && entry.boundingClientRect.top > window.innerHeight) {
            setIsVisible(false);
          }
        });
      },
      { threshold: 0.05, rootMargin: '0px 0px -20px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [repeat]);

  const words = String(text || '').split(/\s+/).filter(Boolean);

  return (
    <Tag
      ref={ref}
      data-reveal="text-reveal"
      className={`text-reveal-root ${className} ${isVisible ? 'is-visible' : ''}`.trim()}
      style={{ ...style, '--reveal-delay': `${delay}ms` }}
      aria-label={text}
    >
      {words.map((word, idx) => (
        <React.Fragment key={`${word}-${idx}`}>
          <span className="text-reveal-word-wrap" aria-hidden="true">
            <span className="text-reveal-word" style={{ '--word-index': idx }}>
              {word}
            </span>
          </span>
          {idx < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </Tag>
  );
}

/**
 * Global hook observing any [data-reveal] element mounted by any page/route
 * that isn't managed by <ScrollReveal /> directly (including async-loaded DOM nodes).
 */
export function useGlobalScrollRevealObserver(routeKey) {
  useEffect(() => {
    const root = document.getElementById('main-content') || document.body;
    if (!root) return undefined;

    const observed = new WeakSet();
    let io = null;

    const checkAndRegister = (el) => {
      if (!el || el.nodeType !== 1) return;
      if (el.getAttribute('data-reveal-managed') === 'global') {
        if (prefersReducedMotion() || typeof window.IntersectionObserver !== 'function') {
          el.classList.add('is-visible');
          return;
        }
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.96) {
          el.classList.add('is-visible');
        }
        if (!observed.has(el) && io) {
          observed.add(el);
          io.observe(el);
        }
      }
      el.querySelectorAll?.('[data-reveal][data-reveal-managed="global"]').forEach(checkAndRegister);
    };

    if (!prefersReducedMotion() && typeof window.IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            const target = entry.target;
            const once = target.getAttribute('data-reveal-once') === 'true';
            if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
              target.classList.add('is-visible');
              if (once && io) io.unobserve(target);
            } else if (!once && entry.boundingClientRect.top > window.innerHeight) {
              target.classList.remove('is-visible');
            }
          });
        },
        { threshold: 0.05, rootMargin: '0px 0px -24px 0px' }
      );
    }

    root.querySelectorAll('[data-reveal][data-reveal-managed="global"]').forEach(checkAndRegister);

    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) checkAndRegister(node);
        });
      });
    });

    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      if (io) io.disconnect();
    };
  }, [routeKey]);
}

/* ==========================================================================
   2. MAGNETIC BUTTON HOOK & COMPONENT
   ========================================================================== */

export function useMagneticEffect({ strength = 0.28, maxOffset = 10, scale = 1.04 } = {}) {
  const ref = useRef(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !supportsMagneticHover()) return undefined;

    const reset = () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      el.classList.remove('is-magnetized');
      el.style.setProperty('--mag-x', '0px');
      el.style.setProperty('--mag-y', '0px');
      el.style.setProperty('--mag-scale', '1');
    };

    const handlePointerMove = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      const tx = Math.max(-maxOffset, Math.min(maxOffset, relX * strength));
      const ty = Math.max(-maxOffset, Math.min(maxOffset, relY * strength));

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.classList.add('is-magnetized');
        el.style.setProperty('--mag-x', `${tx.toFixed(2)}px`);
        el.style.setProperty('--mag-y', `${ty.toFixed(2)}px`);
        el.style.setProperty('--mag-scale', String(scale));
      });
    };

    el.addEventListener('pointermove', handlePointerMove, { passive: true });
    el.addEventListener('pointerleave', reset);
    el.addEventListener('blur', reset);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerleave', reset);
      el.removeEventListener('blur', reset);
    };
  }, [strength, maxOffset, scale]);

  return ref;
}

export function MagneticButton({
  as = 'button',
  children,
  className = '',
  strength = 0.26,
  maxOffset = 9,
  scale = 1.035,
  ...rest
}) {
  const magneticRef = useMagneticEffect({ strength, maxOffset, scale });

  if (as === 'link' || as === Link) {
    return (
      <Link ref={magneticRef} className={`magnetic-btn ${className}`.trim()} {...rest}>
        {children}
      </Link>
    );
  }

  const Tag = as;
  return (
    <Tag ref={magneticRef} className={`magnetic-btn ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}

/* ==========================================================================
   3. SCROLL PROGRESS BAR
   ========================================================================== */

export function ScrollProgressBar() {
  const barRef = useRef(null);

  useEffect(() => {
    let rafId = null;

    const updateProgress = () => {
      rafId = null;
      const bar = barRef.current;
      if (!bar) return;

      const docEl = document.documentElement;
      const scrollTop = window.scrollY || docEl.scrollTop || 0;
      const scrollable = Math.max(0, docEl.scrollHeight - window.innerHeight);
      const ratio = scrollable > 0 ? Math.min(1, Math.max(0, scrollTop / scrollable)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };

    const onScrollOrResize = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  return (
    <div className="scroll-progress-track" aria-hidden="true">
      <div ref={barRef} className="scroll-progress-bar" />
    </div>
  );
}

/* ==========================================================================
   4. BACK TO TOP BUTTON
   ========================================================================== */

export function BackToTop({ threshold = 320 }) {
  const [visible, setVisible] = useState(false);
  const magneticRef = useMagneticEffect({ strength: 0.3, maxOffset: 8, scale: 1.07 });

  useEffect(() => {
    let rafId = null;

    const checkScroll = () => {
      rafId = null;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      setVisible(y > threshold);
    };

    const onScroll = () => {
      if (rafId === null) {
        rafId = requestAnimationFrame(checkScroll);
      }
    };

    checkScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, [threshold]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, []);

  return (
    <button
      ref={magneticRef}
      type="button"
      onClick={scrollToTop}
      className={`back-to-top-btn magnetic-btn ${visible ? 'is-visible' : ''}`.trim()}
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      tabIndex={visible ? 0 : -1}
      aria-hidden={!visible}
    >
      <span className="back-to-top-arrow" aria-hidden="true">↑</span>
    </button>
  );
}

/* ==========================================================================
   5. PAGE TRANSITION + SCROLL RESTORATION
   ========================================================================== */

export function PageTransition({ routeKey, hash, children }) {
  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace(/^#/, ''));
      if (target) {
        target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [routeKey, hash]);

  return (
    <div key={routeKey} className="page-transition-stage">
      {children}
    </div>
  );
}

/* ==========================================================================
   6. ANIMATED DROPDOWN WRAPPER
   Supports click toggle, desktop hover with grace delay, ESC, outside click
   ========================================================================== */

export function AnimatedDropdown({
  isOpen,
  onOpenChange,
  enableHover = false,
  hoverDelay = 160,
  containerClassName = '',
  children,
  trigger,
  menu,
}) {
  const containerRef = useRef(null);
  const closeTimerRef = useRef(null);

  const clearTimer = () => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onOpenChange(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        onOpenChange(false);
      }
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onOpenChange]);

  useEffect(() => () => clearTimer(), []);

  const handleMouseEnter = () => {
    if (!enableHover || !supportsMagneticHover()) return;
    clearTimer();
    onOpenChange(true);
  };

  const handleMouseLeave = () => {
    if (!enableHover || !supportsMagneticHover()) return;
    clearTimer();
    closeTimerRef.current = window.setTimeout(() => {
      onOpenChange(false);
    }, hoverDelay);
  };

  return (
    <div
      ref={containerRef}
      className={containerClassName}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {trigger}
      {isOpen && menu}
      {children}
    </div>
  );
}
