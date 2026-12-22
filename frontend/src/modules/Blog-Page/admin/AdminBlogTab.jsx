import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, Eye, FilePenLine, Plus, Upload, X } from 'lucide-react';
import { Article } from '../components/ArticlePage';
import BlogContentEditor from './BlogContentEditor';
import './AdminBlogTab.css';
import { invalidateApiCache, resolveApiUrl } from '../../../common/apiCache';
import { BLOG_CATEGORIES, blogPhotoUrl, formatBlogCategory, articleHref } from '../data/blogData';
import { fetchEventMeWithRefresh } from '../../Admin/adminSession';
import { useBlogPhotos } from '../components/useBlogPhotos';

const BLOG_EDITOR_CATEGORIES = BLOG_CATEGORIES.slice(1);
const blogsUrl = resolveApiUrl('/api/blogs');
const EMPTY_PHOTOS = ['', '', '', ''];

function EditorPhoto({ photo, index }) {
  const { photos, onPhotoError } = useBlogPhotos([photo]);
  return photos.length
    ? <img src={photos[0]} alt={'Photo ' + (index + 1)} onError={onPhotoError} />
    : <small className="blog-photo-missing">Photo unavailable. Replace it or paste a new URL.</small>;
}

const getTodayDate = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getCurrentTime = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const buildEmptyForm = () => ({
  title: '',
  category: 'Visit',
  publishedDate: getTodayDate(),
  publishedTime: getCurrentTime(),
  location: 'TRACE Expert City, Colombo 10',
  description: '',
  content: '',
  author: '',
  photos: [...EMPTY_PHOTOS],
  featured: false,
  showOnHome: true,
});

export default function AdminBlogTab({ token, showToast }) {
  const [blogs, setBlogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [form, setForm] = useState(buildEmptyForm);
  const [editorOpen, setEditorOpen] = useState(false);
  const savedForm = useRef(form);

  const [preview, setPreview] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const isLive = blogs.some(blog => blog._id === editingId && blog.isPublished !== false);
  const busy = saving || uploadingSlot !== null;
  const managerRef = useRef(null);
  const batchFileInputRef = useRef(null);

  const getAuthToken = useCallback(
    () => localStorage.getItem('eventhub_token') || token || '',
    [token]
  );

  const notify = useCallback(
    (msg, type = 'success') => {
      if (showToast) {
        showToast(msg, type);
      }
    },
    [showToast]
  );

  const fetchBlogs = useCallback(async () => {
    setLoading(true);
    try {
      const authToken = getAuthToken();
      const res = await fetch(blogsUrl + '?includeDrafts=true', {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setBlogs(Array.isArray(json.data) ? json.data : []);
      } else {
        notify(json.message || 'Failed to load blog posts', 'error');
      }
    } catch (err) {
      console.error('Error fetching admin blogs:', err);
      notify('Network error loading blog posts', 'error');
    } finally {
      setLoading(false);
    }
  }, [getAuthToken, notify]);

  useEffect(() => {
    fetchBlogs();
  }, [fetchBlogs]);

  const checkSession = async () => {
    const session = await fetchEventMeWithRefresh(getAuthToken()).catch(() => {
      throw new Error('Cannot reach the server. Check your connection and try again.');
    });
    if (!session) throw new Error('Session expired. Sign in again in another tab, then retry here.');
    return session.token;
  };

  const uploadSingleFile = async (file, authToken) => {
    const MAX_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      throw new Error(`${file.name} exceeds the 10MB image limit.`);
    }
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(blogsUrl + '/images', {
      method: 'POST',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      body: fd,
    }).catch(() => {
      throw new Error('Photo upload interrupted. Check the server connection and retry this photo.');
    });
    if (res.status === 404) throw new Error('Photo uploads are unavailable. Restart the updated backend and retry.');
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success || !json.data?.url) {
      throw new Error(json?.message || 'Photo upload failed. Try again or paste an image URL.');
    }
    return json.data.url;
  };

  const handleSlotFileUpload = async (slotIndex, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingSlot(slotIndex);
    try {
      const url = await uploadSingleFile(file, await checkSession());
      handlePhotoUrlChange(slotIndex, url);
      notify(`Photo ${slotIndex + 1} uploaded!`, 'success');
    } catch (err) {
      notify(err.message || 'Failed to upload photo', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleBatchUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const empty = form.photos.flatMap((photo, index) => photo.trim() ? [] : [index]);
    if (files.length > 4 || (files.length > empty.length && files.length !== 4)) {
      notify('Choose up to ' + empty.length + ' photos to fill empty slots, or select 4 to replace the entire gallery.', 'error');
      return;
    }
    const replaceAll = files.length === 4 && empty.length < 4;
    if (replaceAll && !window.confirm('Replace the current cover and gallery with these four photos? The first photo will be the cover.')) return;
    const slots = replaceAll ? [0, 1, 2, 3] : empty;

    setUploadingSlot('batch');
    try {
      const authToken = await checkSession();
      for (const [index, file] of files.entries()) {
        setUploadingSlot(slots[index]);
        handlePhotoUrlChange(slots[index], await uploadSingleFile(file, authToken));
      }
      notify('Photos uploaded', 'success');
    } catch (err) {
      notify(err.message || 'Batch upload failed', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handlePhotoUrlChange = (idx, value) => {
    setForm((prev) => {
      const nextPhotos = [...prev.photos];
      nextPhotos[idx] = value;
      return { ...prev, photos: nextPhotos };
    });
  };

  const handleMakeCover = (idx) => {
    if (idx === 0) return;
    setForm((prev) => {
      const nextPhotos = [...prev.photos];
      const chosen = nextPhotos[idx];
      nextPhotos[idx] = nextPhotos[0];
      nextPhotos[0] = chosen;
      return { ...prev, photos: nextPhotos };
    });
  };

  const handleResetForm = () => {
    setEditorOpen(false);
    setEditingId(null);
    managerRef.current?.scrollIntoView({ block: 'start' });
  };

  const openEditor = (blog) => {
    setEditorOpen(true);
    managerRef.current?.scrollIntoView({ block: 'start' });
    setEditingId(blog?._id ?? null);
    if (!blog) {
      savedForm.current = buildEmptyForm();
      setForm(savedForm.current);
      return;
    }
    const imgs = Array.isArray(blog.images) ? blog.images.slice(0, 4) : [];
    const padded = [imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || ''];
    savedForm.current = {
      title: blog.title || '',
      category: formatBlogCategory(blog),
      publishedDate: blog.publishedDate?.slice(0, 10) || getTodayDate(),
      publishedTime: blog.publishedTime || '',
      location: blog.location || 'TRACE Expert City, Colombo 10',
      description: blog.description || '',
      content: blog.content || '',
      author: blog.author || '',
      photos: padded,
      featured: Boolean(blog.featured),
      showOnHome: blog.showOnHome !== false,
    };
    setForm(savedForm.current);
  };

  const uploadInlineImage = async (file) => {
    setUploadingSlot('inline');
    try {
      return await uploadSingleFile(file, await checkSession());
    } catch (error) {
      notify(error.message, 'error');
      return null;
    } finally {
      setUploadingSlot(null);
    }
  };

  const cleanImages = form.photos.map(photo => photo.trim()).filter(Boolean);
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const action = e.nativeEvent.submitter?.value || (isLive ? 'publish' : 'draft');
    const publish = action === 'publish';
    if (!publish && isLive && !window.confirm('Save these changes and hide this article from the public blog?')) return;

    if (!form.title.trim()) {
      notify('Please enter a blog title', 'error');
      return;
    }
    if (publish && !form.description.trim()) {
      notify('Please enter an article summary', 'error');
      return;
    }
    if (publish && !form.content.trim()) {
      notify('Please enter the full article', 'error');
      return;
    }
    if (publish && !form.publishedDate) {
      notify('Please select a published date', 'error');
      return;
    }
    if (publish && !isLive && cleanImages.length === 0) {
      notify('Please add at least 1 photo (up to 4 photos)', 'error');
      return;
    }

    setSaving(true);
    try {
      const authToken = await checkSession();
      const endpoint = editingId ? blogsUrl + '/' + editingId : blogsUrl;
      const method = editingId ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: JSON.stringify({
          title: form.title.trim(),
          category: form.category,
          publishedDate: form.publishedDate,
          publishedTime: form.publishedTime,
          location: form.location.trim() || 'TRACE Expert City, Colombo 10',
          description: form.description.trim(),
          content: form.content.trim(),
          author: form.author.trim(),
          images: cleanImages,
          featured: publish && form.featured,
          showOnHome: form.showOnHome,
          isPublished: publish,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        invalidateApiCache(blogsUrl);
        const saved = json.data;
        setBlogs(previous => [saved, ...previous.filter(blog => blog._id !== saved._id)
          .map(blog => saved.featured && blog.featured ? { ...blog, featured: false } : blog)]);
        notify(publish ? (isLive ? 'Article updated' : 'Article published') : 'Draft saved privately', 'success');
        if (publish) handleResetForm();
        else {
          setEditingId(saved._id);
          savedForm.current = form;
        }
        await fetchBlogs();
      } else {
        notify(json.message || 'Failed to save blog post', 'error');
      }
    } catch (err) {
      notify(err instanceof TypeError || err instanceof SyntaxError ? 'Could not save the post. Check your connection and retry.' : err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBlog = async (blog) => {
    if (!window.confirm(`Delete "${blog.title}"?`)) return;
    try {
      const authToken = getAuthToken();
      const res = await fetch(blogsUrl + '/' + blog._id, {
        method: 'DELETE',
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      const json = await res.json();
      if (res.ok && json.success) {
        invalidateApiCache(blogsUrl);
        notify('Blog post deleted', 'success');
        setBlogs((prev) => prev.filter((item) => item._id !== blog._id));
      } else {
        notify(json.message || 'Failed to delete blog post', 'error');
      }
    } catch (err) {
      console.error('Error deleting blog:', err);
      notify('Network error deleting blog post', 'error');
    }
  };

  const field = (key) => ({
    value: form[key],
    onChange: (event) => {
      const value = event.target.value;
      setForm(prev => ({ ...prev, [key]: value }));
    },
  });

  const displayedBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      if (statusFilter !== 'All' && (b.isPublished === false ? 'Drafts' : 'Published') !== statusFilter) return false;
      if (categoryFilter !== 'All' && formatBlogCategory(b) !== categoryFilter) return false;
      if (!q) return true;
      return (
        (b.title || '').toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q)
      );
    });
  }, [blogs, searchQuery, categoryFilter, statusFilter]);

  const closeEditor = () => {
    if (form === savedForm.current || window.confirm('Discard unsaved changes?')) handleResetForm();
  };

  return (
    <div className="blog-manager" ref={managerRef}>
      {editorOpen ? (
        <form onSubmit={handleSubmit} className="blog-editor">
          <div className="blog-row blog-actions">
            <button type="button" disabled={busy} onClick={closeEditor}><ArrowLeft /> Articles</button>
            <h2>{isLive ? 'Edit published article' : editingId ? 'Edit draft' : 'New article'}</h2>
            <small role="status">{uploadingSlot !== null ? 'Uploading photo…' : saving ? 'Saving…' : ''}</small>
            <button type="button" disabled={busy} onClick={() => setPreview(true)}><Eye /> Preview</button>
            {!isLive && <button type="submit" value="draft" formNoValidate disabled={busy}>Save draft</button>}
            <button type="submit" value="publish" disabled={busy} className="blog-primary">
              {isLive ? 'Update Blog Post' : 'Publish Blog Post'}
            </button>
          </div>
          <fieldset disabled={busy}>
            <section className="blog-panel blog-copy">
              <label>Article title *
                <input {...field('title')} placeholder="Enter headline..." required />
              </label>
              <label>Short summary *
                <textarea rows={3} id="blog-summary" {...field('description')} required placeholder="Introduce your article for the blog listing." />
              </label>
              <BlogContentEditor
                value={form.content}
                onChange={content => setForm(prev => ({ ...prev, content }))}
                uploadImage={uploadInlineImage}
                busy={busy}
              />
            </section>
            <section className="blog-panel blog-fields">
              <h3>Publication settings</h3>
              <label>Category
                <select {...field('category')}>
                  {BLOG_EDITOR_CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
                </select>
              </label>
              <label>Author
                <input {...field('author')} id="blog-author" placeholder="TRACE Sri Lanka" />
              </label>
              <label>Location
                <input {...field('location')} />
              </label>
              <label>Publication date *
                <input type="date" {...field('publishedDate')} required />
              </label>
              <label>Time
                <input type="time" {...field('publishedTime')} />
              </label>
              <label className="blog-pin">
                <input type="checkbox" checked={form.featured} onChange={e => setForm({ ...form, featured: e.target.checked })} />
                Pin as featured when published
              </label>
              {form.category === 'Delegation Visit' && (
                <label className="blog-pin">
                  <input type="checkbox" checked={form.showOnHome} onChange={e => setForm({ ...form, showOnHome: e.target.checked })} />
                  Include in Delegation Visits on the home page
                </label>
              )}
              {isLive ? (
                <button type="submit" value="draft" formNoValidate>Move to private drafts</button>
              ) : <small>Only a title is needed to save a private draft.</small>}
            </section>
            <section className="blog-panel blog-gallery">
              <div className="blog-row">
                <h3>Cover &amp; gallery ({cleanImages.length}/4)</h3>
                <input type="file" accept="image/*" ref={batchFileInputRef} multiple hidden onChange={handleBatchUpload} />
                <button type="button" onClick={() => batchFileInputRef.current.click()}>
                  <Upload /> {cleanImages.length === 4 ? 'Replace all 4 photos' : 'Upload multiple'}
                </button>
              </div>
              <small>Select 4 photos to replace the whole gallery. The first is the cover. JPG, PNG, WebP, GIF or AVIF up to 10 MB each. Anyone with a photo link can view it.</small>
              <div className="blog-photos">
                {form.photos.map((photo, index) => (
                  <div key={index} className="blog-slot">
                    <div className="blog-row">
                      <strong>{index === 0 ? (isLive ? 'Cover (optional)' : 'Cover *') : 'Photo ' + (index + 1)}</strong>
                      {index > 0 && photo && <button type="button" onClick={() => handleMakeCover(index)}>Set cover</button>}
                      {photo && <button type="button" aria-label={'Remove photo ' + (index + 1)} onClick={() => handlePhotoUrlChange(index, '')}><X /></button>}
                    </div>
                    {photo && <EditorPhoto key={photo} photo={photo} index={index} />}
                    <label className="blog-upload">
                      <Upload /> {uploadingSlot === index ? 'Uploading…' : photo ? 'Replace photo' : 'Upload photo'}
                      <input type="file" accept="image/*" onChange={e => handleSlotFileUpload(index, e)} />
                    </label>
                    <input aria-label={'Photo URL ' + (index + 1)} value={photo} onChange={e => handlePhotoUrlChange(index, e.target.value)} placeholder="Or paste image URL..." />
                  </div>
                ))}
              </div>
            </section>
          </fieldset>
        </form>
      ) : (
        <>
          <div className="blog-row">
            <h1>Blog &amp; News Manager</h1>
            <a href="/blog" target="_blank" rel="noreferrer">View public blog ↗</a>
            <button type="button" className="blog-primary" onClick={() => openEditor()}><Plus /> New article</button>
          </div>
          <section className="blog-panel">
            <div className="blog-row">
              <h2>Articles ({displayedBlogs.length})</h2>
              <select aria-label="Visibility" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                <option value="All">All statuses</option><option>Published</option><option>Drafts</option>
              </select>
              <select aria-label="Filter categories" value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}>
                <option value="All">All categories</option>
                {BLOG_EDITOR_CATEGORIES.map(cat => <option key={cat}>{cat}</option>)}
              </select>
              <input type="search" aria-label="Search blog posts" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="Search blog posts..." />
            </div>
            {loading ? <p>Loading articles…</p> : displayedBlogs.length === 0 ? <p>No matching articles.</p> :
              displayedBlogs.map(blog => (
                <div key={blog._id} className="blog-row blog-entry">
                  {blog.images?.[0] && <img src={blogPhotoUrl(blog.images[0])} alt="" loading="lazy" />}
                  <div className="blog-entry-copy">
                    <small>
                      <strong>{blog.isPublished === false ? 'Private draft' : 'Published'}</strong>
                      {blog.featured && ' · Featured'} · {formatBlogCategory(blog)} · {blog.publishedDate} {blog.publishedTime}
                    </small>
                    <h3>{blog.title}</h3>
                    <p>{blog.description}</p>
                  </div>
                  {blog.isPublished !== false && <a href={articleHref(blog)} target="_blank" rel="noreferrer">View ↗</a>}
                  <button type="button" className="blog-primary" disabled={busy} onClick={() => openEditor(blog)}><FilePenLine /> Edit</button>
                  <button type="button" disabled={busy} onClick={() => handleDeleteBlog(blog)}>Delete</button>
                </div>
              ))}
          </section>
        </>
      )}

      {preview && createPortal(
        <dialog
          ref={node => { if (node && !node.open) node.showModal(); }}
          className="blog-preview tw-module"
          aria-label="Article preview"
          onClose={() => setPreview(false)}
        >
          <div className="blog-row">
            <strong>Article preview</strong>
            <button type="button" onClick={e => e.currentTarget.closest('dialog').close()}><X /> Back to editor</button>
          </div>
          <div className="blog-article">
            <Article preview blog={{ ...form, title: form.title || 'Untitled article', images: cleanImages }} />
          </div>
        </dialog>, document.body
      )}
    </div>
  );
}
