import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { marked } from 'marked';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  LogOut,
  Plus,
  Save,
  Trash2,
  Upload,
  FileText,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Calendar,
  User,
} from 'lucide-react';
import SeoHead from '../components/SeoHead';
import RichTextEditor from '../components/RichTextEditor';

const CATEGORIES = [
  'Vocational Training',
  'Peacebuilding',
  'Artisan Stories',
  'Community Events',
  'Partnerships',
  'Impact Updates',
];

function createEmptyPost() {
  return {
    sha: null,
    title: '',
    slug: '',
    date: new Date().toISOString().split('T')[0],
    author: 'WOPEDE Editorial Team',
    category: 'Impact Updates',
    coverImage: '/assets/waving.jpg',
    excerpt: '',
    published: true,
    content: '',
  };
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function Admin() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState('soudfuad103@gmail.com');

  const [loginEmail, setLoginEmail] = useState('soudfuad103@gmail.com');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [posts, setPosts] = useState([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [editingPost, setEditingPost] = useState(createEmptyPost);
  const [editorPostKey, setEditorPostKey] = useState('new-0');
  const [slugTouched, setSlugTouched] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [localPreviewMap, setLocalPreviewMap] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const coverInputRef = useRef(null);

  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/session', { credentials: 'include' });
      const data = await res.json();
      if (data.authenticated) {
        setAuthenticated(true);
        setAdminEmail(data.email);
        await fetchPosts();
      } else {
        setAuthenticated(false);
      }
    } catch {
      setAuthenticated(false);
    } finally {
      setAuthLoading(false);
    }
  }

  async function fetchPosts() {
    setLoadingPosts(true);
    setErrorMessage(null);
    try {
      const res = await fetch('/api/posts', { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load blog posts.');
      const loaded = data.posts || [];
      setPosts(loaded);
      if (loaded.length > 0 && !editingPost.title && !editingPost.sha) {
        setEditingPost(loaded[0]);
        setEditorPostKey(`${loaded[0].slug}-${loaded[0].sha || '0'}`);
        setSlugTouched(true);
      }
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoadingPosts(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setLoginSubmitting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed. Please check your credentials.');
      }
      setAuthenticated(true);
      setAdminEmail(data.email);
      setLoginPassword('');
      await fetchPosts();
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setLoginSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/logout', { method: 'POST', credentials: 'include' });
    setAuthenticated(false);
    setPosts([]);
    setEditingPost(createEmptyPost());
    setEditorPostKey(`new-${Date.now()}`);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleSelectNew() {
    setEditingPost(createEmptyPost());
    setEditorPostKey(`new-${Date.now()}`);
    setSlugTouched(false);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleSelectPost(post) {
    setEditingPost({ ...post });
    setEditorPostKey(`${post.slug}-${post.sha || Date.now()}`);
    setSlugTouched(true);
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleTitleChange(val) {
    setEditingPost((prev) => ({
      ...prev,
      title: val,
      slug: !slugTouched && !prev.sha ? slugify(val) : prev.slug,
    }));
  }

  async function uploadImageFile(file) {
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('Could not read selected image file.'));
      reader.readAsDataURL(file);
    });

    const res = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        filename: file.name,
        contentBase64: dataUrl,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Image upload failed.');

    setLocalPreviewMap((prev) => ({ ...prev, [data.url]: dataUrl }));
    return { ...data, previewUrl: dataUrl };
  }

  async function handleCoverUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingCover(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const data = await uploadImageFile(file);
      setEditingPost((prev) => ({ ...prev, coverImage: data.url }));
      setStatusMessage(`Uploaded cover image ${data.filename}.`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setUploadingCover(false);
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  }

  async function handleInlineUpload(file) {
    setErrorMessage(null);
    try {
      const data = await uploadImageFile(file);
      setStatusMessage(`Uploaded & inserted ${data.filename} into your story.`);
      return data;
    } catch (err) {
      setErrorMessage(err.message);
      return null;
    }
  }

  async function handleSavePost(e) {
    e.preventDefault();
    if (!editingPost.content?.trim()) {
      setErrorMessage('Please write your article content before saving.');
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(editingPost),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save blog post.');

      const savedPost = data.post;
      setEditingPost(savedPost);
      setSlugTouched(true);
      setPosts((prev) => {
        const exists = prev.some((p) => p.slug === savedPost.slug);
        const next = exists
          ? prev.map((p) => (p.slug === savedPost.slug ? savedPost : p))
          : [savedPost, ...prev];
        return next.sort((a, b) => new Date(b.date) - new Date(a.date));
      });

      setStatusMessage(
        savedPost.published
          ? 'Published to GitHub! Cloudflare Pages is rebuilding and your story will go live in ~20–30 seconds.'
          : 'Saved as draft in GitHub.'
      );
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeletePost(post) {
    if (!window.confirm(`Delete "${post.title}" permanently from GitHub?`)) return;

    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch(
        `/api/posts?slug=${encodeURIComponent(post.slug)}&sha=${encodeURIComponent(post.sha || '')}`,
        { method: 'DELETE', credentials: 'include' }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete post.');

      const remaining = posts.filter((p) => p.slug !== post.slug);
      setPosts(remaining);
      if (editingPost.slug === post.slug) {
        const nextPost = remaining[0] || createEmptyPost();
        setEditingPost(nextPost);
        setEditorPostKey(remaining[0] ? `${nextPost.slug}-${nextPost.sha || '0'}` : `new-${Date.now()}`);
        setSlugTouched(Boolean(remaining[0]));
      }
      setStatusMessage(`Deleted "${post.title}". Cloudflare Pages will redeploy shortly.`);
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  const previewHtml = useMemo(() => {
    let md = editingPost.content || '*Nothing written yet...*';
    for (const [assetPath, dataUrl] of Object.entries(localPreviewMap)) {
      md = md.split(assetPath).join(dataUrl);
    }
    return marked.parse(md);
  }, [editingPost.content, localPreviewMap]);

  const resolvedCoverPreview =
    localPreviewMap[editingPost.coverImage] || editingPost.coverImage || '/assets/waving.jpg';

  if (authLoading) {
    return (
      <div className="pt-32 pb-20 min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-900">
        <SeoHead title="Admin Portal" path="/admin" noIndex />
        <div className="flex items-center space-x-3 text-gray-600 dark:text-gray-300">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="font-medium">Checking admin session...</span>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="pt-32 pb-20 min-h-screen flex items-center justify-center bg-slate-50 dark:bg-gray-900 px-4">
        <SeoHead title="Admin Login" path="/admin" noIndex />

        <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 p-8 space-y-6">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-xl bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
              WOPEDE Blog Studio
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Sign in with your administrator email and password to write and publish stories.
            </p>
          </div>

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" aria-hidden="true" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 min-h-[44px] rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="soudfuad103@gmail.com"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold uppercase tracking-wider text-gray-700 dark:text-gray-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" aria-hidden="true" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full pl-10 pr-11 py-2.5 min-h-[44px] rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter admin password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1.5 p-2 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full min-h-[44px] inline-flex items-center justify-center space-x-2 px-6 py-3 rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-sm"
            >
              {loginSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <span>Sign In to Blog Studio</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20 min-h-screen bg-slate-100/70 dark:bg-gray-950">
      <SeoHead title="Blog Studio" path="/admin" noIndex />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {/* Top Studio Bar */}
        <div className="bg-white dark:bg-gray-900 rounded-2xl px-5 py-4 border border-gray-200/80 dark:border-gray-800 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              aria-label={sidebarOpen ? 'Hide articles sidebar' : 'Show articles sidebar'}
              title={sidebarOpen ? 'Focus mode (hide sidebar)' : 'Show articles list'}
              className="p-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              {sidebarOpen ? <PanelLeftClose className="w-5 h-5" /> : <PanelLeftOpen className="w-5 h-5" />}
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white">
                WOPEDE Publishing Studio
              </h1>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Signed in as <span className="font-semibold text-blue-600 dark:text-blue-400">{adminEmail}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectNew}
              className="inline-flex items-center space-x-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>New Story</span>
            </button>

            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="inline-flex items-center space-x-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <Eye className="w-4 h-4" />
              <span>Preview</span>
            </button>

            <Link
              to="/blog"
              className="inline-flex items-center space-x-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Live Blog</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center space-x-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Status / Error Alerts */}
        {statusMessage && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-sm flex items-start space-x-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-200 text-sm flex items-start space-x-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Collapsible Articles Drawer */}
          {sidebarOpen && (
            <aside className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-xs overflow-hidden">
              <div className="p-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
                <h2 className="font-bold text-xs uppercase tracking-wider text-gray-600 dark:text-gray-300 flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Stories ({posts.length})</span>
                </h2>
                {loadingPosts && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800 max-h-[75vh] overflow-y-auto">
                {posts.length === 0 && !loadingPosts ? (
                  <p className="p-6 text-sm text-gray-500 dark:text-gray-400 text-center">
                    No stories yet. Click &ldquo;New Story&rdquo; to begin!
                  </p>
                ) : (
                  posts.map((post) => {
                    const isSelected = editingPost.slug === post.slug && editingPost.sha === post.sha;
                    return (
                      <div
                        key={post.slug}
                        className={`p-3.5 transition-colors ${
                          isSelected
                            ? 'bg-blue-50/90 dark:bg-blue-900/20 border-l-4 border-blue-600'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleSelectPost(post)}
                            className="text-left flex-1 space-y-1.5"
                          >
                            <div className="flex items-center space-x-2">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  post.published
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                    : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                                }`}
                              >
                                {post.published ? 'Live' : 'Draft'}
                              </span>
                              <span className="text-[11px] text-gray-400">{post.date}</span>
                            </div>
                            <h3 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-2 leading-snug">
                              {post.title}
                            </h3>
                            <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400">
                              {post.category}
                            </p>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeletePost(post)}
                            aria-label={`Delete ${post.title}`}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </aside>
          )}

          {/* Main Writing Canvas */}
          <form
            onSubmit={handleSavePost}
            className={`${
              sidebarOpen ? 'lg:col-span-8 xl:col-span-9' : 'lg:col-span-12 max-w-4xl mx-auto w-full'
            } bg-white dark:bg-gray-900 rounded-2xl border border-gray-200/80 dark:border-gray-800 shadow-xs overflow-hidden`}
          >
            {/* Visual Cover Banner */}
            <div className="relative h-56 sm:h-64 bg-gray-100 dark:bg-gray-800 group">
              <img
                src={resolvedCoverPreview}
                alt="Story cover"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent flex items-end justify-between p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-600 text-white shadow-sm">
                    {editingPost.category}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold shadow-sm ${
                      editingPost.published
                        ? 'bg-emerald-500 text-white'
                        : 'bg-amber-500 text-white'
                    }`}
                  >
                    {editingPost.published ? 'Will Publish Live' : 'Draft Mode'}
                  </span>
                </div>

                <div>
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold bg-white/95 hover:bg-white text-gray-900 shadow-md transition-all"
                  >
                    {uploadingCover ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>{uploadingCover ? 'Uploading Cover...' : 'Change Cover Photo'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              {/* Medium-Style Large Headline */}
              <div>
                <input
                  type="text"
                  required
                  value={editingPost.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Enter your story headline..."
                  className="w-full text-2xl sm:text-4xl font-extrabold text-gray-900 dark:text-white bg-transparent border-0 border-b border-transparent focus:border-blue-500 focus:outline-none pb-2 placeholder:text-gray-300 dark:placeholder:text-gray-600"
                />
              </div>

              {/* Clean Story Metadata Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                    Category
                  </label>
                  <select
                    value={editingPost.category}
                    onChange={(e) =>
                      setEditingPost((prev) => ({ ...prev, category: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    value={editingPost.author}
                    onChange={(e) =>
                      setEditingPost((prev) => ({ ...prev, author: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                    Publish Date
                  </label>
                  <input
                    type="date"
                    required
                    value={editingPost.date}
                    onChange={(e) => setEditingPost((prev) => ({ ...prev, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1">
                    URL Slug
                  </label>
                  <input
                    type="text"
                    required
                    readOnly={Boolean(editingPost.sha)}
                    value={editingPost.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setEditingPost((prev) => ({ ...prev, slug: slugify(e.target.value) }));
                    }}
                    placeholder="story-url-slug"
                    className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-white text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 read-only:opacity-60"
                  />
                </div>
              </div>

              {/* SEO Excerpt */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                    Short SEO Summary (Shown on Google &amp; Social Media Cards) *
                  </label>
                  <span
                    className={`text-xs font-medium ${
                      editingPost.excerpt.length > 160 ? 'text-amber-600' : 'text-gray-400'
                    }`}
                  >
                    {editingPost.excerpt.length} / 160 chars
                  </span>
                </div>
                <textarea
                  required
                  rows={2}
                  value={editingPost.excerpt}
                  onChange={(e) => setEditingPost((prev) => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="Write a crisp 1–2 sentence summary of this story..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-slate-50 dark:bg-gray-800/50 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Visual WYSIWYG Rich Text Editor */}
              <RichTextEditor
                postKey={editorPostKey}
                value={editingPost.content}
                onChange={(md) => setEditingPost((prev) => ({ ...prev, content: md }))}
                onUploadImage={handleInlineUpload}
                localPreviewMap={localPreviewMap}
              />

              {/* Bottom Action Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                <label className="inline-flex items-center space-x-2.5 cursor-pointer text-sm font-semibold text-gray-700 dark:text-gray-200">
                  <input
                    type="checkbox"
                    checked={editingPost.published}
                    onChange={(e) =>
                      setEditingPost((prev) => ({ ...prev, published: e.target.checked }))
                    }
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <span>Publish live to wopedecbo.org/blog</span>
                </label>

                <div className="flex items-center space-x-3">
                  <button
                    type="button"
                    onClick={() => setPreviewOpen(true)}
                    className="inline-flex items-center space-x-1.5 px-5 py-2.5 min-h-[44px] rounded-xl font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview Story</span>
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center space-x-2 px-6 py-2.5 min-h-[44px] rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 shadow-sm"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>
                      {saving
                        ? 'Saving to GitHub...'
                        : editingPost.published
                        ? 'Save & Publish'
                        : 'Save Draft'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Full Story Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-white dark:bg-gray-900 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-gray-200 dark:border-gray-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-gray-900/95 backdrop-blur-sm px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Live Article Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="Close preview"
                className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <span className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300">
                {editingPost.category}
              </span>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white leading-tight">
                {editingPost.title || 'Untitled Story'}
              </h2>
              <p className="text-base text-gray-600 dark:text-gray-300">
                {editingPost.excerpt}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500 dark:text-gray-400">
                <span className="inline-flex items-center space-x-1.5">
                  <User className="w-4 h-4 text-blue-500" />
                  <span>{editingPost.author}</span>
                </span>
                <span className="inline-flex items-center space-x-1.5">
                  <Calendar className="w-4 h-4 text-blue-500" />
                  <span>{editingPost.date}</span>
                </span>
              </div>
              <img
                src={resolvedCoverPreview}
                alt={editingPost.title || 'Cover'}
                className="w-full max-h-[420px] object-cover rounded-2xl shadow-md"
              />
              <div
                className="article-prose text-gray-800 dark:text-gray-200 text-lg leading-relaxed"
                dangerouslySetInnerHTML={{ __html: previewHtml }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
