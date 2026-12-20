import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Eye, FilePenLine, Upload, X } from 'lucide-react';
import { Article } from '../components/ArticlePage';
import BlogContentEditor from './BlogContentEditor';
import './AdminBlogTab.css';
import { invalidateApiCache, resolveApiUrl } from '../../../common/apiCache';
import { BLOG_CATEGORIES, formatBlogCategory, articleHref } from '../data/blogData';

const BLOG_EDITOR_CATEGORIES = BLOG_CATEGORIES.slice(1);
const blogsUrl = resolveApiUrl('/api/blogs');
const EMPTY_PHOTOS = ['', '', '', ''];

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

  const [preview, setPreview] = useState(false);
  const [statusFilter, setStatusFilter] = useState('All');
  const isLive = blogs.some(blog => blog._id === editingId && blog.isPublished !== false);
  const busy = saving || uploadingSlot !== null;
  const formRef = useRef(null);
  const batchFileInputRef = useRef(null);

  const getAuthToken = useCallback(
    () => token || localStorage.getItem('eventhub_token') || '',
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

  const uploadSingleFile = async (file) => {
    const MAX_BYTES = 10 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      throw new Error(`${file.name} exceeds the 10MB image limit.`);
    }
    const fd = new FormData();
    fd.append('file', file);
    const authToken = getAuthToken();
    const res = await fetch(resolveApiUrl('/api/upload'), {
      method: 'POST',
      headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      body: fd,
    });
    const json = await res.json();
    if (!res.ok || !json.success || !json.data?.url) {
      throw new Error(json.message || 'Image upload failed');
    }
    return json.data.url;
  };

  const handleSlotFileUpload = async (slotIndex, e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingSlot(slotIndex);
    try {
      const url = await uploadSingleFile(file);
      setForm((prev) => {
        const nextPhotos = [...prev.photos];
        nextPhotos[slotIndex] = url;
        return { ...prev, photos: nextPhotos };
      });
      notify(`Photo ${slotIndex + 1} uploaded!`, 'success');
    } catch (err) {
      notify(err.message || 'Failed to upload photo', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleBatchUpload = async (e) => {
    const available = form.photos.filter(photo => !photo.trim()).length;
    const files = Array.from(e.target.files || []).slice(0, available);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadingSlot('batch');
    try {
      const urls = [];
      for (const file of files) {
        const url = await uploadSingleFile(file);
        urls.push(url);
      }
      setForm((prev) => {
        const nextPhotos = [...prev.photos];
        let urlCursor = 0;
        for (let i = 0; i < 4 && urlCursor < urls.length; i += 1) {
          if (!nextPhotos[i].trim()) {
            nextPhotos[i] = urls[urlCursor];
            urlCursor += 1;
          }
        }
        return { ...prev, photos: nextPhotos };
      });
      notify(`${urls.length} photo(s) uploaded!`, 'success');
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
    setEditingId(null);
    setForm(buildEmptyForm());
  };

  const handleEditBlog = (blog) => {
    const imgs = Array.isArray(blog.images) ? blog.images.slice(0, 4) : [];
    const padded = [imgs[0] || '', imgs[1] || '', imgs[2] || '', imgs[3] || ''];
    setEditingId(blog._id);
    setForm({
      title: blog.title || '',
      category: formatBlogCategory(blog),
      publishedDate: blog.publishedDate || getTodayDate(),
      publishedTime: blog.publishedTime || getCurrentTime(),
      location: blog.location || 'TRACE Expert City, Colombo 10',
      description: blog.description || '',
      content: blog.content || '',
      author: blog.author || '',
      photos: padded,
      featured: Boolean(blog.featured),
      showOnHome: blog.showOnHome !== false,
    });
    if (formRef.current) {
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const uploadInlineImage = async (file) => {
    setUploadingSlot('inline');
    try {
      return await uploadSingleFile(file);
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
    const action = e.nativeEvent.submitter?.value;
    if (!action) return;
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
    if (publish && cleanImages.length === 0) {
      notify('Please add at least 1 photo (up to 4 photos)', 'error');
      return;
    }

    setSaving(true);
    try {
      const authToken = getAuthToken();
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
        notify(publish ? (isLive ? 'Article updated' : 'Article published') : 'Draft saved privately', 'success');
        if (publish) handleResetForm();
        else setEditingId(json.data._id);
        await fetchBlogs();
      } else {
        notify(json.message || 'Failed to save blog post', 'error');
      }
    } catch (err) {
      console.error('Error saving blog:', err);
      notify('Network error saving blog post', 'error');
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
        if (editingId === blog._id) {
          handleResetForm();
        }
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

  return (
    <div className="blog-manager">
      <div className="blog-row">
        <h1>Blog &amp; News Manager</h1>
        <a href="/blog" target="_blank" rel="noreferrer">View public blog ↗</a>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="blog-panel">
        <div className="blog-row">
          <h2>{isLive ? 'Edit published article' : editingId ? 'Edit draft' : 'Create new article'}</h2>
          {editingId && <button type="button" disabled={busy} onClick={handleResetForm}>Close editor</button>}
        </div>
        <fieldset disabled={busy}>
          <label>Article title *
            <input {...field('title')} placeholder="Enter headline..." required />
          </label>
          <div className="blog-fields">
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
          </div>
          <label>Short summary *
            <textarea rows={3} id="blog-summary" {...field('description')} required placeholder="Introduce your article for the blog listing." />
          </label>
          <BlogContentEditor
            value={form.content}
            onChange={content => setForm(prev => ({ ...prev, content }))}
            uploadImage={uploadInlineImage}
            busy={busy}
          />
          <div>
            <div className="blog-row">
              <h3>Cover &amp; gallery ({cleanImages.length}/4)</h3>
              <input type="file" accept="image/*" ref={batchFileInputRef} multiple hidden onChange={handleBatchUpload} />
              <button type="button" disabled={cleanImages.length === 4} onClick={() => batchFileInputRef.current.click()}>
                <Upload /> Upload multiple
              </button>
            </div>
            <small>The first photo is the cover. Other gallery photos appear after the article.</small>
            <div className="blog-photos">
              {form.photos.map((photo, index) => (
                <div key={index} className="blog-slot">
                  <div className="blog-row">
                    <strong>{index === 0 ? 'Cover *' : 'Photo ' + (index + 1)}</strong>
                    {index > 0 && photo && <button type="button" onClick={() => handleMakeCover(index)}>Set cover</button>}
                    {photo && <button type="button" aria-label={'Remove photo ' + (index + 1)} onClick={() => handlePhotoUrlChange(index, '')}><X /></button>}
                  </div>
                  {photo && <img src={photo} alt={'Photo ' + (index + 1)} />}
                  <label className="blog-upload">
                    <Upload /> {photo ? 'Replace photo' : 'Upload photo'}
                    <input type="file" accept="image/*" onChange={e => handleSlotFileUpload(index, e)} />
                  </label>
                  <input aria-label={'Photo URL ' + (index + 1)} value={photo} onChange={e => handlePhotoUrlChange(index, e.target.value)} placeholder="Or paste image URL..." />
                </div>
              ))}
            </div>
          </div>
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
        </fieldset>
        <div className="blog-row blog-actions">
          <small role="status">{uploadingSlot !== null ? 'Uploading photo…' : saving ? 'Saving…' : 'Drafts are private. Only a title is needed to save a draft.'}</small>
          <button type="button" disabled={busy} onClick={() => setPreview(true)}><Eye /> Preview</button>
          <button type="submit" value="draft" formNoValidate disabled={busy}>{isLive ? 'Hide and save as draft' : 'Save draft'}</button>
          <button type="submit" value="publish" disabled={busy} className="blog-primary">
            {isLive ? 'Update Blog Post' : 'Publish Blog Post'}
          </button>
        </div>
      </form>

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
              {blog.images?.[0] && <img src={blog.images[0]} alt="" loading="lazy" />}
              <div className="blog-entry-copy">
                <small>
                  <strong>{blog.isPublished === false ? 'Private draft' : 'Published'}</strong>
                  {blog.featured && ' · Featured'} · {formatBlogCategory(blog)} · {blog.publishedDate} {blog.publishedTime}
                </small>
                <h3>{blog.title}</h3>
                <p>{blog.description}</p>
              </div>
              {blog.isPublished !== false && <a href={articleHref(blog)} target="_blank" rel="noreferrer">View ↗</a>}
              <button type="button" disabled={busy} onClick={() => handleEditBlog(blog)}><FilePenLine /> Edit</button>
              <button type="button" disabled={busy} onClick={() => handleDeleteBlog(blog)}>Delete</button>
            </div>
          ))}
      </section>
    </div>
  );
}
