'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, getImageUrl } from '@/lib/api';
import { useCartStore } from '@/store/cart-store';
import { getLocalizedName } from '@/lib/utils';
import { useTheme } from '@/components/theme-provider';
import { CallWaiterButton } from './call-waiter-button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sun,
  Moon,
  Globe,
  ChevronDown,
  Coffee,
  Utensils,
} from 'lucide-react';

interface Category {
  id: number;
  name: Record<string, string>;
  image?: string;
  products: any[];
}

interface CafeSettings {
  logo?: string;
  name?: string;
}

const languages = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'tr', name: 'Turkce', flag: '🇹🇷' },
  { code: 'tk', name: 'Turkmen', flag: '🇹🇲' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
];

interface CategoryPageProps {
  onSelectCategory: (categoryId: number) => void;
}

export function CategoryPage({ onSelectCategory }: CategoryPageProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [langOpen, setLangOpen] = useState(false);
  const [cafeSettings, setCafeSettings] = useState<CafeSettings>({});
  const [tableCode, setTableCode] = useState<string>('');
  const { language, tableId, setLanguage } = useCartStore();
  const { theme, toggleTheme } = useTheme();
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [cats, settings] = await Promise.all([
          api.get<Category[]>('/menu/categories'),
          api.get<CafeSettings>('/admin/settings').catch(() => ({})),
        ]);
        setCategories(cats);
        setCafeSettings(settings);
        // Fetch table code
        if (tableId) {
          api.get<{ tableCode?: string }>(`/tables/${tableId}`).then((t) => {
            if (t.tableCode) setTableCode(t.tableCode);
          }).catch(() => {});
        }
      } catch (error) {
        console.error('Failed to fetch categories:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const currentLang = languages.find((l) => l.code === language) || languages[0];

  const tableLabel =
    language === 'tk' ? 'Stol' :
    language === 'ru' ? 'Стол' :
    language === 'tr' ? 'Masa' : 'Table';

  if (loading) {
    return (
      <div className="h-[100dvh] flex flex-col p-4">
        <Skeleton className="h-20 w-full mb-4" />
        <div className="flex-1 grid grid-cols-2 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="w-full h-full min-h-[80px]" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-background">
      {/* Top Bar */}
      <div className="flex-shrink-0 px-4 pt-4 pb-2">
        <div className="flex items-center justify-between">
          {/* Right actions */}
          <div className="flex items-center gap-1.5">
            {/* Language */}
            <div ref={langRef} className="relative">
              <button
                onClick={() => setLangOpen(!langOpen)}
                className="flex items-center gap-1 px-2.5 py-2 rounded-xl glass hover:bg-black/10 dark:hover:bg-white/10 transition-colors text-xs"
              >
                <span className="text-sm">{currentLang.flag}</span>
                <ChevronDown
                  size={12}
                  className={`text-muted-foreground transition-transform ${langOpen ? 'rotate-180' : ''}`}
                />
              </button>
              <AnimatePresence>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.95 }}
                    className="absolute left-0 top-full mt-1 w-36 rounded-xl glass-strong shadow-xl overflow-hidden z-50"
                  >
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code);
                          setLangOpen(false);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                          language === lang.code
                            ? 'bg-purple-500/10 text-purple-500 dark:text-purple-400'
                            : ''
                        }`}
                      >
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Theme */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl glass hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              {theme === 'dark' ? (
                <Sun size={16} className="text-yellow-400" />
              ) : (
                <Moon size={16} className="text-slate-600" />
              )}
            </button>

            {/* Call Waiter */}
            <CallWaiterButton tableId={tableId} />
          </div>

          {/* Table number */}
          {tableId && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass">
              <Utensils size={14} className="text-purple-400" />
              <span className="text-sm font-semibold">
                {tableLabel} {tableId}
              </span>
              {tableCode && (
                <span className="text-[10px] font-mono text-muted-foreground ml-1">
                  #{tableCode}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Logo & Cafe Name */}
      <div className="flex-shrink-0 flex flex-col items-center py-4 px-4">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', bounce: 0.3 }}
        >
          {cafeSettings.logo ? (
            <img
              src={getImageUrl(cafeSettings.logo)}
              alt={cafeSettings.name || 'Logo'}
              className="w-20 h-20 rounded-2xl object-contain"
            />
          ) : (
            <div className="w-20 h-20 gradient-primary rounded-2xl flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Coffee size={36} className="text-white" />
            </div>
          )}
        </motion.div>
        {cafeSettings.name && (
          <motion.h1
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="text-xl font-bold mt-3 text-gradient"
          >
            {cafeSettings.name}
          </motion.h1>
        )}
      </div>

      {/* Categories Grid */}
      <div className="flex-1 min-h-0 px-4 pb-20">
        <div
          className="grid gap-3 h-full auto-rows-fr"
          style={{
            gridTemplateColumns: 'repeat(2, 1fr)',
            gridTemplateRows: `repeat(${Math.ceil(categories.length / 2)}, 1fr)`,
          }}
        >
          {categories.map((category, index) => (
            <motion.button
              key={category.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.06 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelectCategory(category.id)}
              className="relative rounded-2xl overflow-hidden glass hover:border-purple-500/30 transition-all group"
            >
              {category.image ? (
                <>
                  <img
                    src={getImageUrl(category.image)}
                    alt={getLocalizedName(category.name, language)}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                </>
              ) : (
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 to-blue-600/20" />
              )}
              <div className="relative z-10 flex flex-col items-center justify-center h-full p-3">
                {!category.image && (
                  <Utensils
                    size={28}
                    className="text-purple-400 mb-2 opacity-60"
                  />
                )}
                <span
                  className={`text-sm font-bold text-center leading-tight ${
                    category.image ? 'text-white drop-shadow-lg' : ''
                  }`}
                >
                  {getLocalizedName(category.name, language)}
                </span>
                <span
                  className={`text-[11px] mt-1 ${
                    category.image
                      ? 'text-white/70'
                      : 'text-muted-foreground'
                  }`}
                >
                  {category.products.length}{' '}
                  {language === 'tk'
                    ? 'haryt'
                    : language === 'ru'
                    ? 'товар'
                    : language === 'tr'
                    ? 'urun'
                    : 'items'}
                </span>
              </div>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );
}
