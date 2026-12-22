'use client';

import { ReactLenis } from 'lenis/react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import React from 'react';

export function MotionShell({ children }: { children: React.ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  const content = (
    <MotionConfig reducedMotion="user" transition={{ type: 'spring', duration: 0.35, bounce: 0 }}>
      {children}
    </MotionConfig>
  );

  if (prefersReducedMotion) {
    return content;
  }

  return (
    <ReactLenis root options={{ lerp: 0.09, smoothWheel: true }}>
      {content}
    </ReactLenis>
  );
}
