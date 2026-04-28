'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, Package, Layers, ImagePlus, X, Check } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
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

export default function MenuManagementPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [combos, setCombos] = useState<Combo[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'products' | 'combos'>('categories');

  // Category form
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [catNameEn, setCatNameEn] = useState('');
  const [catNameTr, setCatNameTr] = useState('');
  const [catNameTk, setCatNameTk] = useState('');
  const [catNameRu, setCatNameRu] = useState('');
  const [editingCategoryId, setEditingCategoryId] = useState<number | null>(null);

  // Combo form
  const [showComboModal, setShowComboModal] = useState(false);
  const [comboNameEn, setComboNameEn] = useState('');
  const [comboNameTr, setComboNameTr] = useState('');
  const [comboNameTk, setComboNameTk] = useState('');
  const [comboNameRu, setComboNameRu] = useState('');
  const [comboPrice, setComboPrice] = useState('');
  const [comboImage, setComboImage] = useState('');
  const [comboItems, setComboItems] = useState<{ productId: number; quantity: number }[]>([]);
  const [comboUploading, setComboUploading] = useState(false);

  // Product form
  const [showProductModal, setShowProductModal] = useState(false);
  const [prodNameEn, setProdNameEn] = useState('');
  const [prodNameTr, setProdNameTr] = useState('');
  const [prodNameTk, setProdNameTk] = useState('');
  const [prodNameRu, setProdNameRu] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);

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

  // Category handlers
  const handleSaveCategory = async () => {
    if (!catNameEn) return;
    const name = { en: catNameEn, tr: catNameTr || catNameEn, tk: catNameTk || catNameEn, ru: catNameRu || catNameEn };

    try {
      if (editingCategoryId) {
        await api.put(`/menu/categories/${editingCategoryId}`, { name }, true);
        toast.success('Category updated');
      } else {
        await api.post('/menu/categories', { name }, true);
        toast.success('Category created');
      }
      resetCategoryForm();
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save category');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('Delete this category and all its products?')) return;
    try {
      await api.delete(`/menu/categories/${id}`, true);
      toast.success('Category deleted');
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete category');
    }
  };

  const editCategory = (cat: Category) => {
    setCatNameEn(cat.name.en || '');
    setCatNameTr(cat.name.tr || '');
    setCatNameTk(cat.name.tk || '');
    setCatNameRu(cat.name.ru || '');
    setEditingCategoryId(cat.id);
    setShowCategoryModal(true);
  };

  const resetCategoryForm = () => {
    setCatNameEn('');
    setCatNameTr('');
    setCatNameTk('');
    setCatNameRu('');
    setEditingCategoryId(null);
    setShowCategoryModal(false);
  };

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

  // Product handlers
  const handleSaveProduct = async () => {
    if (!prodNameEn || !prodPrice || !prodCategoryId) return;
    const name = { en: prodNameEn, tr: prodNameTr || prodNameEn, tk: prodNameTk || prodNameEn, ru: prodNameRu || prodNameEn };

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
    if (!confirm('Delete this product?')) return;
    try {
      await api.delete(`/menu/products/${id}`, true);
      toast.success('Product deleted');
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete product');
    }
  };

  const editProduct = (prod: Product) => {
    setProdNameEn(prod.name.en || '');
    setProdNameTr(prod.name.tr || '');
    setProdNameTk(prod.name.tk || '');
    setProdNameRu(prod.name.ru || '');
    setProdPrice(prod.price);
    setProdImage(prod.image || '');
    setProdCategoryId(String(prod.categoryId));
    setEditingProductId(prod.id);
    setShowProductModal(true);
  };

  const resetProductForm = () => {
    setProdNameEn('');
    setProdNameTr('');
    setProdNameTk('');
    setProdNameRu('');
    setProdPrice('');
    setProdImage('');
    setProdCategoryId('');
    setEditingProductId(null);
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
    if (!comboNameEn || !comboPrice || comboItems.length === 0) return;
    const name = { en: comboNameEn, tr: comboNameTr || comboNameEn, tk: comboNameTk || comboNameEn, ru: comboNameRu || comboNameEn };
    try {
      await api.post('/menu/combos', {
        name,
        price: parseFloat(comboPrice),
        image: comboImage || undefined,
        items: comboItems,
      }, true);
      toast.success('Combo created');
      resetComboForm();
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create combo');
    }
  };

  const handleDeleteCombo = async (id: number) => {
    if (!confirm('Delete this combo?')) return;
    try {
      await api.delete(`/menu/combos/${id}`, true);
      toast.success('Combo deleted');
      fetchMenu();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete combo');
    }
  };

  const resetComboForm = () => {
    setComboNameEn('');
    setComboNameTr('');
    setComboNameTk('');
    setComboNameRu('');
    setComboPrice('');
    setComboImage('');
    setComboItems([]);
    setShowComboModal(false);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const allProducts = categories.flatMap((cat) =>
    cat.products.map((p) => ({ ...p, categoryName: cat.name.en }))
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Menu Management</h1>
          <p className="text-muted-foreground">Manage categories and products</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => { resetCategoryForm(); setShowCategoryModal(true); }}>
            <Layers size={16} className="mr-2" />
            Add Category
          </Button>
          <Button onClick={() => { resetProductForm(); setShowProductModal(true); }}>
            <Plus size={16} className="mr-2" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 glass rounded-xl p-1 w-fit">
        {(['categories', 'products', 'combos'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab
                ? 'gradient-primary text-white'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {/* Categories View */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, index) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Card>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{cat.name.en}</h3>
                      <p className="text-sm text-muted-foreground">
                        {cat.products.length} products
                      </p>
                      <div className="flex gap-1 mt-2">
                        {cat.name.tr && (
                          <Badge variant="default">{cat.name.tr}</Badge>
                        )}
                        {cat.name.tk && (
                          <Badge variant="default">{cat.name.tk}</Badge>
                        )}
                        {cat.name.ru && (
                          <Badge variant="default">{cat.name.ru}</Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => editCategory(cat)}
                        className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                      >
                        <Edit2 size={16} className="text-blue-400" />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={16} className="text-red-400" />
                      </button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* Products View */}
      {activeTab === 'products' && (
        <Card>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Product</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Category</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Price</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {allProducts.map((product) => (
                    <tr key={product.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center overflow-hidden">
                            {product.image ? (
                              <img src={getImageUrl(product.image)} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Package size={16} className="text-muted-foreground" />
                            )}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{product.name.en}</p>
                            <p className="text-xs text-muted-foreground">{product.name.tr}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge>{product.categoryName}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right text-purple-400 font-medium">
                        {formatCurrency(parseFloat(product.price))}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex gap-1 justify-end">
                          <button
                            onClick={() => editProduct(product)}
                            className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                          >
                            <Edit2 size={14} className="text-blue-400" />
                          </button>
                          <button
                            onClick={() => handleDeleteProduct(product.id)}
                            className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                          >
                            <Trash2 size={14} className="text-red-400" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Combos View */}
      {activeTab === 'combos' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => { resetComboForm(); setShowComboModal(true); }}>
              <Plus size={16} className="mr-2" />
              Add Combo Set
            </Button>
          </div>
          {combos.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">No combo sets yet</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {combos.map((combo, index) => (
                <motion.div
                  key={combo.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Card>
                    <CardContent>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          {combo.image ? (
                            <img src={getImageUrl(combo.image)} alt="" className="w-14 h-14 rounded-xl object-cover" />
                          ) : (
                            <div className="w-14 h-14 rounded-xl bg-purple-500/10 flex items-center justify-center">
                              <Package size={20} className="text-purple-400" />
                            </div>
                          )}
                          <div>
                            <h3 className="font-semibold">{combo.name.en}</h3>
                            <p className="text-sm font-bold text-purple-400">{formatCurrency(parseFloat(combo.price))}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteCombo(combo.id)}
                          className="p-2 rounded-lg hover:bg-red-500/10 transition-colors"
                        >
                          <Trash2 size={16} className="text-red-400" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        {combo.items.map((item) => (
                          <div key={item.id} className="flex justify-between text-sm text-muted-foreground">
                            <span>{item.quantity}x {item.product.name.en || Object.values(item.product.name)[0]}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Combo Modal */}
      <Modal isOpen={showComboModal} onClose={resetComboForm} title="Create Combo Set">
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (English) *</label>
            <input type="text" value={comboNameEn} onChange={(e) => setComboNameEn(e.target.value)}
              placeholder="e.g., Breakfast Set" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Turkish</label>
              <input type="text" value={comboNameTr} onChange={(e) => setComboNameTr(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Turkmen</label>
              <input type="text" value={comboNameTk} onChange={(e) => setComboNameTk(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-sm" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Russian</label>
              <input type="text" value={comboNameRu} onChange={(e) => setComboNameRu(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 text-sm" />
            </div>
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Set Price *</label>
            <input type="number" step="0.01" value={comboPrice} onChange={(e) => setComboPrice(e.target.value)}
              placeholder="e.g., 24.99" className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50" />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Image</label>
            {comboImage ? (
              <div className="relative w-full h-32 rounded-xl overflow-hidden mb-2">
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
                  <><ImagePlus size={20} className="text-muted-foreground mb-1" /><span className="text-xs text-muted-foreground">Upload image</span></>
                )}
                <input type="file" accept="image/*" onChange={handleComboImageUpload} className="hidden" disabled={comboUploading} />
              </label>
            )}
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Select Products *</label>
            <div className="max-h-48 overflow-y-auto space-y-1 glass rounded-xl p-2">
              {allProducts.map((product) => {
                const selected = comboItems.find((i) => i.productId === product.id);
                return (
                  <div key={product.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-white/5 transition-colors">
                    <button onClick={() => toggleComboProduct(product.id)}
                      className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
                        selected ? 'gradient-primary' : 'border border-white/20'
                      }`}>
                      {selected && <Check size={12} className="text-white" />}
                    </button>
                    <span className="text-sm flex-1 truncate">{product.name.en}</span>
                    <span className="text-xs text-muted-foreground">{product.categoryName}</span>
                    {selected && (
                      <div className="flex items-center gap-1">
                        <button onClick={() => updateComboItemQty(product.id, selected.quantity - 1)}
                          className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-xs">-</button>
                        <span className="text-xs w-4 text-center">{selected.quantity}</span>
                        <button onClick={() => updateComboItemQty(product.id, selected.quantity + 1)}
                          className="w-5 h-5 rounded bg-white/10 flex items-center justify-center text-xs">+</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
          <Button onClick={handleSaveCombo} className="w-full" disabled={!comboNameEn || !comboPrice || comboItems.length === 0}>
            Create Combo Set
          </Button>
        </div>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={showCategoryModal}
        onClose={resetCategoryForm}
        title={editingCategoryId ? 'Edit Category' : 'Add Category'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (English) *</label>
            <input
              type="text"
              value={catNameEn}
              onChange={(e) => setCatNameEn(e.target.value)}
              placeholder="e.g., Appetizers"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Turkish)</label>
            <input
              type="text"
              value={catNameTr}
              onChange={(e) => setCatNameTr(e.target.value)}
              placeholder="e.g., Başlangıçlar"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Turkmen)</label>
            <input
              type="text"
              value={catNameTk}
              onChange={(e) => setCatNameTk(e.target.value)}
              placeholder="e.g., Başlangyçlar"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Russian)</label>
            <input
              type="text"
              value={catNameRu}
              onChange={(e) => setCatNameRu(e.target.value)}
              placeholder="e.g., Закуски"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <Button onClick={handleSaveCategory} className="w-full">
            {editingCategoryId ? 'Update Category' : 'Create Category'}
          </Button>
        </div>
      </Modal>

      {/* Product Modal */}
      <Modal
        isOpen={showProductModal}
        onClose={resetProductForm}
        title={editingProductId ? 'Edit Product' : 'Add Product'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (English) *</label>
            <input
              type="text"
              value={prodNameEn}
              onChange={(e) => setProdNameEn(e.target.value)}
              placeholder="e.g., Margherita Pizza"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Turkish)</label>
            <input
              type="text"
              value={prodNameTr}
              onChange={(e) => setProdNameTr(e.target.value)}
              placeholder="e.g., Margarita Pizza"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Turkmen)</label>
            <input
              type="text"
              value={prodNameTk}
              onChange={(e) => setProdNameTk(e.target.value)}
              placeholder="e.g., Margarita Pizza"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Name (Russian)</label>
            <input
              type="text"
              value={prodNameRu}
              onChange={(e) => setProdNameRu(e.target.value)}
              placeholder="e.g., Пицца Маргарита"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Product Image</label>
            {prodImage ? (
              <div className="relative w-full h-40 rounded-xl overflow-hidden mb-2">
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
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Price *</label>
            <input
              type="number"
              step="0.01"
              value={prodPrice}
              onChange={(e) => setProdPrice(e.target.value)}
              placeholder="e.g., 14.99"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50"
            />
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-1.5 block">Category *</label>
            <select
              value={prodCategoryId}
              onChange={(e) => setProdCategoryId(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 bg-background"
            >
              <option value="">Select category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name.en}</option>
              ))}
            </select>
          </div>
          <Button onClick={handleSaveProduct} className="w-full">
            {editingProductId ? 'Update Product' : 'Create Product'}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
