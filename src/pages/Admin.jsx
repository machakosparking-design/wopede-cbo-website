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
  Bold,
  Italic,
  Heading2,
  List,
  Link2,
  ImagePlus,
} from 'lucide-react';
import SeoHead from '../components/SeoHead';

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
  const [slugTouched, setSlugTouched] = useState(false);
  const [editorTab, setEditorTab] = useState('write');

  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadingInline, setUploadingInline] = useState(false);
  const [localPreviewMap, setLocalPreviewMap] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const fileInputRef = useRef(null);
  const inlineFileInputRef = useRef(null);
  const contentRef = useRef(null);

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
      setPosts(data.posts || []);
      if (data.posts?.length > 0 && !editingPost.title && !editingPost.sha) {
        setEditingPost(data.posts[0]);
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
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleSelectNew() {
    setEditingPost(createEmptyPost());
    setSlugTouched(false);
    setEditorTab('write');
    setStatusMessage(null);
    setErrorMessage(null);
  }

  function handleSelectPost(post) {
    setEditingPost({ ...post });
    setSlugTouched(true);
    setEditorTab('write');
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
    return data;
  }

  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const data = await uploadImageFile(file);
      setEditingPost((prev) => ({ ...prev, coverImage: data.url }));
      setStatusMessage(`Uploaded cover image ${data.filename} to GitHub (${data.url}).`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleInlineImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingInline(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const data = await uploadImageFile(file);
      const altText = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'WOPEDE story image';
      const markdownImage = `\n![${altText}](${data.url})\n`;
      const textarea = contentRef.current;

      if (textarea) {
        const start = textarea.selectionStart ?? (editingPost.content || '').length;
        const end = textarea.selectionEnd ?? start;
        const text = editingPost.content || '';
        const nextContent = text.slice(0, start) + markdownImage + text.slice(end);
        setEditingPost((prev) => ({ ...prev, content: nextContent }));
        setTimeout(() => {
          textarea.focus();
          const cursor = start + markdownImage.length;
          textarea.setSelectionRange(cursor, cursor);
        }, 0);
      } else {
        setEditingPost((prev) => ({
          ...prev,
          content: `${prev.content || ''}${markdownImage}`,
        }));
      }

      setStatusMessage(`Uploaded & inserted ${data.filename} into the article body.`);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setUploadingInline(false);
      if (inlineFileInputRef.current) inlineFileInputRef.current.value = '';
    }
  }

  async function handleSavePost(e) {
    e.preventDefault();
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
          ? 'Published to GitHub! Cloudflare Pages is rebuilding and your post will go live in ~20–30 seconds.'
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
        setEditingPost(remaining[0] || createEmptyPost());
        setSlugTouched(Boolean(remaining[0]));
      }
      setStatusMessage(`Deleted "${post.title}". Cloudflare Pages will redeploy shortly.`);
    } catch (err) {
      setErrorMessage(err.message);
    }
  }

  function insertMarkdown(prefix, suffix = '') {
    const textarea = contentRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = editingPost.content || '';
    const selected = text.slice(start, end) || 'text';
    const nextContent = text.slice(0, start) + prefix + selected + suffix + text.slice(end);
    setEditingPost((prev) => ({ ...prev, content: nextContent }));
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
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
              WOPEDE Blog Admin
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Sign in with your administrator email and password to write and publish blog stories.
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
                <span>Sign In to Blog Manager</span>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 min-h-screen bg-slate-50 dark:bg-gray-900">
      <SeoHead title="Blog Manager" path="/admin" noIndex />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Top Admin Bar */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 border border-gray-100 dark:border-gray-700 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
              WOPEDE Blog Content Manager
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Signed in as <span className="font-semibold text-blue-600 dark:text-blue-400">{adminEmail}</span> · Stored on GitHub &amp; hosted free on Cloudflare Pages
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSelectNew}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="w-4 h-4" />
              <span>New Post</span>
            </button>

            <Link
              to="/blog"
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              <ExternalLink className="w-4 h-4" />
              <span>View Blog</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center space-x-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 hover:bg-red-100 dark:hover:bg-red-900/40"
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

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sidebar: Existing Articles */}
          <aside className="lg:col-span-4 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
              <h2 className="font-bold text-sm uppercase tracking-wider text-gray-700 dark:text-gray-200 flex items-center space-x-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <span>All Articles ({posts.length})</span>
              </h2>
              {loadingPosts && <Loader2 className="w-4 h-4 animate-spin text-blue-600" />}
            </div>

            <div className="divide-y divide-gray-100 dark:divide-gray-700 max-h-[680px] overflow-y-auto">
              {posts.length === 0 && !loadingPosts ? (
                <p className="p-6 text-sm text-gray-500 dark:text-gray-400 text-center">
                  No blog posts found yet. Create your first post!
                </p>
              ) : (
                posts.map((post) => {
                  const isSelected = editingPost.slug === post.slug && editingPost.sha === post.sha;
                  return (
                    <div
                      key={post.slug}
                      className={`p-4 transition-colors ${
                        isSelected
                          ? 'bg-blue-50/80 dark:bg-blue-900/20 border-l-4 border-blue-600'
                          : 'hover:bg-gray-50 dark:hover:bg-gray-700/40'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectPost(post)}
                          className="text-left flex-1 space-y-1"
                        >
                          <div className="flex items-center space-x-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                post.published
                                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300'
                                  : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                              }`}
                            >
                              {post.published ? 'Published' : 'Draft'}
                            </span>
                            <span className="text-[11px] text-gray-500 dark:text-gray-400">
                              {post.date}
                            </span>
                          </div>
                          <h3 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-2">
                            {post.title}
                          </h3>
                          <p className="text-xs text-blue-600 dark:text-blue-400">{post.category}</p>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeletePost(post)}
                          aria-label={`Delete ${post.title}`}
                          className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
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

          {/* Right Panel: Article Editor */}
          <form
            onSubmit={handleSavePost}
            className="lg:col-span-8 bg-white dark:bg-gray-800 rounded-2xl border border-gray-100 dark:border-gray-700 shadow-sm p-6 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-700 pb-4">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {editingPost.sha ? 'Edit Blog Post' : 'Write New Blog Post'}
              </h2>
              <label className="inline-flex items-center space-x-2 cursor-pointer text-sm font-semibold text-gray-700 dark:text-gray-200">
                <input
                  type="checkbox"
                  checked={editingPost.published}
                  onChange={(e) =>
                    setEditingPost((prev) => ({ ...prev, published: e.target.checked }))
                  }
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
                <span>Publish Live</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  Article Title *
                </label>
                <input
                  type="text"
                  required
                  value={editingPost.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="e.g. WOPEDE Launches 2026 Tailoring Cohort in Nairobi"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  URL Slug *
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
                  placeholder="wopede-launches-2026-cohort"
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  Category
                </label>
                <select
                  value={editingPost.category}
                  onChange={(e) =>
                    setEditingPost((prev) => ({ ...prev, category: e.target.value }))
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  Publish Date
                </label>
                <input
                  type="date"
                  required
                  value={editingPost.date}
                  onChange={(e) => setEditingPost((prev) => ({ ...prev, date: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  Author
                </label>
                <input
                  type="text"
                  value={editingPost.author}
                  onChange={(e) => setEditingPost((prev) => ({ ...prev, author: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Cover Image Upload & Preview */}
              <div className="md:col-span-2 space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                  Cover Image
                </label>
                <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
                  <img
                    src={resolvedCoverPreview}
                    alt="Cover preview"
                    className="w-24 h-16 rounded-xl object-cover border border-gray-200 dark:border-gray-700 shrink-0"
                  />
                  <input
                    type="text"
                    value={editingPost.coverImage}
                    onChange={(e) =>
                      setEditingPost((prev) => ({ ...prev, coverImage: e.target.value }))
                    }
                    placeholder="/assets/waving.jpg"
                    className="flex-1 w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center space-x-2 px-4 py-2.5 min-h-[44px] rounded-xl text-sm font-semibold bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 hover:bg-gray-200 dark:hover:bg-gray-600 shrink-0"
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                  </button>
                </div>
              </div>

              {/* Short Excerpt */}
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                  Short SEO Summary / Excerpt *
                </label>
                <textarea
                  required
                  rows={2}
                  value={editingPost.excerpt}
                  onChange={(e) => setEditingPost((prev) => ({ ...prev, excerpt: e.target.value }))}
                  placeholder="One or two sentences summarizing the story for Google search & social media previews..."
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Markdown Editor & Live Preview */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-1">
                  <button
                    type="button"
                    onClick={() => setEditorTab('write')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                      editorTab === 'write'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('preview')}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold ${
                      editorTab === 'preview'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                    }`}
                  >
                    Live Preview
                  </button>
                </div>

                {editorTab === 'write' && (
                  <div className="flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={() => insertMarkdown('## ', '')}
                      aria-label="Insert heading"
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                      <Heading2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdown('**', '**')}
                      aria-label="Bold text"
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                      <Bold className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdown('*', '*')}
                      aria-label="Italic text"
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                      <Italic className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdown('\n* ', '')}
                      aria-label="Bullet list"
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                      <List className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => insertMarkdown('[', '](https://www.wopedecbo.org)')}
                      aria-label="Insert link"
                      className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300"
                    >
                      <Link2 className="w-4 h-4" />
                    </button>
                    <input
                      ref={inlineFileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleInlineImageUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingInline}
                      onClick={() => inlineFileInputRef.current?.click()}
                      aria-label="Upload and insert image inside blog"
                      className="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-semibold"
                    >
                      {uploadingInline ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <ImagePlus className="w-4 h-4" />
                      )}
                      <span>{uploadingInline ? 'Uploading...' : 'Insert Image'}</span>
                    </button>
                  </div>
                )}
              </div>

              {editorTab === 'write' ? (
                <textarea
                  ref={contentRef}
                  required
                  rows={14}
                  value={editingPost.content}
                  onChange={(e) => setEditingPost((prev) => ({ ...prev, content: e.target.value }))}
                  placeholder="Write your blog article here using Markdown (## headings, **bold**, * bullet lists)..."
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              ) : (
                <div
                  className="min-h-[300px] p-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 prose dark:prose-invert max-w-none"
                  dangerouslySetInnerHTML={{ __html: previewHtml }}
                />
              )}
            </div>

            <div className="flex items-center justify-end pt-2 border-t border-gray-100 dark:border-gray-700">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center space-x-2 px-6 py-3 min-h-[44px] rounded-xl font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 shadow-sm"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>
                  {saving
                    ? 'Saving to GitHub...'
                    : editingPost.published
                    ? 'Save & Publish Post'
                    : 'Save Draft'}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
