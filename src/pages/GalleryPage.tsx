import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Folder,
  FolderPlus,
  ImagePlus,
  Trash2,
  X,
  HardDrive,
  Loader2,
  ExternalLink,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Download,
  AlertCircle,
  Check,
  LayoutGrid,
  Grid3X3,
  Image as ImageIcon,
} from 'lucide-react';
import {
  createFolder,
  deleteDriveFile,
  fetchPhotoBlobUrl,
  getOrCreateRootFolder,
  listFolders,
  listPhotos,
  requestDriveToken,
  uploadPhoto,
  type DriveFolder,
  type DrivePhoto,
} from '@/lib/googleDrive';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

export function GalleryPage() {
  const [token, setToken] = useState<string | null>(null);
  const [rootId, setRootId] = useState<string | null>(null);
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);
  const [photos, setPhotos] = useState<DrivePhoto[]>([]);

  const [loading, setLoading] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [denseGrid, setDenseGrid] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [brokenThumbs, setBrokenThumbs] = useState<Record<string, boolean>>({});

  // Lightbox state
  const [lightboxPhoto, setLightboxPhoto] = useState<DrivePhoto | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxLoading, setLightboxLoading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const activeBlobUrlRef = useRef<string | null>(null);

  // Auto-dismiss status banner
  useEffect(() => {
    if (!statusMsg) return;
    const t = setTimeout(() => setStatusMsg(null), 4000);
    return () => clearTimeout(t);
  }, [statusMsg]);

  // Revoke any active blob URL on unmount
  useEffect(() => {
    return () => {
      if (activeBlobUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
      }
    };
  }, []);

  const loadFolderContents = useCallback(async (accessToken: string, folderId: string) => {
    setLoading(true);
    setErrorMsg(null);
    setBrokenThumbs({});
    try {
      const items = await listPhotos(accessToken, folderId);
      setPhotos(items);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load photos.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConnect = async () => {
    if (!CLIENT_ID) {
      setErrorMsg('Missing VITE_GOOGLE_CLIENT_ID in your .env file.');
      return;
    }
    setConnecting(true);
    setErrorMsg(null);
    try {
      const accessToken = await requestDriveToken(CLIENT_ID);
      const rId = await getOrCreateRootFolder(accessToken);
      const subFolders = await listFolders(accessToken, rId);

      setToken(accessToken);
      setRootId(rId);
      setFolders(subFolders);
      setActiveFolderId(rId); // triggers useEffect to load root photos once
      setStatusMsg('Connected to Google Drive.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google Drive connection failed.');
    } finally {
      setConnecting(false);
    }
  };

  useEffect(() => {
    if (token && activeFolderId) {
      loadFolderContents(token, activeFolderId);
    }
  }, [token, activeFolderId, loadFolderContents]);

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !rootId || !newFolderName.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const created = await createFolder(token, newFolderName.trim(), rootId);
      setFolders((prev) => [created, ...prev]);
      setActiveFolderId(created.id);
      setNewFolderName('');
      setShowFolderInput(false);
      setStatusMsg(`Folder "${created.name}" created.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create folder.');
    } finally {
      setLoading(false);
    }
  };

  const uploadFiles = async (files: File[]) => {
    const imageFiles = files.filter((f) => f.type.startsWith('image/'));
    if (!token || !activeFolderId || imageFiles.length === 0) {
      if (files.length > 0 && imageFiles.length === 0) {
        setErrorMsg('Please select valid image files (JPG, PNG, WebP, etc.).');
      }
      return;
    }

    setUploadProgress({ done: 0, total: imageFiles.length });
    setErrorMsg(null);
    const uploaded: DrivePhoto[] = [];

    try {
      for (let i = 0; i < imageFiles.length; i++) {
        const result = await uploadPhoto(token, imageFiles[i], activeFolderId);
        uploaded.push(result);
        setUploadProgress({ done: i + 1, total: imageFiles.length });
      }
      setPhotos((prev) => [...uploaded, ...prev]);
      setStatusMsg(
        `Uploaded ${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} to Google Drive.`
      );
    } catch (err) {
      if (uploaded.length > 0) {
        setPhotos((prev) => [...uploaded, ...prev]);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    uploadFiles(files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (!token || !activeFolderId) return;
    const files = Array.from(e.dataTransfer.files);
    uploadFiles(files);
  };

  const closeLightbox = useCallback(() => {
    if (activeBlobUrlRef.current?.startsWith('blob:')) {
      URL.revokeObjectURL(activeBlobUrlRef.current);
      activeBlobUrlRef.current = null;
    }
    setLightboxPhoto(null);
    setLightboxUrl(null);
    setLightboxLoading(false);
    setConfirmDeleteId(null);
  }, []);

  const openLightbox = useCallback(
    async (photo: DrivePhoto) => {
      if (!token) return;
      if (activeBlobUrlRef.current?.startsWith('blob:')) {
        URL.revokeObjectURL(activeBlobUrlRef.current);
        activeBlobUrlRef.current = null;
      }
      setLightboxPhoto(photo);
      setLightboxUrl(null);
      setLightboxLoading(true);
      setConfirmDeleteId(null);
      try {
        const blobUrl = await fetchPhotoBlobUrl(token, photo.id);
        activeBlobUrlRef.current = blobUrl;
        setLightboxUrl(blobUrl);
      } catch {
        setLightboxUrl(photo.thumbnailLink?.replace('=s220', '=s1600') ?? null);
      } finally {
        setLightboxLoading(false);
      }
    },
    [token]
  );

  const handleDeletePhoto = async (photo: DrivePhoto) => {
    if (!token) return;
    try {
      await deleteDriveFile(token, photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      setConfirmDeleteId(null);
      if (lightboxPhoto?.id === photo.id) closeLightbox();
      setStatusMsg(`Deleted "${photo.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete photo.');
    }
  };

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return photos;
    return photos.filter((p) => p.name.toLowerCase().includes(q));
  }, [photos, searchQuery]);

  const currentLightboxIndex = useMemo(() => {
    if (!lightboxPhoto) return -1;
    return filteredPhotos.findIndex((p) => p.id === lightboxPhoto.id);
  }, [lightboxPhoto, filteredPhotos]);

  const stepLightbox = useCallback(
    (delta: number) => {
      if (currentLightboxIndex < 0 || filteredPhotos.length <= 1) return;
      const nextIdx = (currentLightboxIndex + delta + filteredPhotos.length) % filteredPhotos.length;
      openLightbox(filteredPhotos[nextIdx]);
    },
    [currentLightboxIndex, filteredPhotos, openLightbox]
  );

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLightbox();
      else if (e.key === 'ArrowRight') stepLightbox(1);
      else if (e.key === 'ArrowLeft') stepLightbox(-1);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPhoto, closeLightbox, stepLightbox]);

  const activeFolderName =
    activeFolderId === rootId
      ? 'All Daily Photos'
      : folders.find((f) => f.id === activeFolderId)?.name ?? 'Folder';

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#7c5c3e] dark:text-[#d8c3ab]">
            Google Drive Gallery
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#2e241d] dark:text-[#f5f2eb] sm:text-4xl">
            Daily Photos
          </h1>
          <p className="mt-1 text-sm text-[#7c7063] dark:text-[#a69e92]">
            Upload, organize into folders, and view your memories directly from Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!token ? (
            <button
              type="button"
              onClick={handleConnect}
              disabled={connecting}
              className="inline-flex items-center gap-2 rounded-full bg-[#7c5c3e] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:opacity-60"
            >
              {connecting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <HardDrive className="h-4 w-4" />
              )}
              {connecting ? 'Connecting...' : 'Connect Google Drive'}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => activeFolderId && loadFolderContents(token, activeFolderId)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-[#faf7f0] px-3.5 py-2 text-xs font-medium text-[#5e5246] transition hover:border-[#7c5c3e] hover:text-[#2e241d] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setShowFolderInput((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#dfd8cb] bg-[#faf7f0] px-3.5 py-2 text-xs font-semibold text-[#2e241d] transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-[#161c18] dark:text-[#f5f2eb]"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[#7c5c3e]" />
                New Folder
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={Boolean(uploadProgress)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#4a7859] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3d664a] disabled:opacity-60"
              >
                {uploadProgress ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                {uploadProgress
                  ? `Uploading ${uploadProgress.done}/${uploadProgress.total}...`
                  : 'Upload Photos'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleFileInput}
                className="hidden"
              />
            </>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-[#7aa68b]/50 bg-[#e8f1eb] px-4 py-2.5 text-xs font-medium text-[#2f5d4b] dark:bg-[#1a2b20] dark:text-[#b4d6bf]"
        >
          <span className="flex items-center gap-2">
            <Check className="h-4 w-4 shrink-0" />
            {statusMsg}
          </span>
          <button type="button" onClick={() => setStatusMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-2xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
        >
          <span className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {errorMsg}
          </span>
          <button type="button" onClick={() => setErrorMsg(null)} aria-label="Dismiss">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Disconnected Empty State */}
      {!token && (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#d6cfc2] bg-[#faf7f0]/80 px-6 py-20 text-center dark:border-white/15 dark:bg-[#161c18]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#efe5d8] text-[#7c5c3e] dark:bg-white/10 dark:text-[#d8c3ab]">
            <HardDrive className="h-7 w-7" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
            Connect your Google Drive
          </h2>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#7c7063] dark:text-[#a69e92]">
            Your photos are stored privately inside your own Google Drive folder — never on third-party servers.
          </p>
          <button
            type="button"
            onClick={handleConnect}
            disabled={connecting}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#7c5c3e] px-6 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#6a4d32] disabled:opacity-60"
          >
            {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <HardDrive className="h-4 w-4" />}
            Connect Google Drive
          </button>
        </div>
      )}

      {token && (
        <>
          {/* Create Folder Inline Form */}
          {showFolderInput && (
            <form
              onSubmit={handleCreateFolder}
              className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-[#e6dfd3] bg-[#faf7f0] p-4 shadow-sm dark:border-white/10 dark:bg-[#161c18]"
            >
              <Folder className="h-4 w-4 text-[#7c5c3e]" />
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name (e.g., January 2027, Minor Project, Travel)..."
                className="flex-1 rounded-xl border border-[#dfd8cb] bg-white px-3.5 py-2 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
                autoFocus
              />
              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-[#4a7859] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3d664a]"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowFolderInput(false)}
                className="rounded-xl border border-[#dfd8cb] bg-white px-3 py-2 text-xs text-[#7c7063] dark:border-white/10 dark:bg-white/5"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Folder Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveFolderId(rootId);
                setSearchQuery('');
              }}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                activeFolderId === rootId
                  ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                  : 'border-[#e6dfd3] bg-[#faf7f0] text-[#5e5246] hover:border-[#c9bcaa] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]'
              }`}
            >
              <Folder className="h-3.5 w-3.5" />
              All Daily Photos
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => {
                  setActiveFolderId(folder.id);
                  setSearchQuery('');
                }}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
                  activeFolderId === folder.id
                    ? 'border-[#7c5c3e] bg-[#7c5c3e] text-white shadow-sm'
                    : 'border-[#e6dfd3] bg-[#faf7f0] text-[#5e5246] hover:border-[#c9bcaa] dark:border-white/10 dark:bg-[#161c18] dark:text-[#c9c2b8]'
                }`}
              >
                <Folder className="h-3.5 w-3.5" />
                {folder.name}
              </button>
            ))}
          </div>

          {/* Photo Grid Container (Drag & Drop Zone) */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-3xl border p-6 shadow-sm transition ${
              isDragging
                ? 'border-2 border-dashed border-[#4a7859] bg-[#e8f1eb]/70 dark:bg-[#1a2b20]/60'
                : 'border-[#e6dfd3] bg-[#faf7f0] dark:border-white/10 dark:bg-[#161c18]'
            }`}
          >
            {/* Grid Toolbar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#2e241d] dark:text-[#f5f2eb]">
                  {activeFolderName}
                </h2>
                <p className="text-[11px] tabular-nums text-[#9e9488] dark:text-[#a69e92]">
                  {filteredPhotos.length} photo{filteredPhotos.length === 1 ? '' : 's'}
                  {searchQuery ? ` matching "${searchQuery}"` : ''} · Drag &amp; drop images anywhere here to upload
                </p>
              </div>

              <div className="flex items-center gap-2">
                {photos.length > 0 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9e9488]" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter by name..."
                      className="w-44 rounded-full border border-[#dfd8cb] bg-white py-1.5 pl-8 pr-3 text-xs text-[#2e241d] outline-none focus:border-[#7c5c3e] dark:border-white/10 dark:bg-[#0f1411] dark:text-[#f5f2eb]"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setDenseGrid((v) => !v)}
                  title={denseGrid ? 'Comfortable grid' : 'Compact grid'}
                  className="rounded-full border border-[#dfd8cb] bg-white p-2 text-[#5e5246] transition hover:border-[#7c5c3e] dark:border-white/10 dark:bg-white/5 dark:text-[#c9c2b8]"
                >
                  {denseGrid ? <LayoutGrid className="h-3.5 w-3.5" /> : <Grid3X3 className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {loading ? (
              <div className="flex h-52 items-center justify-center text-sm text-[#7c7063]">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#7c5c3e]" />
                Loading photos...
              </div>
            ) : filteredPhotos.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d6cfc2] bg-white/40 text-center dark:border-white/15 dark:bg-white/5">
                <ImagePlus className="h-8 w-8 text-[#9e9488]" />
                <p className="font-serif text-base font-medium text-[#2e241d] dark:text-[#f5f2eb]">
                  {searchQuery ? 'No matching photos found' : 'No photos in this folder yet'}
                </p>
                <p className="text-xs text-[#7c7063] dark:text-[#a69e92]">
                  {searchQuery
                    ? 'Try clearing your filter query.'
                    : 'Click "Upload Photos" or drag & drop images directly into this box.'}
                </p>
              </div>
            ) : (
              <div
                className={`grid gap-3 ${
                  denseGrid
                    ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
                    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                }`}
              >
                {filteredPhotos.map((photo) => {
                  const thumbUrl = photo.thumbnailLink
                    ? photo.thumbnailLink.replace('=s220', '=s640')
                    : '';
                  const isBroken = brokenThumbs[photo.id] || !thumbUrl;

                  return (
                    <div
                      key={photo.id}
                      className="group relative aspect-square overflow-hidden rounded-2xl border border-[#e6dfd3] bg-[#ede8df] dark:border-white/10 dark:bg-white/5"
                    >
                      <button
                        type="button"
                        onClick={() => openLightbox(photo)}
                        className="flex h-full w-full items-center justify-center text-left"
                      >
                        {isBroken ? (
                          <div className="flex flex-col items-center gap-1.5 text-[#9e9488]">
                            <ImageIcon className="h-6 w-6" />
                            <span className="px-2 text-center text-[10px] truncate max-w-full">
                              {photo.name}
                            </span>
                          </div>
                        ) : (
                          <img
                            src={thumbUrl}
                            alt={photo.name}
                            loading="lazy"
                            onError={() =>
                              setBrokenThumbs((prev) => ({ ...prev, [photo.id]: true }))
                            }
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        )}
                      </button>

                      {/* Inline Confirm Delete Overlay */}
                      {confirmDeleteId === photo.id ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#2e241d]/80 p-2 backdrop-blur-xs">
                          <span className="text-[11px] font-medium text-white">Delete photo?</span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeletePhoto(photo)}
                              className="rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-red-700"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-lg bg-white/20 px-2.5 py-1 text-[10px] text-white hover:bg-white/30"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#2e241d]/80 via-[#2e241d]/25 to-transparent p-2.5 opacity-0 transition group-hover:opacity-100">
                          <span className="truncate pr-2 text-[10px] font-medium text-white">
                            {photo.name}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteId(photo.id);
                            }}
                            className="pointer-events-auto rounded-lg bg-black/50 p-1.5 text-white transition hover:bg-red-600"
                            title="Delete photo"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* Lightbox Viewer */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1612]/90 p-4 backdrop-blur-sm"
          onClick={closeLightbox}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#231c17] p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Toolbar */}
            <div className="mb-2 flex items-center justify-between gap-3 px-2">
              <p className="truncate font-serif text-sm font-medium text-[#f5f2eb]">
                {lightboxPhoto.name}
                {filteredPhotos.length > 1 && (
                  <span className="ml-2 font-sans text-[11px] tabular-nums text-[#b5ab9e]">
                    {currentLightboxIndex + 1} / {filteredPhotos.length}
                  </span>
                )}
              </p>

              <div className="flex items-center gap-1.5">
                {lightboxUrl && (
                  <a
                    href={lightboxUrl}
                    download={lightboxPhoto.name}
                    className="rounded-lg bg-white/10 p-2 text-[#f5f2eb] transition hover:bg-white/20"
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                )}
                {lightboxPhoto.webViewLink && (
                  <a
                    href={lightboxPhoto.webViewLink}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg bg-white/10 p-2 text-[#f5f2eb] transition hover:bg-white/20"
                    title="Open in Google Drive"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleDeletePhoto(lightboxPhoto)}
                  className="rounded-lg bg-white/10 p-2 text-[#f5f2eb] transition hover:bg-red-600"
                  title="Delete photo"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={closeLightbox}
                  className="rounded-lg bg-white/10 p-2 text-[#f5f2eb] transition hover:bg-white/20"
                  title="Close (Esc)"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Image Display Area */}
            <div className="relative flex min-h-[300px] items-center justify-center rounded-2xl bg-[#16120f] p-2">
              {filteredPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => stepLightbox(-1)}
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/75"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => stepLightbox(1)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white transition hover:bg-black/75"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}

              {lightboxLoading ? (
                <div className="flex h-64 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#d8c3ab]" />
                </div>
              ) : lightboxUrl ? (
                <img
                  src={lightboxUrl}
                  alt={lightboxPhoto.name}
                  className="max-h-[78vh] w-auto rounded-xl object-contain"
                />
              ) : (
                <div className="flex h-64 flex-col items-center justify-center gap-2 text-[#b5ab9e]">
                  <ImageIcon className="h-8 w-8" />
                  <p className="text-xs">Preview unavailable for this file.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}