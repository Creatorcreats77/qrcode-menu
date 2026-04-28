'use client';

import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { api, getImageUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, X, Coffee, Save, ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';

interface CafeSettings {
  name?: string;
  logo?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<CafeSettings>({});
  const [name, setName] = useState('');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<CafeSettings>('/admin/settings').then((data) => {
      setSettings(data);
      setName(data.name || '');
      if (data.logo) setLogoPreview(getImageUrl(data.logo));
    }).catch(() => {});
  }, []);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Client-side preview
    const reader = new FileReader();
    reader.onload = (ev) => setLogoPreview(ev.target?.result as string);
    reader.readAsDataURL(file);

    setUploading(true);
    try {
      const data = await api.upload<{ url: string }>('/upload', file);
      setSettings((prev) => ({ ...prev, logo: data.url }));
      toast.success('Logo uploaded');
    } catch (error: any) {
      toast.error(error.message || 'Upload failed');
      setLogoPreview(settings.logo ? getImageUrl(settings.logo) : null);
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    setSettings((prev) => ({ ...prev, logo: undefined }));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.put<CafeSettings>('/admin/settings', {
        name,
        logo: settings.logo || null,
      }, true);
      setSettings(updated);
      toast.success('Settings saved');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your cafe branding</p>
      </div>

      {/* Logo */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <Card>
          <CardContent>
            <h3 className="text-lg font-semibold mb-4">Cafe Logo</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Upload your cafe logo (PNG, SVG, JPG, WebP). This will appear on the customer menu page.
            </p>

            <div className="flex items-start gap-6">
              {/* Preview */}
              <div className="relative group">
                {logoPreview ? (
                  <div className="relative w-28 h-28 rounded-2xl overflow-hidden border-2 border-dashed border-purple-500/30">
                    <img
                      src={logoPreview}
                      alt="Logo"
                      className="w-full h-full object-contain bg-white/5 p-2"
                    />
                    <button
                      onClick={handleRemoveLogo}
                      className="absolute top-1 right-1 p-1 rounded-lg bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <div className="w-28 h-28 rounded-2xl border-2 border-dashed border-white/20 flex flex-col items-center justify-center gap-2 text-muted-foreground">
                    <ImageIcon size={28} />
                    <span className="text-[11px]">No logo</span>
                  </div>
                )}
              </div>

              {/* Upload button */}
              <div className="flex-1 space-y-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <Button
                  variant="secondary"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full"
                >
                  {uploading ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <Upload size={16} className="mr-2" />
                  )}
                  {uploading ? 'Uploading...' : 'Upload Logo'}
                </Button>
                <p className="text-[11px] text-muted-foreground">
                  Max 5MB. Recommended: square image, at least 200x200px.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Cafe Name */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card>
          <CardContent>
            <h3 className="text-lg font-semibold mb-4">Cafe Name</h3>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="My Cafe"
              className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors"
            />
          </CardContent>
        </Card>
      </motion.div>

      {/* Save */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Button onClick={handleSave} disabled={saving} className="w-full h-12">
          {saving ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <Save size={18} className="mr-2" />
              Save Settings
            </>
          )}
        </Button>
      </motion.div>
    </div>
  );
}
