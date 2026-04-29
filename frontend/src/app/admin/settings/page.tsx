'use client';

import { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { api, getImageUrl } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Upload, X, Coffee, Save, ImageIcon, Palette, Sun, Moon, Lock, Mail, Eye, EyeOff, Shield } from 'lucide-react';
import { useAdminStore } from '@/store/admin-store';
import toast from 'react-hot-toast';

interface CafeSettings {
  name?: string;
  logo?: string;
  backgroundColorLight?: string;
  backgroundColorDark?: string;
  accentColorLight?: string;
  accentColorDark?: string;
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<CafeSettings>({});
  const [name, setName] = useState('');
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bgLight, setBgLight] = useState('#f8f8f8');
  const [bgDark, setBgDark] = useState('#0a0f1a');
  const [accentLight, setAccentLight] = useState('#7c3aed');
  const [accentDark, setAccentDark] = useState('#a78bfa');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  // Account security
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [showEmailPw, setShowEmailPw] = useState(false);
  const [changingEmail, setChangingEmail] = useState(false);
  const { user, updateAuth } = useAdminStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<CafeSettings>('/admin/settings').then((data) => {
      setSettings(data);
      setName(data.name || '');
      if (data.logo) setLogoPreview(getImageUrl(data.logo));
      if (data.backgroundColorLight) setBgLight(data.backgroundColorLight);
      if (data.backgroundColorDark) setBgDark(data.backgroundColorDark);
      if (data.accentColorLight) setAccentLight(data.accentColorLight);
      if (data.accentColorDark) setAccentDark(data.accentColorDark);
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

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    setChangingPassword(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword,
        newPassword,
      }, true);
      toast.success('Password changed successfully');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to change password');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleChangeEmail = async () => {
    if (!newEmail || !emailPassword) {
      toast.error('Please fill in all fields');
      return;
    }
    setChangingEmail(true);
    try {
      const data = await api.put<{ token: string; user: any }>('/auth/change-email', {
        newEmail,
        password: emailPassword,
      }, true);
      updateAuth(data.token, data.user);
      toast.success('Email changed successfully');
      setNewEmail('');
      setEmailPassword('');
    } catch (error: any) {
      toast.error(error.message || 'Failed to change email');
    } finally {
      setChangingEmail(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.put<CafeSettings>('/admin/settings', {
        name,
        logo: settings.logo || null,
        backgroundColorLight: bgLight || null,
        backgroundColorDark: bgDark || null,
        accentColorLight: accentLight || null,
        accentColorDark: accentDark || null,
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

      {/* Background Colors */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card>
          <CardContent>
            <h3 className="text-lg font-semibold mb-2">Menu Background Colors</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Set separate background colors for light and dark mode. Customers can switch between modes and will see the corresponding color.
            </p>

            <div className="grid grid-cols-2 gap-4">
              {/* Light Mode */}
              <div className="space-y-3 p-4 rounded-2xl border border-white/10 bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Sun size={16} className="text-yellow-500" />
                  <span className="text-sm font-semibold">Light Mode</span>
                </div>
                <input
                  type="color"
                  value={bgLight}
                  onChange={(e) => setBgLight(e.target.value)}
                  className="w-full h-12 rounded-xl cursor-pointer border-2 border-white/10 bg-transparent [&::-webkit-color-swatch-wrapper]:p-1 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                />
                <input
                  type="text"
                  value={bgLight}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) setBgLight(val);
                  }}
                  placeholder="#f8f8f8"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm font-mono"
                />
                <div
                  className="rounded-xl h-16 border border-black/10 flex items-center justify-center"
                  style={{ backgroundColor: bgLight }}
                >
                  <span className="text-xs font-medium px-2 py-1 rounded-md bg-black/10 text-black/70">
                    Preview
                  </span>
                </div>
                <button
                  onClick={() => setBgLight('#f8f8f8')}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Reset default
                </button>
              </div>

              {/* Dark Mode */}
              <div className="space-y-3 p-4 rounded-2xl border border-white/10 bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Moon size={16} className="text-blue-400" />
                  <span className="text-sm font-semibold">Dark Mode</span>
                </div>
                <input
                  type="color"
                  value={bgDark}
                  onChange={(e) => setBgDark(e.target.value)}
                  className="w-full h-12 rounded-xl cursor-pointer border-2 border-white/10 bg-transparent [&::-webkit-color-swatch-wrapper]:p-1 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                />
                <input
                  type="text"
                  value={bgDark}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) setBgDark(val);
                  }}
                  placeholder="#0a0f1a"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm font-mono"
                />
                <div
                  className="rounded-xl h-16 border border-white/10 flex items-center justify-center"
                  style={{ backgroundColor: bgDark }}
                >
                  <span className="text-xs font-medium px-2 py-1 rounded-md bg-white/10 text-white/70">
                    Preview
                  </span>
                </div>
                <button
                  onClick={() => setBgDark('#0a0f1a')}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Reset default
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Accent / Button Colors */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
        <Card>
          <CardContent>
            <h3 className="text-lg font-semibold mb-2">Button & Accent Colors</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Customize the primary button and accent color for light and dark mode. This affects buttons, highlights, and interactive elements on the customer menu.
            </p>

            <div className="grid grid-cols-2 gap-4">
              {/* Light Mode Accent */}
              <div className="space-y-3 p-4 rounded-2xl border border-white/10 bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Sun size={16} className="text-yellow-500" />
                  <span className="text-sm font-semibold">Light Mode</span>
                </div>
                <input
                  type="color"
                  value={accentLight}
                  onChange={(e) => setAccentLight(e.target.value)}
                  className="w-full h-12 rounded-xl cursor-pointer border-2 border-white/10 bg-transparent [&::-webkit-color-swatch-wrapper]:p-1 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                />
                <input
                  type="text"
                  value={accentLight}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) setAccentLight(val);
                  }}
                  placeholder="#7c3aed"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm font-mono"
                />
                <div className="rounded-xl h-16 border border-black/10 flex items-center justify-center gap-2 bg-gray-50">
                  <span
                    className="text-xs font-semibold px-4 py-2 rounded-xl text-white"
                    style={{ backgroundColor: accentLight }}
                  >
                    Button
                  </span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: accentLight }}
                  >
                    Accent Text
                  </span>
                </div>
                <button
                  onClick={() => setAccentLight('#7c3aed')}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Reset default
                </button>
              </div>

              {/* Dark Mode Accent */}
              <div className="space-y-3 p-4 rounded-2xl border border-white/10 bg-white/5">
                <div className="flex items-center gap-2 mb-2">
                  <Moon size={16} className="text-blue-400" />
                  <span className="text-sm font-semibold">Dark Mode</span>
                </div>
                <input
                  type="color"
                  value={accentDark}
                  onChange={(e) => setAccentDark(e.target.value)}
                  className="w-full h-12 rounded-xl cursor-pointer border-2 border-white/10 bg-transparent [&::-webkit-color-swatch-wrapper]:p-1 [&::-webkit-color-swatch]:rounded-lg [&::-webkit-color-swatch]:border-none"
                />
                <input
                  type="text"
                  value={accentDark}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (/^#[0-9A-Fa-f]{0,6}$/.test(val)) setAccentDark(val);
                  }}
                  placeholder="#a78bfa"
                  className="w-full px-3 py-2 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm font-mono"
                />
                <div className="rounded-xl h-16 border border-white/10 flex items-center justify-center gap-2" style={{ backgroundColor: '#0a0f1a' }}>
                  <span
                    className="text-xs font-semibold px-4 py-2 rounded-xl text-white"
                    style={{ backgroundColor: accentDark }}
                  >
                    Button
                  </span>
                  <span
                    className="text-xs font-semibold"
                    style={{ color: accentDark }}
                  >
                    Accent Text
                  </span>
                </div>
                <button
                  onClick={() => setAccentDark('#a78bfa')}
                  className="text-[11px] text-muted-foreground hover:text-foreground transition-colors"
                >
                  Reset default
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Account Security */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <Card>
          <CardContent>
            <div className="flex items-center gap-2 mb-4">
              <Shield size={20} className="text-purple-400" />
              <h3 className="text-lg font-semibold">Account Security</h3>
            </div>

            {/* Change Email */}
            <div className="mb-6 pb-6 border-b border-white/10">
              <h4 className="text-sm font-semibold mb-1">Change Login Email</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Current: <span className="font-mono text-foreground">{user?.email}</span>
              </p>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">New Email</label>
                  <div className="relative">
                    <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="new@email.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Confirm with Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showEmailPw ? 'text' : 'password'}
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      placeholder="Current password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEmailPw(!showEmailPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showEmailPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  onClick={handleChangeEmail}
                  disabled={changingEmail || !newEmail || !emailPassword}
                  className="w-full"
                >
                  {changingEmail ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <Mail size={16} className="mr-2" />
                  )}
                  {changingEmail ? 'Updating...' : 'Update Email'}
                </Button>
              </div>
            </div>

            {/* Change Password */}
            <div>
              <h4 className="text-sm font-semibold mb-3">Change Password</h4>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Current Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw(!showCurrentPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showCurrentPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">New Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type={showNewPw ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password (min 6 chars)"
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPw(!showNewPw)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showNewPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-muted-foreground mb-1 block">Confirm New Password</label>
                  <div className="relative">
                    <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm new password"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/5 border border-white/10 focus:outline-none focus:border-purple-500/50 transition-colors text-sm"
                    />
                  </div>
                  {newPassword && confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-400 mt-1">Passwords do not match</p>
                  )}
                </div>
                <Button
                  variant="secondary"
                  onClick={handleChangePassword}
                  disabled={changingPassword || !currentPassword || !newPassword || !confirmPassword}
                  className="w-full"
                >
                  {changingPassword ? (
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                  ) : (
                    <Lock size={16} className="mr-2" />
                  )}
                  {changingPassword ? 'Updating...' : 'Update Password'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Save */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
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
