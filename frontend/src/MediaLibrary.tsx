import {Link} from 'react-router-dom';
﻿import {useEffect, useRef, useState, type FormEvent} from 'react';
import {flushSync} from 'react-dom';
import {useQuery, useQueryClient} from '@tanstack/react-query';
import {api, asset, message} from './api';

type Media = {id: number; url: string; filename: string; mime_type: string; size: number; width?: number; height?: number};
type Reference = {table: string; id?: number; key?: string};
type Selection = {data: Media; references: Reference[]};

const fileTypes = 'image/jpeg,image/png,image/webp,video/mp4';

export default function MediaLibrary() {
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number>();
  const [filename, setFilename] = useState('');
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const list = useQuery({
    queryKey: ['admin', 'media', page, search],
    queryFn: async () => (await api.get<{data: Media[]; meta: {last_page: number}}>('/admin/media', {
      params: {search, page},
    })).data,
  });
  const details = useQuery({
    queryKey: ['admin', 'media-detail', selected],
    queryFn: async () => (await api.get<Selection>(`/admin/media/${selected}`)).data,
    enabled: selected !== undefined,
  });

  useEffect(() => {
    setFilename(details.data?.data.filename ?? '');
  }, [details.data]);

  useEffect(() => {
    setPreview(undefined);
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  async function mutate(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await action();
      await client.invalidateQueries();
      setNotice(success);
    } catch (failure) {
      setError(message(failure));
    } finally {
      setBusy(false);
    }
  }

  const fileInput = useRef<HTMLInputElement>(null);

  function startUpload() {
    // Mount the upload input before opening the picker within this click.
    flushSync(() => {
      setSelected(undefined);
      setFile(undefined);
      setNotice('');
      setError('');
    });
    const input = fileInput.current;
    if (!input) return;
    input.value = '';
    input.scrollIntoView({block: 'center'});
    input.focus();
    input.click();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!file) return;
    const uploading = selected === undefined;
    const body = new FormData();
    body.set('file', file);
    await mutate(async () => {
      const route = uploading ? '/admin/uploads' : `/admin/media/${selected}/replacement`;
      const response = await api.post<{data: Media}>(route, body);
      setSelected(response.data.data.id);
      setFile(undefined);
      form.reset();
    }, uploading ? 'File uploaded.' : 'File replaced across the website.');
  }

  const row = details.data?.data;
  const references = details.data?.references ?? [];
  const display = preview || asset(row?.url);
  const isVideo = (file?.type || row?.mime_type)?.startsWith('video/');

  return <>
    <h1>Media library</h1>
    <div className="admin-toolbar">
      <input aria-label="Search by filename" placeholder="Search by filename" value={search}
        onChange={event => { setSearch(event.target.value); setPage(1); }}/>
      <button className="button" type="button" disabled={busy} onClick={startUpload}>New upload</button>
    </div>
    {notice && <p role="status">{notice}</p>}
    {(error || list.isError || details.isError) && <p className="error" role="alert">{error || message(list.error || details.error)}</p>}
    {(list.isPending || (selected !== undefined && details.isPending)) && <p role="status">Loading media…</p>}
    <div className="admin-table-wrap"><table>
      <thead><tr><th>Filename</th><th>Type</th><th>Size</th><th>Actions</th></tr></thead>
      <tbody>{list.data?.data.map(item => <tr key={item.id}>
        <td>{item.filename}</td><td>{item.mime_type}</td><td>{(item.size / 1024).toLocaleString(undefined, {maximumFractionDigits: 1})} KB</td>
        <td><button className="mini" onClick={() => { setSelected(item.id); setFile(undefined); }}>View / edit</button>{' '}
          <Link className="mini" to="/admin/manage/gallery" state={{galleryMedia:item}}>Add to Gallery</Link>
        </td>
      </tr>)}</tbody>
    </table></div>
    <div className="pager">
      <button className="mini" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
      <span>Page {page} of {list.data?.meta.last_page ?? 1}</span>
      <button className="mini" disabled={page >= (list.data?.meta.last_page ?? 1)} onClick={() => setPage(page + 1)}>Next</button>
    </div>
    {(selected === undefined || row) && <section className="admin-editor">
      <h2>{row ? 'Edit media' : 'Upload media'}</h2>
      {display && (isVideo
        ? <video className="admin-image-preview" src={display} controls preload="metadata" aria-label="Video preview"/>
        : <img className="admin-image-preview" src={display} alt="Image preview"/>)}
      {row && <>
        <form onSubmit={event => {
          event.preventDefault();
          void mutate(() => api.patch(`/admin/media/${row.id}`, {filename}), 'Filename updated.');
        }}>
          <label>Filename <input value={filename} onChange={event => setFilename(event.target.value)} required maxLength={255}/></label>
          <button className="mini" disabled={busy || filename === row.filename}>Save name</button>
        </form>
        <label>File URL <input value={row.url} readOnly onFocus={event => event.target.select()}/></label>
        <p>{references.length ? 'Used by' : 'This file has no assignments.'}</p>
        {!!references.length && <ul>{references.map(ref => <li key={`${ref.table}-${ref.key ?? ref.id}`}>
          {ref.table.replaceAll('_', ' ')} · {ref.key ?? `record ${ref.id}`}
        </li>)}</ul>}
      </>}
      <form key={selected} onSubmit={submit}>
        <label>{row ? 'Replacement file' : 'Image or MP4'} <input ref={fileInput} type="file" required accept={fileTypes}
          onChange={event => setFile(event.target.files?.[0])}/></label>
        <button className="button" disabled={busy || !file}>{row ? 'Replace file' : 'Upload file'}</button>
      </form>
      {row && <button className="mini" disabled={busy || !!references.length} onClick={() => {
        if (!window.confirm('Permanently delete this media file?')) return;
        void mutate(async () => {
          await api.delete(`/admin/media/${row.id}`);
          setSelected(undefined);
          setFile(undefined);
          setPage(1);
        }, 'File deleted.');
      }}>Delete file</button>}
    </section>}
  </>;
}
