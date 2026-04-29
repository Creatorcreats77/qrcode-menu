'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { api, getImageUrl } from '@/lib/api';
import { useCartStore } from '@/store/cart-store';
import { getLocalizedName, formatCurrency } from '@/lib/utils';
import { ProductCard } from './product-card';
import { CategoryTabs } from './category-tabs';
import { GiftButton } from '@/components/gift/gift-button';
import { Skeleton } from '@/components/ui/skeleton';
import { useTheme } from '@/components/theme-provider';
import { Sun, Moon, ChevronDown, ChevronLeft, Coffee, Package, X, ChevronRight } from 'lucide-react';

interface Category {
  id: number;
  name: Record<string, string>;
  products: Product[];
}

interface Product {
  id: number;
  name: Record<string, string>;
  description?: Record<string, string>;
  price: string;
  image?: string;
  categoryId: number;
}

interface ComboItem {
  id: number;
  quantity: number;
  product: {
    id: number;
    name: Record<string, string>;
    price: string;
    image?: string;
  };
}

interface Combo {
  id: number;
  name: Record<string, string>;
  description?: Record<string, string>;
  price: string;
  image?: string;
  items: ComboItem[];
}

interface CafeSettings {
  logo?: string;
  name?: string;
  backgroundColorLight?: string;
  backgroundColorDark?: string;
  accentColorLight?: string;
  accentColorDark?: string;
}

const languages = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'tr', name: 'Turkce', flag: '🇹🇷' },
  { code: 'tk', name: 'Turkmen', flag: '🇹🇲' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
];

function getContrastColor(hex: string): 'light' | 'dark' {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? 'dark' : 'light';
}

function shiftHue(hex: string, degrees: number): string {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  h = ((h * 360 + degrees) % 360) / 360;
  const hue2rgb = (p: number, q: number, t: number) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1/6) return p + (q - p) * 6 * t;
    if (t < 1/2) return q;
    if (t < 2/3) return p + (q - p) * (2/3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const ro = Math.round(hue2rgb(p, q, h + 1/3) * 255);
  const go = Math.round(hue2rgb(p, q, h) * 255);
  const bo = Math.round(hue2rgb(p, q, h - 1/3) * 255);
  return `#${ro.toString(16).padStart(2,'0')}${go.toString(16).padStart(2,'0')}${bo.toString(16).padStart(2,'0')}`;
}

interface MenuContentProps {
  initialCategoryId?: number | null;
  onBack?: () => void;
}

export function MenuContent({ initialCategoryId, onBack }: MenuContentProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<number>(0);
  const [langOpen, setLangOpen] = useState(false);
  const [cafeSettings, setCafeSettings] = useState<CafeSettings>({});
  const [expandedCombo, setExpandedCombo] = useState<number | null>(null);
  const { language, tableId, setLanguage, addItem } = useCartStore();
  const { theme, toggleTheme } = useTheme();
  const sectionRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const langRef = useRef<HTMLDivElement>(null);
  const isScrollingByClick = useRef(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const fetchMenu = async () => {
      try {
        const [data, comboData] = await Promise.all([
          api.get<Category[]>('/menu/categories'),
          api.get<Combo[]>('/menu/combos').catch(() => []),
        ]);
        setCategories(data);
        setCombos(comboData);
        if (initialCategoryId) {
          setActiveCategory(initialCategoryId);
        } else if (data.length > 0) {
          setActiveCategory(data[0].id);
        }
      } catch (error) {
        console.error('Failed to fetch menu:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchMenu();
    api.get<CafeSettings>('/admin/settings').then(setCafeSettings).catch(() => {});
  }, [initialCategoryId]);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (isScrollingByClick.current) return;
      const scrollPosition = window.scrollY + 180;
      for (const category of categories) {
        const element = sectionRefs.current[category.id];
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            setActiveCategory(category.id);
            break;
          }
        }
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [categories]);

  useEffect(() => {
    if (!loading && initialCategoryId && sectionRefs.current[initialCategoryId]) {
      setTimeout(() => {
        const element = sectionRefs.current[initialCategoryId];
        if (element) {
          const offset = 160;
          const top = element.offsetTop - offset;
          window.scrollTo({ top, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [loading, initialCategoryId]);

  const scrollToCategory = useCallback((categoryId: number) => {
    setActiveCategory(categoryId);

    // Block scroll-spy while programmatic scroll is happening
    isScrollingByClick.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);

    const element = sectionRefs.current[categoryId];
    if (element) {
      const offset = 160;
      const top = element.offsetTop - offset;
      window.scrollTo({ top, behavior: 'smooth' });
    }

    // Re-enable scroll-spy after scroll finishes
    scrollTimeoutRef.current = setTimeout(() => {
      isScrollingByClick.current = false;
    }, 600);
  }, []);

  const handleAddComboToCart = (combo: Combo) => {
    // Add each combo item to cart
    combo.items.forEach((item) => {
      for (let i = 0; i < item.quantity; i++) {
        addItem({
          productId: item.product.id,
          name: item.product.name,
          price: parseFloat(combo.price) / combo.items.reduce((s, ci) => s + ci.quantity, 0),
          image: item.product.image,
        });
      }
    });
  };

  const currentLang = languages.find((l) => l.code === language) || languages[0];

  const tableLabel =
    language === 'tk' ? 'Stol' :
    language === 'ru' ? 'Стол' :
    language === 'tr' ? 'Masa' : 'Table';

  const setLabel =
    language === 'tk' ? 'Taýýar setler' :
    language === 'ru' ? 'Готовые сеты' :
    language === 'tr' ? 'Hazir Setler' : 'Ready Sets';

  const activeBg = theme === 'dark' ? cafeSettings.backgroundColorDark : cafeSettings.backgroundColorLight;
  const activeAccent = theme === 'dark' ? cafeSettings.accentColorDark : cafeSettings.accentColorLight;

  if (loading) {
    return (
      <div className="p-4 space-y-6 pt-20">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-10 w-full" />
        <div className="grid grid-cols-2 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pb-28 ${activeBg && getContrastColor(activeBg) === 'light' ? 'text-white' : ''}`}
      style={{
        ...(activeBg ? { backgroundColor: activeBg } : {}),
        ...(activeAccent ? {
          '--accent-color': activeAccent,
          '--accent-color-end': shiftHue(activeAccent, 40),
        } as React.CSSProperties : {}),
      }}
    >
      {/* Header */}
      <div
        className={`sticky top-0 z-40 backdrop-blur-xl border-b border-border ${!activeBg ? 'bg-background/80' : ''}`}
        style={activeBg ? { backgroundColor: `${activeBg}cc` } : undefined}
      >
        <div className="p-3 px-4">
          <div className="flex items-center justify-between">
            {/* Left: Back + Logo + Cafe Name */}
            <div className="flex items-center gap-2">
              {onBack && (
                <button
                  onClick={onBack}
                  className="p-2 -ml-1 rounded-xl glass hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
              )}
              {cafeSettings.logo ? (
                <img
                  src={getImageUrl(cafeSettings.logo)}
                  alt="Cafe"
                  className="w-9 h-9 rounded-xl object-contain"
                />
              ) : (
                <div className="w-9 h-9 gradient-primary rounded-xl flex items-center justify-center shadow-lg shadow-purple-500/20">
                  <Coffee size={18} className="text-white" />
                </div>
              )}
              <div className="flex flex-col">
                <h1 className="text-sm font-bold truncate max-w-[100px]">
                  {cafeSettings.name || 'Menu'}
                </h1>
                {tableId && (
                  <span className="text-[10px] text-muted-foreground">
                    {tableLabel} {tableId}
                  </span>
                )}
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-1.5">
              {/* Language Dropdown */}
              <div ref={langRef} className="relative">
                <button
                  onClick={() => setLangOpen(!langOpen)}
                  className="flex items-center gap-1 px-2 py-2 rounded-xl glass hover:bg-black/10 dark:hover:bg-white/10 transition-colors text-xs"
                >
                  <span>{currentLang.flag}</span>
                  <ChevronDown size={12} className={`text-muted-foreground transition-transform ${langOpen ? 'rotate-180' : ''}`} />
                </button>
                {langOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="absolute right-0 top-full mt-1 w-36 rounded-xl glass-strong shadow-xl overflow-hidden z-50"
                  >
                    {languages.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => {
                          setLanguage(lang.code);
                          setLangOpen(false);
                        }}
                        className={`w-full flex items-center gap-2 px-3 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${
                          language === lang.code ? 'bg-purple-500/10 text-purple-500 dark:text-purple-400' : ''
                        }`}
                      >
                        <span>{lang.flag}</span>
                        <span>{lang.name}</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </div>

              {/* Theme Toggle */}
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

              {/* Gift */}
              <GiftButton />
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <CategoryTabs
          categories={categories}
          activeCategory={activeCategory}
          onSelect={scrollToCategory}
          language={language}
        />
      </div>

      {/* Combo Banner */}
      {combos.length > 0 && (
        <div className="px-4 pt-4">
          <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-wider mb-2">
            {setLabel}
          </h3>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide" style={{ scrollbarWidth: 'none' }}>
            {combos.map((combo, i) => (
              <motion.div
                key={combo.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex-shrink-0 w-64"
              >
                <div
                  className="relative rounded-2xl overflow-hidden glass hover:border-purple-500/30 transition-all cursor-pointer"
                  onClick={() => setExpandedCombo(expandedCombo === combo.id ? null : combo.id)}
                >
                  {/* Combo image or gradient */}
                  <div className="h-24 relative overflow-hidden">
                    {combo.image ? (
                      <img src={getImageUrl(combo.image)} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-purple-600/30 to-blue-600/30 flex items-center justify-center">
                        <Package size={28} className="text-purple-400 opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                    <div className="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                      <span className="text-white text-sm font-bold drop-shadow-lg">
                        {getLocalizedName(combo.name, language)}
                      </span>
                      <span className="text-white text-xs font-bold bg-purple-600/80 px-2 py-0.5 rounded-full">
                        {formatCurrency(parseFloat(combo.price))}
                      </span>
                    </div>
                  </div>

                  {/* Combo items preview */}
                  <div className="px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <span>{combo.items.reduce((s, ci) => s + ci.quantity, 0)} items</span>
                    </div>
                    <ChevronRight size={14} className={`text-muted-foreground transition-transform ${expandedCombo === combo.id ? 'rotate-90' : ''}`} />
                  </div>
                </div>

                {/* Expanded combo details */}
                <AnimatePresence>
                  {expandedCombo === combo.id && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-2 glass rounded-xl p-3 space-y-2">
                        {combo.items.map((item) => (
                          <div key={item.id} className="flex items-center gap-2">
                            {item.product.image ? (
                              <img src={getImageUrl(item.product.image)} alt="" className="w-8 h-8 rounded-lg object-cover" />
                            ) : (
                              <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                                <span className="text-xs">🍽️</span>
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium truncate">
                                {getLocalizedName(item.product.name, language)}
                              </p>
                            </div>
                            <span className="text-[11px] text-muted-foreground">x{item.quantity}</span>
                          </div>
                        ))}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleAddComboToCart(combo);
                            setExpandedCombo(null);
                          }}
                          className="w-full py-2 rounded-xl gradient-primary text-white text-xs font-semibold mt-1"
                        >
                          {language === 'tk' ? 'Sebede goş' :
                           language === 'ru' ? 'В корзину' :
                           language === 'tr' ? 'Sepete ekle' : 'Add to Cart'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Products */}
      <div className="p-4 space-y-8">
        {categories.map((category, catIndex) => (
          <motion.div
            key={category.id}
            ref={(el) => { sectionRefs.current[category.id] = el; }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: catIndex * 0.1 }}
          >
            <h2 className="text-xl font-bold mb-4 text-gradient">
              {getLocalizedName(category.name, language)}
            </h2>
            <div className="grid grid-cols-2 gap-3">
              {category.products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  language={language}
                  index={index}
                />
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
