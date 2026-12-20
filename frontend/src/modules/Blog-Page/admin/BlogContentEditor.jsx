import React, { useRef } from 'react';
import { Bold, Heading2, ImagePlus, Italic, Link2, List } from 'lucide-react';

export default function BlogContentEditor({ value, onChange, uploadImage, busy }) {
  const editor = useRef(null);
  const imageInput = useRef(null);

  const insert = (before, after, placeholder, block = false) => {
    const field = editor.current;
    const { selectionStart: start, selectionEnd: end } = field;
    const selected = field.value.slice(start, end) || placeholder;
    const selection = before === '- '
      ? selected.split(/\n+/).join('\n- ')
      : before === '*' || before === '**'
        ? selected.replace(/\n{2,}/g, gap => after + gap + before)
        : selected;
    const prefix = (block && start ? '\n\n' : '') + before;
    const suffix = after + (block ? '\n\n' : '');
    field.setRangeText(prefix + selection + suffix, start, end, 'end');
    onChange(field.value);
    field.focus();
    field.setSelectionRange(start + prefix.length, start + prefix.length + selection.length);
  };

  const addLink = () => {
    const url = window.prompt('Enter the link address', 'https://')?.trim();
    if (!url) return;
    if (!/^https?:\/\/[^\s<>]+$/i.test(url)) {
      window.alert('Enter a web address starting with https:// or http://');
      return;
    }
    insert('[', `](<${url}>)`, 'Link text');
  };

  const addImage = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const url = await uploadImage(file);
    if (url) insert('![', `](<${url}>)`, 'Image description', true);
  };

  return (
    <div>
      <label htmlFor="blog-content">Full article *</label>
      <div className="blog-tools" role="group" aria-label="Article formatting">
        <button type="button" onClick={() => insert('## ', '', 'Heading', true)}><Heading2 /> Heading</button>
        <button type="button" onClick={() => insert('**', '**', 'Bold text')}><Bold /> Bold</button>
        <button type="button" onClick={() => insert('*', '*', 'Italic text')}><Italic /> Italic</button>
        <button type="button" onClick={() => insert('- ', '', 'List item', true)}><List /> List</button>
        <button type="button" onClick={addLink}><Link2 /> Link</button>
        <button type="button" disabled={busy} onClick={() => imageInput.current.click()}><ImagePlus /> Insert photo</button>
        <input type="file" ref={imageInput} accept="image/*" hidden onChange={addImage} />
      </div>
      <textarea
        id="blog-content"
        ref={editor}
        rows={12}
        required
        readOnly={busy}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write your article here. Leave a blank line between paragraphs."
      />
      <small>Select text to format it, or place the cursor where a photo should appear. Preview shows the finished article.</small>
    </div>
  );
}
