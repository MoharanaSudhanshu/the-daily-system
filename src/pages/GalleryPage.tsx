import { useCallback, useEffect, useRef, useState } from 'react';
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
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newFolderName, setNewFolderName] = useState('');
  const [showFolderInput, setShowFolderInput] = useState(false);

  // Lightbox state
  const [lightboxPhoto, setLightboxPhoto] = useState<DrivePhoto | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadFolderContents = useCallback(async (accessToken: string, folderId: string) => {
    setLoading(true);
    setError(null);
    try {
      const items = await listPhotos(accessToken, folderId);
      setPhotos(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load photos.');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleConnect = async () => {
    if (!CLIENT_ID) {
      setError('Missing VITE_GOOGLE_CLIENT_ID in your .env file.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const accessToken = await requestDriveToken(CLIENT_ID);
      const rId = await getOrCreateRootFolder(accessToken);
      const subFolders = await listFolders(accessToken, rId);

      setToken(accessToken);
      setRootId(rId);
      setFolders(subFolders);
      setActiveFolderId(rId);
      await loadFolderContents(accessToken, rId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Drive connection failed.');
    } finally {
      setLoading(false);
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
    setError(null);
    try {
      const created = await createFolder(token, newFolderName.trim(), rootId);
      setFolders((prev) => [created, ...prev]);
      setActiveFolderId(created.id);
      setNewFolderName('');
      setShowFolderInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create folder.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (!token || !activeFolderId || files.length === 0) return;

    setUploading(true);
    setError(null);
    try {
      const uploaded: DrivePhoto[] = [];
      for (const file of files) {
        const result = await uploadPhoto(token, file, activeFolderId);
        uploaded.push(result);
      }
      setPhotos((prev) => [...uploaded, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeletePhoto = async (photo: DrivePhoto) => {
    if (!token || !window.confirm(`Delete "${photo.name}" from Google Drive?`)) return;
    try {
      await deleteDriveFile(token, photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      if (lightboxPhoto?.id === photo.id) closeLightbox();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete photo.');
    }
  };

  const openLightbox = async (photo: DrivePhoto) => {
    if (!token) return;
    setLightboxPhoto(photo);
    setLightboxUrl(null);
    try {
      const blobUrl = await fetchPhotoBlobUrl(token, photo.id);
      setLightboxUrl(blobUrl);
    } catch {
      setLightboxUrl(photo.thumbnailLink?.replace('=s220', '=s1600') ?? null);
    }
  };

  const closeLightbox = () => {
    if (lightboxUrl?.startsWith('blob:')) URL.revokeObjectURL(lightboxUrl);
    setLightboxPhoto(null);
    setLightboxUrl(null);
  };

  const activeFolderName =
    activeFolderId === rootId
      ? 'All Daily Photos'
      : folders.find((f) => f.id === activeFolderId)?.name ?? 'Folder';

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-8">
      {/* Header */}
      <div className="glass-surface flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">
            Google Drive Gallery
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">
            Daily Photos
          </h1>
          <p className="mt-1 text-xs text-text-secondary">
            Upload, organize into folders, and view your daily photos directly from Google Drive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!token ? (
            <button
              onClick={handleConnect}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <HardDrive className="h-4 w-4" />
              )}
              Connect Google Drive
            </button>
          ) : (
            <>
              <button
                onClick={() => activeFolderId && loadFolderContents(token, activeFolderId)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-medium text-text-secondary transition hover:text-text-primary"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </button>
              <button
                onClick={() => setShowFolderInput((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-bg-card px-3 py-2 text-xs font-semibold text-text-primary transition hover:border-accent/40"
              >
                <FolderPlus className="h-3.5 w-3.5 text-accent" />
                New Folder
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#059669] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60"
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5" />
                )}
                {uploading ? 'Uploading...' : 'Upload Photos'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUpload}
                className="hidden"
              />
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {token && (
        <>
          {/* Create Folder Inline Form */}
          {showFolderInput && (
            <form
              onSubmit={handleCreateFolder}
              className="glass-surface flex items-center gap-3 rounded-2xl p-4"
            >
              <Folder className="h-4 w-4 text-accent" />
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name (e.g., January 2027, Minor Project, Travel)"
                className="flex-1 bg-transparent text-xs text-text-primary outline-none placeholder:text-text-secondary"
                autoFocus
              />
              <button
                type="submit"
                className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-white"
              >
                Create
              </button>
              <button
                type="button"
                onClick={() => setShowFolderInput(false)}
                className="rounded-lg px-2 py-1.5 text-xs text-text-secondary hover:text-text-primary"
              >
                Cancel
              </button>
            </form>
          )}

          {/* Folder Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setActiveFolderId(rootId)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                activeFolderId === rootId
                  ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1E40AF]'
                  : 'border-border bg-bg-card/70 text-text-secondary hover:text-text-primary'
              }`}
            >
              <Folder className="h-3.5 w-3.5" />
              All Daily Photos
            </button>
            {folders.map((folder) => (
              <button
                key={folder.id}
                onClick={() => setActiveFolderId(folder.id)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                  activeFolderId === folder.id
                    ? 'border-[#2563EB] bg-[#2563EB]/10 text-[#1E40AF]'
                    : 'border-border bg-bg-card/70 text-text-secondary hover:text-text-primary'
                }`}
              >
                <Folder className="h-3.5 w-3.5" />
                {folder.name}
              </button>
            ))}
          </div>

          {/* Photo Grid */}
          <div className="glass-surface rounded-3xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-text-primary">{activeFolderName}</h2>
              <span className="text-[11px] font-medium text-text-secondary">
                {photos.length} photo{photos.length === 1 ? '' : 's'}
              </span>
            </div>

            {loading ? (
              <div className="flex h-48 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-accent" />
              </div>
            ) : photos.length === 0 ? (
              <div className="flex h-48 flex-col items-center justify-center gap-2 text-center">
                <ImagePlus className="h-8 w-8 text-text-secondary/50" />
                <p className="text-xs font-medium text-text-primary">No photos in this folder yet</p>
                <p className="text-[11px] text-text-secondary">
                  Click &ldquo;Upload Photos&rdquo; to save images directly into your Google Drive.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {photos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative aspect-square overflow-hidden rounded-2xl border border-border bg-slate-100"
                  >
                    <button
                      onClick={() => openLightbox(photo)}
                      className="h-full w-full text-left"
                    >
                      <img
                        src={
                          photo.thumbnailLink
                            ? photo.thumbnailLink.replace('=s220', '=s640')
                            : ''
                        }
                        alt={photo.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    </button>

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 via-black/20 to-transparent p-2.5 opacity-0 transition group-hover:opacity-100">
                      <span className="truncate pr-2 text-[10px] font-medium text-white">
                        {photo.name}
                      </span>
                      <button
                        onClick={() => handleDeletePhoto(photo)}
                        className="pointer-events-auto rounded-lg bg-black/50 p-1.5 text-white transition hover:bg-red-600"
                        title="Delete photo"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* Lightbox Viewer */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={closeLightbox}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-slate-950 p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
              {lightboxPhoto.webViewLink && (
                <a
                  href={lightboxPhoto.webViewLink}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg bg-black/60 p-2 text-white hover:bg-black/80"
                  title="Open in Google Drive"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
              <button
                onClick={closeLightbox}
                className="rounded-lg bg-black/60 p-2 text-white hover:bg-black/80"
                title="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {lightboxUrl ? (
              <img
                src={lightboxUrl}
                alt={lightboxPhoto.name}
                className="max-h-[82vh] w-auto rounded-xl object-contain"
              />
            ) : (
              <div className="flex h-64 w-64 items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-white" />
              </div>
            )}
            <p className="mt-2 truncate px-2 pb-1 text-center text-xs text-slate-300">
              {lightboxPhoto.name}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}