'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Edit2, Trash2, Package, Layers, ImagePlus, X, Check,
  Search, Eye, EyeOff, Coffee, Combine, Tag, DollarSign, AlertCircle
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/skeleton';

import { api, getImageUrl } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import toast from 'react-hot-toast';

interface Category {
  id: number;
  name: Record<string, string>;
  image?: string;
  products: Product[];
}

interface Product {
  id: number;
  name: Record<string, string>;
  price: string;
  image?: string;
  available: boolean;
  categoryId: number;
}

interface ComboItem {
  id: number;
  quantity: number;
  product: Product;
}

interface Combo {
  id: number;
  name: Record<string, string>;
  price: string;
  image?: string;
  items: ComboItem[];
}

const LANG_TABS = [
  { key: 'en', label: 'English', flag: '🇬🇧' },
  { key: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { key: 'tk', label: 'Türkmen', flag: '🇹🇲' },
  { key: 'ru', label: 'Русский', flag: '🇷🇺' },
];

export default function MenuManagementPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'products' | 'combos'>('categories');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<number | null>(null);

  // Category form
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catNames, setCatNames] = useState<Record<string, string>>({ en: '', tr: '', tk: '', ru: '' });
  const [catImage, setCatImage] = useState('');
  const [catUploading, setCatUploading] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);
  const [activeLangTab, setActiveLangTab] = useState('en');

  // Product form
  const [showProductModal, setShowProductModal] = useState(false);
  const [prodNames, setProdNames] = useState<Record<string, string>>({ en: '', tr: '', tk: '', ru: '' });
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodLangTab, setProdLangTab] = useState('en');

  // Combo form
  const [showComboModal, setShowComboModal] = useState(false);
  const [comboNames, setComboNames] = useState<Record<string, string>>({ en: '', tr: '', tk: '', ru: '' });
  const [comboPrice, setComboPrice] = useState('');
  const [comboImage, setComboImage] = useState('');
  const [comboItems, setComboItems] = useState<{ productId: number; quantity: number }[]>([]);
  const [comboUploading, setComboUploading] = useState(false);
  const [comboLangTab, setComboLangTab] = useState('en');
  const [comboSearchQuery, setComboSearchQuery] = useState('');
  const [comboCategoryFilter, setComboCategoryFilter] = useState<number | null>(null);
  const [editingComboId, setEditingComboId] = useState<number | null>(null);

  // Delete confirmation
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: string; id: number; name: string } | null>(null);

  const fetchMenu = async () => {
    try {
      const [data, comboData] = await Promise.all([
        api.get<Category[]>('/menu/categories'),
        api.get<Combo[]>('/menu/combos').catch(() => []),
      ]);
      setCategories(data);
      setCombos(comboData);
    } catch (error) {
      console.error('Failed to fetch menu:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const allProducts = useMemo(() =>
    categories.flatMap((cat) =>
      cat.products.map((p) => ({ ...p, categoryName: cat.name.en }))
    ), [categories]);

  const filteredProducts = useMemo(() => {
    let result = allProducts;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((p) =>
        Object.values(p.name).some((n) => n.toLowerCase().includes(q)) ||
        p.categoryName.toLowerCase().includes(q)
      );
    }
    if (selectedCategoryFilter) {
      result = result.filter((p) => p.categoryId === selectedCategoryFilter);
    }
    return result;
  }, [allProducts, searchQuery, selectedCategoryFilter]);

  const filteredCategories = useMemo(() => {
    if (!searchQuery) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter((c) =>
      Object.values(c.name).some((n) => n.toLowerCase().includes(q))
    );
  }, [categories, searchQuery]);

  const filteredCombos = useMemo(() => {
    if (!searchQuery) return combos;
    const q = searchQuery.toLowerCase();
    return combos.filter((c) =>
      Object.values(c.name).some((n) => n.toLowerCase().includes(q))
    );
  }, [combos, searchQuery]);

  // Category handlers
  const handleCatImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCatUploading(true);
    try {
      const data = await api.upload<{ url: string }>('/upload', file);
      setCatImage(data.url);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setCatUploading(false);
    }
  };

  const handleSaveCategory = async () => {
    if (!catNames.en) return;
    const name = {
      en: catNames.en,
      tr: catNames.tr || catNames.en,
      tk: catNames.tk || catNames.en,
      ru: catNames.ru || catNames.en,
    };

    try {
      if (editingCategoryId) {
        await api.put(`/menu/categories/${editingCategoryId}`, { name, image: catImage || undefined }, true);
        toast.success('Category updated');
      } else {
        await api.post('/menu/categories', { name, image: catImage || undefined }, true);
        toast.success('Category created');
      }
      resetCategoryForm();
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await api.delete(`/menu/categories/${id}`, true);
      toast.success('Category deleted');
      setDeleteConfirm(null);
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete category');
    }
  };

  const editCategory = (cat: Category) => {
    setCatNames({ en: cat.name.en || '', tr: cat.name.tr || '', tk: cat.name.tk || '', ru: cat.name.ru || '' });
    setCatImage(cat.image || '');
    setEditingCategoryId(cat.id);
    setActiveLangTab('en');
    setShowCategoryModal(true);
  };

  const resetCategoryForm = () => {
    setCatNames({ en: '', tr: '', tk: '', ru: '' });
    setCatImage('');
    setEditingCategoryId(null);
    setActiveLangTab('en');
    setShowCategoryModal(false);
  };

  // Product handlers
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const data = await api.upload<{ url: string }>('/upload', file);
      setProdImage(data.url);
      toast.success('Image uploaded');
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveProduct = async () => {
    if (!prodNames.en || !prodPrice || !prodCategoryId) return;
    const name = {
      en: prodNames.en,
      tr: prodNames.tr || prodNames.en,
      tk: prodNames.tk || prodNames.en,
      ru: prodNames.ru || prodNames.en,
    };

    try {
      if (editingProductId) {
        await api.put(`/menu/products/${editingProductId}`, {
          name,
          price: parseFloat(prodPrice),
          categoryId: parseInt(prodCategoryId),
          image: prodImage || undefined,
        }, true);
        toast.success('Product updated');
      } else {
        await api.post('/menu/products', {
          name,
          price: parseFloat(prodPrice),
          categoryId: parseInt(prodCategoryId),
          image: prodImage || undefined,
        }, true);
        toast.success('Product created');
      }
      resetProductForm();
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await api.delete(`/menu/products/${id}`, true);
      toast.success('Product deleted');
      setDeleteConfirm(null);
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete product');
    }
  };

  const handleToggleAvailability = async (product: Product) => {
    try {
      await api.put(`/menu/products/${product.id}`, {
        available: !product.available,
      }, true);
      toast.success(product.available ? 'Product marked unavailable' : 'Product is now available');
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update product');
    }
  };

  const editProduct = (prod: Product) => {
    setProdNames({ en: prod.name.en || '', tr: prod.name.tr || '', tk: prod.name.tk || '', ru: prod.name.ru || '' });
    setProdPrice(prod.price);
    setProdImage(prod.image || '');
    setProdCategoryId(String(prod.categoryId));
    setEditingProductId(prod.id);
    setProdLangTab('en');
    setShowProductModal(true);
  };

  const resetProductForm = () => {
    setProdNames({ en: '', tr: '', tk: '', ru: '' });
    setProdPrice('');
    setProdImage('');
    setProdCategoryId('');
    setEditingProductId(null);
    setProdLangTab('en');
    setShowProductModal(false);
  };

  // Combo handlers
  const handleComboImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setComboUploading(true);
    try {
      const data = await api.upload<{ url: string }>('/upload', file);
      setComboImage(data.url);
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload image');
    } finally {
      setComboUploading(false);
    }
  };

  const toggleComboProduct = (productId: number) => {
    setComboItems((prev) => {
      const exists = prev.find((i) => i.productId === productId);
      if (exists) return prev.filter((i) => i.productId !== productId);
      return [...prev, { productId, quantity: 1 }];
    });
  };

  const updateComboItemQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      setComboItems((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setComboItems((prev) => prev.map((i) => i.productId === productId ? { ...i, quantity: qty } : i));
  };

  const handleSaveCombo = async () => {
    if (!comboNames.en || !comboPrice || comboItems.length === 0) return;
    const name = {
      en: comboNames.en,
      tr: comboNames.tr || comboNames.en,
      tk: comboNames.tk || comboNames.en,
      ru: comboNames.ru || comboNames.en,
    };
    try {
      if (editingComboId) {
        await api.put(`/menu/combos/${editingComboId}`, {
          name,
          price: parseFloat(comboPrice),
          image: comboImage || undefined,
          items: comboItems,
        }, true);
        toast.success('Combo updated');
      } else {
        await api.post('/menu/combos', {
          name,
          price: parseFloat(comboPrice),
          image: comboImage || undefined,
          items: comboItems,
        }, true);
        toast.success('Combo created');
      }
      resetComboForm();
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save combo');
    }
  };

  const editCombo = (combo: Combo) => {
    setComboNames({ en: combo.name.en || '', tr: combo.name.tr || '', tk: combo.name.tk || '', ru: combo.name.ru || '' });
    setComboPrice(combo.price);
    setComboImage(combo.image || '');
    setComboItems(combo.items.map((item) => ({ productId: item.product.id, quantity: item.quantity })));
    setEditingComboId(combo.id);
    setComboLangTab('en');
    setComboSearchQuery('');
    setShowComboModal(true);
  };

  const handleDeleteCombo = async (id: number) => {
    try {
      await api.delete(`/menu/combos/${id}`, true);
      toast.success('Combo deleted');
      setDeleteConfirm(null);
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete combo');
    }
  };

  const resetComboForm = () => {
    setComboNames({ en: '', tr: '', tk: '', ru: '' });
    setComboPrice('');
    setComboImage('');
    setComboItems([]);
    setComboSearchQuery('');
    setComboCategoryFilter(null);
    setComboLangTab('en');
    setEditingComboId(null);
    setShowComboModal(false);
  };

  // Stats
  const totalProducts = allProducts.length;
  const totalCategories = categories.length;
  const totalCombos = combos.length;

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
        </div>
        <Skeleton className="h-12 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Menu Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage your restaurant menu categories, products and combo sets
          </p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'categories' && (
            <Button onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }}>
              <Plus size={16} className="mr-2" />
              Add Category
            </Button>
          )}
          {activeTab === 'products' && (
            <Button onClick={() => { resetProductForm(); setShowProductModal(true); }}>
              <Plus size={16} className="mr-2" />
              Add Product
            </Button>
          )}
          {activeTab === 'combos' && (
            <Button onClick={() => { resetComboForm(); setShowComboModal(true); }}>
              <Plus size={16} className="mr-2" />
              Add Combo
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 gap-3">
        <motion.div
          whileHover={{ scale: 1.02 }}
          className={`rounded-2xl p-4 cursor-pointer transition-all ${
            activeTab === 'categories'
              ? 'glass-strong ring-2 ring-purple-500/50'
              : 'glass hover:ring-1 hover:ring-white/10'
          }`}
          onClick={() => setActiveTab('categories')}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
              <Layers size={18} className="text-purple-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalCategories}</p>
              <p className="text-xs text-muted-foreground">Categories</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className={`rounded-2xl p-4 cursor-pointer transition-all ${
            activeTab === 'products'
              ? 'glass-strong ring-2 ring-blue-500/50'
              : 'glass hover:ring-1 hover:ring-white/10'
          }`}
          onClick={() => setActiveTab('products')}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
              <Coffee size={18} className="text-blue-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalProducts}</p>
              <p className="text-xs text-muted-foreground">Products</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          whileHover={{ scale: 1.02 }}
          className={`rounded-2xl p-4 cursor-pointer transition-all ${
            activeTab === 'combos'
              ? 'glass-strong ring-2 ring-green-500/50'
              : 'glass hover:ring-1 hover:ring-white/10'
          }`}
          onClick={() => setActiveTab('combos')}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
              <Combine size={18} className="text-green-400" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalCombos}</p>
              <p className="text-xs text-muted-foreground">Combos</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search ${activeTab}...`}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-sm transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10"
            >
              <X size={14} className="text-muted-foreground" />
            </button>
          )}
        </div>

        {activeTab === 'products' && categories.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
            <button
              onClick={() => setSelectedCategoryFilter(null)}
              className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                !selectedCategoryFilter
                  ? 'gradient-primary text-white'
                  : 'glass text-muted-foreground hover:text-foreground'
              }`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategoryFilter(
                  selectedCategoryFilter === cat.id ? null : cat.id
                )}
                className={`px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  selectedCategoryFilter === cat.id
                    ? 'gradient-primary text-white'
                    : 'glass text-muted-foreground hover:text-foreground'
                }`}
              >
                {cat.name.en}
                <span className="ml-1 opacity-60">({cat.products.length})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ==================== CATEGORIES VIEW ==================== */}
      <AnimatePresence mode="wait">
        {activeTab === 'categories' && (
          <motion.div
            key="categories"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {filteredCategories.length === 0 ? (
              <EmptyState
                icon={<Layers size={48} className="text-purple-400/50" />}
                title={searchQuery ? 'No categories found' : 'No categories yet'}
                description={searchQuery ? 'Try a different search term' : 'Create your first category to organize your menu'}
                action={!searchQuery ? (
                  <Button onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }}>
                    <Plus size={16} className="mr-2" /> Create Category
                  </Button>
                ) : undefined}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCategories.map((cat, index) => (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    layout
                  >
                    <Card className="group hover:ring-1 hover:ring-purple-500/20 transition-all overflow-hidden">
                      <CardContent>
                        {/* Category Image or Color Bar */}
                        {cat.image ? (
                          <div className="relative -mx-6 -mt-6 mb-4 h-32 overflow-hidden">
                            <img
                              src={getImageUrl(cat.image)}
                              alt={cat.name.en}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                            <div className="absolute bottom-3 left-4">
                              <h3 className="font-bold text-white text-lg">{cat.name.en}</h3>
                            </div>
                          </div>
                        ) : (
                          <div className="relative -mx-6 -mt-6 mb-4 h-3 bg-gradient-to-r from-purple-500 to-blue-500" />
                        )}

                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            {!cat.image && (
                              <h3 className="font-bold text-lg truncate">{cat.name.en}</h3>
                            )}
                            <div className="flex items-center gap-2 mt-1">
                              <Badge variant="default">
                                <Package size={10} className="mr-1" />
                                {cat.products.length} {cat.products.length === 1 ? 'product' : 'products'}
                              </Badge>
                            </div>

                            {/* Language badges */}
                            <div className="flex flex-wrap gap-1 mt-3">
                              {LANG_TABS.map(({ key, flag }) => {
                                const val = cat.name[key];
                                if (!val || val === cat.name.en) return null;
                                return (
                                  <span key={key} className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-md bg-white/5 text-muted-foreground">
                                    <span className="text-[10px]">{flag}</span> {val}
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Actions */}
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => editCategory(cat)}
                              className="p-2 rounded-lg hover:bg-blue-500/10 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={15} className="text-blue-400" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm({ type: 'category', id: cat.id, name: cat.name.en })}
                              className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={15} className="text-red-400" />
                            </button>
                          </div>
                        </div>

                        {/* Product preview thumbnails */}
                        {cat.products.length > 0 && (
                          <div className="flex items-center gap-1 mt-3 pt-3 border-t border-white/5">
                            <div className="flex -space-x-2">
                              {cat.products.slice(0, 4).map((p) => (
                                <div key={p.id} className="w-7 h-7 rounded-lg border-2 border-background bg-white/5 overflow-hidden flex items-center justify-center">
                                  {p.image ? (
                                    <img src={getImageUrl(p.image)} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <Package size={10} className="text-muted-foreground" />
                                  )}
                                </div>
                              ))}
                            </div>
                            {cat.products.length > 4 && (
                              <span className="text-xs text-muted-foreground ml-1">+{cat.products.length - 4} more</span>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ==================== PRODUCTS VIEW ==================== */}
        {activeTab === 'products' && (
          <motion.div
            key="products"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {filteredProducts.length === 0 ? (
              <EmptyState
                icon={<Coffee size={48} className="text-blue-400/50" />}
                title={searchQuery || selectedCategoryFilter ? 'No products found' : 'No products yet'}
                description={searchQuery || selectedCategoryFilter ? 'Try a different search or filter' : 'Add your first product to start building your menu'}
                action={!searchQuery && !selectedCategoryFilter ? (
                  <Button onClick={() => { resetProductForm(); setShowProductModal(true); }}>
                    <Plus size={16} className="mr-2" /> Add Product
                  </Button>
                ) : undefined}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredProducts.map((product, index) => (
                  <motion.div
                    key={product.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.03 }}
                    layout
                  >
                    <Card className={`group hover:ring-1 hover:ring-blue-500/20 transition-all overflow-hidden ${
                      !product.available ? 'opacity-60' : ''
                    }`}>
                      <CardContent className="p-0">
                        {/* Product Image */}
                        <div className="relative h-40 bg-white/5 overflow-hidden">
                          {product.image ? (
                            <img
                              src={getImageUrl(product.image)}
                              alt={product.name.en}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package size={32} className="text-muted-foreground/30" />
                            </div>
                          )}
                          {/* Overlay actions */}
                          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => editProduct(product)}
                              className="p-1.5 rounded-lg bg-black/50 backdrop-blur-sm hover:bg-blue-500/80 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={13} className="text-white" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm({ type: 'product', id: product.id, name: product.name.en })}
                              className="p-1.5 rounded-lg bg-black/50 backdrop-blur-sm hover:bg-red-500/80 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={13} className="text-white" />
                            </button>
                          </div>
                          {/* Availability badge */}
                          {!product.available && (
                            <div className="absolute top-2 left-2">
                              <span className="px-2 py-1 rounded-lg bg-red-500/90 text-white text-[10px] font-semibold backdrop-blur-sm">
                                UNAVAILABLE
                              </span>
                            </div>
                          )}
                          {/* Price tag */}
                          <div className="absolute bottom-2 right-2">
                            <span className="px-2.5 py-1 rounded-lg bg-black/60 backdrop-blur-sm text-white text-sm font-bold">
                              {formatCurrency(parseFloat(product.price))}
                            </span>
                          </div>
                        </div>

                        {/* Product Info */}
                        <div className="p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <h3 className="font-semibold text-sm truncate">{product.name.en}</h3>
                              {product.name.tr && product.name.tr !== product.name.en && (
                                <p className="text-xs text-muted-foreground truncate mt-0.5">{product.name.tr}</p>
                              )}
                            </div>
                            <button
                              onClick={() => handleToggleAvailability(product)}
                              className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${
                                product.available
                                  ? 'bg-green-500/10 hover:bg-green-500/20 text-green-400'
                                  : 'bg-red-500/10 hover:bg-red-500/20 text-red-400'
                              }`}
                              title={product.available ? 'Mark unavailable' : 'Mark available'}
                            >
                              {product.available ? <Eye size={14} /> : <EyeOff size={14} />}
                            </button>
                          </div>
                          <div className="mt-2">
                            <Badge>{product.categoryName}</Badge>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ==================== COMBOS VIEW ==================== */}
        {activeTab === 'combos' && (
          <motion.div
            key="combos"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {filteredCombos.length === 0 ? (
              <EmptyState
                icon={<Combine size={48} className="text-green-400/50" />}
                title={searchQuery ? 'No combos found' : 'No combo sets yet'}
                description={searchQuery ? 'Try a different search term' : 'Create combo deals to offer special set menus'}
                action={!searchQuery ? (
                  <Button onClick={() => { resetComboForm(); setShowComboModal(true); }}>
                    <Plus size={16} className="mr-2" /> Create Combo
                  </Button>
                ) : undefined}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCombos.map((combo, index) => (
                  <motion.div
                    key={combo.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    layout
                  >
                    <Card className="group hover:ring-1 hover:ring-green-500/20 transition-all overflow-hidden">
                      <CardContent className="p-0">
                        {/* Combo Header with Image */}
                        <div className="relative h-36 bg-gradient-to-br from-green-500/10 to-emerald-500/10 overflow-hidden">
                          {combo.image ? (
                            <>
                              <img
                                src={getImageUrl(combo.image)}
                                alt={combo.name.en}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                            </>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Combine size={40} className="text-green-400/30" />
                            </div>
                          )}

                          {/* Edit & Delete buttons */}
                          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => editCombo(combo)}
                              className="p-1.5 rounded-lg bg-black/50 backdrop-blur-sm hover:bg-blue-500/80 transition-colors"
                              title="Edit"
                            >
                              <Edit2 size={13} className="text-white" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirm({ type: 'combo', id: combo.id, name: combo.name.en })}
                              className="p-1.5 rounded-lg bg-black/50 backdrop-blur-sm hover:bg-red-500/80 transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={13} className="text-white" />
                            </button>
                          </div>

                          {/* Price overlay */}
                          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                            <div>
                              <h3 className="font-bold text-white text-lg drop-shadow-md">{combo.name.en}</h3>
                              {combo.name.tr && combo.name.tr !== combo.name.en && (
                                <p className="text-xs text-white/70">{combo.name.tr}</p>
                              )}
                            </div>
                            <span className="px-3 py-1 rounded-xl bg-green-500 text-white text-sm font-bold shadow-lg">
                              {formatCurrency(parseFloat(combo.price))}
                            </span>
                          </div>
                        </div>

                        {/* Combo Items */}
                        <div className="p-4">
                          <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-2">
                            Includes {combo.items.length} {combo.items.length === 1 ? 'item' : 'items'}
                          </p>
                          <div className="space-y-1.5">
                            {combo.items.map((item) => (
                              <div key={item.id} className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-md bg-white/5 overflow-hidden flex items-center justify-center flex-shrink-0">
                                  {item.product.image ? (
                                    <img src={getImageUrl(item.product.image)} alt="" className="w-full h-full object-cover" />
                                  ) : (
                                    <Package size={10} className="text-muted-foreground" />
                                  )}
                                </div>
                                <span className="text-sm flex-1 truncate">
                                  {item.product.name.en || Object.values(item.product.name)[0]}
                                </span>
                                <span className="text-xs font-medium text-muted-foreground bg-white/5 px-1.5 py-0.5 rounded">
                                  x{item.quantity}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Savings indicator */}
                          {(() => {
                            const totalIndividual = combo.items.reduce(
                              (sum, item) => sum + parseFloat(item.product.price) * item.quantity, 0
                            );
                            const savings = totalIndividual - parseFloat(combo.price);
                            if (savings > 0) {
                              return (
                                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-2">
                                  <Tag size={12} className="text-green-400" />
                                  <span className="text-xs text-green-400 font-medium">
                                    Save {formatCurrency(savings)}
                                  </span>
                                  <span className="text-xs text-muted-foreground">
                                    vs. buying separately ({formatCurrency(totalIndividual)})
                                  </span>
                                </div>
                              );
                            }
                            return null;
                          })()}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== DELETE CONFIRMATION MODAL ==================== */}
      <Modal isOpen={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Confirm Delete">
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20">
            <AlertCircle size={20} className="text-red-400 flex-shrink-0" />
            <div>
              <p className="text-sm">
                Are you sure you want to delete <strong>{deleteConfirm?.name}</strong>?
              </p>
              {deleteConfirm?.type === 'category' && (
                <p className="text-xs text-muted-foreground mt-1">
                  This will also delete all products in this category.
                </p>
              )}
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              className="flex-1"
              onClick={() => setDeleteConfirm(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => {
                if (!deleteConfirm) return;
                if (deleteConfirm.type === 'category') handleDeleteCategory(deleteConfirm.id);
                else if (deleteConfirm.type === 'product') handleDeleteProduct(deleteConfirm.id);
                else if (deleteConfirm.type === 'combo') handleDeleteCombo(deleteConfirm.id);
              }}
            >
              <Trash2 size={14} className="mr-2" />
              Delete
            </Button>
          </div>
        </div>
      </Modal>

      {/* ==================== CATEGORY MODAL ==================== */}
      <Modal
        isOpen={showCategoryModal}
        onClose={resetCategoryForm}
        title={editingCategoryId ? 'Edit Category' : 'New Category'}
      >
        <div className="space-y-4">
          {/* Language tabs */}
          <div className="flex gap-1 p-1 glass rounded-xl">
            {LANG_TABS.map(({ key, label, flag }) => (
              <button
                key={key}
                onClick={() => setActiveLangTab(key)}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1 ${
                  activeLangTab === key
                    ? 'gradient-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{flag}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Name input for active language */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">
              Category Name ({LANG_TABS.find(l => l.key === activeLangTab)?.label})
              {activeLangTab === 'en' && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="text"
              value={catNames[activeLangTab] || ''}
              onChange={(e) => setCatNames({ ...catNames, [activeLangTab]: e.target.value })}
              placeholder={activeLangTab === 'en' ? 'e.g., Hot Drinks' : `Translation in ${LANG_TABS.find(l => l.key === activeLangTab)?.label}`}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
            />
            {/* Show filled languages indicator */}
            <div className="flex gap-1 mt-2">
              {LANG_TABS.map(({ key, flag }) => (
                <span
                  key={key}
                  className={`text-xs px-1.5 py-0.5 rounded ${
                    catNames[key] ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-muted-foreground/50'
                  }`}
                >
                  {flag} {catNames[key] ? 'Done' : 'Empty'}
                </span>
              ))}
            </div>
          </div>

          {/* Category Image */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Category Image (optional)</label>
            {catImage ? (
              <div className="relative w-full h-32 rounded-xl overflow-hidden">
                <img src={getImageUrl(catImage)} alt="" className="w-full h-full object-cover" />
                <button
                  onClick={() => setCatImage('')}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-red-500/80 transition-colors"
                >
                  <X size={14} className="text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-24 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/50 cursor-pointer transition-colors">
                {catUploading ? (
                  <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ImagePlus size={20} className="text-muted-foreground mb-1" />
                    <span className="text-xs text-muted-foreground">Upload cover image</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleCatImageUpload} className="hidden" disabled={catUploading} />
              </label>
            )}
          </div>

          <Button onClick={handleSaveCategory} className="w-full" disabled={!catNames.en}>
            {editingCategoryId ? 'Update Category' : 'Create Category'}
          </Button>
        </div>
      </Modal>

      {/* ==================== PRODUCT MODAL ==================== */}
      <Modal
        isOpen={showProductModal}
        onClose={resetProductForm}
        title={editingProductId ? 'Edit Product' : 'New Product'}
      >
        <div className="space-y-4">
          {/* Product Image - at the top for visual impact */}
          <div>
            {prodImage ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden">
                <img src={getImageUrl(prodImage)} alt="Preview" className="w-full h-full object-cover" />
                <button
                  onClick={() => setProdImage('')}
                  className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-red-500/80 transition-colors"
                >
                  <X size={14} className="text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-32 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/50 cursor-pointer transition-colors">
                {uploading ? (
                  <div className="w-6 h-6 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ImagePlus size={24} className="text-muted-foreground mb-2" />
                    <span className="text-sm text-muted-foreground">Click to upload image</span>
                    <span className="text-xs text-muted-foreground mt-1">JPEG, PNG, WebP (max 5MB)</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" disabled={uploading} />
              </label>
            )}
          </div>

          {/* Language tabs */}
          <div className="flex gap-1 p-1 glass rounded-xl">
            {LANG_TABS.map(({ key, label, flag }) => (
              <button
                key={key}
                onClick={() => setProdLangTab(key)}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1 ${
                  prodLangTab === key
                    ? 'gradient-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{flag}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Name input */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">
              Product Name ({LANG_TABS.find(l => l.key === prodLangTab)?.label})
              {prodLangTab === 'en' && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="text"
              value={prodNames[prodLangTab] || ''}
              onChange={(e) => setProdNames({ ...prodNames, [prodLangTab]: e.target.value })}
              placeholder={prodLangTab === 'en' ? 'e.g., Turkish Coffee' : `Translation...`}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
            />
            <div className="flex gap-1 mt-2">
              {LANG_TABS.map(({ key, flag }) => (
                <span
                  key={key}
                  className={`text-xs px-1.5 py-0.5 rounded ${
                    prodNames[key] ? 'bg-green-500/20 text-green-400' : 'bg-white/5 text-muted-foreground/50'
                  }`}
                >
                  {flag} {prodNames[key] ? 'Done' : 'Empty'}
                </span>
              ))}
            </div>
          </div>

          {/* Price & Category side by side */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm text-muted-foreground mb-1.5 block">
                Price <span className="text-red-400">*</span>
              </label>
              <div className="relative">
                <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="number"
                  step="0.01"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full pl-8 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
                />
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground mb-1.5 block">
                Category <span className="text-red-400">*</span>
              </label>
              <select
                value={prodCategoryId}
                onChange={(e) => setProdCategoryId(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 bg-background transition-colors"
              >
                <option value="">Select...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name.en}</option>
                ))}
              </select>
            </div>
          </div>

          <Button onClick={handleSaveProduct} className="w-full" disabled={!prodNames.en || !prodPrice || !prodCategoryId}>
            {editingProductId ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </Modal>

      {/* ==================== COMBO MODAL ==================== */}
      <Modal isOpen={showComboModal} onClose={resetComboForm} title={editingComboId ? 'Edit Combo Set' : 'Create Combo Set'}>
        <div className="space-y-4">
          {/* Combo Image */}
          <div>
            {comboImage ? (
              <div className="relative w-full h-32 rounded-xl overflow-hidden">
                <img src={getImageUrl(comboImage)} alt="" className="w-full h-full object-cover" />
                <button onClick={() => setComboImage('')} className="absolute top-2 right-2 p-1.5 rounded-full bg-black/60 hover:bg-red-500/80">
                  <X size={14} className="text-white" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center w-full h-24 rounded-xl border-2 border-dashed border-white/10 hover:border-purple-500/50 cursor-pointer transition-colors">
                {comboUploading ? (
                  <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><ImagePlus size={20} className="text-muted-foreground mb-1" /><span className="text-xs text-muted-foreground">Upload combo image</span></>
                )}
                <input type="file" accept="image/*" onChange={handleComboImageUpload} className="hidden" disabled={comboUploading} />
              </label>
            )}
          </div>

          {/* Language tabs */}
          <div className="flex gap-1 p-1 glass rounded-xl">
            {LANG_TABS.map(({ key, label, flag }) => (
              <button
                key={key}
                onClick={() => setComboLangTab(key)}
                className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center justify-center gap-1 ${
                  comboLangTab === key
                    ? 'gradient-primary text-white'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <span>{flag}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            ))}
          </div>

          {/* Name input */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">
              Combo Name ({LANG_TABS.find(l => l.key === comboLangTab)?.label})
              {comboLangTab === 'en' && <span className="text-red-400 ml-1">*</span>}
            </label>
            <input
              type="text"
              value={comboNames[comboLangTab] || ''}
              onChange={(e) => setComboNames({ ...comboNames, [comboLangTab]: e.target.value })}
              placeholder={comboLangTab === 'en' ? 'e.g., Breakfast Set' : `Translation...`}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
            />
          </div>

          {/* Price */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Set Price <span className="text-red-400">*</span></label>
            <div className="relative">
              <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="number"
                step="0.01"
                value={comboPrice}
                onChange={(e) => setComboPrice(e.target.value)}
                placeholder="0.00"
                className="w-full pl-8 pr-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
              />
            </div>
          </div>

          {/* Product Selection */}
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">
              Select Products <span className="text-red-400">*</span>
              {comboItems.length > 0 && (
                <span className="ml-2 text-xs text-purple-400">({comboItems.length} selected)</span>
              )}
            </label>

            {/* Search within products */}
            <div className="relative mb-2">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={comboSearchQuery}
                onChange={(e) => setComboSearchQuery(e.target.value)}
                placeholder="Search products..."
                className="w-full pl-8 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-sm transition-colors"
              />
            </div>

            {/* Category filter chips */}
            {categories.length > 1 && (
              <div className="flex gap-1 mb-2 overflow-x-auto pb-1 scrollbar-hide">
                <button
                  onClick={() => setComboCategoryFilter(null)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all ${
                    !comboCategoryFilter
                      ? 'gradient-primary text-white'
                      : 'bg-white/5 text-muted-foreground hover:text-foreground'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setComboCategoryFilter(
                      comboCategoryFilter === cat.id ? null : cat.id
                    )}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-all ${
                      comboCategoryFilter === cat.id
                        ? 'gradient-primary text-white'
                        : 'bg-white/5 text-muted-foreground hover:text-foreground'
                    }`}
                  >
                    {cat.name.en}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-48 overflow-y-auto space-y-1 glass rounded-xl p-2">
              {allProducts
                .filter((p) => {
                  let match = true;
                  if (comboCategoryFilter) {
                    match = p.categoryId === comboCategoryFilter;
                  }
                  if (match && comboSearchQuery) {
                    const q = comboSearchQuery.toLowerCase();
                    match = Object.values(p.name).some((n) => n.toLowerCase().includes(q)) ||
                      p.categoryName.toLowerCase().includes(q);
                  }
                  return match;
                })
                .map((product) => {
                  const selected = comboItems.find((i) => i.productId === product.id);
                  return (
                    <div key={product.id} className={`flex items-center gap-2 p-2 rounded-lg transition-colors ${
                      selected ? 'bg-purple-500/10' : 'hover:bg-white/5'
                    }`}>
                      <button onClick={() => toggleComboProduct(product.id)}
                        className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
                          selected ? 'gradient-primary' : 'border border-white/20'
                        }`}>
                        {selected && <Check size={12} className="text-white" />}
                      </button>
                      <div className="w-6 h-6 rounded overflow-hidden bg-white/5 flex items-center justify-center flex-shrink-0">
                        {product.image ? (
                          <img src={getImageUrl(product.image)} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <Package size={10} className="text-muted-foreground" />
                        )}
                      </div>
                      <span className="text-sm flex-1 truncate">{product.name.en}</span>
                      <span className="text-xs text-muted-foreground">{formatCurrency(parseFloat(product.price))}</span>
                      {selected && (
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateComboItemQty(product.id, selected.quantity - 1)}
                            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs transition-colors">-</button>
                          <span className="text-xs w-5 text-center font-medium">{selected.quantity}</span>
                          <button onClick={() => updateComboItemQty(product.id, selected.quantity + 1)}
                            className="w-6 h-6 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-xs transition-colors">+</button>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Selected items summary */}
            {comboItems.length > 0 && (
              <div className="mt-2 p-2 rounded-lg bg-green-500/10 border border-green-500/20">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-green-400 font-medium">
                    {comboItems.reduce((sum, i) => sum + i.quantity, 0)} items selected
                  </span>
                  {comboPrice && (() => {
                    const totalIndividual = comboItems.reduce((sum, item) => {
                      const product = allProducts.find((p) => p.id === item.productId);
                      return sum + (product ? parseFloat(product.price) * item.quantity : 0);
                    }, 0);
                    const savings = totalIndividual - parseFloat(comboPrice);
                    return (
                      <span className={savings > 0 ? 'text-green-400' : 'text-muted-foreground'}>
                        Individual: {formatCurrency(totalIndividual)}
                        {savings > 0 && ` (save ${formatCurrency(savings)})`}
                      </span>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          <Button onClick={handleSaveCombo} className="w-full" disabled={!comboNames.en || !comboPrice || comboItems.length === 0}>
            {editingComboId ? 'Update Combo Set' : 'Create Combo Set'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

// Empty State Component
function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center"
    >
      <div className="mb-4">{icon}</div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-4">{description}</p>
      {action}
    </motion.div>
  );
}
