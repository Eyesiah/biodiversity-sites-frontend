'use client';

import { useEffect, useRef, useState } from 'react';
import { Box } from '@chakra-ui/react';
import { visibleScrollbarCss } from '@/components/styles/PrimaryCard';

const BOTTOM_GAP_PX = 16;
const MIN_HEIGHT_PX = 300;

/**
 * ScrollableTableContainer - wrapper for long tables. Fits the space between its top
 * edge and the bottom of the screen, so the horizontal scrollbar stays in view and
 * the column headers stick. The search box and summary above it vary in height, so
 * the space is measured rather than fixed.
 */
export const ScrollableTableContainer = (props) => {
  const ref = useRef(null);
  const [maxHeight, setMaxHeight] = useState('100vh');

  useEffect(() => {
    const updateHeight = () => {
      const el = ref.current;
      // Skip while hidden (e.g. mounted inside an inactive tab): a hidden element has no layout
      // box, so its measured position is meaningless and would lock the table to the minimum height.
      if (!el || el.getClientRects().length === 0) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const next = `${Math.max(window.innerHeight - top - BOTTOM_GAP_PX, MIN_HEIGHT_PX)}px`;
      setMaxHeight(prev => (prev === next ? prev : next));
    };
    updateHeight();
    window.addEventListener('resize', updateHeight);
    // Re-measure when the container becomes visible (tab switch) or the content above it changes
    // height (search summary text, filters), neither of which fires a window resize.
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    if (observer && ref.current) {
      observer.observe(ref.current);
      observer.observe(document.body);
    }
    return () => {
      window.removeEventListener('resize', updateHeight);
      observer?.disconnect();
    };
  }, []);

  return (
    <Box ref={ref} overflow="auto" width="100%" maxHeight={maxHeight} css={visibleScrollbarCss}
      {...props}
    />
  );
};
