'use client';

import { useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getLocalizedName } from '@/lib/utils';

interface Category {
  id: number;
  name: Record<string, string>;
}

interface CategoryTabsProps {
  categories: Category[];
  activeCategory: number;
  onSelect: (id: number) => void;
  language: string;
}

export function CategoryTabs({ categories, activeCategory, onSelect, language }: CategoryTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      const container = scrollRef.current;
      const activeEl = activeRef.current;
      const scrollLeft = activeEl.offsetLeft - container.clientWidth / 2 + activeEl.clientWidth / 2;
      container.scrollTo({ left: scrollLeft, behavior: 'smooth' });
    }
  }, [activeCategory]);

  return (
    <div
      ref={scrollRef}
      className="flex gap-2 px-4 pb-3 overflow-x-auto scrollbar-hide"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      {categories.map((category) => (
        <button
          key={category.id}
          ref={category.id === activeCategory ? activeRef : null}
          onClick={() => onSelect(category.id)}
          className="relative flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap"
        >
          {category.id === activeCategory && (
            <motion.div
              layoutId="activeCategory"
              className="absolute inset-0 gradient-primary rounded-full"
              transition={{ type: 'spring', stiffness: 500, damping: 35 }}
            />
          )}
          <span className={`relative z-10 ${category.id === activeCategory ? 'text-white' : 'text-muted-foreground dark:text-muted-foreground'}`}>
            {getLocalizedName(category.name, language)}
          </span>
        </button>
      ))}
    </div>
  );
}
