import { useRef, useState } from 'react';

export default function MarkerPanel({ title, categories, target, onTarget, count, canUndo, onUndo, onClear, onExport, onImport, onClose, disabled = false }) {
  const input = useRef(null);
  const [message, setMessage] = useState('');
  const [text, setText] = useState('');
  function download() {
    const json = onExport();
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = title.includes('Overview') ? 'rajpara-amenity-overview.json' : 'rajpara-amenity-panoramas.json'; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); setMessage('Pointers exported. You can share the JSON file.');
  }
  async function copy() {
    const json = onExport(); setText(json);
    try { if (!navigator.clipboard) throw new Error(); await navigator.clipboard.writeText(json); setMessage('All pointers copied. Paste them into the chat.'); }
    catch { setMessage('Select and copy the JSON below.'); }
  }
  async function upload(event) {
    const file = event.target.files?.[0]; if (!file) return;
    try { if (file.size > 300000) throw new Error('Choose a pointer JSON file smaller than 300 KB.'); onImport(await file.text()); setMessage('Pointers imported.'); }
    catch (error) { setMessage(error.message); }
    event.target.value = '';
  }
  return <aside className="am-author" aria-label={title}>
    <header><h2>{title}</h2><button type="button" onClick={onClose}>Done</button></header>
    <label>Pointer destination<select disabled={disabled} value={target} onChange={event => onTarget(event.target.value)}>
      {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    <p>Choose a destination, then double-click its location. In a panorama, drag to look around first.</p>
    <p className="am-author-count">{count} pointers here &middot; saved in this browser</p>
    <div className="am-author-actions">
      <button type="button" disabled={disabled || !canUndo} onClick={onUndo}>Undo</button>
      <button type="button" disabled={disabled || !count} onClick={onClear}>Clear here</button>
      <button type="button" disabled={disabled} onClick={copy}>Copy all</button>
      <button type="button" disabled={disabled} onClick={download}>Export JSON</button>
      <button type="button" disabled={disabled} onClick={() => input.current?.click()}>Import JSON</button>
    </div>
    <input ref={input} disabled={disabled} hidden type="file" accept=".json,application/json" onChange={upload} />
    {message && <p role="status">{message}</p>}
    {text && <textarea aria-label="Exported amenity pointers" readOnly value={text} onFocus={event => event.target.select()} />}
  </aside>;
}
