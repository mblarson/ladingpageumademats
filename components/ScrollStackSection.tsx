import React, { forwardRef, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

interface CoveredDepthLayerProps {
  children: React.ReactNode;
  targetRef: React.RefObject<HTMLElement | null>;
}

const CoveredDepthLayer: React.FC<CoveredDepthLayerProps> = ({ children, targetRef }) => {
  const { scrollYProgress } = useScroll({
    target: targetRef,
    offset: ['start end', 'start start'],
  });

  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, 0.45]);

  return (
    <motion.div
      style={{ scale, opacity, willChange: 'transform, opacity' }}
      className="w-full h-full origin-center flex-1 flex flex-col"
    >
      {children}
    </motion.div>
  );
};

interface ScrollStackSectionProps {
  children: React.ReactNode;
  zIndex: number;
  coveredByRef?: React.RefObject<HTMLElement | null>;
  isOverlapping?: boolean;
  className?: string;
}

export const ScrollStackSection = forwardRef<HTMLDivElement, ScrollStackSectionProps>(
  ({ children, zIndex, coveredByRef, isOverlapping = true, className = '' }, forwardedRef) => {
    const localRef = useRef<HTMLDivElement>(null);
    const shouldReduceMotion = useReducedMotion();
    const [stickyTop, setStickyTop] = useState(0);
    const [isTargetReady, setIsTargetReady] = useState(false);

    const setRefs = (node: HTMLDivElement | null) => {
      localRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    };

    useEffect(() => {
      if (!coveredByRef) {
        setIsTargetReady(false);
        return;
      }
      if (coveredByRef.current) {
        setIsTargetReady(true);
      }
    }, [coveredByRef]);

    useEffect(() => {
      const el = localRef.current;
      if (!el || typeof window === 'undefined') return;

      const updateStickyTop = () => {
        const height = el.getBoundingClientRect().height;
        const viewportH = window.innerHeight;
        // Seções menores ou iguais à viewport fixam no topo (0px).
        // Seções mais altas rolam todo o conteúdo antes de fixar na base para serem sobrepostas.
        const nextTop = height > viewportH ? Math.round(viewportH - height) : 0;
        setStickyTop((prev) => (prev !== nextTop ? nextTop : prev));
      };

      updateStickyTop();
      const resizeObserver = new ResizeObserver(updateStickyTop);
      resizeObserver.observe(el);
      window.addEventListener('resize', updateStickyTop);

      return () => {
        resizeObserver.disconnect();
        window.removeEventListener('resize', updateStickyTop);
      };
    }, []);

    const shouldAnimateDepth = Boolean(coveredByRef && isTargetReady && !shouldReduceMotion);

    return (
      <div
        ref={setRefs}
        style={{
          zIndex,
          top: `${stickyTop}px`,
        }}
        className={`sticky w-full min-h-[100dvh] flex flex-col ${
          isOverlapping
            ? 'rounded-t-[24px] md:rounded-t-[36px] overflow-hidden shadow-[0_-24px_60px_rgba(0,0,0,0.55)]'
            : 'overflow-hidden'
        } ${className}`}
      >
        {shouldAnimateDepth && coveredByRef ? (
          <CoveredDepthLayer targetRef={coveredByRef}>
            {children}
          </CoveredDepthLayer>
        ) : (
          <div className="w-full h-full flex-1 flex flex-col">
            {children}
          </div>
        )}
      </div>
    );
  }
);

ScrollStackSection.displayName = 'ScrollStackSection';
